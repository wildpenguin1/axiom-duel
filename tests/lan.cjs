'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { Battle, Relay, shuffleTeam, characters } = require('../src/battle.js');
const code = fs.readFileSync('src/lan.js', 'utf8');
const heroes = characters.map((c) => c.id);
const controls = ['atk', 'one', 'two', 'ult', 'dodge'].map((k) => [k]);
function clients(teams) {
  const queues = [[], []];
  const sides = [0, 1].map((side) => {
    const ctx = vm.createContext({
      time: 0,
      performance,
      heroes,
      controls,
      shuffleTeam,
      Relay,
      pi: Math.PI,
      window: {
        LocalMatch: {
          close() {},
          send(s) {
            queues[1 - side].push(s);
          },
          poll() {
            return queues[side]
              .splice(0)
              .map((s) => 'data ' + s + '\n')
              .join('');
          },
        },
      },
      choices: [],
      keys: new Set(),
      pointers: new Map(),
      hot: [],
      bus: null,
      picker: null,
      start(train, reset, relay) {
        ctx.game = new Battle(false, undefined, relay ? relay.lineup() : ctx.choices);
        relay?.enter(ctx.game);
        ctx.lan.beginRound();
        ctx.scene = 'fight';
      },
      clearInput() {
        ctx.lan.release();
      },
    });
    vm.runInContext(code + ';this.lan=lan;this.sig=duelSignature', ctx);
    const l = ctx.lan;
    l.open();
    l.side = side;
    l.mode = teams[0].length;
    l.select();
    l.seats = teams[side];
    l.ready();
    return ctx;
  });
  assert(queues.every((q) => q.every((s) => s === '["ready"]')));
  for (const c of sides) c.lan.pump();
  for (const c of sides) {
    c.lan.pump();
    assert(c.lan.playing && !c.game.bot);
  }
  return sides;
}
for (let i = 0; i < heroes.length; i++)
  for (let j = 0; j < heroes.length; j++) {
    const sides = clients([[heroes[i]], [heroes[j]]]);
    for (const c of sides) {
      c.game.f[0].x = 510;
      c.game.f[1].x = 760;
      c.game.f.forEach((f) => (f.character.meter ? f.character.meter.enter(f, 4) : (f.mp = 4)));
    }
    for (let n = 0; n < 2600; n++) {
      for (let k = 0; k < 2; k++) {
        const c = sides[k],
          l = c.lan;
        c.time += 1 / 60;
        if ((n + 13 * k) % 77 < 4) continue;
        l.pump();
        assert(l.playing, l.message);
        l.pad.dx = (k ? -1 : 1) * (n % 113 < 65 ? 1 : 0);
        const t = n + 19 * k;
        if (t % 67 === 10) l.button('atk', true);
        if (t % 67 === 42) l.button('atk', false);
        if (t % 299 === 20) l.button('one', true);
        if (t % 299 === 34) l.button('one', false);
        if (t % 211 === 65) {
          l.button('two', true);
          l.button('two', false);
        }
        if (t % 639 === 80) {
          l.button('ult', true);
          l.button('ult', false);
        }
        if (t % 307 === 180) {
          l.button('dodge', true);
          l.swipe(80, 15);
          l.button('dodge', false);
        }
        l.step(1 / 60);
      }
      const [a, b] = sides;
      if (a.lan.frame === b.lan.frame) assert.equal(a.sig(a.game), b.sig(b.game));
      if (a.game.end && b.game.end) break;
    }
    const [a, b] = sides;
    assert(a.lan.frame > 120 && Math.abs(a.lan.frame - b.lan.frame) <= 2);
  }
const [host, guest] = clients([
  ['einstein', null, 'newton'],
  ['hawking', null, null],
]);
assert.equal(JSON.stringify(host.game.relay.lineup()), JSON.stringify(guest.game.relay.lineup()));
assert(!host.game.relay.teams[1][1] && !guest.game.relay.teams[0][2]);
assert(['hawking', 'gauss'].includes(host.game.relay.teams[0][1]));
assert.equal(guest.game.relay.teams[1][0], 'hawking');
guest.lan.pause();
host.lan.pump();
assert.equal(host.scene, 'pause');
guest.lan.pause();
host.lan.pump();
assert.equal(host.scene, 'fight');
for (const c of [host, guest]) {
  const l = c.lan,
    g = c.game;
  g.f[0].space = true;
  g.hurt(g.f[0], g.f[1], 20000, { ult: true });
  g.next = g.relay.settle(g);
  l.nextFighter();
}
for (const c of [host, guest]) {
  const l = c.lan,
    g = c.game;
  l.pump();
  assert(l.canAdvance());
  g.relay.advance(g.next);
  c.start(false, true, g.relay);
  assert(c.game.f[0].space);
  assert.equal(l.round, 2);
  assert(!c.game.bot);
}
host.lan.step(1 / 60);
guest.lan.pump();
guest.lan.step(1 / 60);
host.lan.pump();
host.lan.step(1 / 60);
assert.equal(host.sig(host.game), guest.sig(guest.game));
host.lan.send('verify', 99, 'wrong');
guest.lan.hashes.set(99, 'correct');
guest.lan.pump();
assert(!guest.lan.playing);
console.log('LAN: all 16 matchups, delayed input, independent drafts, pause, carry and mismatch passed');
