'use strict';
const assert = require('node:assert/strict');
const { Battle, field, addWell, maxHp } = require('../src/battle.js');
const { horizon } = require('../src/characters/hawking/config.js');
const step = (g, t) => {
  for (let i = 0; i < Math.round(t * 120); i++) g.tick(1 / 120);
};
function mirror() {
  const g = new Battle(true, undefined, ['hawking', 'hawking']);
  g.f[0].x = 690;
  g.f[1].x = 910;
  return g;
}
// Natural fusion leaves skill 2 ready. Its detonation is a separate, scaled hit.
for (const mass of [0.25, 1]) {
  const g = mirror(),
    [f, o] = g.f;
  addWell(g, f, o.x, mass);
  addWell(g, f, o.x + 25, mass);
  step(g, 1 / 120);
  const fusion = mass === 1 ? 2400 : 2199; // Both wells evaporate for one tick before contact.
  assert.equal(maxHp - o.hp, fusion);
  assert.equal(f.wells.length, 1);
  step(g, 0.1);
  assert(g.start(f, 'two'));
  step(g, 0.33);
  assert.equal(o.combo, 2);
  assert.equal(maxHp - o.hp, fusion + 1970);
  assert.equal(f.wells.length, 0);
  assert.equal(f.mp, 4);
  assert.equal(f.hp, maxHp);
  step(g, 0.3);
  g.input(f, 'atk');
  step(g, 0.16);
  assert.equal(o.combo, 3);
  assert.equal(maxHp - o.hp, fusion + 1970 + 107);
  assert(!o.forced);
  assert(!o.down);
}
for (const side of [0, 1]) {
  const g = mirror(),
    f = g.f[side],
    o = g.f[1 - side];
  const origin = f.x,
    enemy = o.x;
  addWell(g, f, 800);
  step(g, 0.2);
  assert.equal(f.x, origin);
  assert(Math.abs(o.x - 800) < Math.abs(enemy - 800));
  assert(g.start(f, 'two'));
  step(g, 0.34);
  assert.equal(f.hp, maxHp);
  assert.equal(f.stun, 0);
  assert(!f.juggled);
  assert.equal(maxHp - o.hp, 2000);
  assert(o.juggled);
  assert.equal(f.mp, 3);
  assert.equal(o.mp, 2);
}
for (const side of [0, 1]) {
  const g = mirror(),
    f = g.f[side],
    o = g.f[1 - side];
  const a = addWell(g, f, 800),
    b = addWell(g, o, 800);
  step(g, 0.24);
  assert.equal(f.wells[0], a);
  assert.equal(o.wells[0], b);
  assert.equal(a.x, 800);
  assert.equal(b.x, 800);
  assert.equal(o.hp + f.hp, 2 * maxHp);
  addWell(g, f, 800 - f.d * 355);
  assert(g.start(f, 'two'));
  step(g, 0.27);
  assert(f.wells.every((h) => h.id === side && h.forced));
  assert(!b.forced);
  step(g, 0.5);
  assert.equal(f.wells.length, 1);
  assert.equal(o.wells[0], b);
  assert.equal(b.x, 800);
  assert.equal(f.wells[0].id, side);
}
{
  const g = mirror(),
    [f, o] = g.f;
  addWell(g, f, 800, 0.01);
  addWell(g, o, 800, 0.01);
  step(g, 0.3);
  assert.equal(f.wells.length + o.wells.length, 0);
  assert.equal(f.hp, o.hp);
  assert.equal(maxHp - f.hp, 2000);
  assert.equal(f.mp, 3);
  assert.equal(o.mp, 3);
}
for (const d of [-1, 1])
  for (const gap of [0, 45, 450, 480, 730])
    for (const dist of [95, 540]) {
      const g = mirror(),
        [f, o] = g.f;
      const wall = d > 0 ? field.right : field.left;
      f.x = wall - d * gap;
      f.d = d;
      o.x = Math.min(field.right, Math.max(field.left, f.x + d * dist));
      const target = f.x + d * Math.min(gap, horizon.reach);
      f.oneHeld = true;
      assert(g.start(f, 'one'));
      assert.equal(f.a.point.x, target);
      step(g, 0.18);
      // Crossing the caster during startup cannot redirect the throw.
      o.x = f.x - d * 128;
      o.y = f.y + 81;
      step(g, 0.42);
      assert.equal(f.wells.length, 1);
      assert.equal(f.wells[0].x, target);
      assert.equal(f.wells[0].y, 530);
      assert.equal(f.stock, 1);
    }
{
  const g = mirror(),
    [f, o] = g.f;
  assert(g.start(f, 'one'));
  step(g, 0.38);
  assert.equal(f.wells[0].x, f.x);
  o.x = 1100;
  f.dx = 1;
  step(g, 0.5);
  assert(Math.abs(f.x - 690 - 490 * 0.78 * 0.5) < 1e-6);
}
for (const enemy of ['newton', 'hawking'])
  for (const mode of ['evaporation', 'merger', 'natural', 'remote']) {
    const g = new Battle(true, undefined, ['hawking', enemy]);
    const [f, o] = g.f;
    f.x = 600;
    o.x = mode === 'remote' ? 1080 : 838;
    if (mode === 'merger') {
      addWell(g, f, 600);
      addWell(g, f, 1080);
    } else addWell(g, f, o.x, mode === 'natural' ? 0.018 : 1);
    if (mode !== 'natural') assert(g.start(f, 'two'));
    for (let i = 0; i < 150 && !o.juggled; i++) g.tick(1 / 120);
    assert(o.juggled && o.combo === 1);
    assert.equal(maxHp - o.hp, mode === 'merger' ? 2400 : 2000);
    if (mode === 'remote') {
      f.dx = 1;
      for (let i = 0; i < 155 && o.x - f.x > 234; i++) g.tick(1 / 120);
      f.dx = 0;
    } else step(g, 1.18);
    assert(o.z > 0 && o.stun > 0 && !o.down);
    g.input(f, 'atk');
    step(g, 0.16);
    assert.equal(o.combo, 2, mode);
    assert(!o.down);
    assert.equal(o.apexHold, 0);
  }
console.log('Mirror ownership, fixed throws, walls, speed, blast-to-normal confirms passed');
