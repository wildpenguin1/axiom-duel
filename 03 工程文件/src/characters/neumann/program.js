'use strict';
const { field } = require('../../core/rules.js');
const shots = require('../../core/projectiles.js');
const ray = shots.define('neumann.ray');
const lanes = ['上', '中', '下', '斜上', '斜下'];
const depth = (field.bottom - field.top) / 3;
const wait = 0.8,
  reset = 4,
  windowTime = 3;
function encode(x, y) {
  const ax = Math.abs(x),
    ay = Math.abs(y);
  if (ay < 0.18 || ay < ax * 0.42) return 1;
  return ax < ay * 0.42 ? (y < 0 ? 0 : 2) : y < 0 ? 3 : 4;
}
// Both diagonals join the outer lane centres and cross at the arena midpoint.
// Facing chooses a diagonal; the cast position is only the emitter.
function slope(p, k) {
  return k < 3 ? 0 : ((k === 3 ? -1 : 1) * p.d * 2 * depth) / (field.right - field.left);
}
function center(p, k, x) {
  if (k < 3) return field.top + (k + 0.5) * depth;
  return (field.top + field.bottom) / 2 + slope(p, k) * (x - (field.left + field.right) / 2);
}
function inside(p, k, v) {
  if (v.y < field.top || v.y > field.bottom) return false;
  if (k < 3) return v.y >= field.top + k * depth && (k === 2 || v.y < field.top + (k + 1) * depth);
  return v.x >= field.left && v.x <= field.right && Math.abs(v.y - center(p, k, v.x)) <= depth / 2 + 1e-8;
}
const oneReady = (f) => f.memory.length < 3 && f.clocks.length < 3;
const twoReady = (f) => !!f.memory.length && (!f.cd[1] || f.repeat > 0);
function updateCharge(f) {
  f.cd[0] = f.clocks.length ? Math.min(...f.clocks) : 0;
}
function cooldown(g, f, dt) {
  f.clocks = g.free ? [] : f.clocks.map((t) => t - dt).filter((t) => t > 1e-8);
  updateCharge(f);
  f.repeat = Math.max(0, f.repeat - dt);
  if (f.repeat < 1e-8) f.repeat = 0;
}
function command(g, f, key) {
  if (key !== 'one' && key !== 'two') return;
  if (f.stun || f.held || f.down || f.rising || f.forced || f.juggled || (f.a && f.a.k !== 'atk'))
    return false;
  if (key === 'one') {
    if (!oneReady(f)) return false;
    f.memory.push(encode(f.dx, f.dy));
    if (!g.free) f.clocks.push(reset);
    updateCharge(f);
    f.writing = 0.34;
    g.emit('registerN', f);
    return true;
  }
  if (!twoReady(f)) return false;
  const second = f.repeat > 0;
  f.period = second ? 9 : 5;
  // Add four seconds to the existing clock. Keep reductions from perfect dodges.
  f.cd[1] = g.free ? 0 : second ? f.cd[1] + 4 : 5;
  f.repeat = second ? 0 : windowTime;
  f.programs.push({ x: f.x, y: f.y, d: f.d, k: f.memory.shift(), t: 0, fired: false });
  f.mp = Math.min(4, f.mp + 1);
  f.wake = f.safe = 0;
  g.emit('runN', f);
  return true;
}
function execute(g, f, p) {
  const o = g.f[1 - f.id],
    k = p.k,
    hit = (v) => inside(p, k, v),
    dmg = [550, 650, 550, 610, 610][k];
  g.emit('burstN', f, k);
  let projectile;
  if (k === 1 || k === 3) {
    const edge = p.d > 0 ? field.right : field.left;
    const source = { x: p.x, y: center(p, k, p.x) };
    const endX = hit(o) ? o.x : edge;
    projectile = shots.trace(g, f, ray, { x: endX, y: center(p, k, endX) }, source);
    if (!projectile) return;
  }
  g.strikeProps(f, hit, dmg, p);
  if (!hit(o)) return;
  // An independent device never awards a second point or confirms the current punch.
  g.hurt(
    f,
    o,
    dmg,
    {
      skill: true,
      high: true,
      origin: p,
      projectile,
      fromX: p.x,
      sweep: k === 2 || k === 4,
      vz: [468, 0, 350, 390, 0][k],
      push: [42, 372, 68, 160, 75][k],
      stun: 0.56,
    },
    null,
  );
}
function tick(g, f, dt) {
  f.polish = Math.max(0, f.polish - dt);
  f.writing = Math.max(0, f.writing - dt);
  for (const p of f.programs) {
    p.t += dt;
    if (!p.fired && p.t + 1e-8 >= wait) {
      p.fired = true;
      execute(g, f, p);
      if (g.end) return;
    }
  }
  f.programs = f.programs.filter((p) => p.t < wait + 0.38);
}
module.exports = {
  encode,
  slope,
  center,
  inside,
  depth,
  lanes,
  wait,
  reset,
  windowTime,
  oneReady,
  twoReady,
  command,
  cooldown,
  tick,
};
