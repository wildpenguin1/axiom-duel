'use strict';
const assert = require('node:assert/strict');
const { Battle, Relay, Armor, maxHp, field, protectedNow } = require('../src/battle.js');
const { moves, slot } = require('../src/characters/darwin/forms.js');
const shots = require('../src/core/projectiles.js');
function match(evo = 1, flora = false, r = 85) {
  const g = new Battle(true, undefined, ['darwin', 'newton']),
    [f, o] = g.f;
  Object.assign(f, { x: 820, y: 540, evo, flora, mp: 0 });
  Object.assign(o, { x: 820 + r, y: 540 });
  const run = (t) => {
    for (let i = 0; i < Math.round(120 * t) && !g.end; i++) g.tick(1 / 120);
  };
  const cast = (k) => assert(g.start(f, k), [evo, flora, k, f.a?.k, f.stun, f.cd]);
  return { g, f, o, run, cast };
}
{
  const g = new Battle(false, undefined, ['darwin', 'darwin']);
  const [a, b] = g.f;
  g.prepareChoices(true);
  assert(!g.start(a, 'atk'));
  assert(!g.start(a, 'ult'));
  assert(g.start(a, 'two'));
  assert(a.flora && !a.selecting && b.selecting);
  const before = b.x;
  b.dx = -1;
  g.bot = false;
  g.tick(1 / 120);
  assert(g.t > 0 && b.x < before);
  assert(g.start(a, 'atk'));
  assert(g.start(b, 'dodge'));
  assert(g.start(b, 'one'));
  assert(!b.selecting && a.flora && !b.flora);
  assert.equal(a.cd[1], 0);
  const relay = new Relay(
    [
      ['darwin', 'newton', 'gauss'],
      ['darwin', 'mendel', 'hawking'],
    ],
    [
      [true, true, true],
      [true, true, true],
    ],
  );
  relay.enter(g);
  a.evo = 4;
  g.win(a, false);
  relay.advance(relay.settle(g));
  const h = new Battle(false, undefined, relay.lineup());
  relay.enter(h);
  h.prepareChoices(true);
  assert(h.f[0].selecting && h.f[0].evo === 4);
  h.start(h.f[0], 'one');
  assert.equal(slot(h.f[0]), 3);
}
{
  const { g, f, o, run } = match();
  g.prepareChoices();
  f.mp = 4;
  g.input(f, 'atk');
  g.input(f, 'ult');
  assert(!f.auto && !f.a && !f.queue);
  assert(g.hurt(o, f, 100, { exact: true }));
  assert.equal(f.hp, maxHp - 100);
  assert(g.start(f, 'dodge'));
  assert.equal(f.mp, 3);
  run(1);
  assert(f.selecting);
  assert(g.start(f, 'two'));
  assert(f.flora && !f.selecting && !f.a && !f.cd[1]);
}
// Render the skill without an opponent in range. A skill has no basic form or punch index.
{
  const { props } = require('../src/characters/darwin/effects.js');
  const noop = () => {};
  global.c = {
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    drawImage: noop,
    ellipse: noop,
    stroke: noop,
    scale: noop,
    beginPath: noop,
    moveTo: noop,
    quadraticCurveTo: noop,
    fill: noop,
    globalAlpha: 1,
  };
  global.images = { daAspects: {}, daAdapt: {} };
  global.ring = noop;
  global.white = '#fff';
  try {
    for (const [phase, flora] of [
      [1, false],
      [1, true],
      [2, false],
    ]) {
      const { g, f, cast, run } = match(phase, flora, 490);
      global.game = g;
      cast('two');
      for (let t = 0; t < 100 && !f.tracesD.length; t++) run(1 / 120);
      assert(f.tracesD.length);
      props(f, (_, draw) => draw());
    }
  } finally {
    delete global.game;
    delete global.c;
    delete global.images;
    delete global.ring;
    delete global.white;
  }
}
for (const flora of [false, true]) {
  for (let n = 1; n <= 3; n++)
    for (let phase = 1; phase <= 5; phase++)
      for (const range of [85, 510]) {
        const { f, o, run, cast } = match(phase, flora, range);
        f.seq = n - 1;
        f.chain = 0.46;
        f.cd[0] = 4;
        cast('atk');
        assert.equal(f.a.n, n);
        assert.equal(f.a.phase, phase);
        assert.equal(f.a.form, slot(f));
        run(f.a.at - 0.01);
        assert.equal(f.evo, phase);
        run(0.083);
        assert.equal(f.evo, n === 3 ? (phase % 5) + 1 : phase);
        assert.equal(o.hp < maxHp, range === 85, [n, phase, flora]);
        assert(f.cd[0] > 3);
      }
  for (const n of [1, 2, 3])
    for (const gap of [17, 18, 29, 30, 60]) {
      const { f, run, cast, g } = match(3, flora, 490);
      f.seq = n - 1;
      f.chain = 0.46;
      cast('atk');
      run(Math.ceil(f.a.at * 120) / 120);
      assert(f.a.fired);
      run(gap / 120);
      g.input(f, 'atk');
      run(0.075);
      assert.equal(f.seq, gap >= 30 ? 1 : Math.min(3, n + 1), [n, gap, f.attackGap]);
      assert.equal(f.evo, n === 3 ? 4 : 3);
    }
  {
    const { f, o, g, cast, run } = match(4, flora);
    f.seq = 2;
    f.chain = 0.46;
    cast('atk');
    run(0.08);
    g.hurt(o, f, 200, { exact: true });
    run(0.8);
    assert.equal(f.evo, 4);
    cast('atk');
    assert.equal(f.a.n, 1);
  }
  // With no victim in range even the ranged finisher must advance exactly once.
  {
    const { f, run } = match(1, flora, 520);
    f.auto = true;
    for (const [i, phase] of [1, 1, 1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1].entries()) {
      for (let t = 0; t < 85 && !f.a?.fired; t++) run(1 / 120);
      assert(f.a?.fired);
      assert.equal(f.a.phase, phase);
      assert.equal(f.a.n, Math.min(i + 1, 3));
      assert.equal(f.evo, i < 2 ? 1 : (phase % 5) + 1);
      for (let t = 0; t < 85 && f.a?.fired; t++) run(1 / 120);
    }
    f.auto = false;
    run(0.7);
    const before = f.evo;
    assert.equal(f.seq, 3);
    f.auto = true;
    run(0.19);
    assert.equal(f.seq, 1);
    assert.equal(f.evo, before);
  }
  // Edge of the opener must still connect on the next two strikes.
  for (let phase = 1; phase <= 5; phase++) {
    const { f, o, run } = match(phase, flora, 153);
    f.auto = true;
    run(0.93);
    assert.equal(o.combo, 3, [phase, flora, o.combo]);
  }
  for (let stage = 1; stage <= 5; stage++)
    for (const key of ['one', 'two']) {
      const { g, f, o, cast, run } = match(stage, flora),
        i = key === 'one' ? 0 : 1;
      cast(key);
      const k = moves[slot(f)][i];
      if (k !== 'kelp') {
        assert.equal(f.a.k, k);
        assert(f.a.armor);
      }
      run(3.7);
      assert(!f.a && !f.air && !o.held, [k, f.a?.k]);
      f.evo = 1;
      assert(!g.start(f, key), k + ' reset cooldown');
    }
  const { g, f, o, run, cast } = match(1, flora);
  f.auto = true;
  for (let i = 0; i < 1320 && !o.down; i++) run(1 / 120);
  assert.equal(o.combo, 12);
  assert(o.down);
  for (const range of [82, 355]) {
    const { g, f, o, run, cast } = match(5, flora, range);
    f.seq = 2;
    f.chain = 0.4;
    f.auto = true;
    run(0.82);
    assert(o.combo >= 2, [flora, range, o.combo]);
    assert(Math.abs(f.x - o.x) < 147);
  }
  for (const hp of [350, 735, 2500, 3000]) {
    const { g, f, o, run, cast } = match(3, flora);
    o.hp = hp;
    f.mp = 4;
    cast('ult');
    run(0.45);
    assert.equal(f.a?.k, 'origin');
    assert(!g.start(o, 'dodge'));
    assert(!g.end);
    run(4.32);
    assert.equal(f.evo, 3);
    assert.equal(o.hp, Math.max(0, hp - 2500));
    assert.equal(g.end?.art, hp > 2500 ? undefined : flora ? 8 : 7);
  }
  const b = match(3, flora, 550);
  b.f.mp = 4;
  b.cast('ult');
  b.run(0.68);
  assert(b.f.follow[2]);
  b.o.x = b.f.x + (flora ? 62 : -158);
  b.cast('ult');
  b.run(5);
  assert.equal(b.o.hp, 10500);
  assert.equal(b.f.mp, 0);
}
{
  const { g, f, o, run, cast } = match();
  cast('atk');
  run(0.356);
  g.input(f, 'atk');
  run(0.26);
  assert.equal(f.seq, 1);
  assert.equal(f.evo, 1);
}
for (const wall of ['left', 'right', 'top']) {
  const { g, f, o, run, cast } = match(3);
  if (wall === 'top') f.dy = -1;
  else {
    f.dx = wall === 'left' ? -1 : 1;
    f.x = field[wall] - 80 * f.dx;
  }
  cast('one');
  run(0.55);
  assert.equal(f.a?.wall, wall);
  assert.equal(f.a.k, 'perch');
  f.dx = f.dy = 0;
  o.x = f.x;
  o.y = f.y;
  assert(!g.hurt(o, f, 500));
  cast('one');
  run(0.27);
  assert(o.vz > 0 && f.mp === 1);
  assert(!f.air);
}
{
  const { g, f, o, run, cast } = match(4);
  cast('two');
  run(0.25);
  cast('two');
  run(0.58);
  assert(f.z > 700 && o.held);
  run(0.7);
  assert(!o.held && o.hp < 12400 && !f.air);
  assert.equal(f.mp, 1);
}
{
  const { g, f, o, run, cast } = match(2, true);
  f.x = 900;
  f.oneHeld = true;
  cast('one');
  run(1.27);
  o.air = 1;
  o.x = field.left;
  o.y = field.bottom;
  run(0.04);
  assert.equal(o.strideFactor, 0.7);
  assert.equal(f.net.w, 838);
  assert(f.cd[0] < 5);
}
{
  const { g, f, o, run, cast } = match(2, true);
  f.cd[2] = 8;
  cast('two');
  assert(!f.a);
  g.hurt(o, f, 250, { skill: true });
  assert.equal(f.a.k, 'escape');
  assert.equal(f.cd[2], 8);
  assert(!f.kelp);
  assert(o.juggled);
  run(0.85);
  assert(!g.start(f, 'atk'));
  run(3);
  cast('atk');
}
{
  const { g, f, o, run, cast } = match(4, true, 320);
  f.hp = 8000;
  cast('one');
  run(0.09);
  const p = shots.launch(o, shots.define('test.seed'));
  assert(!shots.advance(g, p, f.x, f.y));
  assert.equal(f.hp, 9000);
}
{
  const { g, f, o, run, cast } = match(5, true);
  cast('one');
  run(0.2);
  assert(protectedNow(f));
  assert(!g.hurt(o, f, 321, { grab: true }));
  assert(g.hurt(o, f, 321, { sweep: true, skill: true }));
  assert(!f.a);
}
for (const mode of ['manual', 'timeout', 'grab', 'rush']) {
  const { g, f, o, run, cast } = match(5, true);
  f.hp = 9000;
  cast('two');
  for (let i = 0; i < 4; i++) g.hurt(o, f, 301, { exact: true, skill: true });
  assert.equal(f.hp, 8097);
  assert.equal(f.a.stored, 301);
  if (mode === 'grab') g.hurt(o, f, 400, { grab: true, exact: true });
  if (mode === 'manual') cast('two');
  if (mode === 'rush') {
    o.mp = 4;
    assert(g.start(o, 'ult'));
    run(0.4);
    assert.equal(f.held, 'rush');
  }
  if (mode === 'timeout') {
    run(3.39);
    assert.equal(f.hp, 8697);
  }
  assert.equal(o.hp, maxHp - (mode === 'grab' ? 401 : 301));
  assert.notEqual(f.a?.k, 'rest');
}

// Buffer the skill visible at key-down while the fist advances to the next stage.
{
  const { g, f, run, cast } = match(1);
  f.seq = 2;
  f.chain = 0.4;
  cast('atk');
  run(0.095);
  g.input(f, 'one');
  run(0.3);
  assert.equal(f.evo, 2);
  assert.equal(f.a.k, 'drift');
}
{
  const { g, f, o, run, cast } = match(0);
  cast('two');
  run(0.4);
  g.act(o, 'atk', 0.35, 0.15);
  g.hurt(o, f, 500, { exact: true });
  assert.equal(f.hp, maxHp - 250);
  assert(!f.stun);
}
{
  const { g, f, o, run, cast } = match(3, true, 260);
  cast('one');
  run(0.7);
  assert(Math.abs(o.x - f.x) < 120 && o.stun);
}
{
  const { f, o, run, cast } = match(4, true, 600);
  cast('two');
  run(1);
  assert(f.things[0].grounded);
  o.x = f.things[0].x;
  run(0.2);
  assert(o.hp < maxHp && !f.things.length);
}
{
  const { f, o, run, cast } = match(5, true);
  cast('one');
  run(0.25);
  cast('one');
  run(0.14);
  assert.equal(o.held, 'nature');
  run(0.6);
  assert(!o.held);
}
for (const k of ['one', 'two']) {
  const { f, o, run, cast } = match(5);
  for (let i = 0; i < 3; i++) {
    cast(k);
    run(0.465);
  }
  assert.equal(f.mp, 1);
  assert(o.combo === 3);
  assert(!f.follow[k === 'one' ? 0 : 1]);
}
{
  const { g, f, o, run, cast } = match(2);
  o.practiceArmor = Armor.SUPER;
  f.hold = true;
  cast('two');
  run(0.52);
  assert(o.stun > 0);
}
{
  const { g, f, o, run, cast } = match(4);
  cast('one');
  run(0.25);
  assert.equal(f.a.armor, Armor.SUPER);
  g.input(f, 'two');
  run(0.15);
  assert.equal(f.a.k, 'eagle');
  cast('two');
  run(1.3);
  assert.equal(f.mp, 2);
}
console.log(
  'Darwin: opening, relay, basic/phase matrix, pursuit, two routes, walls, grips, defense, selection and KO passed',
);
