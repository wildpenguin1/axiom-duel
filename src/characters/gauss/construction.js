'use strict';
// Front-facing drawing plane. X measures reach, Y is height relative to the target's chest.
const { clamp } = require('../../core/rules.js');
const { strikes, series } = require('./config.js');
const half = 48,
  radius = 90,
  altitude = Math.sqrt(radius ** 2 - half ** 2);
const pt = (x, y) => ({ x, y });
const polar = (x, r, t) => pt(x + Math.cos(t) * r, Math.sin(t) * r);
const A = pt(-half, 0),
  B = pt(half, 0),
  C = pt(0, -altitude),
  D = pt(0, altitude);
function draft(f, o, n) {
  const range = (f.count >= 75 ? 478 : 192) + (n > 1 ? 18 : 0);
  const dist = (o.x - f.x) * f.d;
  // Fix the geometry on cast. Never follow a retreating target or target a hidden projection.
  const center = clamp(dist, 36, range - 18);
  return { n, range, center, step: 0 };
}
function paths(n) {
  switch (n) {
    case 1:
      return [[A, B]];
    case 2:
      return [-1, 1].map((side) =>
        Array.from({ length: 33 }, (_, i) => {
          const angle = (i / 16 - 1) * 1.37;
          return pt(side * (half - radius * Math.cos(angle)), radius * Math.sin(angle) * -side);
        }),
      );
    case 3:
      return [Array.from({ length: 41 }, (_, j) => polar(0, altitude, Math.PI * (1 + j / 40)))];
    case 4:
      return [[D, pt(0, -204)]];
    case 5:
      return [Array.from({ length: 18 }, (_, i) => polar(0, altitude, (2 * Math.PI * i) / 17 - Math.PI / 2))];
  }
}
const diagrams = strikes.map((s, i) => paths(i + 1));
function progress(a, i) {
  const times = strikes[a.n - 1].hits;
  const start = i ? times[i - 1] : 0;
  return clamp((a.t - start) / (times[i] - start), 0, 1);
}
// Swept stroke against the horizontal extent of the opponent at the active frame.
// Projection uses the same vertices as the artwork, including the two distinct compass arcs.
function contact(a, i, f, o) {
  const dx = (o.x - f.x) * f.d;
  if (dx < 0 || dx > a.range || Math.abs(f.y - o.y) > 65) return false;
  const x = dx - a.center;
  const pts = diagrams[a.n - 1][i];
  const top = -92 - o.z,
    bottom = 111 - o.z;
  for (let j = 1; j < pts.length; j++) {
    const p = pts[j - 1],
      q = pts[j];
    if (Math.max(p.y, q.y) < top || Math.min(p.y, q.y) > bottom) continue;
    if (x >= Math.min(p.x, q.x) - 44 && x <= Math.max(p.x, q.x) + 44) return true;
  }
  return false;
}
function strike(g, f, o, a) {
  const s = strikes[a.n - 1];
  while (a.step < s.hits.length && a.t >= s.hits[a.step]) {
    const i = a.step++;
    a.done = true;
    if (!contact(a, i, f, o)) continue;
    const finish = a.n === 5,
      bleed = f.count >= 50;
    if (
      g.hurt(f, o, s.power, {
        fromX: f.x - f.d,
        push: finish ? 340 : 12,
        stun: 0.46,
        high: a.n >= 3,
        vz: s.lift || 0,
      }) &&
      finish &&
      bleed &&
      !o.wake
    ) {
      o.seriesTicks = series.ticks;
      o.seriesDelay = series.period;
    }
  }
}
module.exports = { draft, strike, diagrams, progress, A, B, C, D, altitude };
