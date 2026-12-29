'use strict';
const { protectedNow, resists, Armor } = require('../../core/rules.js');
const mass = require('./mass.js');
const disk = require('./accretion.js');
const { ultimate: u } = require('./config.js');
function begin(g, f, o) {
  if (f.mp < u.cost) return false;
  const follow = !!(f.grip || (o.grace && (o.stun || o.juggled) && !protectedNow(o)));
  if (f.grip) disk.release(f, o);
  disk.close(f);
  f.orb = f.implosion = null;
  f.mp -= u.cost;
  const m = f.mass;
  f.mass = 0;
  g.act(f, 'horizon', u.duration, follow ? u.comboStart : u.start,
    { m, follow, range: mass.range(m), damage: mass.release(m) });
  g.emit('release', f);
  return true;
}
function consume(g, f, o, a) {
  const dx = (o.x - f.x) * f.d;
  if (dx < -25 || dx > a.range || Math.abs(f.y - o.y) > u.depth || o.held ||
      protectedNow(o) || resists(o, { grab: true }) || g.blocked(f, o) || g.perfect(o)) {
    a.missed = true;
    a.armor = Armor.NONE;
    g.emit('miss', f);
    return;
  }
  o.character.onInterrupt?.(o, f, g);
  if (g.end) return;
  o.a = null;
  o.held = 'void';
  o.queue = o.chain = o.air = o.vx = o.vz = o.hang = o.apexHold = o.bounce = o.down = 0;
  o.juggled = false;
  o.sling = null;
  g.act(f, 'silence', u.silence, u.shatter, { m: a.m, damage: a.damage, origin: { x: f.x, y: f.y } });
  g.emit('silenceStart', f);
}
function exclusive(g, f, dt) {
  const a = f.a, o = g.f[1 - f.id];
  a.t += dt;
  if (a.t >= a.at && !a.done) {
    a.done = true;
    g.emit('shatter', f);
  }
  if (a.t < a.len) return;
  o.held = false;
  o.z = 0;
  g.hurt(f, o, a.damage, { ult: true, origin: a.origin, high: true, vz: 610, push: 365, stun: 0.8 }, a);
  f.a = null;
}
module.exports = { begin, consume, exclusive };
