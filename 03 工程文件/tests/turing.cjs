'use strict';
const assert = require('node:assert/strict');
const { Battle, Relay, characters, maxHp, field } = require('../src/battle.js');
const net = require('../src/characters/turing/brain.js');
function match(gap = 162, role = 'newton', x = 840) {
  const g = new Battle(true, undefined, ['turing', role]);
  const [f, o] = g.f;
  Object.assign(f, { x, y: 540, mp: 0, d: gap < 0 ? -1 : 1 });
  Object.assign(o, { x: x + gap, y: 540, d: -f.d });
  const run = (t) => {
    for (let i = 0; i < Math.round(t * 120); i++) g.tick(1 / 120);
  };
  return { g, f, o, b: f.brain, run };
}
for (const d of [1, -1]) {
  const { g, f, o, run } = match(205 * d);
  f.dx = d;
  f.dy = 1;
  f.auto = true;
  for (let i = 0; i < 340; i++) {
    run(1 / 120);
    assert.equal(f.y, 540);
    if (o.combo === 8) break;
  }
  assert.equal(o.combo, 8);
  assert((f.x - 840) * d >= 50);
}
for (const [gap, x, choice] of [
  [149, 840, 1],
  [240, 840, 2],
  [-240, 840, 2],
  [550, 840, 0],
  [355, 100, 3],
  [-380, 1660, 3],
  [250, 1460, 0],
]) {
  const { g, f, o, run } = match(gap, 'newton', x);
  o.y = 613;
  assert(g.start(f, 'two'));
  run(0.28);
  assert.equal(f.a.choice, choice);
  f.dy = 1;
  run(0.21);
  assert.equal(f.y, o.y);
  assert.equal(o.combo, 2);
  assert.equal(f.mp, 1);
  assert.equal(Math.sign(o.x - f.x), f.d);
  assert(f.cd[1] > 8);
  f.dy = 0;
  run(0.28);
  assert(g.start(f, 'atk'));
  run(0.18);
  assert.equal(o.combo, 3);
}
{
  const { g, f, o, run } = match(570);
  g.start(f, 'two');
  run(0.25);
  o.mp = 1;
  assert(g.start(o, 'dodge'));
  run(0.75);
  assert.equal(o.held, false);
  assert.equal(o.combo, 1);
}
for (const hp of [100, 2300, maxHp])
  for (const { id } of characters) {
    const { g, f, o, run } = match(172, id);
    f.mp = 4;
    o.hp = hp;
    g.start(f, 'ult');
    run(0.4);
    assert.equal(o.held, 'imitation');
    assert(!g.start(o, 'dodge'));
    run(7);
    assert.equal(o.held, false);
    assert.equal(o.hp, Math.max(0, hp - 2600));
    if (hp < 2600) assert.equal(g.end.art, 11);
  }
for (const mp of [1, 2, 3, 4]) {
  const { f, b, run } = match();
  f.mp = mp;
  f.character.holdUlt(f, true);
  run(1.9);
  assert(!b.skin);
  run(0.11);
  assert.equal(b.skin, mp === 2);
  assert.equal(f.mp, mp);
}
{
  const { f, b, run } = match();
  f.mp = 2;
  f.character.holdUlt(f, true);
  run(1.8);
  f.mp = 3;
  run(0.1);
  f.mp = 2;
  run(0.4);
  assert(!b.skin);
}
for (const fail of [true, false]) {
  const { g, f, o, b, run } = match();
  assert.equal(b.iq, 0);
  assert.deepEqual(b.book, {});
  g.act(o, 'bolt', 0.1);
  const r = b.book['e:newton/bolt'];
  assert.equal(r.interval, 0);
  assert.equal(r.hits, 0);
  g.hurt(o, f, 35, { stun: 0.1 });
  o.a = null;
  run(2);
  g.input(f, 'one');
  assert.equal(b.mode, 1);
  f.nextThink = 2000;
  g.act(o, 'bolt', 0.3);
  run(0.11);
  o.a = null;
  assert.equal(r.interval, 2000);
  assert.equal(net.remaining(b, r), 1892);
  assert(b.reward);
  const i = b.reward.index;
  run(0.65);
  g.hurt(o, f, 35, fail ? { stun: 0.06 } : { quiet: true });
  run(0.99);
  assert.equal(f.mp, fail ? 0 : 1);
  assert(fail ? b.style[i] < 0 : b.style[i] > 0);
  g.input(f, 'one');
  g.input(f, 'one');
  assert.equal(b.mode, 0);
}
{
  const { g, f, o, b, run } = match();
  g.input(f, 'one');
  g.input(o, 'atk');
  run(0.1);
  assert.equal(b.scan, 0);
  run(1);
  net.limits.forEach((n, i) => net.gain(b, i, n));
  g.input(o, 'atk');
  run(0.02);
  assert.equal(b.iq, 100);
  assert(b.scan > 12000);
  const end = b.scan;
  run(4);
  g.input(o, 'atk');
  run(0.1);
  assert.equal(end, b.scan);
}
{
  const r = new Relay(
    [
      ['newton', 'turing', 'tesla'],
      ['gauss', 'darwin', 'einstein'],
    ],
    [
      [true, true, true],
      [true, true, true],
    ],
  );
  const round = () => {
    const g = new Battle(false, undefined, r.lineup());
    g.bot = false;
    r.enter(g);
    return g;
  };
  let g = round();
  g.start(g.f[0], 'atk');
  g.tick(0.1);
  const b = r.learners[0];
  assert(b.iq > 0);
  g.win(g.f[1]);
  r.advance(r.settle(g));
  g = round();
  assert.equal(g.f[0].brain, b);
  g.win(g.f[0]);
  r.advance(r.settle(g));
  g = round();
  assert.equal(g.f[0].brain, b);
  assert.equal(match().b.iq, 0);
}
{
  const pair = [match(155, 'turing'), match(155, 'turing')];
  for (let i = 0; i < 7200; i++) {
    for (const { g, run } of pair) {
      for (const f of g.f) {
        if (i < 2) g.input(f, 'one');
        if (i % (f.id ? 107 : 71) === 0) g.input(f, 'atk');
        if (i % (f.id ? 524 : 419) === 0) g.input(f, 'two');
        f.dx = Math.sign(g.f[1 - f.id].x - f.x);
        f.dy = Math.sign(g.f[1 - f.id].y - f.y);
      }
      run(1 / 120);
    }
    if (i % 60 === 0) assert.deepEqual(pair[0].g.lab.signature(), pair[1].g.lab.signature());
  }
  assert(pair[0].b.updated > 0);
}
console.log(
  'Turing: mirrored strings, four automatic routes, escape, nine opponents, input, delayed reinforcement, observation, relay, deterministic pairs passed.',
);

for (const key of ['atk', 'two', 'ult']) {
  const team = [match(), match()];
  for (const [i, { f, g }] of team.entries()) {
    f.brain.skin = !!i;
    f.mp = 4;
    f.auto = key === 'atk';
    g.start(f, key);
  }
  for (let n = 0; n < 850; n++) {
    const state = team.map(({ g, run }) => {
      run(1 / 120);
      return g.f.map((f) => [
        f.x,
        f.y,
        f.z,
        f.hp,
        f.mp,
        ...f.cd,
        f.combo,
        f.a?.k,
        f.a?.t,
        f.stun,
        f.held,
        f.down,
        f.brain?.iq,
      ]);
    });
    assert.deepEqual(...state);
  }
}
console.log('Costume parity: 2550 identical combat steps');
