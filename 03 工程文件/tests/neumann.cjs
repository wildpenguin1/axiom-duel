'use strict';
const assert = require('node:assert/strict');
const { Battle, Armor, characters, maxHp, field } = require('../src/battle.js');
const { encode, inside, center } = require('../src/characters/neumann/program.js');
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
for (const [dx, dy, k] of [
  [0, 0, 1],
  [1, 0, 1],
  [-1, 0, 1],
  [0, -1, 0],
  [0, 1, 2],
  [1, -1, 3],
  [-1, -1, 3],
  [-1, 1, 4],
  [1, 1, 4],
]) {
  assert.equal(encode(dx, dy), k);
  for (const d of [-1, 1]) {
    const { f, o, cast, run } = match();
    f.dx = dx;
    f.dy = dy;
    cast('one');
    f.dx = f.dy = 0;
    f.x += 80;
    f.d = d;
    f.y = 550;
    cast('two');
    assert(!f.a);
    assert.equal(f.mp, 1);
    const p = f.programs[0];
    assert.deepEqual([p.k, p.x, p.y, p.d], [k, f.x, 550, d]);
    o.x = p.x + d * 320;
    o.y = center(p, k, o.x);
    f.dx = -d;
    run(95 / 120);
    assert.equal(o.hp, maxHp);
    assert(!p.fired);
    assert.notEqual(f.x, p.x);
    run(1 / 120);
    assert(p.fired && o.hp < maxHp);
    assert.equal(f.mp, 1);
    if (k >= 3) {
      const x = p.x - d * 320;
      assert(inside(p, k, { x, y: center(p, k, x) }));
      assert(!inside(p, k, { x, y: center(p, k, x) - 40 }));
    }
  }
}
for (let y = field.top; y <= field.bottom; y++)
  assert.equal([0, 1, 2].filter((k) => inside({}, k, { y })).length, 1);
{
  const { g, f, cast, run } = match(730);
  assert(!g.start(f, 'two'));
  for (const dy of [-1, 1, 0]) {
    f.dy = dy;
    cast('one');
  }
  assert.deepEqual(f.memory, [0, 2, 1]);
  assert(!g.start(f, 'one'));
  cast('two');
  run(2.9);
  assert.equal(f.mp, 1);
  cast('two');
  assert.equal(f.mp, 2);
  assert.equal(f.programs[0].k, 2);
  assert(Math.abs(f.cd[1] - 6.1) < 0.001);
  assert(!g.start(f, 'two'));
  assert(!g.start(f, 'one'));
  run(1.2);
  cast('one');
  run(5);
  cast('two');
  assert.equal(f.mp, 3);
}
{
  const { g, f, o, run, cast } = match(360);
  cast('one');
  cast('one');
  cast('atk');
  const a = f.a;
  cast('two');
  assert.equal(f.a, a);
  assert(g.hurt(o, f, 80, { pin: true }));
  assert(!g.start(f, 'two'));
  run(1.2);
  assert(o.hp < maxHp);
  run(2.2);
  assert(!g.start(f, 'two'));
  run(2);
  cast('two');
  assert.equal(f.period, 5);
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
  'Neumann: queue, both facings, five routes, interruption, recast, third-hit steering, all ultimate pairings and KO passed.',
);
