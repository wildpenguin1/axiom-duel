'use strict';
const assert = require('node:assert/strict');
const { Battle, Armor, characters, maxHp } = require('../src/battle.js');
const { spawn, line, select } = require('../src/characters/tesla/phase.js');
function match(gap = 230, other = 'newton') {
  const g = new Battle(true, undefined, ['tesla', other]),
    [f, o] = g.f;
  Object.assign(f, { x: 655, y: 539, mp: 0 });
  Object.assign(o, { x: f.x + gap, y: 539 });
  const run = (t) => {
    for (let i = 0; i < Math.round(t * 120) && !g.end; i++) g.tick(1 / 120);
  };
  const cast = (k) => assert(g.start(f, k), [k, f.a?.k, f.a?.t]);
  return { g, f, o, run, cast };
}
{
  const { f, o, run, cast } = match(830);
  cast('one');
  assert.equal(f.a.armor, Armor.SUPER);
  run(0.38);
  assert.equal(f.x, 1100);
  assert(!f.phases.length);
  cast('one');
  run(0.42);
  assert.equal(f.x, 655);
  assert(!f.phases.length && !f.mp);
}
{
  const { f, o, g, run, cast } = match();
  cast('one');
  run(0.39);
  const [a, b] = f.phases;
  assert(a && b && !a.hit && !b.hit);
  assert.equal(f.mp, 1);
  cast('one');
  run(0.33);
  assert.equal(f.phases.length, 2);
  assert(!f.phases.includes(b));
  assert.equal(f.mp, 1);
  assert.equal(f.x, 655);
  run(1.9);
  assert.equal(f.mp, 1);
  assert(!f.phases.length);
}
{
  const { f, o, g, run, cast } = match(310);
  cast('one');
  run(0.38);
  const originals = f.phases.slice();
  o.y = 640;
  cast('one');
  run(0.38);
  assert.deepEqual(f.phases, originals);
  run(2);
  assert(!f.phases.length);
}
{
  const { f, o, g, run, cast } = match(362);
  cast('two');
  assert.equal(f.a.armor, Armor.SUPER);
  f.dx = 1;
  f.dy = -0.5;
  run(0.2);
  f.dy = 1;
  run(0.1);
  f.dx = f.dy = 0;
  assert.equal(f.x, 655);
  assert.equal(o.hp, maxHp);
  cast('two');
  run(0.025);
  assert(f.x > 980);
  assert.equal(f.mp, 1);
  assert(f.phases.every((e) => e.route.length >= 30));
  const [second, third] = f.phases;
  run(0.46);
  assert(second.s > 0 && !third.s);
  assert(f.phases[0].y < 539);
  run(0.63);
  assert.equal(o.combo, 3);
  assert.equal(f.mp, 1);
  const hp = o.hp;
  run(2);
  assert.equal(o.hp, hp);
  assert(!f.phases.length);
}
{
  const { f, o, g, run, cast } = match(600);
  cast('two');
  run(2.65);
  assert(!f.a && !f.phases.length);
  assert.equal(f.mp, 0);
  assert.equal(o.hp, maxHp);
}
{
  const { f, o, g, run } = match(110);
  f.auto = true;
  const attacks = [];
  for (let i = 0; i < 350; i++) {
    run(1 / 120);
    if (f.a?.hit && attacks.at(-1) !== f.a) {
      attacks.push(f.a);
      if (attacks.length < 5) assert.equal(f.phases.length, 0);
      if (attacks.length === 5) assert.equal(f.phases.length, 2);
      if (attacks.length === 6) break;
    }
  }
  assert.deepEqual(
    attacks.map((a) => a.n),
    [1, 2, 3, 4, 5, 1],
  );
  assert.equal(f.mp, 0);
}
for (const [opts, exchange] of [
  [{}, true],
  [{ skill: true }, true],
  [{ grab: true }, false],
  [{ periodic: true, quiet: true }, false],
]) {
  const { f, o, g, run, cast } = match(650);
  spawn(f, line({ x: 210, y: 539 }, f));
  f.auto = true;
  run(0.042);
  assert.equal(g.hurt(o, f, 275, opts), !exchange);
  if (exchange) {
    assert.equal(f.hp, maxHp);
    assert.equal(f.x, 210);
    assert.equal(f.phases.length, 1);
    run(0.025);
    assert.equal(o.hp, maxHp - 350);
    assert.equal(f.mp, 0);
    assert(f.parryCD > 2.9 && o.stun > 0);
    spawn(f, line({ x: 780, y: 539 }, f));
    assert(!select(f));
    assert(f.parryCD > 2.9);
    assert(g.hurt(o, f, 275));
    assert.equal(f.hp, maxHp - 275);
    run(3.4);
    assert.equal(f.parryCD, 0);
  } else assert.equal(f.phases.length, 2);
}
{
  const { f, o, g, run, cast } = match(610);
  spawn(f, line({ x: 214, y: f.y }, f));
  f.phases[1].x = 800;
  f.dx = 1;
  assert.equal(select(f).x, 800);
  f.dx = 0;
  assert.equal(select(f).x, 214);
  cast('atk');
  run(0.16);
  assert(g.hurt(o, f, 210));
  assert(!f.parryCD);
}
for (const role of characters) {
  const { f, o, g, cast, run } = match(206, role.id);
  f.mp = 4;
  cast('ult');
  run(0.4);
  assert.equal(o.held, 'grid');
  assert(!g.start(o, 'dodge'));
  run(5.5);
  assert.equal(f.mp, 0);
  assert.equal(o.hp, maxHp - 2800, role.id);
  assert(!o.held && !f.a);
}
for (const hp of [100, 420, 780, 1099, 2800]) {
  const { f, o, g, cast, run } = match();
  o.hp = hp;
  f.mp = 4;
  cast('ult');
  run(4.94);
  assert(!g.end);
  run(0.82);
  assert.equal(g.end?.art, 9);
  assert.equal(o.hp, 0);
}
{
  const { f, o, cast, run } = match(830);
  f.mp = 4;
  cast('ult');
  run(0.55);
  assert.equal(f.mp, 0);
  assert.equal(o.hp, maxHp);
  assert(!f.a);
}
console.log(
  'Tesla: dash, guide, echoes, hit-only replacement, expiry, five attacks, counter, cooldown and 7 ultimate matchups OK',
);
