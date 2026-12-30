'use strict';
const assert = require('node:assert/strict');
const { Battle, maxHp } = require('../src/battle.js');
function duel(stage, flora, x, y, dir = 1, hz = 120) {
  const cues = [];
  const g = new Battle(
    true,
    (k, f) => {
      if (k === 'adapt') cues.push([f.flora, f.evo]);
    },
    ['darwin', 'newton'],
  );
  const [f, o] = g.f;
  Object.assign(f, { x: 900, y: 540, d: dir, mp: 4, flora, evo: stage });
  Object.assign(o, { x: 900 + dir * x, y: 540 + y });
  const run = (time) => {
    for (let i = 0; i < Math.round(hz * time) && !g.end; i++) g.tick(1 / hz);
  };
  const cast = (k) => assert(g.start(f, k), k);
  return { f, o, run, g, cast, cues };
}
// World space reach from the planted foot, including forward motion.
const cases = [
  [1, false, 'one', 598, 84],
  [1, false, 'two', 408, 84],
  [2, false, 'one', 661, 89],
  [2, false, 'two', 447, 84],
  [2, false, 'two', 616, 108, 'charge'],
  [3, false, 'one', 705, 104],
  [3, false, 'two', 425, 86],
  [4, false, 'one', 739, 98],
  [4, false, 'two', 639, 98, 'again'],
  [5, false, 'one', 617, 68],
  [5, false, 'two', 416, 80],
  [3, true, 'one', 642, 84],
  [4, true, 'one', 398, 92],
  [5, true, 'one', 619, 88, 'again'],
  [1, false, 'ult', 701, 94],
  [1, true, 'ult', 416, 94],
];
let count = 0;
for (const [stage, flora, key, x, y, extra] of cases)
  for (const hz of [60, 120])
    for (const d of [1, -1])
      for (const side of [1, -1])
        for (const [dx, dy, hit] of [
          [0, 0, true],
          [2, 0, false],
          [0, 1, false],
        ]) {
          const { f, o, run, cast } = duel(stage, flora, x + dx, side * (y + dy), d, hz);
          if (extra === 'charge') f.hold = true;
          cast(key);
          if (extra === 'again') {
            run(0.24);
            cast(key);
          }
          run(0.85);
          assert.equal(o.hp < maxHp, hit, [stage, flora, key, extra, x + dx, y + dy, hz, d, side].join(' '));
          count++;
        }
for (const flora of [false, true]) {
  const { g, f, o, run, cast, cues } = duel(1, flora, 180, 0);
  g.prepareChoices();
  cast(flora ? 'two' : 'one');
  assert.deepEqual(cues, [[flora, 1]]);
  f.auto = true;
  run(2.9);
  assert.deepEqual(
    cues.slice(1, 6).map((e) => e[1]),
    [2, 3, 4, 5, 1],
  );
  assert(cues.every((e) => e[0] === flora));
  assert(o.combo >= 7);
}
for (const [stage, flora, key, dist, depth] of [
  [1, false, 'two', 405, 80],
  [2, false, 'two', 445, 80],
  [3, false, 'one', 700, 96],
  [3, true, 'one', 610, 71],
  [3, true, 'one', 159, 82],
  [4, true, 'one', 395, 87],
]) {
  const { f, o, run, cast } = duel(stage, flora, dist, depth);
  cast(key);
  f.auto = true;
  run(1.04);
  assert(o.combo >= 2, [stage, flora, key, dist, o.combo].join(' '));
}
{
  const { f, g, run, cast } = duel(1, false, 770, 0);
  f.seq = 2;
  f.chain = 0.4;
  cast('atk');
  run(0.01);
  g.input(f, 'two');
  run(0.33);
  assert.equal(f.a?.k, 'virus');
  assert.equal(f.evo, 2);
}
{
  const { o, f, run, cast } = duel(3, false, 85, 0);
  cast('one');
  run(0.5);
  assert(o.hp < maxHp);
  assert(f.x < o.x);
}
console.log(
  'Darwin: ' +
    count +
    ' range boundaries plus lane recovery, selection sounds, stage queue and short leap OK',
);
