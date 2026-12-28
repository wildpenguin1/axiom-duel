'use strict';
const assert = require('node:assert/strict');
const { Battle, addWell, maxHp } = require('../src/battle.js');
const step = (g, t) => {
  for (let i = 0; i < Math.round(t * 120); i++) g.tick(1 / 120);
};
function mirror() {
  const g = new Battle(true, undefined, ['hawking', 'hawking']);
  g.f[0].x = 690;
  g.f[1].x = 910;
  return g;
}
{
  const g = mirror(),
    [f, o] = g.f;
  o.x = 1600;
  assert.equal(f.radiation, 2);
  assert(g.start(f, 'two'));
  step(g, 0.7);
  assert.equal(f.radiation, 1);
  assert(g.start(f, 'two'));
  assert(f.cd[1] < 6.4);
  step(g, 6.2);
  assert(!f.radiation && !g.start(f, 'two'));
  step(g, 0.2);
  assert.equal(f.radiation, 1);
  step(g, 7);
  assert.equal(f.radiation, 2);
  assert.equal(f.cd[1], 0);
}
{
  const g = mirror(),
    [f] = g.f;
  f.radiation = 1;
  f.cd[1] = 5;
  assert(g.start(f, 'atk'));
  step(g, 0.23);
  assert(f.a.hit && g.start(f, 'two'));
  assert.equal(f.radiation, 0);
}
// All four normals use the same reduced travel speed, with an immediate stop on release.
for (const dir of [
  [1, 0],
  [0, -1],
  [-1, 1],
]) {
  const g = mirror(),
    [f, o] = g.f;
  o.x = 1670;
  for (let n = 1; n <= 4; n++) {
    f.x = 690;
    f.y = 530;
    [f.dx, f.dy] = dir;
    assert(g.start(f, 'atk'));
    assert.equal(f.a.n, n);
    step(g, 0.1);
    const scale = (0.1 * 0.78 * 0.6) / Math.hypot(...dir);
    assert(Math.abs(f.x - 690 - dir[0] * 490 * scale) < 1e-6);
    assert(Math.abs(f.y - 530 - dir[1] * 280 * scale) < 1e-6);
    const x = f.x,
      y = f.y;
    f.dx = f.dy = 0;
    step(g, 0.41);
    assert.equal(f.x, x);
    assert.equal(f.y, y);
  }
}
{
  const g = mirror(),
    [f, o] = g.f;
  o.x = f.x + 258;
  f.dx = 1;
  assert(g.start(f, 'atk'));
  step(g, 0.14);
  assert.equal(maxHp - o.hp, 110);
}
// Spend three charges, then check that the oldest explodes on placement and not on button down.
{
  const g = mirror(),
    [f, o] = g.f,
    events = [];
  g.fx = (k, h) => {
    if (k === 'evaporation') events.push(h.x);
  };
  o.x = 450;
  for (const x of [450, 960, 1490]) {
    f.x = x;
    if (x === 450) o.x = 570;
    assert(g.start(f, 'one'));
    step(g, 0.1);
    assert.equal(events.length, 0);
    step(g, 0.48);
  }
  assert.deepEqual(events, [450]);
  assert.deepEqual(
    f.wells.map((h) => h.x),
    [960, 1490],
  );
  assert.equal(maxHp - o.hp, 2000);
  assert.equal(f.mp, 3);
  assert.equal(f.stock, 0);
  assert(!g.start(f, 'one'));
  step(g, 5.55);
  assert.equal(f.stock, 1);
  step(g, 7);
  assert.equal(f.stock, 2);
  step(g, 7);
  assert.equal(f.stock, 3);
  assert.equal(f.cd[0], 0);
}
// Start with stationary forced wells so the measurement excludes passive pull during cast startup.
for (const [x, y, expected] of [
  [540, 530, 40],
  [1260, 530, -40],
  [710, 619, 0],
  [900, 530, 0],
]) {
  const g = mirror(),
    [f, o] = g.f;
  f.x = 180;
  o.x = x;
  o.y = y;
  const events = [];
  g.fx = (k) => events.push(k);
  for (const sx of [450, 1350]) addWell(g, f, sx).forced = true;
  for (let i = 0; i < 120 && f.wells.length === 2; i++) g.tick(1 / 120);
  assert.equal(f.wells.length, 1);
  assert.equal(events.filter((k) => k === 'wellPull').length, expected ? 1 : 0);
  assert(Math.abs(o.x - x - expected) < 0.01);
  if (expected) {
    assert.equal(o.hp, maxHp);
    assert.equal(o.stun, 0);
    assert.equal(f.mp, 2);
  }
}
{
  const g = mirror(),
    [f, o] = g.f;
  f.x = 180;
  o.x = 850;
  const events = [];
  g.fx = (k) => events.push(k);
  // Mass centre is 975, not 750. Both paths share one tug.
  addWell(g, f, 300, 0.25).forced = true;
  addWell(g, f, 1200, 0.75).forced = true;
  for (let i = 0; i < 120 && f.wells.length === 2; i++) g.tick(1 / 120);
  assert(o.x > 850 && o.x <= 881.251);
  assert.equal(events.filter((k) => k === 'wellPull').length, 1);
}
{
  const g = mirror(),
    [f, o] = g.f;
  f.x = 180;
  o.x = 850;
  o.safe = 1;
  const events = [];
  g.fx = (k) => events.push(k);
  addWell(g, f, 450);
  addWell(g, f, 1250);
  assert(g.start(f, 'two'));
  step(g, 0.9);
  assert.equal(f.wells.length, 1);
  assert.equal(events.filter((k) => k === 'wellPull').length, 0);
  assert.equal(o.hp, maxHp);
  assert.equal(o.x, 850);
}
// All five ways to explode use the same short pull, including when no well remains.
for (const mode of ['natural', 'manual', 'oldest', 'passive', 'forced']) {
  const g = mirror(),
    [f, o] = g.f;
  f.x = 260;
  o.x = 1010;
  o.y = 560;
  const center = 900;
  if (mode === 'natural') addWell(g, f, center, 0.0008);
  if (mode === 'manual') {
    addWell(g, f, center);
    assert(g.start(f, 'two'));
  }
  if (mode === 'oldest') {
    addWell(g, f, center);
    addWell(g, f, 1400);
    addWell(g, f, 260);
  }
  if (mode === 'passive') {
    addWell(g, f, center - 15);
    addWell(g, f, center + 15);
  }
  if (mode === 'forced') {
    addWell(g, f, center - 240);
    addWell(g, f, center + 240);
    assert(g.start(f, 'two'));
  }
  for (let i = 0; i < 120 && !f.implosion; i++) g.tick(1 / 120);
  assert(f.implosion, mode);
  assert(o.hp < maxHp && o.x > center);
  step(g, 0.22);
  assert(Math.abs(o.x - center) < 0.02 && Math.abs(o.y - 530) < 0.02, mode);
  assert(o.juggled);
  assert.equal(f.implosion, null);
}
{
  const g = mirror(),
    [f, o] = g.f;
  o.x = 1520;
  addWell(g, f, 590);
  step(g, 6.95);
  assert.equal(f.wells.length, 1);
  step(g, 0.06);
  assert.equal(f.wells.length, 0);
  addWell(g, f, 1366);
  addWell(g, f, 520);
  addWell(g, f, 950);
  assert.equal(o.hp, maxHp);
  assert(!f.implosion);
}

// A confirmed cancel must bridge the old 3A landing gap; it cannot bypass substitution.
for (const enemy of ['newton', 'hawking'])
  for (const n of [1, 2, 3, 4])
    for (const dir of [-1, 1]) {
      const g = new Battle(true, undefined, ['hawking', enemy]);
      const [f, o] = g.f;
      f.x = 900;
      f.d = dir;
      o.x = f.x + 197 * dir;
      f.auto = true;
      f.mp = 4;
      for (let i = 0; i < 320 && o.combo < n; i++) g.tick(1 / 120);
      assert.equal(o.combo, n);
      f.auto = false;
      step(g, 0.2);
      assert(g.start(f, 'ult'));
      assert.equal(f.a.at, 0.34);
      assert.equal(f.mp, 0);
      for (let i = 0; i < 90 && !o.held; i++) {
        g.tick(1 / 120);
        assert(o.stun || o.held, 'normal recovered before the follow-up');
        assert(!o.down);
      }
      assert.equal(o.held, 'void');
    }
for (const defense of ['escape', 'safe', 'sidestep']) {
  const g = mirror(),
    [f, o] = g.f;
  f.mp = 4;
  if (defense !== 'sidestep') {
    assert(g.start(f, 'atk'));
    step(g, 0.23);
    assert(g.start(f, 'ult'));
    assert(f.a.follow);
    if (defense === 'escape') assert(g.start(o, 'dodge'));
    else o.safe = 0.8;
  } else {
    assert(g.start(f, 'ult'));
    assert.equal(f.a.at, 0.64);
    o.dy = 1;
  }
  step(g, 1.4);
  assert(!o.held);
  assert(f.a.missed);
  assert.equal(f.mp, 0);
}
console.log('Moving pulse, charges, five collapse sources, bounded pull and ultimate confirms passed');
