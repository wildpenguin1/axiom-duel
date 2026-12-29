'use strict';
// Front-facing drawing plane. X measures reach, Y is height relative to the target's chest.
const { outside } = require('./territory.js');
const { clamp } = require('../../core/rules.js');
const { strikes, series, normal } = require('./config.js');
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
  const melee = f.count < series.unit * 3;
  const follow = melee && f.chain && f.sketch?.hit && o.juggled && !o.forced;
  const returning = !!(follow && n === 1 && f.sketch.n === 5);
  const range = returning ? normal.returnReach : (melee ? normal.melee : normal.ranged) + (n > 1 ? 18 : 0);
  const rise = follow && n <= 2 ? clamp(o.z * 0.55, 0, 72) : 0;
  const dist = (o.x - f.x) * f.d;
  // Fix the geometry on cast. Never follow a retreating target or target a hidden projection.
  // A confirmed opener can connect with the outer rim. Let the following
  // construction start where it hit, rather than cutting the next arc short.
  const chaining = melee && n > 1 && f.chain && f.sketch?.hit;
  const center = clamp(dist, 36, chaining ? normal.melee + normal.ruler + 52 : range - 18);
  return { n, range, center, step: 0, rise, melee, returning };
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
  if (Math.abs(f.y - o.y) > (a.melee ? normal.depth : normal.rangedDepth)) return false;
  if (!a.melee && (dx < 0 || dx > a.range)) return false;
  const x = dx - a.center;
  const pts = diagrams[a.n - 1][i];
  const top = -92 - o.z + a.rise,
    bottom = 111 - o.z + a.rise;
  // The visible brass semicircle and its straight base are active on 1A.
  const body = 44;
  if (a.melee && a.n === 1) {
    const nearestX = Math.max(0, Math.abs(x) - body);
    const nearestY = Math.min(0, bottom + 4);
    if (top <= -4 && Math.hypot(nearestX, nearestY) <= normal.ruler * 1.135) return true;
  }
  for (let j = 1; j < pts.length; j++) {
    const p = pts[j - 1],
      q = pts[j];
    if (Math.max(p.y, q.y) < top || Math.min(p.y, q.y) > bottom) continue;
    if (x >= Math.min(p.x, q.x) - body && x <= Math.max(p.x, q.x) + body) return true;
  }
  return false;
}
function strike(g, f, o, a) {
  const s = strikes[a.n - 1];
  // Lock only the opponent, never their props or a hidden projection.
  const locked = outside(f, o);
  if (locked && a.step < s.hits.length) {
    f.d = Math.sign(o.x - f.x) || f.d;
    a.aim = { x: o.x, y: o.y, z: o.z };
  } else if (!locked) a.aim = null;
  while (a.step < s.hits.length && a.t >= s.hits[a.step]) {
    const i = a.step++;
    a.done = true;
    g.strikeProps(f, (p) => contact(a, i, f, p), s.power);
    if (!locked && !contact(a, i, f, o)) continue;
    const finish = a.n === 5,
      bleed = f.count >= 50;
    // Match the normal horizontal velocity decay. The next compass stroke
    // reaches the target after ~0.27 s, without snapping it into position.
    const pull = !locked && a.returning && o.juggled && !o.forced;
    const dx = (o.x - f.x) * f.d;
    const gap = clamp(dx - 65, 42, normal.returnGap);
    const push = locked ? 0 : pull ? -Math.max(0, dx - gap) * 6.6 : finish ? 340 : 12;
    if (
      g.hurt(f, o, s.power, {
        fromX: o.x - f.d,
        push,
        stun: locked ? 0 : 0.46,
        high: locked || a.n >= 3,
        quiet: locked,
        vz: locked ? 0 : s.lift || 0,
      }) &&
      finish &&
      bleed &&
      !o.wake
    ) {
      o.seriesOrigin = { x: f.x, y: f.y };
      o.seriesTicks = series.ticks;
      o.seriesDelay = series.period;
    }
  }
}
module.exports = { draft, strike, diagrams, progress, A, B, C, D, altitude };
