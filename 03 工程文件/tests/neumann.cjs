'use strict';
const assert = require('node:assert/strict');
const { Battle, Armor, characters, maxHp, field } = require('../src/battle.js');
function match(gap = 180, other = 'newton') {
  const g = new Battle(true, undefined, ['neumann', other]),
    [f, o] = g.f;
  Object.assign(f, { x: 830, y: 540, mp: 0 });
  Object.assign(o, { x: f.x + gap, y: 540 });
  const run = (t) => {
    for (let i = 0; i < Math.round(t * 120) && !g.end; i++) g.tick(1 / 120);
  };
  const cast = (k) => assert(g.start(f, k), k);
  return { g, f, o, run, cast };
}
for (const [dx, dy, turn] of [
  [0, 0, 'lift'],
  [0, -1, 'up'],
  [0, 1, 'down'],
  [-1, 0, 'back'],
  [1, 0, 'push'],
]) {
  const { f, o, run } = match(165);
  f.auto = true;
  run(0.45);
  f.dx = dx;
  f.dy = dy;
  run(0.16);
  assert.equal(f.a.turn, turn);
  f.dx = f.dy = 0;
  run(0.43);
  assert.equal(f.y, 540);
  assert.equal(o.y, 540 + dy * 100);
  assert.equal(o.x < f.x, dx < 0);
  run(0.55);
  assert.equal(o.combo, 5, turn);
}
{
  const { f, o, run } = match(600);
  f.auto = true;
  run(1.5);
  assert.equal(o.hp, maxHp);
}
for (const role of characters) {
  const { f, o, run, g, cast } = match(270, role.id);
  f.mp = 4;
  cast('ult');
  run(0.3);
  assert.equal(o.held, 'minimax', role.id);
  assert(!g.start(o, 'dodge'));
  run(5);
  assert(!o.held);
  assert.equal(o.hp, maxHp - 2600, role.id);
}
for (const hp of [70, 380, 880, 2600]) {
  const { f, o, run, g, cast } = match();
  f.mp = 4;
  o.hp = hp;
  cast('ult');
  run(4.99);
  assert(!g.end);
  run(0.2);
  assert.equal(g.end?.art, 10);
}
{
  const { f, o, run, cast } = match();
  o.practiceArmor = Armor.DIAMOND;
  f.mp = 4;
  cast('ult');
  run(0.65);
  assert(!o.held && !f.a);
  assert.equal(o.hp, maxHp);
}
console.log(
  'Neumann: third-hit steering, all ultimate pairings and KO passed.',
);
