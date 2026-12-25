'use strict';
const assert = require('node:assert/strict');
const { Battle, characters } = require('../src/battle.js');
const { characterFor } = require('../src/characters/index.js');
const { classic, gravity } = require('../src/characters/newton/config.js');
const { horizon, fieldForce } = require('../src/characters/hawking/config.js');

assert.throws(() => characterFor('missing-role'), /Unknown character/);
for (const role of characters) {
  const view = role.view();
  assert.equal(characterFor(role.id), role);
  for (const hook of ['cast', 'attack', 'ai', 'cost', 'cooldowns', 'form', 'speed', 'art'])
    assert.equal(typeof role[hook], 'function', role.id + ' ' + hook);
  for (const hook of ['draw', 'finish', 'icon', 'preview', 'names'])
    assert.equal(typeof view[hook], 'function', role.id + ' ' + hook);
  assert.equal(view.guide.length, view.tabs.length);
  assert.equal(view.training.length, 3);
  for (const page of view.guide) assert.equal(page.length, 5);
  for (const key of role.skills) {
    assert(role.labels[key]);
    assert(role.armor[key]);
  }
  const game = new Battle(true, undefined, [role.id, role.id]);
  const [f, o] = game.f;
  assert.notEqual(f.cd, o.cd);
  assert.equal(f.character, role);
  assert.equal(o.character, role);
  for (const key of Object.keys(role.createState?.() || {})) {
    if (f[key] && typeof f[key] === 'object') assert.notEqual(f[key], o[key], role.id + ' shares ' + key);
  }
}

const g = new Battle(true, undefined, ['newton', 'hawking']);
const [n, h] = g.f;
assert.equal(n.wells, undefined);
assert.deepEqual(h.wells, []);
assert.equal(h.stock, 2);
assert(g.start(n, 'one'));
assert.equal(n.cd[0], classic.dash.cd);
assert(g.start(h, 'one'));
assert.equal(h.cd[0], horizon.stock);
assert.equal(h.stock, 1);
assert.equal(n.a.k, 'dash');
assert.equal(h.a.k, 'seed');

// The same configuration drives both combat and in-game cooldown labels.
for (const [f, page, expected] of [
  [n, 0, classic.dash.cd],
  [h, 0, horizon.stock],
  [n, 1, gravity.oneCD],
]) {
  const desc = f.character.view().guide[page][2][1];
  assert(desc.includes(expected + ' 秒'), desc);
}
assert.equal(characterFor('hawking').api.influence(1), fieldForce.baseRange + fieldForce.extraRange);
console.log('Character registration, content, mirror-state isolation and config checks passed');
