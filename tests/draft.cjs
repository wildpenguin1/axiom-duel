'use strict';
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const { characters, shuffleTeam, Relay } = require('../src/battle.js');
const roster = fs.readFileSync('src/roster.js', 'utf8'),
  play = fs.readFileSync('src/play.js', 'utf8');
const mock = Object.create(Math);
let draws = 0;
const ctx = vm.createContext({
  characters,
  shuffleTeam,
  Relay,
  Math: mock,
  game: { train: false },
  start() {},
  clearInput() {},
});
vm.runInContext(
  roster.slice(0, roster.indexOf('function openRoster')) +
    play.slice(play.indexOf('function restartMatch'), play.indexOf('function start(train')) +
    ';this.choices=choices;',
  ctx,
);
const ids = characters.map((r) => r.id);
for (let j = 0; j < ids.length; j++) {
  for (let i = 0; i < ids.length; i++) {
    mock.random = () => {
      draws++;
      return (i + 0.5) / ids.length;
    };
    ctx.featured = j;
    ctx.choices[1] = 'hawking';
    vm.runInContext('openDraft(false);draft.pair[0]=null;acceptDraft()', ctx);
    assert.deepEqual([...ctx.choices], [ids[i], 'hawking']);
    for (const v of [i, (i + 1) % ids.length]) {
      const previous = draws;
      mock.random = () => {
        draws++;
        return (v + 0.5) / ids.length;
      };
      ctx.restartMatch();
      assert.equal(draws, previous + 1);
      assert.deepEqual([...ctx.choices], [ids[v], 'hawking']);
    }
  }
}
const row = ids.slice(0, 3),
  locks = [false, true, true],
  free = ids.filter((x) => !row.slice(1).includes(x));
for (let i = 0; i < free.length; i++) {
  const rolled = shuffleTeam(ids, row, locks, () => (i + 0.5) / free.length);
  assert.deepEqual(rolled, [free[i], ...row.slice(1)]);
}
console.log('Draft: every prior pick and equal bin, repeat allowed, pause restart and relay locks passed');
