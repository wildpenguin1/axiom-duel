'use strict';
const assert = require('node:assert/strict');
const { Battle, Relay, shuffleTeam, characters, maxHp } = require('../src/battle.js');
const ids = characters.map((c) => c.id),
  teams = [ids.slice(0, 3), ids.slice(0, 3).reverse()];
for (let bits = 0; bits < 8; bits++) {
  const locks = [1, 2, 4].map((n) => !!(n & bits));
  for (const pick of [0, 0.34, 0.98]) {
    const row = shuffleTeam(ids, teams[0], locks, () => pick);
    assert.equal(new Set(row).size, 3);
    row.forEach((id, i) => {
      assert(ids.includes(id));
      if (locks[i]) assert.equal(id, teams[0][i]);
    });
  }
}
for (const winners of [
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 1, 0, 1],
  [1, 0, 1, 0, 0],
]) {
  const r = new Relay(teams, [
    [true, false, true],
    [false, false, false],
  ]);
  let last;
  for (const [i, w] of winners.entries()) {
    const g = new Battle(false, undefined, r.lineup(), 2);
    r.enter(g);
    assert.equal(r.round, i + 1);
    assert.equal(g.time, 90);
    if (last)
      for (const f of g.f) {
        assert.equal(f.hp, f.id === last.winner ? last.hp : maxHp);
        assert.equal(f.mp, last.mp[f.id]);
        assert(!f.g && !f.space && !f.domain && !f.stun && !f.gates?.length);
        assert.deepEqual(f.cd, [0, 0, 0]);
      }
    const winner = g.f[w],
      loser = g.f[1 - w];
    winner.hp = [1, 1299, 1300, 4790, maxHp][i];
    winner.mp = i;
    loser.mp = 4 - i;
    winner.cd[0] = 8;
    winner.stun = 1;
    loser.hp = 3000;
    g.hurt(winner, loser, 3100, { ult: true });
    assert.equal(g.end.id, w);
    last = r.settle(g);
    if (i === winners.length - 1) assert.equal(last, null);
    else {
      assert.equal(last.hp, Math.max(1300, winner.hp));
      assert.equal(last.mp[w], Math.min(4, i + 1));
      assert.equal(last.mp[1 - w], 4 - i);
      r.advance(last);
      assert.equal(r.lineup()[w], winner.character.id);
      assert.notEqual(r.lineup()[1 - w], loser.character.id);
    }
  }
}
for (const w of [0, 1]) {
  const r = new Relay([['einstein', 'hawking', 'newton'], ['einstein', 'newton', 'hawking']], [[], []]);
  const g = new Battle(false, undefined, r.lineup());
  r.enter(g);
  const f = g.f[w];
  Object.assign(f, { space: true, mp: 2, travelCD: 5, gates: [{ x: 620 }], stun: 1 });
  g.hurt(f, g.f[1 - w], 16000);
  r.advance(r.settle(g));
  const next = new Battle(false, undefined, r.lineup());
  r.enter(next);
  const kept = next.f[w];
  assert(kept.space && !kept.travelCD && !kept.gates.length && !kept.stun);
  assert.equal(kept.mp, 2);
}
assert.equal(new Battle().time, 90);
console.log('Relay lineups, locks, health, meter and elimination passed');
// A time decision advances exactly the retiring seats, including a shared tie.
for (const index of [
  [0, 0],
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 2],
]) {
  const relay = new Relay(teams, [[], []]);
  relay.index = index.slice();
  const g = new Battle(false, undefined, relay.lineup());
  g.bot = false;
  relay.enter(g);
  g.f[0].mp = 2;
  g.time = 1 / 120;
  g.stop = 0.01;
  g.tick(1 / 120);
  assert.equal(g.time, 1 / 120);
  g.stop = 0;
  g.tick(1 / 120);
  assert.equal(g.time, 0);
  assert.equal(g.end.art, -1);
  assert.equal(g.end.id, index[0] === index[1] ? -1 : index[0] === 2 ? 1 : 0);
  const next = relay.settle(g);
  if (index.includes(2)) assert.equal(next, null);
  else {
    assert(next.both);
    relay.advance(next);
    assert.deepEqual(
      relay.index,
      index.map((i) => i + 1),
    );
    const n = new Battle(false, undefined, relay.lineup());
    relay.enter(n);
    assert.equal(n.time, 90);
    assert(n.f.every((f) => f.hp === maxHp));
    assert.equal(n.f[0].character.meter?.exit(n.f[0]) ?? n.f[0].mp, next.mp[0]);
  }
}
{
  const r = new Relay(teams, [[], []]),
    g = new Battle(false, undefined, r.lineup());
  r.enter(g);
  g.f[0].hp = 4376;
  g.f[1].hp = 4380;
  g.time = 0.002;
  g.tick(1 / 120);
  assert.equal(g.end.id, 1);
  const next = r.settle(g);
  r.advance(next);
  assert.deepEqual(r.index, [1, 0]);
  assert.equal(next.hp, 4380);
}
