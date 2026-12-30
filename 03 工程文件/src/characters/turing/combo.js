'use strict';
const { field, clamp, resists, protectedNow } = require('../../core/rules.js');
// Recovery, active times, damage per hit, reach, maximum horizontal stride.
const chain = [
  [0.225, [0.09], 102, 180, 54],
  [0.265, [0.12], 112, 217, 22],
  [0.457, [0.078, 0.16, 0.24, 0.336], 53, 187, 58],
  [0.365, [0.163], 147, 202, 39],
  [0.463, [0.227], 218, 246, 18],
];
function begin(g, f) {
  const n = g.basicStep(f, chain.length);
  const [len, times, , , stride] = chain[n - 1];
  const o = g.f[1 - f.id];
  if (n > 1 && o.stun && !protectedNow(o)) f.d = Math.sign(o.x - f.x) || f.d;
  const step = Math.min(stride, Math.max(0, (o.x - f.x) * f.d - 94));
  f.seq = n;
  f.chain = 0;
  g.act(f, 'atk', len, times[0], { n, d: f.d, ox: f.x, step, hits: 0 });
  return true;
}
function tick(g, f, o, a) {
  const { n, t, d } = a;
  const [, times, damage, reach] = chain[n - 1];
  const u = Math.min(1, t / times[times.length - 1]);
  const offset = a.step * (n === 3 ? u : 1 - (1 - u) ** 2);
  f.x = clamp(f.x + d * (offset - (a.advanced || 0)), field.left, field.right);
  a.advanced = offset;
  while (a.hits < times.length && t + 1e-8 >= times[a.hits]) {
    const final = ++a.hits === times.length;
    a.done = final;
    const touch = (q) => {
      const dx = (q.x - f.x) * d;
      return dx >= -26 && dx <= reach && Math.abs(q.y - f.y) <= 43;
    };
    // Each timed impact is a distinct hit, including against seedlings.
    g.strikeProps(f, touch, damage);
    a.tip = touch(o) ? o.x : f.x + d * (n === 5 ? 168 : reach);
    g.emit('typeT', f, n);
    if (!touch(o)) continue;
    const flags = {
      high: true,
      pin: n <= 3,
      stun: 0.55,
      push: n === 5 ? 154 : n === 3 ? 84 : n === 4 ? 86 : 22,
      vz: n === 5 ? -990 : n === 4 ? 538 : n === 3 && final ? 306 : 0,
      bounce: n === 5 ? 247 : 0,
    };
    const hard = resists(o, flags),
      stamp = o.recalled;
    if (
      !g.hurt(f, o, damage, flags) ||
      f.a !== a ||
      g.end ||
      o.recalled !== stamp ||
      hard ||
      !o.stun ||
      protectedNow(o)
    )
      continue;
    if (n === 2) a.pull = { from: o.x, to: clamp(f.x + d * 110, field.left, field.right) };
    if (n === 5) {
      o.z = Math.max(8, o.z);
      g.emit('punchT', o);
    }
  }
  if (a.pull && o.stun && !o.held && !protectedNow(o)) {
    const r = Math.min(1, (t - a.at) / 0.114);
    o.x = a.pull.from + (a.pull.to - a.pull.from) * r * (2 - r);
  }
  if (t >= a.len && f.a === a) {
    f.a = null;
    f.chain = 0.52;
  }
}
module.exports = { begin, tick };
