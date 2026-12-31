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
  assert.deepEqual(r.learners, [null, null]);
  assert.deepEqual(g.lab.teams, [null, null]);
  g.win(g.f[1]);
  r.advance(r.settle(g));
  g = round();
  const b = g.f[0].brain;
  assert.equal(b.iq, 0);
  assert.equal(b.clock, 0);
  assert.deepEqual(b.book, {});
  assert.equal(b.updated, 0);
  g.start(g.f[0], 'atk');
  for (let i = 0; i < 120; i++) g.tick(1 / 120);
  assert(b.book['p:turing/atk']);
  const before = b.iq;
  const seen = b.book['p:turing/atk'].seen;
  g.win(g.f[0]);
  r.advance(r.settle(g));
  g = round();
  assert.equal(g.f[0].brain, b);
  assert.equal(b.iq, before);
  assert.equal(b.book['p:turing/atk'].seen, seen);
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

// Learn Newton's jab from an actual hit. Face away to reproduce a lethal whiff punish.
function punish(side, mode, held, delay, hz) {
  const g = new Battle(true, undefined, side ? ['newton', 'turing'] : ['turing', 'newton']);
  const f = g.f[side],
    o = g.f[1 - side],
    b = f.brain;
  const run = (steps) => {
    for (let i = 0; i < steps; i++) g.tick(1 / hz);
  };
  function resetLine() {
    f.x = side ? 900 : 780;
    o.x = side ? 780 : 900;
    f.y = o.y = 540;
    f.d = side ? -1 : 1;
    o.d = -f.d;
  }
  resetLine();
  g.input(o, 'atk');
  run(Math.round(1.475 * hz));
  assert.equal(b.book['e:newton/atk'].hits, 1);
  resetLine();
  f.hp = 80;
  f.mp = 0;
  for (let i = 0; i < mode; i++) g.input(f, 'one');
  f.d *= -1;
  f.auto = held;
  g.input(f, 'atk');
  run(delay);
  assert(f.a.done && !f.a.hit);
  assert(!g.start(f, 'dodge')); // no general-purpose recovery cancel
  g.input(o, 'atk');
  run(Math.ceil(0.4 * hz));
  return { g, f, b, run };
}
for (const hz of [60, 120])
  for (const side of [0, 1])
    for (const held of [false, true]) {
      for (const delay of [0.1, 0.125, 0.19].map((t) => Math.round(t * hz))) {
        const off = punish(side, 0, held, delay, hz);
        assert(off.g.end);
        assert.equal(off.b.trials, 0);
        for (const mode of [1, 2]) {
          const { f, b, run } = punish(side, mode, held, delay, hz);
          assert.equal(f.hp, 80);
          assert.equal(b.trials, 1);
          assert.equal(b.reward.index, 2);
          assert.equal(f.auto, held);
          run(2 * hz);
          assert(b.style[2] > 0);
          if (held) assert(b.book['p:turing/atk'].seen > 1);
        }
      }
    }
function emerged(gap = 120) {
  const m = match(gap);
  net.limits.forEach((n, i) => net.gain(m.b, i, n));
  m.g.input(m.f, 'one');
  return m;
}
for (const source of ['input', 'botAction']) {
  for (const key of ['atk', 'one', 'two', 'ult']) {
    const { g, f, o, b, run } = emerged();
    o.mp = 4;
    g[source](o, key);
    run(1 / 120);
    assert.equal(b.read?.key, key, source + ' ' + key);
    assert.equal(f.a?.k, 'dodge');
    const scan = b.scan;
    assert.equal(scan - b.clock, 12000);
    run(5);
    g[source](o, 'atk');
    run(0.02);
    assert.equal(b.scan, scan);
    run(7.1);
    g[source](o, 'atk');
    run(0.02);
    assert(b.scan > scan);
  }
}
{
  const { g, f, o, b, run } = emerged();
  assert(!g.botAction(o, 'ult'));
  run(0.02);
  assert.equal(b.scan, 0);
  g.input(o, 'dodge');
  run(0.1);
  assert.equal(b.read.key, 'dodge');
  assert.equal(b.trials, 0);
}
{
  const { g, f, o, b, run } = match(120);
  g.input(f, 'one');
  assert(g.botAction(o, 'atk'));
  run(0.03);
  assert.equal(b.scan, 0);
  assert(!b.read);
}
{
  const { g, f, o, b, run } = emerged(500);
  assert(g.botAction(o, 'atk'));
  run(0.08);
  assert.equal(b.read.key, 'atk');
  assert.equal(b.trials, 0);
}
{
  const { g, f, o, b, run } = emerged();
  f.d = -1;
  f.seq = 2;
  f.chain = 0.5;
  f.attackGap = 0;
  g.input(f, 'atk');
  run(0.25);
  assert.equal(f.a.n, 3);
  assert.equal(f.a.hits, 3);
  assert(!f.a.done);
  const third = f.a;
  g.input(o, 'atk');
  run(0.05);
  assert.equal(b.trials, 0);
  assert.equal(f.a, third);
  run(0.06);
  assert.equal(third.hits, 4);
  assert.equal(f.a.k, 'dodge');
}
for (const queued of ['two', 'ult', 'atk']) {
  const { g, f, o, b, run } = emerged();
  f.mp = 4;
  f.d = -1;
  g.input(f, 'atk');
  run(0.12);
  g.input(f, queued);
  g.input(o, 'atk');
  run(0.02);
  if (queued === 'atk') {
    assert.equal(f.a.k, 'dodge');
    assert(!f.queue);
  } else {
    assert.equal(b.trials, 0);
    assert.equal(f.q, queued);
    assert(f.queue);
  }
}
{
  const { g, f, o, b, run } = emerged();
  f.cd[2] = 3;
  f.auto = true;
  f.d = -1;
  g.input(f, 'atk');
  run(0.19);
  g.input(o, 'atk');
  run(0.02);
  assert.equal(f.a.k, 'atk');
  assert(!b.trials);
  run(0.04);
  assert.equal(b.trials, 1);
  assert(b.pulse.index >= 4);
  assert(!f.a);
}
{
  const { g, f, o, b, run } = emerged();
  g.input(f, 'two');
  run(0.04);
  g.input(o, 'atk');
  run(0.03);
  assert(!b.trials);
  assert.equal(f.a.k, 'readTape');
}
console.log(
  'Turing: lethal whiff recovery, repeat, buffered inputs, multi-hit commitment and CPU reads passed.',
);

// Same sequence of decisions on both peers, including skipped opportunities.
for (const [mode, follow, expected] of [
  [1, false, [28, 16.5, 1]],
  [2, false, [40, 25, 3]],
  [0, true, [32, 20, 2]],
]) {
  const b = net.create();
  b.mode = mode;
  for (const [index, iq] of [0, 50, 100].entries()) {
    b.iq = iq;
    let mistakes = 0;
    for (let i = 0; i < 20000; i++) if (net.select(b, [1, 2, 3], follow) !== 1) mistakes++;
    assert(Math.abs(mistakes / 200 - expected[index]) < 1.1);
  }
}
{
  const { g, f, o, b, run } = emerged();
  b.rng = 1972; // first draw is in the bottom one percent
  f.d = -1;
  f.auto = true;
  g.input(f, 'atk');
  run(0.11);
  g.input(o, 'atk');
  run(0.025);
  assert(b.hesitateUntil > b.clock);
  const state = b.rng;
  run(0.15);
  assert.equal(b.rng, state);
  assert.equal(b.trials, 0);
  assert.equal(f.mp, 0);
  assert(f.hp < maxHp);
}
{
  const pair = [match(), match()];
  for (const { g, b } of pair) {
    g.lab.seed(121234);
    b.mode = 2;
    for (let i = 0; i < 100; i++) net.select(b, [0, 1, 2]);
  }
  assert.equal(net.checksum(pair[0].b), net.checksum(pair[1].b));
  net.select(pair[1].b, [1, 2]);
  assert.notEqual(net.checksum(pair[0].b), net.checksum(pair[1].b));
}
{
  const { g, f, o, b, run } = emerged();
  g.refillOpponent = true;
  const grab = (x, d) => {
    Object.assign(f, { x, y: 540, d: 1 });
    f.cd[1] = 0;
    Object.assign(o, {
      x: x + d,
      y: 580,
      hp: maxHp,
      stun: 0,
      down: 0,
      wake: 0,
      vx: 0,
      vz: 0,
      z: 0,
      juggled: false,
      damage: 0,
      combo: 0,
      grace: 0,
      forced: false,
      bounce: 0,
      hang: 0,
    });
    assert(g.start(f, 'two'));
    run(0.24);
    const route = f.a.choice;
    run(0.6);
    assert.equal(o.combo, 2);
    assert.equal(f.y, o.y);
    assert(!o.held);
    return route;
  };
  for (let i = 0; i < 20; i++) grab(800, 545);
  const medium = Array.from({ length: 60 }, () => grab(800, 235));
  assert(new Set(medium).size > 1);
  assert(medium.filter((i) => i === 2).length > 30);
  for (let i = 0; i < 40; i++) {
    const k = grab(1460, 250);
    assert(k === 0 || k === 1);
  }
}
console.log('Training-linked selection, hesitation, deterministic choices and route diversity passed.');
