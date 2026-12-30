'use strict';
const { field, clamp, resists, protectedNow } = require('../../core/rules.js');
const frames = [
  [0.21, 0.084, 100, 178],
  [0.25, 0.109, 110, 202],
  [0.3, 0.131, 130, 209],
  [0.32, 0.12, 140, 213],
  [0.42, 0.18, 220, 243],
];
const X = (x) => clamp(x, field.left, field.right),
  Y = (y) => clamp(y, field.top, field.bottom);
function begin(g, f) {
  const o = g.f[1 - f.id],
    n = g.basicStep(f, 5),
    [len, at, power, reach] = frames[n - 1];
  const linked = f.chain && f.bus?.n === n - 1 && !protectedNow(o) && !o.held && !o.down && o.stun > 0;
  if (linked) f.d = Math.sign(o.x - f.x) || f.d;
  const turn =
    n !== 3
      ? ''
      : Math.abs(f.dy) > 0.42
        ? f.dy < 0
          ? 'up'
          : 'down'
        : Math.abs(f.dx) > 0.22
          ? f.dx * f.d < 0
            ? 'back'
            : 'push'
          : 'lift';
  const target = linked && n >= 4 ? { x: f.bus.x, y: f.bus.y } : null;
  f.seq = n;
  f.chain = 0;
  f.bus = null;
  g.act(f, 'atk', len, at, { n, power, reach, turn, target, sx: f.x, d: f.d });
  return true;
}
function shift(f, o, a) {
  const d = a.d;
  let x = o.x,
    y = o.y;
  if (a.n === 2) x = f.x + 95 * d;
  if (a.turn === 'up') y -= 100;
  if (a.turn === 'down') y += 100;
  if (a.turn === 'push') x += 144 * d;
  if (a.turn === 'back') x = f.x - 119 * d;
  x = X(x);
  y = Y(y);
  if (a.n === 2 || a.n === 3) {
    a.drag = { x: o.x, y: o.y, toX: x, toY: y };
  }
  f.bus = { n: a.n, x, y };
}
function tick(g, f, o, a) {
  const j = a.t - a.at;
  if (a.n === 1 && !a.done) {
    const advance = Math.min(50, Math.max(0, (o.x - a.sx) * a.d - 93));
    f.x = X(a.sx + advance * (1 - Math.max(0, 1 - a.t / a.at) ** 2));
  }
  if (j >= -1e-8 && !a.done) {
    a.done = true;
    const touch = (q) =>
      a.target
        ? Math.abs(q.x - a.target.x) <= 94 && Math.abs(q.y - a.target.y) <= 46
        : (q.x - f.x) * a.d >= -26 && (q.x - f.x) * a.d <= a.reach && Math.abs(q.y - f.y) <= 39;
    g.strikeProps(f, touch, a.power, a);
    a.tip = touch(o) ? { x: o.x, y: o.y } : a.target || { x: f.x + a.d * a.reach, y: f.y };
    g.emit('pressN', f, a.n);
    if (touch(o)) {
      const last = a.n === 5,
        opts = {
          high: true,
          stun: 0.55,
          pin: !last,
          push: last ? 405 : 0,
          vz: last ? 459 : a.turn === 'lift' ? 314 : a.turn === 'back' ? 256 : 0,
        };
      const hard = resists(o, opts),
        serial = o.recalled;
      if (
        g.hurt(f, o, a.power, opts) &&
        !g.end &&
        !last &&
        serial === o.recalled &&
        !o.forced &&
        !protectedNow(o) &&
        o.stun &&
        !hard
      )
        shift(f, o, a);
    }
  }
  const m = a.drag;
  if (m && o.stun && !o.held && !o.forced && !protectedNow(o)) {
    const u = clamp(j / 0.118, 0, 1),
      r = u * u * (3 - 2 * u);
    o.x = m.x + (m.toX - m.x) * r;
    o.y = m.y + (m.toY - m.y) * r;
    if (u === 1) {
      a.drag = null;
      if (a.turn === 'back') f.d = Math.sign(o.x - f.x) || f.d;
    }
  }
}
module.exports = { begin, tick };
