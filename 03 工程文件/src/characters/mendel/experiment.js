'use strict';
const { clamp, resists, protectedNow } = require('../../core/rules.js');
const { seed, bind, ground, near, release, recharge } = require('./garden.js');
const beats = [1.05, 1.85, 2.53, 2.84, 3.15, 4.18],
  end = 5;
function grid(x, traits) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i >> 2,
      col = i & 3;
    return {
      x: x + (col - 1.5) * 244 + (row % 2 ? 44 : -44),
      y: 540 + (row - 1.5) * 65,
      kind: traits ^ (row & col),
      row,
      col,
    };
  });
}
function begin(g, f) {
  if (f.mp < 4) return false;
  f.mp -= 4;
  const o = g.f[1 - f.id],
    x = clamp((f.x + o.x) / 2, 520, 1280);
  const board = grid(x, f.traits),
    all = board.concat(f.plants.map((p) => ({ x: p.x, y: p.y, kind: p.kind, extra: true })));
  f.plants = [];
  g.act(f, 'cross', end, beats[0], {
    x,
    y: 540,
    traits: f.traits,
    all,
    counts: [0, 1, 2, 3].map((k) => all.filter((p) => p.kind === k).length),
    stage: 0,
  });
  return true;
}
// Draw twice with replacement from the 16 actual cells. Reserves cannot change the odds.
function offspring(f, a) {
  const draw = () => {
    f.pollen = (Math.imul(f.pollen, 1664525) + 1013904223) >>> 0;
    const p = a.all[f.pollen >>> 28];
    return seed(p, p.kind);
  };
  const l = draw(),
    r = draw();
  if (l.x === r.x && l.y === r.y) {
    l.x -= 40;
    r.x += 40;
  }
  f.plants = [l, r];
  recharge(f);
}
function perform(g, f, o, a) {
  const i = a.stage++,
    k = [1, 3, 2, 2, 2, 0][i],
    n = a.counts[k];
  const caught = o.held === 'vine';
  const aim = i === 5 ? a.target : { x: o.x, y: o.y, z: o.z };
  a.impact = aim;
  // Each group connects on the same frame. Escape or recall breaks tracking
  // until the next group has aimed. The last volley has a fixed launch point.
  if (i === 5) {
    release(f, o);
    g.emit('harvest', f);
  }
  if (k >= 2 && !ground(o)) return;
  if (i === 5 && (!near(aim, o, 159) || Math.abs(aim.z - o.z) > 135)) return;
  const grab = k % 2 === 1;
  if (grab && resists(o, { grab: true })) return;
  const serial = o.recalled;
  const powerFor = (count) => Math.round([900 + count * 152, 245 + count * 72, 218 + count * 65, 210 + count * 70][k] * 0.92);
  if (!grab) g.strikeProps(f, (p) => near(aim, p, 185), powerFor(n));
  // A simultaneous volley can straddle the edge. Only the plants on the
  // defender's side of a damage barrier contribute to the shared hit.
  const sources = a.all.filter((p) => p.kind === k && !g.blocked(f, o, p));
  if (!sources.length) return;
  const power = powerFor(sources.length);
  if (
    !g.hurt(
      f,
      o,
      power,
      {
        ult: true,
        origin: sources[0],
        high: k < 2,
        sweep: k >= 2,
        lock: caught,
        grab,
        push: i === 5 ? 540 : 0,
        vz: i === 5 ? 680 : 0,
        stun: i === 5 ? 0.75 : 0.39,
        comboWindow: 1.6,
      },
      a,
    )
  )
    return;
  if (o.recalled !== serial || !o.hp || protectedNow(o) || g.end) return;
  if (grab) bind(f, o, a, i === 0 ? 1.04 : 2.55, i === 0);
}
function step(g, f, o, a) {
  if (a.t >= 3.52 && !a.target) a.target = { x: o.x, y: o.y, z: o.z };
  while (a.stage < beats.length && a.t >= beats[a.stage] && !g.end) perform(g, f, o, a);
  if (a.t >= end && !g.end && f.hp) {
    release(f, o);
    offspring(f, a);
    f.a = null;
    g.emit('inherit', f);
  }
}
module.exports = { grid, begin, step, beats, offspring };
