'use strict';
const { field, clamp, precision, protectedNow, resists } = require('../../core/rules.js');
const shots = require('../../core/projectiles.js');
const { shot, disk: diskConfig } = require('./config.js');
const mass = require('./mass.js');
const disk = require('./accretion.js');
const orb = shots.define('hawking.orb');
function fire(g, f) {
  f.orb = shots.launch(f, orb, { travel: 0, t: 0, id: f.id });
  g.emit('birth', f);
}
function detonate(g, f, h, remote = false) {
  if (!h || h.spent || h.id !== f.id) return;
  const m = f.mass, r = mass.radius(m), o = g.f[1 - f.id];
  const inside = (p) => disk.distance(h, p) <= r;
  if (remote) disk.close(f);
  f.orb = null;
  g.emit(remote ? 'merger' : 'evaporation', h, r);
  g.strikeProps(f, inside, mass.blast(m), h);
  if (!inside(o) && !(precision(o) && inside({ x: o.a.ox, y: o.a.oy }))) return;
  const serial = o.recalled;
  // One hit test, one combo entry and one damage cap. The movement that
  // follows is the visual pull, never a second chance to dodge or gain meter.
  if (remote && resists(o, { grab: true })) return;
  const hit = g.hurt(f, o, mass.blast(m) + (remote ? mass.grip(m) : 0), {
    skill: true, meterGain: remote ? 2 : 1, high: true, sweep: true, origin: h, projectile: h, push: 0,
    grab: remote, pin: remote, vz: remote ? 0 : 620, stun: 1.48, apexHold: 0.34, comboWindow: 1.6,
  }, h);
  if (!hit) return;
  mass.add(f, remote ? 13 : 8);
  if (serial !== o.recalled || g.end || !disk.eligible(o) || !inside(o)) return;
  o.dragTime = mass.linger(m);
  o.dragScale = 1 - mass.slow(m);
  if (remote) disk.hold(f, o, h, mass.capture(m));
  f.implosion = { x: h.x, y: h.y, left: 0.16 - 0.0008 * m, capture: remote };
}
function collapse(f, o, dt) {
  const p = f.implosion;
  if (!p) return;
  if (p.capture ? o.held !== 'gravity' || protectedNow(o) : !disk.eligible(o)) { f.implosion = null; return; }
  const next = Math.max(0, p.left - dt);
  const k = 1 - (next / p.left) ** 2;
  o.x += (p.x - o.x) * k;
  o.y += (p.y - o.y) * k;
  p.left = next;
  if (!next) f.implosion = null;
}
// Sweep the visible core against the opponent's footprint. The wider blast
// ring shows the area after detonation and must not trigger premature hits.
function contactX(h, x, target, m) {
  if (target.phased) return null;
  const r = mass.coreRadius(m) + shot.bodyRadius;
  const dy = (h.y - target.y) * diskConfig.depth;
  if (Math.abs(dy) > r) return null;
  const extent = Math.sqrt(r * r - dy * dy);
  const ahead = (target.x - h.x) * h.d;
  if (ahead < -extent || ahead - extent > (x - h.x) * h.d) return null;
  return h.x + h.d * Math.max(0, ahead - extent);
}
function tick(g, f, dt) {
  const o = g.f[1 - f.id];
  mass.add(f, 2 * dt);
  collapse(f, o, dt);
  if (g.end) return;
  disk.tick(g, f, o, dt, detonate);
  const h = f.orb;
  if (!h || f.disk || g.end) return;
  h.t += dt;
  h.travel = Math.min(shot.range, h.travel + dt * mass.flight(f.mass));
  const x = clamp(h.origin.x + h.d * h.travel, field.left, field.right);
  const impact = contactX(h, x, o, f.mass);
  // Give interception priority, but never sweep past the point of impact.
  if (!shots.advance(g, h, impact ?? x)) { f.orb = null; return; }
  if (impact !== null || h.travel >= shot.range || x === field.left || x === field.right)
    detonate(g, f, h);
}
module.exports = { fire, detonate, tick };
