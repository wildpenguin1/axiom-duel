'use strict';
// One source for Turing's attack geometry, timing and decision horizon.
const { moveSpeed, moveScale, dodgeMotion } = require('../../core/rules.js');
// Duration, active frames (s), damage, reach, forward stride.
const chain = [
  [0.225, [0.09], 102, 180, 54],
  [0.265, [0.12], 112, 217, 22],
  [0.457, [0.078, 0.16, 0.24, 0.336], 53, 187, 58],
  [0.365, [0.163], 147, 202, 39],
  [0.463, [0.227], 218, 246, 18],
];
const depth = 43,
  restart = 0.25;
const tape = { reach: 655, depth: 86, active: 0.158, length: 0.51, cooldown: 9 };
const test = { reach: 325, depth: 58, active: 0.165, length: 0.5, cost: 4 };
function inspect(g, f, x, y) {
  const n = g.basicStep(f, chain.length);
  const [length, times, damage, reach, step] = chain[n - 1];
  const first = times[0],
    last = times[times.length - 1];
  const stride = Math.min(step, Math.max(0, x - 94));
  const initial = n === 3 ? (stride * first) / last : stride;
  const speed = moveScale(f, 1, 0);
  const a = f.a;
  const recovery = a ? Math.max(0, a.len - a.t) : 0;
  return {
    n,
    first,
    last,
    damage,
    recovery,
    endLag: length - last,
    punch: x <= reach + initial && y <= depth,
    catch: !f.cd[1] && x <= tape.reach && y <= tape.depth,
    finish: f.mp >= test.cost && x <= test.reach && y <= test.depth,
    dodge: !f.cd[2] && (!a || (a.k === 'atk' && a.done)),
    walk: moveSpeed.x * speed,
    sidestep: moveSpeed.y * speed,
  };
}
module.exports = { chain, depth, restart, tape, test, inspect, dodgeMotion };
