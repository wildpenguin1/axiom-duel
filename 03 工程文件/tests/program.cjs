'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { Battle, Armor, field, maxHp } = require('../src/battle.js');
const program = require('../src/characters/neumann/program.js');
const ui = require('../src/characters/neumann/icons.js');
const shots = require('../src/core/projectiles.js');
const inputs = ['atk', 'one', 'two', 'ult'];
const pairs = [
  [0],
  [1],
  [2],
  [3],
  [0, 0],
  [1, 1],
  [2, 2],
  [3, 3],
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
];
const ranges = [400, 158, 435, 323, 519, 109, 275, 161, 297, 351, 380, 389, 203, 495];
function setup(range = 340, d = 1, role = 'newton') {
  const g = new Battle(true, undefined, ['neumann', role]),
    [f, o] = g.f;
  Object.assign(f, { x: 900, y: 540, d, mp: 0 });
  Object.assign(o, { x: 900 + d * range, y: 540, d: -d });
  const run = (t, hz = 120) => {
    for (let i = 0; i < Math.round(t * hz) && !g.end; i++) g.tick(1 / hz);
  };
  const fire = (id) => {
    f.memory = pairs[id].slice();
    assert(g.start(f, 'two'));
    assert.equal(f.programs.at(-1).k, id);
    assert(!f.coding);
    assert.equal(f.memory.length, 0);
    assert.equal(f.mp, 0);
    assert.equal(f.cd[1], 6);
    assert(!g.start(f, 'two'));
  };
  return { g, f, o, run, fire };
}
test('four buttons, sixteen ordered pairs, private selection, independent clocks', () => {
  for (let k = 0; k < 14; k++)
    for (const reversed of [false, true]) {
      const { g, f, run } = setup();
      const m = pairs[k].slice();
      if (reversed) m.reverse();
      f.dx = f.dy = reversed ? -1 : 1;
      f.mp = 4;
      for (const [i, entry] of m.entries()) {
        if (i) {
          f.dx = f.dy = 0;
          run(4);
        }
        g.input(f, 'one');
        assert(f.coding && f.cd[0] < 1e-8);
        assert.equal(ui.labels(f)[entry], program.names[i ? k : entry]);
        if (entry === 0) f.auto = true;
        g.input(f, inputs[entry]);
        assert(!f.coding && !f.a && !f.auto && !f.queue);
        assert.deepEqual(f.memory, m.slice(0, i + 1));
        assert.equal(f.cd[0], 4);
        assert.equal(f.mp, 4);
        assert(!g.start(f, 'one'));
      }
      assert.equal(ui.labels(f)[2], program.names[k]);
      if (m.length === 2) {
        run(4.1);
        assert(!g.start(f, 'one'));
      }
      g.input(f, 'two');
      assert.equal(f.programs[0].k, k);
      assert.equal(f.cd[1], 6);
      assert.deepEqual(f.memory, []);
    }
  const { g, f, run } = setup(803);
  assert(!g.start(f, 'two'));
  g.input(f, 'one');
  g.input(f, 'dodge');
  run(0.5);
  assert(!f.coding && !f.cd[0] && !f.memory.length);
  for (const key of ['one', 'ult', 'two']) g.input(f, key);
  assert.equal(f.mp, 0);
  run(4);
  g.input(f, 'one');
  g.input(f, 'two');
  assert.deepEqual(f.memory, [2]);
  assert(!g.start(f, 'two'));
  run(2);
  assert(g.start(f, 'two'));
  assert.equal(f.cd[1], 6);
});
test('four programs, ten combinations, both facings, multi-hit one award and no reward on whiff or immunity', () => {
  for (const d of [-1, 1])
    for (let k = 0; k < 14; k++) {
      for (const scenario of ['hit', 'miss', 'immune']) {
        const { g, f, o, run, fire } = setup(scenario === 'miss' ? 804 : ranges[k], d);
        if (scenario === 'immune') o.safe = 4;
        fire(k);
        if (k === 5 && scenario === 'hit') g.input(o, 'atk');
        run(2.2);
        const label = program.names[k] + scenario + d,
          hit = scenario === 'hit';
        assert.equal(f.mp, hit ? pairs[k].length : 0, label);
        assert.equal(o.hp < maxHp, hit, label);
        assert.equal(f.programs.length, 0, label);
        if (hit && [6, 7, 9, 10, 13].includes(k)) assert(maxHp - o.hp > 820, label);
      }
    }
});
test('two slots award two once, even across delayed hits or reaching the cap', () => {
  for (const start of [0, 1, 2, 3, 4]) {
    const { g, f, o, run } = setup(351);
    f.mp = start;
    f.memory = [3, 0];
    g.input(f, 'two');
    assert.equal(f.mp, start);
    run(0.35);
    const first = o.hp;
    assert(first < maxHp);
    assert.equal(f.mp, Math.min(4, start + 2));
    f.mp = 0;
    run(1.2);
    assert(o.hp < first);
    assert.equal(f.mp, 0);
  }
});
test('displacement uses actual hits, respects armor, substitution and stage edges', () => {
  for (const d of [-1, 1]) {
    for (const k of [2, 9, 11])
      for (const armor of [false, true]) {
        const { f, o, run, fire } = setup(390, d);
        if (armor) o.practiceArmor = Armor.DIAMOND;
        fire(k);
        run(0.58);
        if (armor) {
          assert.equal(f.x, 900);
          assert.equal(o.x, 900 + d * 390);
        } else if (k === 2) assert(Math.abs(o.x - f.x) < 125);
        else if (k === 9) assert((f.x - o.x) * d > 65 && f.d === -d);
        else assert.deepEqual([f.x, o.x], [900 + 390 * d, 900]);
      }
    {
      const { f, o, run, fire } = setup(360, d);
      o.x = d > 0 ? field.right : field.left;
      f.x = o.x - d * 310;
      fire(9);
      run(0.5);
      assert((o.x - f.x) * d > 49 && f.d === d);
    }
    {
      const { g, f, o, run, fire } = setup(370, d);
      o.mp = 2;
      fire(9);
      run(0.13);
      assert(g.start(o, 'dodge'));
      run(0.4);
      assert.equal(f.x, 900);
    }
  }
});
test('gate intercepts only absorbable shots, no meter for shield, dodge or hit on seedling', () => {
  const a = shots.define('test.gate'),
    b = shots.define('test.pass', { absorbable: false });
  const { g, f, o, run, fire } = setup(760);
  fire(8);
  run(0.28);
  assert(!shots.trace(g, o, a, f));
  assert(shots.trace(g, o, b, f));
  assert.equal(f.mp, 0);
  const s = setup(800, 1, 'mendel');
  s.o.plants.push({ x: 1100, y: 540, hp: 260, t: 0, grow: 7 });
  s.fire(0);
  s.run(0.26);
  assert.equal(s.o.plants.length, 0);
  assert.equal(s.f.mp, 0);
  const m = setup(398, 1, 'neumann');
  m.o.memory = [1, 0];
  assert(m.g.start(m.o, 'two'));
  m.fire(0);
  m.run(0.3);
  assert.equal(m.f.mp, 0);
  assert.equal(m.o.hp, maxHp);
});
test('counter only retaliates once, decoy can be struck, timed bomb follows, parallel covers depth', () => {
  {
    const { g, f, o, run, fire } = setup(108, 1, 'neumann');
    fire(5);
    o.mp = 0;
    o.memory = [1, 1];
    assert(g.start(o, 'two'));
    assert(!g.hurt(o, f, 325));
    assert.equal(o.hp, maxHp - 1040);
    assert(g.hurt(o, f, 325));
    assert.equal(f.hp, maxHp - 325);
    assert.equal(f.mp, 2);
    run(1);
    assert.equal(o.mp, 0);
  }
  {
    const { g, f, o, run, fire } = setup(104);
    fire(12);
    assert.equal(f.x, 664);
    g.input(o, 'atk');
    run(0.45);
    assert(o.hp < maxHp);
    assert.equal(f.hp, maxHp);
  }
  {
    const { o, run, fire } = setup(435);
    fire(10);
    run(0.51);
    o.x = 1590;
    o.y = 643;
    run(0.8);
    assert(maxHp - o.hp > 900);
  }
  for (const k of [0, 4]) {
    const { f, o, run, fire } = setup(480);
    f.y = 450;
    o.y = 582;
    fire(k);
    run(0.6);
    assert.equal(f.mp, k === 4 ? 2 : 0);
  }
});
test('programs do not replace or confirm a whiffed normal, do not reveal selection as an ultimate', () => {
  const { g, f, o, run } = setup(400, 1, 'turing');
  o.brain.iq = 100;
  o.brain.mode = 2;
  g.input(f, 'one');
  g.input(f, 'ult');
  assert.notEqual(g.lab.pressed[0], 'ult');
  assert(!f.a && !f.mp);
  o.brain.mode = 0; // Do not let a prediction dodge the test pulse.
  f.memory = [0];
  g.start(f, 'atk');
  const a = f.a;
  g.input(f, 'two');
  assert.equal(f.a, a);
  run(0.16);
  assert(!a.hit && f.mp === 1 && o.hp < maxHp);
});
