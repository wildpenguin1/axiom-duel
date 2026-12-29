'use strict';
const shots = require('../../core/projectiles.js');
const pod = shots.define('mendel.flick');
const { release } = require('./garden.js');
// frame data: total duration, release, base damage, tip distance, forward travel.
const depth = 34;
const steps = [
  [0.31, 0.10, 205, 224, 0.070],
  [0.34, 0.12, 245, 236, 0.075],
  [0.37, 0.14, 310, 248, 0.080],
  [0.51, 0.18, 430, 262, 0.090],
];
const unit = (v) => Math.min(1, Math.max(0, v));
function start(g, f) {
  const n = (f.seq = f.chain && f.seq < steps.length ? f.seq + 1 : 1);
  const [len, at, power, reach, travel] = steps[n - 1];
  f.chain = 0;
  g.act(f, 'atk', len, at, { n, power, reach, travel });
  return true;
}
// Both the renderer and the battle step sample this same leading edge.
// The outer 20 units cover the target's near shoulder, not its centre.
function stroke(a) {
  const q = unit((a.t - a.at) / a.travel);
  return { q, tip: 88 + (a.reach - 88) * (1 - (1 - q) ** 2) };
}
function advance(g, f, o, a) {
  if (a.t < a.at || a.t > a.at + a.travel + 0.035) return;
  if (!a.released) {
    a.released = true;
    g.emit('pod', f);
  }
  const { tip } = stroke(a);
  if (a.n < 3 && !a.done) {
    const p = (a.shot ??= shots.launch(f, pod));
    if (!shots.advance(g, p, f.x + tip * f.d, f.y)) {
      a.done = true;
      return;
    }
  }
  if (a.shot?.spent) return;
  const inside = (p) => {
    const x = (p.x - f.x) * f.d;
    return x >= -34 && x <= tip + 20 && Math.abs(p.y - f.y) <= depth;
  };
  g.strikeProps(f, inside, a.power, a);
  if (a.done || !inside(o)) return;
  const point = { x: o.x, y: o.y - o.z - 107, t: a.t };
  const bound = o.held === 'vine' && !!f.bind;
  // Only our own vines allow follow-ups. The tendril owns the pull and
  // elevation until release; keep normal damage, protection and hold rules.
  const reaction = bound
    ? { lock: true, pin: true, push: 0, vz: 0, stun: 0 }
    : { push: a.n === 4 ? 260 : 25, vz: a.n === 4 ? 440 : a.n === 3 ? 325 : 0, stun: 0.46 };
  const z = o.z;
  if (g.hurt(f, o, a.power, { ...reaction, projectile: a.shot, high: a.n >= 3 })) {
    if (bound && o.held === 'vine') {
      if (!o.hp || o.forced) release(f, o);
      else o.z = z;
    }
    a.done = true;
    a.contact = point;
  }
}
module.exports = { start, advance, stroke, depth };
