'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Battle, Relay, maxHp } = require('../src/battle.js');
const kit = require('../src/characters/turing/kit.js');
const net = require('../src/characters/turing/brain.js');

function arena(gap = 480, opponent = 'newton', hz = 120) {
  const g = new Battle(true, undefined, ['turing', opponent]),
    [f, o] = g.f,
    b = f.brain;
  Object.assign(f, { x: 700, y: 540, mp: 0 });
  Object.assign(o, { x: 700 + gap, y: 540, mp: 3, moving: true });
  const run = (seconds) => {
    for (let i = 0; i < Math.round(seconds * hz); i++) g.tick(1 / hz);
  };
  const start = () => {
    b.mode = 2;
    b.rng = 1337;
    run(1 / hz);
    assert(b.pulse);
  };
  return { g, f, o, b, run, start };
}
test('A reserve neither sees moves nor accrues time, even when both lineups contain Turing', () => {
  const relay = new Relay(
    [
      ['newton', 'turing', 'darwin'],
      ['turing', 'einstein', 'gauss'],
    ],
    [[], []],
  );
  function round() {
    const g = new Battle(true, undefined, relay.lineup());
    relay.enter(g);
    return g;
  }
  let g = round();
  g.lab.seed(17);
  g.f[0].auto = true;
  for (let i = 0; i < 1200; i++) g.tick(1 / 120);
  const first = g.f[1].brain;
  assert.equal(relay.learners[0], null);
  assert(first.iq > 0);
  const iq = first.iq;
  g.win(g.f[1]);
  relay.advance(relay.settle(g));
  g = round();
  const late = g.f[0].brain;
  assert.equal(late.clock, 0);
  assert.equal(late.iq, 0);
  assert.equal(late.updated, 0);
  assert.deepEqual(late.book, {});
  assert.equal(first.iq, iq);
  assert.notEqual(first.rng, late.rng);
  assert.notEqual(first.w, late.w);
  g.win(g.f[0]);
  relay.advance(relay.settle(g));
  g = round();
  const frozen = net.checksum(first);
  assert.equal(g.lab.teams[1], null);
  g.f[0].auto = true;
  for (let i = 0; i < 400; i++) g.tick(1 / 120);
  assert.equal(net.checksum(first), frozen);
});
test('Mirror actors learn at different rates. A multi-hit string is not eight decisions', () => {
  const { g, f, o, b, run } = arena(150, 'turing');
  f.auto = true;
  run(10);
  assert(b.iq > o.brain.iq);
  assert(b.iq <= 19 && o.brain.iq <= 19);
  assert.notEqual(b.style, o.brain.style);
  const idle = arena();
  idle.run(70);
  assert.equal(idle.b.iq, 0);
  idle.g.input(idle.f, 'two');
  idle.run(0.4);
  assert(idle.b.iq <= 2);
});
test('Known self reach includes step, startup, depth, cooldown and recovery. Enemy book starts empty', () => {
  const { g, f, b } = arena();
  assert.deepEqual(b.book, {});
  const at = (x, y) => kit.inspect(g, f, x, y);
  assert(at(234, 43).punch && !at(235, 43).punch && !at(230, 44).punch);
  assert(at(655, 86).catch && !at(656, 86).catch && !at(440, 87).catch);
  assert.equal(at(0, 0).walk, 490);
  assert.equal(at(0, 0).sidestep, 280);
  f.mp = 4;
  assert(at(325, 58).finish && !at(326, 58).finish);
  g.start(f, 'two');
  assert(!at(440, 30).catch && !at(0, 0).dodge);
  assert.equal(at(0, 0).recovery, 0.51);
  assert.equal(f.cd[1], 9);
  assert(!b.book['e:newton/atk']);
});
test('A single input owner controls direction, skill, repeats and swipe until release', () => {
  for (const hz of [60, 120]) {
    const { g, f, o, b, run, start } = arena(730, 'newton', hz);
    f.dx = -1;
    f.dy = 1;
    f.mp = 4;
    const x = f.x;
    start();
    assert.equal(b.pulse.index, 3);
    for (const key of ['one', 'atk', 'two', 'ult', 'dodge']) g.input(f, key);
    assert(!g.start(f, 'ult'));
    assert(!f.queue);
    assert.equal(b.mode, 2);
    run(0.1);
    assert(f.x > x && f.y === 540 && f.d === 1);
    assert.equal(f.mp, 4);
    run(0.18);
    assert.equal(f.a.k, 'readTape');
    assert.equal(f.a.d, 1);
    assert(o.hp === maxHp);
    run(1.68);
    assert(b.pulse && b.clock - b.pulse.since < 2000);
    g.input(f, 'one');
    assert(b.pulse);
    run(0.08);
    assert(b.pulse);
    g.input(f, 'one');
    assert(!b.pulse);
    assert.equal(b.mode, 2);
    assert(!f.queue);
    run(0.47);
    assert(!f.a && !b.pulse);
  }
});
test('Only AI sees the sampled input. Human steering cannot redirect the dodge', () => {
  const { g, f, o, b, run } = arena(145);
  b.iq = 100;
  b.mode = 1;
  g.input(o, 'atk');
  run(0.03);
  assert.equal(b.read.key, 'atk');
  assert(!f.readLabel && !f.logs.some((l) => l.text.includes('读取')));
  assert.equal(f.a.k, 'dodge');
  const dir = f.a.x;
  g.steerDodge(f, -dir, 1);
  assert.equal(f.a.x, dir);
  assert.equal(f.a.y, 0);
  run(0.42);
  assert(!b.pulse);
  run(1.4);
  assert(['perfect', 'evaded'].includes(b.lastVerdict));
  assert(b.style[2] > 0);
});
test('A missed opener cannot earn a bean from a later player hit', () => {
  const { g, f, o, b, run, start } = arena();
  start();
  o.y = 650;
  run(0.57);
  assert(!b.pulse);
  o.y = 540;
  o.x = f.x + 112;
  g.input(f, 'atk');
  run(1);
  assert(o.hp < maxHp);
  assert.equal(b.lastVerdict, 'whiff');
  assert(b.style[1] < 0);
  assert.equal(f.mp, 0);
});
test('A hit on armor is not a confirmed starter. Losing priority releases control immediately', () => {
  for (const stuffed of [false, true]) {
    const { g, f, o, b, run, start } = arena(154);
    o.practiceArmor = '硬体';
    start();
    if (stuffed) {
      g.hurt(o, f, 90, { stun: 0.3 });
      assert(!b.pulse);
      f.mp = 1;
      g.input(f, 'dodge');
      assert.equal(f.a.k, 'escape');
    }
    run(1.8);
    assert.equal(b.lastVerdict, stuffed ? 'stuffed' : 'armorOnly');
    assert.equal(f.mp, 0);
    assert(b.style[0] < 0);
  }
});
test('A long confirmed string earns only one bonus after recovery', () => {
  const { b, f, o, run, start } = arena();
  start();
  run(1.6);
  assert.equal(f.mp, 1);
  assert(b.pulse && b.reward && o.combo > 2);
  run(1.75);
  assert.equal(b.lastVerdict, 'confirmed');
  assert.equal(f.mp, 2);
  assert.equal(b.trials, 1);
  assert(b.style[1] > 0);
});
test('Substitution reopens the exchange: chase, neutral reset, miss and counter get different grades', () => {
  for (const outcome of ['recaught', 'counteredAfterEscape', 'forcedEscape', 'missedPursuit']) {
    const { g, f, o, b, run, start } = arena(outcome === 'forcedEscape' ? 480 : 154);
    start();
    run(outcome === 'forcedEscape' ? 0.19 : 0.12);
    assert(o.stun || o.held);
    assert(g.start(o, 'dodge'));
    assert.equal(b.reward.escape, 'theirs');
    run(0.93);
    assert(b.reward);
    if (outcome === 'counteredAfterEscape') g.hurt(o, f, 180, { stun: 0.5 });
    if (outcome === 'missedPursuit') {
      run(0.48);
      assert(b.reward.reply);
      o.y = 650;
    }
    run(2.5);
    assert.equal(b.lastVerdict, outcome);
    if (outcome === 'recaught') assert(b.style[0] > 0 && f.mp === 1);
    else if (outcome === 'forcedEscape') assert.equal(b.style[1], 0);
    else assert(b.style[0] < 0 && f.mp === 0);
  }
});
test('An enemy catching Turing after his substitution penalizes the chosen response', () => {
  const { g, f, o, b, run } = arena(175);
  f.mp = 1;
  f.stun = 0.3;
  assert(g.start(f, 'dodge'));
  run(1.01);
  b.mode = 2;
  o.moving = true;
  f.nextThink = 0;
  run(0.02);
  assert.equal(b.reward.escape, 'ours');
  g.hurt(o, f, 180, { stun: 0.3 });
  run(1.8);
  assert.equal(b.lastVerdict, 'caughtAfterEscape');
  assert(b.style.some((x) => x < 0));
});

test('Emergence waits out the sampled dodge before committing to the new line', () => {
  const { g, f, o, b, run } = arena(142);
  b.mode = 2;
  b.iq = 100;
  b.rng = 1337;
  o.dx = 1;
  g.input(o, 'dodge');
  run(0.18);
  assert.equal(b.read?.key, 'dodge');
  assert(!b.pulse && !f.a);
  o.dx = 0;
  run(0.18);
  assert.equal(f.a?.k, 'readTape');
  assert.equal(b.trials, 1);
  assert(!f.logs.some((l) => l.text.includes('读取')));
});
test('A feint without an incoming move is not a free defensive reward', () => {
  const { g, f, o, b, run } = arena(110);
  b.iq = 100;
  b.mode = 1;
  o.mp = 0;
  g.input(o, 'ult');
  run(1.7);
  assert.equal(b.lastVerdict, 'noThreat');
  assert.equal(b.style[2], 0);
  assert.equal(f.mp, 0);
});
test('A fresh round starts broadcasting the current stage without replaying lower milestones', () => {
  const { b, f, run } = arena();
  run(1 / 120);
  assert.equal(f.logs[0].text, '你好，世界');
  assert(f.logs[0].at != null && f.logs[0].span <= 1400);
  b.iq = 76;
  run(1 / 120);
  assert.deepEqual(
    f.logs.map((m) => m.text),
    ['我在学习'],
  );
});
