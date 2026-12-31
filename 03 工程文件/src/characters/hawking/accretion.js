'use strict';
const { field, clamp, protectedNow, resists, Armor, armorOf } = require('../../core/rules.js');
const { closest } = require('../../core/projectiles.js');
const { disk } = require('./config.js');
const mass = require('./mass.js');
const distance = (p, o) => Math.hypot(p.x - o.x, (p.y - o.y) * disk.depth);
const eligible = (o) => !o.held && !o.down && !o.sling && !protectedNow(o) && armorOf(o) !== Armor.DIAMOND;
function center(f) {
  if (f.disk?.remote) return f.orb;
  return { x: f.x, y: f.y };
}
function inside(f, p) {
  const h = center(f);
  const r = distance(h, p);
  if (r > mass.reach(f.mass)) return false;
  return f.disk.remote || !r || (p.x - h.x) * f.d >= Math.cos(mass.angle(f.mass)) * r;
}
function intercept(g, f, p, path) {
  if (!f.disk || !p.projectile.absorbable) return;
  if (inside(f, path) || inside(f, { x: path.x0, y: path.y0 }) ||
      inside(f, closest(path, center(f), disk.depth))) return 'absorb';
}
function onAbsorb(g, f) {
  const gain = Math.min(3, disk.cap - f.disk.gained);
  mass.add(f, gain);
  f.disk.gained += gain;
  f.disk.flash = 0.17;
}
function release(f, o) {
  if (o.held === 'gravity') {
    o.held = false;
    o.stun = 0.3;
    o.z = 0;
  }
  f.grip = null;
}
function hold(f, o, target, time, hand = false) {
  if (o.forced || !o.hp || protectedNow(o) || resists(o, { grab: true })) return;
  f.grip = { x: target.x, y: target.y, left: time, hand };
  o.held = 'gravity';
  o.vx = o.vz = o.air = o.hang = o.bounce = o.stun = 0;
  o.juggled = false;
  o.sling = null;
}
function bindTick(f, o, dt) {
  const b = f.grip;
  if (!b) return;
  if (o.held !== 'gravity' || !o.hp || !f.hp || protectedNow(o) || (b.left -= dt) <= 0) release(f, o);
}
function open(g, f, remote) {
  f.disk = { remote, elapsed: 0, used: 0, gained: 0, flash: 0 };
  if (remote) {
    if (f.a?.k === 'seed') f.a = null;
  } else g.act(f, 'radiate', 4, 0.06, { done: true });
  g.emit('radiate', f);
  return true;
}
function close(f) {
  const d = f.disk;
  if (!d) return;
  f.cd[1] = disk.baseCD + disk.extraCD * d.used;
  f.justClosed = true;
  f.disk = null;
  if (f.a?.k === 'radiate') f.a = null;
}
function capture(g, f, o, h, action) {
  if (!eligible(o) || !o.hp || g.end) return false;
  const stamp = o.recalled;
  if (!g.hurt(f, o, mass.grip(f.mass), {
    origin: h, skill: true, grab: true, pin: true, high: true, push: 0,
  }, action)) return false;
  mass.add(f, 5);
  if (stamp === o.recalled && !g.end && !o.forced) hold(f, o, h, mass.capture(f.mass));
  return true;
}
function pull(h, o, r, max, dt) {
  const dist = distance(h, o);
  if (!dist || dist > r) return;
  const q = Math.min(1, dt * max * (1 - 0.32 * dist / r) / dist);
  o.x = clamp(o.x + (h.x - o.x) * q, field.left, field.right);
  o.y = clamp(o.y + (h.y - o.y) * q, field.top, field.bottom);
}
// Integrate fractions of a full cast, so gains mid-channel only affect
// the remaining time. Never bill the subsequent grab as channel time.
function tick(g, f, o, dt, explode) {
  bindTick(f, o, dt);
  const d = f.disk;
  if (!d) {
    if (!f.orb && !f.grip && !f.implosion && f.mass >= 50 && eligible(o) &&
        !f.held && !f.stun && !f.down && !f.rising && !f.juggled && f.a?.k !== 'horizon')
      pull(f, o, mass.passive(f.mass), 56 + (f.mass - 50) * 2, dt);
    return;
  }
  if (!d.remote && Math.abs(f.dx) > 0.35) f.d = Math.sign(f.dx);
  require('../../core/traits.js').contact(g, f, f.character.traits.radiate, p => inside(f, p), d);
  d.elapsed += dt;
  d.used = Math.min(1, d.used + dt / mass.duration(f.mass));
  d.flash = Math.max(0, d.flash - dt);
  const h = center(f);
  if (eligible(o) && !g.blocked(f, o, h) && inside(f, o)) {
    pull(h, o, mass.reach(f.mass), mass.force(f.mass), dt);
    if (d.remote && distance(h, o) <= mass.radius(f.mass)) return explode(g, f, h, true);
    if (!d.remote && distance(h, o) <= disk.core && capture(g, f, o, h, d)) return close(f);
  }
  if (d.used >= 1 - 1e-8) d.used = 1;
  if (d.used === 1 || (!f.hold && d.elapsed + 1e-8 >= disk.min)) {
    if (d.remote) explode(g, f, h, true);
    else close(f);
  }
}
module.exports = { center, distance, intercept, onAbsorb, eligible, hold, release, capture, open, close, tick };
