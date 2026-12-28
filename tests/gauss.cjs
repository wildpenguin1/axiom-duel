'use strict';
const assert = require('node:assert/strict');
const { Battle, Relay, maxHp, moveScale, Armor } = require('../src/battle.js');
const { covered } = require('../src/characters/gauss/survey.js');
const { sum } = require('../src/characters/gauss/config.js');
function setup(n = 0, id = 'newton') {
  const g = new Battle(true, undefined, ['gauss', id]);
  const [f, o] = g.f;
  f.count = n;
  o.x = 630;
  return { g, f, o };
}
function step(g, t) {
  for (let i = 0; i < Math.round(t * 120); i++) g.tick(1 / 120);
}
{
  const { g, f, o } = setup();
  assert.equal(f.mp, 0);
  assert(!g.start(f, 'ult'));
  g.hurt(o, f, 200);
  assert(g.start(f, 'dodge'));
  assert.equal(f.mp, 0);
  assert.equal(f.cd[2], 15);
  step(g, 16);
  assert(g.start(f, 'dodge'));
  assert.equal(f.cd[2], 10);
  assert(g.perfect(f));
  assert.equal(f.mp, 0);
}
for (const n of [1, 2, 3, 25, 48, 75, 99, 100]) {
  const { g, f, o } = setup(n);
  o.damage = 4500;
  o.grace = 1;
  assert(g.start(f, 'ult'));
  assert.equal(f.sumCD, n === 100 ? 10 : 20);
  assert.equal(f.count, 0);
  step(g, 0.33);
  assert.equal(maxHp - o.hp, sum(f.a.landed));
  assert(o.held);
  if (n === 100) assert(!g.start(o, 'dodge'));
  step(g, 5);
  assert.equal(maxHp - o.hp, sum(n));
  assert.equal(o.combo, n);
  assert.equal(f.count, 0);
  assert(!o.held);
}
{
  const { g, f, o } = setup(87, 'gauss');
  g.start(f, 'ult');
  step(g, 0.72);
  const m = f.a.landed;
  assert(g.start(o, 'dodge'));
  step(g, 1);
  assert.equal(f.a.total, sum(m));
  assert.equal(f.a.landed, m);
  step(g, 4);
  assert.equal(maxHp - o.hp, sum(m));
}
{
  const { g, f, o } = setup(99);
  o.x = 1600;
  g.start(f, 'ult');
  step(g, 1);
  assert.equal(f.count, 49);
  for (let j = 0; j < 60; j++) g.hurt(f, o, 1, { quiet: true });
  assert.equal(f.count, 100);
  assert(f.sumCD > 18);
}
{
  const { g, f, o } = setup(100);
  o.hp = 13;
  g.start(f, 'ult');
  step(g, 0.55);
  assert(!o.hp && !g.end);
  step(g, 5);
  assert.deepEqual(g.end, { id: 0, art: 5 });
}
{
  const { g, f, o } = setup(100, 'einstein');
  o.hp = 12;
  g.start(o, 'two');
  g.start(f, 'ult');
  step(g, 5);
  assert.equal(o.hp, 12);
  assert(!o.held && !g.end);
  assert.equal(o.recalled, 1);
}
{
  const { g, f, o } = setup();
  g.start(f, 'one');
  step(g, 0.3);
  f.x = 820;
  g.start(f, 'one');
  step(g, 1);
  assert.equal(f.count, 5);
  assert.equal(f.stock, 0);
  assert.equal(maxHp - o.hp, 100);
  assert(!o.stun);
  step(g, 6.8);
  f.y = 650;
  assert(g.start(f, 'one'));
  assert.deepEqual(f.nodes[2], { x: 820, y: 650 });
  o.y = 559;
  assert(covered(f.nodes, o));
  const n = f.count;
  step(g, 1);
  assert.equal(f.count, n + 6);
  g.free = true;
  step(g, 1);
  assert.equal(f.stock, 2);
  assert(!g.start(f, 'one'));
  step(g, 6);
  assert(!f.nodes.length);
  assert(g.start(f, 'one'));
  assert(
    !covered(
      [
        { x: 10, y: 2 },
        { x: 10, y: 2 },
        { x: 10, y: 2 },
      ],
      { x: 100, y: 2 },
    ),
  );
}
for (const ride of [false, true]) {
  const { g, f, o } = setup();
  o.x = 965;
  f.hold = ride;
  g.start(f, 'two');
  step(g, 0.48);
  if (ride) {
    assert.equal(f.a.armor, Armor.SUPER);
    assert(g.start(f, 'one'));
    assert.equal(f.x, f.nodes[0].x);
  }
  step(g, 1.6);
  assert.equal(f.x, ride ? 1050 : 500);
  assert.equal(maxHp - o.hp, 800);
  assert.equal(f.count, 10);
  assert(!o.held);
}
{
  const { g, f, o } = setup(24);
  const speed = moveScale(f);
  g.hurt(f, o, 1, { quiet: true });
  assert(moveScale(f) > speed);
  f.count = 75;
  o.practiceArmor = Armor.DIAMOND;
  o.x = 900;
  f.seq = 4;
  f.chain = 1;
  g.start(f, 'atk');
  step(g, 4);
  assert.equal(f.count, 91);
  assert(!o.seriesTicks);
}
for (const winner of [0, 1]) {
  const relay = new Relay(
    [
      ['gauss', 'newton', 'hawking'],
      ['hawking', 'gauss', 'einstein'],
    ],
    [
      [1, 1, 1],
      [1, 1, 1],
    ],
  );
  const g = new Battle(true, undefined, relay.lineup());
  g.f[0].count = 63;
  g.f[1].mp = 3;
  g.win(g.f[winner], true);
  relay.advance(relay.settle(g));
  const next = new Battle(true, undefined, relay.lineup());
  relay.enter(next);
  if (winner === 0) {
    assert.equal(next.f[0].count, 88);
    assert.equal(next.f[1].count, 75);
    assert(next.f.every((x) => x.mp === 0));
  } else assert.equal(next.f[0].mp, 2);
}
// The last normal must remain reachable at the outer edge of each stance.
for (const [n, dx] of [
  [0, 90],
  [0, 192],
  [75, 478],
]) {
  const { g, f, o } = setup(n);
  o.x = f.x + dx;
  f.auto = true;
  for (let j = 0; j < 400 && o.combo < 6; j++) g.tick(1 / 120);
  assert.equal(o.combo, 6);
  assert.equal(f.count, n + 6);
}
{
  const { g, f, o } = setup(75);
  o.x = f.x + 260;
  g.start(f, 'atk');
  o.y += 110;
  step(g, 0.4);
  assert.equal(o.hp, maxHp);
}
{
  const { g, f, o } = setup(1);
  g.start(f, 'ult');
  o.x = 1300;
  step(g, 0.8);
  assert.equal(f.count, 0);
}
{
  const { g, f, o } = setup(0, 'gauss');
  g.start(f, 'two');
  step(g, 0.33);
  assert(g.start(o, 'dodge'));
  const kept = o.hp;
  step(g, 1.8);
  assert.equal(o.hp, kept);
}
const { formula } = require('../src/characters/gauss/proof.js');
assert.equal(formula(23), '(1 + 23) × 11 + 12');
assert.equal(formula(100), '(1 + 100) × 50');
console.log('Gauss mechanics OK');
