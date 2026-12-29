'use strict';
const assert = require('node:assert/strict');
const { Battle, characters, maxHp } = require('../src/battle.js');

function duel(hero, foe = 'newton', side = 0, hz = 120) {
  const g = new Battle(true, undefined, side ? [foe, hero] : [hero, foe]);
  const f = g.f[side], o = g.f[1 - side];
  f.x = 820;
  o.x = f.x + f.d * 115;
  f.y = o.y = 540;
  function frames(n) {
    for (let i = 0; i < n; i++) g.tick(1 / hz);
  }
  function land() {
    f.stun = 0.4;
    assert(g.start(f, 'dodge'));
    for (let i = 0; i < hz && f.a; i++) frames(1);
    assert.equal(f.escapeLag, 0.2);
  }
  return { g, f, o, frames, land };
}

// All five fighters, either side, with normal movement during the protected recovery.
for (const { id } of characters) {
  for (const hz of [30, 60, 120]) for (const side of [0, 1]) {
    const { g, f, o, frames, land } = duel(id, 'newton', side, hz);
    land();
    const y = f.y, mp = f.mp;
    f.dy = side ? -1 : 1;
    for (let i = 0; i < hz / 5; i++) {
      assert(!g.hurt(o, f, 100, { grab: true, high: true }));
      for (const key of ['atk', 'one', 'two', 'ult', 'dodge', 'sow']) {
        assert(!g.start(f, key));
        g.input(f, key);
      }
      assert.equal(f.queue, 0);
      frames(1);
    }
    assert.equal(f.escapeLag, 0);
    assert(Math.abs(f.y - y) > 40);
    assert(f.wake > 0.54 && f.wake < 0.56);
    assert.equal(f.hp, maxHp);
    assert.equal(f.mp, mp);
    assert(!f.a && !f.watch && !f.traits && !f.plants?.length);
    assert(g.start(f, 'atk'));
    assert(!f.wake && !f.safe);
  }
  for (const { id: foe } of characters) for (const dir of [-1, 0, 1]) {
    const { f, o, frames, land } = duel(id, foe);
    f.auto = true;
    land();
    o.dy = dir;
    frames(24);
    assert(!f.a);
    frames(1);
    assert.equal(f.a.k, 'atk');
    frames(22);
    assert.equal(o.hp === maxHp, dir !== 0, [id, foe, dir].join('/'));
  }
}

// Pin the Y boundary independently from horizontal reach and facing.
const cases = [
  ['newton', 36, 120],
  ['newton', 26, 230, (f) => { f.g = true; }],
  ['hawking', 26, 238],
  ['einstein', 36, 165],
  ['einstein', 36, 165, (f) => { f.space = true; }],
  ['einstein', 30, 205, (f, g) => {
    f.mp = 4;
    f.space = true;
    assert(g.start(f, 'ult'));
  }],
  ['gauss', 36, 125],
  ['gauss', 22, 450, (f) => { f.count = 75; }],
  ['mendel', 34, 216],
  ['einstein', 22, 370, (f) => {
    f.elder = { x: f.x - f.d * 96, y: f.y, d: f.d, life: 6, age: 0, fire: 0 };
  }],
];
for (const [hero, width, range, setup] of cases) {
  for (const side of [0, 1]) for (const sign of [-1, 1]) for (const extra of [0, 1]) {
    const { g, f, o, frames } = duel(hero, 'newton', side);
    setup?.(f, g);
    o.x = f.x + range * f.d;
    o.y = f.y + sign * (width + extra);
    assert(g.start(f, 'atk'));
    frames(94);
    assert.equal(o.hp < maxHp, !extra, [hero, side, sign, width, extra].join('/'));
  }
}
// A stationary ranged attacker cannot fence off an adjacent lane by holding attack.
for (const [hero, width, , setup] of cases.filter((c) => c[1] <= 26)) {
  const { f, o, frames } = duel(hero);
  setup?.(f);
  f.auto = true;
  o.x = f.x + 575;
  o.y += width + 3;
  o.dx = -1;
  frames(115);
  assert(o.x - f.x < 110 && o.hp === maxHp, hero);
}
console.log('Escape recovery, held attacks, 25 matchups and melee/ranged depth passed');
