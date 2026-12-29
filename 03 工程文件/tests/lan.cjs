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
        ctx.scene = 'fight';
        ctx.lan.beginRound();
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
// Choosing cannot swallow directional input, a dodge, or the other side's attacks.
{
  const peers = clients([['darwin'], ['darwin']]);
  for (const { game, lan } of peers) {
    game.prepareChoices(true);
    const [a, b] = game.f;
    const x = b.x;
    lan.apply(a, [0, 0, 12, 12], 0);
    lan.apply(b, [-127, 0, 0, 3], 0);
    game.tick(1 / 120);
    assert(a.flora && !a.a && !a.cd[1]);
    assert(b.x < x && b.selecting && !b.a && !b.auto);
    lan.apply(a, [0, 0, 0], 1);
    lan.apply(b, [0, 0, 4, 11], 1);
    assert.equal(a.a.k, 'atk');
    assert.equal(b.a.k, 'dodge');
    assert(!b.selecting && !b.flora);
  }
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
        if (t % 333 === 3 && c.game.f[k].character.chord) l.button('sow', true);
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
// FIFO transport with variable 1-3 frame delivery and small display timing errors.
// After warmup each display update should advance one frame on both peers.
{
  const peers = clients([['gauss'], ['newton']]);
  const queues = [[], []];
  let frame = 0;
  for (const [i, c] of peers.entries()) {
    c.window.LocalMatch.send = (s) => {
      const q = queues[1 - i];
      q.push([Math.max(q.at(-1)?.[0] || 0, frame + 1 + (((frame * 7 + i) % 5) % 3)), s]);
    };
    c.window.LocalMatch.poll = () => {
      let data = '';
      while (queues[i][0]?.[0] <= frame) data += 'data ' + queues[i].shift()[1] + '\n';
      return data;
    };
  }
  for (; frame < 600; frame++) {
    for (const c of peers) {
      c.time = frame / 60;
      const l = c.lan;
      l.pump();
      const before = l.frame;
      if (frame === 105) l.pad.dx = 1;
      l.step(1 / 60 + (frame % 2 ? 0.0006 : -0.0006));
      assert(l.playing);
      if (frame > 15) assert.equal(l.frame - before, 1);
      assert(l.sent - l.frame <= 3);
    }
  }
  const [a, b] = peers;
  assert.equal(a.lan.frame, b.lan.frame);
  assert.equal(a.sig(a.game), b.sig(b.game));
}
// Different refresh rates, burst delivery and recurring pauses. Each side
// runs its own simulation. Compare the recorded results at equal game ticks.
for (const [left, right] of [
  [144, 30],
  [60, 120],
  [30, 90],
  [120, 60],
]) {
  const peers = clients([['gauss'], ['hawking']]);
  const queues = [[], []],
    stamps = new Map();
  let ms = 0,
    verified = 0;
  const next = [0, 0];
  peers.forEach((c, side) => {
    const link = c.window.LocalMatch;
    link.send = (data) => {
      const queue = queues[1 - side];
      const lag = ms % 5000 < 100 ? 145 : 8 + ((ms * 17 + side * 3) % 19);
      queue.push([Math.max(ms + lag, queue.at(-1)?.[0] ?? 0), data]);
    };
    link.poll = () => {
      let events = '';
      const queue = queues[side];
      while (queue.length && queue[0][0] <= ms) events += 'data ' + queue.shift()[1] + '\n';
      return events;
    };
    const compare = c.lan.compare.bind(c.lan);
    c.lan.compare = (own, other, key, value) => {
      if (own === c.lan.checks) {
        if (stamps.has(key)) {
          assert.equal(stamps.get(key), value);
          stamps.delete(key);
          verified++;
        } else stamps.set(key, value);
      }
      compare(own, other, key, value);
    };
    c.game.time = Infinity;
  });
  for (; ms < 60000; ms++) {
    if (ms === 15200 || ms === 15800) peers[0].lan.pause();
    if (ms === 15500 || ms === 16100) peers[1].lan.pause();
    for (let side = 0; side < 2; side++) {
      if (next[side] > ms) continue;
      const dt = 1 / (side ? right : left);
      next[side] += 1000 * dt;
      const c = peers[side],
        l = c.lan;
      c.time = ms / 1000;
      l.pump();
      assert(l.playing, l.message);
      if (c.scene !== 'fight') continue;
      l.pad.dx = (side ? -1 : 1) * (ms % 800 < 400 ? 0.6 : -0.6);
      if (ms % 1400 < dt * 1000) {
        l.button('one', true);
        l.button('one', false);
      }
      l.step(dt);
      assert(l.sent - l.frame <= 9);
    }
  }
  assert(verified >= 50, [left, right, verified]);
  assert(Math.abs(peers[0].lan.frame - peers[1].lan.frame) <= 9);
  console.log('LAN jitter', left, right, verified, 'matched checkpoints');
}

// One client finishes the KO animation first. It may pause the *next* round
// while its peer is still in the result sequence or waiting for the replacement.
for (const faster of [0, 1]) {
  for (const cancel of [false, true]) {
    const pair = clients([
      ['newton', 'gauss', 'einstein'],
      ['hawking', 'einstein', 'gauss'],
    ]);
    const lead = pair[faster],
      slow = pair[1 - faster];
    for (const c of pair) {
      const g = c.game;
      g.f[1].hp = 1;
      g.hurt(g.f[0], g.f[1], 2);
      g.next = g.relay.settle(g);
      c.lan.nextFighter();
      c.scene = 'resolve';
    }
    function advance(c) {
      c.lan.pump();
      assert(c.lan.canAdvance());
      const g = c.game;
      g.relay.advance(g.next);
      c.start(false, true, g.relay);
    }
    advance(lead);
    lead.lan.pause();
    if (cancel) lead.lan.pause();
    slow.lan.pump();
    assert.equal(slow.scene, 'resolve');
    advance(slow);
    assert.equal(slow.scene, cancel ? 'fight' : 'pause');
    assert.equal(slow.scene, lead.scene);
    // A release for the previous round cannot clear this round's pause.
    slow.lan.receive(['resume', 1]);
    assert.equal(slow.scene, lead.scene);
    if (!cancel) {
      slow.lan.pause();
      lead.lan.pump();
      lead.lan.pause();
      slow.lan.pump();
      assert(pair.every((c) => c.scene === 'pause'));
      slow.lan.pause();
      lead.lan.pump();
    }
    assert(pair.every((c) => c.scene === 'fight' && c.lan.round === 2));
    for (let frame = 0; frame < 180; frame++) {
      for (const c of pair) c.lan.pump();
      for (const c of pair) c.lan.step(1 / 60);
    }
    assert.equal(lead.lan.frame, slow.lan.frame);
    assert.equal(lead.sig(lead.game), slow.sig(slow.game));
  }
}
const [host, guest] = clients([
  ['einstein', null, 'newton'],
  ['hawking', null, null],
]);
assert.equal(JSON.stringify(host.game.relay.lineup()), JSON.stringify(guest.game.relay.lineup()));
assert(!host.game.relay.teams[1][1] && !guest.game.relay.teams[0][2]);
assert(heroes.filter((id) => id !== 'einstein' && id !== 'newton').includes(host.game.relay.teams[0][1]));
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
console.log(
  'LAN: all',
  heroes.length ** 2,
  'matchups, delayed input, independent drafts, pause, carry and mismatch passed',
);
