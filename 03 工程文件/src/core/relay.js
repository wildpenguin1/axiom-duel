'use strict';
const { maxHp } = require('./rules.js');

// A seat owns the lock, a team owns its meter. No fighter objects cross a round boundary.
function shuffleTeam(pool, order, locks, random = Math.random) {
  const free = pool.filter((id) => !order.some((pick, i) => locks[i] && id === pick));
  return order.map((pick, i) => (locks[i] ? pick : free.splice(Math.floor(random() * free.length), 1)[0]));
}
class Relay {
  constructor(teams, locks) {
    this.teams = teams.map((row) => row.slice());
    this.locks = locks.map((row) => row.slice());
    this.index = [0, 0];
    this.round = 1;
  }
  lineup() {
    return this.teams.map((row, i) => row[this.index[i]]);
  }
  enter(game) {
    game.relay = this;
    game.time = Infinity;
    game.attachRelay?.(this);
    if (!this.carry) return;
    game.f.forEach((f, i) => {
      if (f.character.meter) f.character.meter.enter(f, this.carry.mp[i]);
      else f.mp = this.carry.mp[i];
      if (i === this.carry.winner) {
        f.hp = this.carry.hp;
        f.character.restoreForm?.(f, this.carry.form);
      }
    });
  }
  settle(game) {
    const winner = game.end.id,
      loser = 1 - winner;
    if (this.index[loser] === 2) return null;
    const hp = Math.max(game.f[winner].hp, Math.round(maxHp * 0.1));
    return {
      winner,
      loser,
      hp,
      heal: hp - game.f[winner].hp,
      form: game.f[winner].character.saveForm?.(game.f[winner], game.end.art >= 0),
      mp: game.f.map((f, i) =>
        Math.min(4, (f.character.meter?.exit(f) ?? f.mp) + (i === winner && game.end.art >= 0 ? 1 : 0)),
      ),
      next: this.teams[loser][this.index[loser] + 1],
    };
  }
  advance(carry) {
    this.carry = carry;
    this.index[carry.loser]++;
    this.round++;
  }
}
module.exports = { Relay, shuffleTeam };
