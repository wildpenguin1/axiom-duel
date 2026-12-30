'use strict';
const { Armor, clamp, field, protectedNow, resists } = require('../../core/rules.js');
const stages = ['原初', '菌毒', '鱼虾', '蛙鳄', '犀鹰', '人类', '菌藻', '蕨木', '花果', '青草'];
const moves = [
  ['drift', 'virus', '趋化', '寄生', 1, 2],
  ['fin', 'mantis', '摆尾', '弹簧拳', 5, 6],
  ['leap', 'roll', '蛙跃', '翻滚', 7, 8],
  ['rhino', 'eagle', '犀角', '鹰击', 9, 10],
  ['throw', 'fire', '投石', '执火', 11, 12],
  ['mesh', 'kelp', '菌丝', '随波', 15, 16],
  ['fern', 'timber', '卷舒', '倒木', 17, 18],
  ['bloom', 'fruit', '闭花', '裂果', 19, 20],
  ['burrow', 'rest', '伏草', '回春', 21, 22],
];
const slot = (f, stage = f.evo) => (stage < 2 ? 0 : stage - 1 + (f.flora ? 4 : 0));
const ready = (f, i) => f.selecting || !!f.follow?.[i] || !f.cd[i];
function state() {
  return {
    evo: 1,
    flora: false,
    selecting: false,
    follow: [null, null],
    things: [],
    tracesD: [],
    lastV: false,
  };
}
const point = (p, x, y) => {
  p.x = clamp(x, field.left, field.right);
  p.y = clamp(y, field.top, field.bottom);
};
const dist = (f, o) => Math.hypot(o.x - f.x, (o.y - f.y) * 1.55);
function axis(f) {
  const r = Math.hypot(f.dx, f.dy);
  return r > 0.12 ? [f.dx / Math.max(1, r), f.dy / Math.max(1, r)] : [f.d, 0];
}
function face(f, o) {
  return Math.sign(o.x - f.x) || f.d;
}
function toward(f, p, amount, stop = 0) {
  const r = Math.hypot(p.x - f.x, p.y - f.y) || 1;
  const s = clamp((r - stop) / r, 0, amount / r);
  point(f, f.x + (p.x - f.x) * s, f.y + (p.y - f.y) * s);
}
const near = (f, o, w, h = 40) =>
  Math.abs(f.y - o.y) <= h && (o.x - f.x) * f.d >= -32 && (o.x - f.x) * f.d <= w;
// Skill steps cover actual distance. Stop short of crossing a nearby target.
function stepIn(f, o, a, distance, depth) {
  const wind = a.windup || 0;
  const u = clamp((a.t - wind) / (a.at - wind), 0, 1);
  const gap = (o.x - f.x) * f.d;
  const step = Math.max(0, distance * u * u * (3 - 2 * u) - (f.x - a.sx) * f.d);
  const free = gap >= 0 && Math.abs(f.y - o.y) <= depth ? Math.max(0, gap - 104) : step;
  point(f, f.x + f.d * Math.min(step, free), f.y);
}
// Only confirmed skill hits may close the lane gap. Basics stay on their own Y.
function recoverLane(f, o, gap = (o.x - f.x) * f.d) {
  const offset = o.y - f.y;
  f.a.settle = {
    t: f.a.t,
    x: f.x,
    y: f.y,
    dx: o.x - gap * f.d - f.x,
    dy: Math.sign(offset) * Math.max(0, Math.abs(offset) - 30),
  };
}
function settle(f, a) {
  const m = a.settle;
  if (!m) return;
  const r = clamp((a.t - m.t) / 0.105, 0, 1),
    u = 1 - (1 - r) ** 2;
  point(f, m.x + m.dx * u, m.y + m.dy * u);
  if (r === 1) a.settle = null;
}
function trail(f, kind, x = f.x, y = f.y, z = f.z, len = 0.34, more = {}) {
  f.tracesD.push({ kind, x, y, z, d: f.d, len, t: 0, ...more });
}
function follow(f, i, k, data = {}) {
  // Start counting only when the opener has finished or been cancelled.
  f.follow[i] = { k, left: 2, duration: 2, source: f.a?.k, age: 0, ...data };
}
function move(g, f, k, len, at, extra = {}) {
  g.act(f, k, len, at, { sx: f.x, sy: f.y, ...extra });
  return f.a;
}
function strike(g, f, o, dmg, opts = {}, a = f.a) {
  const flags = { skill: true, stun: 0.5, push: 48, ...opts };
  if (flags.grab && resists(o, flags)) return false;
  const serial = o.recalled;
  const contact = g.hurt(f, o, dmg, flags, a);
  if (contact) trail(f, 'spark', o.x, o.y, o.z + 90, 0.23);
  return (
    contact &&
    (o.hp > 0 || a?.lethal) &&
    serial === o.recalled &&
    !o.forced &&
    !o.down &&
    !protectedNow(o) &&
    !resists(o, flags)
  );
}
function hold(f, o, time, kind = 'vineD') {
  if (o.a) o.character.onInterrupt?.(o, f);
  o.a = null;
  o.queue = 0;
  f.grasp = { time, kind };
  o.held = 'nature';
  o.stun = o.hang = o.vx = o.vz = o.bounce = o.air = 0;
  o.juggled = false;
  o.sling = null;
}
function release(f, o, vz = 0, push = 0) {
  f.grasp = null;
  if (o.held !== 'nature') return;
  o.held = false;
  o.stun = 0.44;
  o.vx = push * f.d;
  o.vz = vz;
  o.z = 0;
  o.juggled = !!vz;
}
function ground(f) {
  f.z = f.air = f.vz = 0;
}
module.exports = {
  stages,
  moves,
  slot,
  state,
  ready,
  point,
  dist,
  axis,
  face,
  toward,
  near,
  stepIn,
  recoverLane,
  settle,
  trail,
  follow,
  move,
  strike,
  hold,
  release,
  ground,
};
