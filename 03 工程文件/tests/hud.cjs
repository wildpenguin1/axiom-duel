'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { maxHp } = require('../src/battle.js');
const code = require('node:fs').readFileSync('src/play.js', 'utf8');
const hud = vm.createContext({ maxHp });
for (const [begin, end] of [
  ['trackDamage', 'hud'],
  ['faceKey', 'brassRim'],
  ['relayHUD', 'duelClock'],
]) {
  vm.runInContext(code.slice(code.indexOf('function ' + begin + '('), code.indexOf('function ' + end + '(')), hud);
}
const { trackDamage, relayHUD, faceKey } = hud;
const full = () => ({ value: maxHp, target: maxHp });
const hp = maxHp * 0.75;
const run = (fps) => {
  const bar = full();
  trackDamage(bar, hp, 0);
  const samples = [];
  for (let frame = 1; frame <= fps; frame++) {
    const last = bar.value;
    trackDamage(bar, hp, 1 / fps);
    assert(bar.value <= last && bar.value >= hp);
    if (frame % (fps / 10) === 0) samples.push(Math.round(bar.value));
  }
  return samples;
};
const samples = run(60);
assert.deepEqual(samples, run(30));
assert.deepEqual(samples, run(120));
assert.equal(samples[2], maxHp);
assert(samples[3] < maxHp && samples[3] - samples[4] < samples[4] - samples[5]);
assert(samples[5] - samples[6] > samples[7] - samples[8]);
assert.equal(samples.at(-1), hp);
const bar = full();
trackDamage(bar, hp, 0);
trackDamage(bar, hp, 0.5);
const prior = bar.value;
trackDamage(bar, hp - 1000, 0.01);
trackDamage(bar, hp - 1000, 0.3);
assert.equal(bar.value, prior);
trackDamage(bar, hp - 900, 0.01);
assert.equal(bar.value, hp - 900);
trackDamage(bar, 0, 0.01);
trackDamage(bar, 0, 2);
assert.equal(bar.value, 0);
trackDamage(bar, maxHp, 0);
assert.equal(bar.value, maxHp);

const teams = [['newton', 'turing', 'shen'], ['darwin', 'tesla', 'gauss']];
hud.roleViews = new Map(teams.flat().map((key) => [key, { portraits: [{ key }] }]));
assert.equal(faceKey('newton', { g: true }), 'cosmos');
assert.equal(faceKey('turing', { brain: { skin: true } }), 'atCandy');
for (const pos of [0, 1, 2]) {
  hud.game = { relay: { teams, index: [pos, pos] } };
  for (const id of [0, 1]) {
    const seen = [];
    hud.medallion = (key, fighter, side, x, y, seat, out) => {
      assert.equal(side, id);
      assert.equal(out, seat < pos);
      assert.equal(faceKey(key, fighter), teams[id][seat]);
      seen.push(seat);
    };
    relayHUD({ id });
    assert.deepEqual(seen, [0, 1, 2].filter((i) => i !== pos));
  }
}
console.log('Damage delay, variable easing, re-hit, healing and relay portraits OK');
