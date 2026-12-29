'use strict';
const { field, clamp, protectedNow, resists } = require('../../core/rules.js');
const basicDepth = 36, projectionDepth = 30, rayDepth = 22;
const pos = (f) => ({ x: f.x, y: f.y, d: f.d });
const near = (a, b, x, y) => Math.abs(a.x - b.x) <= x && Math.abs(a.y - b.y) <= y;
const place = (f, x, y) => {
  f.x = clamp(x, field.left, field.right);
  f.y = clamp(y, field.top, field.bottom);
};
function mark(f, type, p, end = p, life = 0.34) {
  f.traces.push({ type, ...pos(p), to: pos(end), life, left: life });
}
function fade(f, dt) {
  f.traces = f.traces.filter((v) => (v.left -= dt) > 0);
}
function lock(f, t, kind, owner) {
  if (f.forced || !f.hp) return;
  f.locked = { t: Math.max(t, f.locked?.t || 0), kind, owner: owner.id };
  f.held = 'metric';
  f.vx = f.vz = f.hang = f.air = f.stun = 0;
  f.juggled = false;
  f.a = null;
  f.sling = null;
}
function unlock(f) {
  if (f.held === 'metric') f.held = false;
  f.locked = null;
}
function grab(g, f, o, damage, a, extra = {}) {
  if (protectedNow(o) || resists(o, { grab: true })) return false;
  const serial = o.recalled;
  return (
    g.hurt(
      f,
      o,
      damage,
      { high: true, grab: true, skill: true, pin: true, push: 0, stun: 0.4, ...extra },
      a,
    ) &&
    serial === o.recalled &&
    !o.forced &&
    !!o.hp
  );
}
module.exports = { basicDepth, projectionDepth, rayDepth, pos, near, place, mark, fade, lock, unlock, grab };
