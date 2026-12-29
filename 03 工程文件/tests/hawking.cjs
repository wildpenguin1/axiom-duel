'use strict';
const assert = require('node:assert/strict');
const { Battle, maxHp, moveScale, Armor } = require('../src/battle.js');
const mass = require('../src/characters/hawking/mass.js');
function setup(side = 0, m = 0, dx = 800) {
  const g = new Battle(true, undefined, side ? ['newton','hawking'] : ['hawking','newton']);
  const f = g.f[side], o = g.f[1 - side];
  f.mass = m;
  o.x = f.x + dx * f.d;
  const run = (n) => { for (let i = 0; i < n; i++) g.tick(1 / 120); };
  return { g, f, o, run };
}
// A single tap must hit on the first contact, including when a large step
// carries the entire core past the opponent. There is no later second blast.
assert.equal(mass.flight(0), 2000);
assert.equal(mass.flight(50), 1600);
assert.equal(mass.flight(100), 1200);
for (const side of [0, 1]) for (const hz of [15, 30, 60, 120]) {
  for (const m of [0, 50, 100]) for (const gap of [0, 65, 90, 320, 500, 800]) {
    const { g, f, o } = setup(side, m, gap);
    const blasts = [];
    g.fx = (key, h) => {
      if (key === 'evaporation') blasts.push((o.x - h.x) * h.d);
    };
    f.mp = 0;
    assert(g.start(f, 'one'));
    for (let i = 0; i < hz * 2; i++) g.tick(1 / hz);
    assert.equal(blasts.length, 1);
    assert(blasts[0] >= 0 && blasts[0] <= 63.001);
    assert(o.hp < maxHp && !f.orb);
    assert.equal(f.mp, 1);
  }
}
for (const side of [0, 1]) {
  for (const state of [{ down: 1 }, { z: 105, juggled: true, vz: 40 }, { safe: 1 }]) {
    const { g, f, o, run } = setup(side, 0, 320);
    Object.assign(o, state);
    assert(g.start(f, 'one'));
    run(38);
    assert(!f.orb);
    assert.equal(o.hp < maxHp, !state.safe);
    assert.equal(f.mp, state.safe ? 2 : 3);
  }
  for (const wall of [false, true]) {
    const { g, f, o, run } = setup(side, 0, 320);
    o.y = f.y + 80;
    if (wall) f.x = side ? 625 : 1175;
    const start = f.x;
    const blasts = [];
    g.fx = (key, h) => { if (key === 'evaporation') blasts.push(h.x); };
    assert(g.start(f, 'one'));
    run(16);
    assert(!g.start(f, 'one') && f.orb && !f.character.oneReady(f));
    run(130);
    assert.deepEqual(blasts, [wall ? (side ? 62 : 1738) : start + f.d * 850]);
    assert.equal(o.hp, maxHp);
  }
}
for (const side of [0, 1]) {
  for (const m of [0, 24.5, 50, 74.9, 75, 100]) {
    const { g, f, o, run } = setup(side, m);
    assert.equal(moveScale(f), 1 - m * 0.0035);
    assert(g.start(f, 'one'));
    run(12);
    const h = f.orb;
    assert(h);
    run(1);
    assert(Math.abs(h.travel - mass.flight(f.mass) / 120) < 1e-6);
    run(112);
    assert(o.hp < maxHp && o.dragTime > 0 && o.dragScale < 1);
    assert.equal(f.orb, null);
    assert.equal(f.mp, 3);
    assert(Math.abs(o.x - h.x) < 1);
  }
  for (const mode of ['hit', 'miss', 'protected', 'immune', 'cap']) {
    const { g, f, o, run } = setup(side, 100, 310);
    f.mp = 0;
    if (mode === 'protected') o.safe = 1;
    if (mode === 'immune') o.practiceArmor = Armor.DIAMOND;
    if (mode === 'cap') Object.assign(o, { grace: 1, damage: 4400, comboLimit: 4500 });
    assert(g.start(f, 'one'));
    run(34);
    if (mode === 'miss') o.x = f.x + 1120 * f.d;
    assert(g.start(f, 'two'));
    run(1);
    if (mode === 'hit') {
      assert.equal(f.mp, 2);
      assert.equal(o.hp, maxHp - 1350);
      assert.equal(o.combo, 1);
      assert.equal(o.held, 'gravity');
      assert(!g.start(o, 'dodge'));
      run(33);
      assert(Math.abs(f.x + f.d * 220 - o.x) < 1e-6);
      assert.equal(o.hp, maxHp - 1350);
      assert(g.start(f, 'atk'));
      run(28);
      assert(o.held && o.hp < maxHp - 1350);
      assert.equal(f.mp, 2);
    } else if (mode === 'cap') {
      assert.equal(o.hp, maxHp - 100);
      assert((o.forced || (o.down && o.safe)) && !o.held);
    } else {
      run(49);
      assert.equal(f.mp, 0);
      assert(!f.disk && !f.orb && !o.held && o.hp === maxHp);
    }
  }
  {
    const { g, f, o, run } = setup(side, 30);
    assert(g.start(f, 'one'));
    run(21);
    f.hold = true;
    assert(g.start(f, 'two'));
    const start = f.x, anchor = f.orb.x;
    f.dx = f.d;
    assert(g.start(f, 'atk'));
    run(20);
    assert(f.disk.remote && f.x !== start && f.orb.x === anchor && f.a.n === 1);
    o.x = anchor - 110 * f.d;
    run(1);
    assert.equal(o.held, 'gravity');
    assert.equal(f.mp, 4);
    assert(f.mass > 43 && f.mass < 44);
  }
  for (const n of [1, 2, 3, 4]) {
    const { g, f, o, run } = setup(side, 4, 160);
    f.seq = n - 1; f.chain = 1;
    f.dx = f.d;
    assert(g.start(f, 'atk'));
    const before = f.x;
    run(1);
    assert(Math.abs(f.x - before - f.d * 490 * mass.speed(f.mass) * 0.6 / 120) < 1e-7);
    f.dx = 0;
    run(30);
    assert.equal(maxHp - o.hp, [110,118,142,204][n - 1]);
    assert(f.mass > 5 && f.mass < 6);
  }
  for (const follow of ['atk','ult','one','two']) {
    const { g, f, o, run } = setup(side, 100, 167);
    f.mp = 4; f.seq = 2; f.chain = 1;
    assert(g.start(f, 'atk'));
    run(31);
    assert.equal(o.held, 'gravity');
    assert(!g.start(o, 'dodge'));
    if (follow === 'atk') {
      // Buffer the fourth hit while the third is still grabbing.
      f.auto = true;
      g.input(f, 'atk');
      run(20);
      f.auto = false;
      assert.equal(f.a.n, 4);
    } else assert(g.start(f, follow), follow);
    run(35);
    if (follow === 'atk') assert(!o.held && o.juggled);
    if (follow === 'ult') assert.equal(o.held, 'void');
  }
}
for (const hz of [30, 60, 120]) for (const m of [0, 37, 75, 100]) {
  for (const full of [false, true]) {
    const { g, f } = setup(0, m, 1050);
    f.hold = full;
    assert(g.start(f, 'two'));
    let n = 0;
    while (f.disk && n++ < 4 * hz) g.tick(1 / hz);
    assert(!f.a && !f.disk);
    if (full) {
      assert.equal(f.cd[1], 10);
      assert(n / hz >= mass.duration(m) - 0.001);
    } else {
      assert(Math.abs(n / hz - 0.3) < 0.001);
      assert(Math.abs(f.cd[1] - 2 - 2.4 / mass.duration(m)) < 0.06);
    }
  }
}
{
  const { g, f, o, run } = setup(0, 0, 175);
  f.hold = true;
  assert(g.start(f, 'two'));
  run(72);
  assert.equal(o.held, 'gravity');
  assert.equal(f.mp, 3);
  assert(f.mass >= 5 && !f.disk);
  assert(!g.start(o, 'dodge'));
}
{
  const { g, f, o, run } = setup();
  f.hold = true;
  assert(g.start(f, 'two'));
  run(43);
  assert(g.hurt(o, f, 110, {skill:true}));
  assert(!f.disk && f.cd[1] > 4 && f.cd[1] < 5);
  run(95);
  assert(g.start(f,'dodge') && g.perfect(f));
  assert(f.mass > 8);
}
console.log('Hawking continuous mass, simultaneous two-meter capture, movement, hand grip and time budget passed');
