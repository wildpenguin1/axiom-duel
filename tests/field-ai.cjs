'use strict';
const assert = require('node:assert/strict');
const { Battle } = require('../src/battle.js');
const { addWell } = require('../src/characters/hawking/blackhole.js');
function tick(g, n) {
  for (let i = 0; i < n; i++) g.tick(1 / 120);
}
for (const id of ['newton', 'hawking', 'einstein']) {
  const g = new Battle(true, () => {}, ['hawking', id], 3),
    [h, b] = g.f;
  b.x = 880;
  b.think = 1;
  addWell(g, h, 810, 0.08);
  g.ai(b, h, 1 / 120);
  assert(!b.a, 'no instant response');
  g.t += 0.1;
  g.ai(b, h, 1 / 120);
  assert(b.dx > 0, 'move away from a visible evaporating well ' + id);
  h.wells = [];
  if (b.wells) addWell(g, b, 830, 0.05);
  assert(!h.character.hazard(g, b, h), 'ignore own wells');
}
{
  const g = new Battle(true, () => {}, ['newton', 'hawking'], 3),
    [o, h] = g.f;
  o.x = h.x - 185;
  o.cd[2] = 6;
  h.mp = 4;
  g.start(h, 'atk');
  tick(g, 32);
  g.ai(h, o, 1 / 120);
  assert.equal(h.a.k, 'horizon');
  assert(h.a.follow);
}
{
  const g = new Battle(true, () => {}, ['newton', 'hawking'], 3),
    [o, h] = g.f;
  o.x = h.x - 202;
  addWell(g, h, o.x);
  g.ai(h, o, 1 / 120);
  assert.equal(h.a.k, 'radiate');
}
console.log('Hawking defensive positioning, detonation and confirmed ultimate passed');
