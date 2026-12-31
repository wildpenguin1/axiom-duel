'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Battle, Relay, canUltimate, characters } = require('../src/battle.js');
const shots = require('../src/core/projectiles.js');
const { reflect } = require('../src/characters/shen/book.js');
function arena(enemy = 'newton', dist = 310) {
  const g = new Battle(true, undefined, ['shen', enemy]),
    [f, o] = g.f;
  f.mp = 0;
  o.x = f.x + dist;
  const wait = (t) => {
    for (let j = 0; j < Math.round(t * 120); j++) g.tick(1 / 120);
  };
  const press = (k, dt = 0.65) => {
    const key = { K: 'one', L: 'two', J: 'atk', U: 'ult' }[k.toUpperCase()];
    f[key + 'Long'] = k === k.toLowerCase();
    assert(g.start(f, key), k + ' rejected ' + [f.a?.k, f.cd, f.mp]);
    wait(dt);
  };
  return { g, f, o, press, wait };
}
const pairs = ['KL', 'Kl', 'kL', 'kl', 'LK', 'Lk', 'lK', 'lk'];
for (const [n, pair] of pairs.entries())
  test('Shen combo ' + pair, () => {
    const { g, f, o, press, wait } = arena();
    press(pair[0], 0.51);
    press(pair[1], 0.54);
    assert.deepEqual(f.pages, [n]);
    assert(f.mp <= 2);
    wait(1.11);
    assert.deepEqual(f.pages, [n]);
    assert(f.mp <= 2);
    assert(o.hp < 13000);
    assert(f.character.signature(f).length <= 8);
  });
test('Symmetry, reference is not a target, ink attacks share one mirror award', () => {
  const { g, f, o, press, wait } = arena('newton', 595);
  o.y = 550;
  press('k');
  const m = f.mirror;
  assert.equal(f.mp, 0);
  const p = reflect(m, o);
  assert.equal(p.y, 510);
  assert.equal(reflect(m, p).x, o.x);
  const y = f.y;
  for (let i = 0; i < 3; i++) {
    o.x = 2 * m.x - f.x - 88;
    o.y = 2 * m.y - f.y;
    press('J', 0.36);
    assert.equal(f.mp, 1);
  }
  assert.equal(f.y, y);
  assert(o.hp < 12700);
  const hp = o.hp;
  o.x = 1500;
  press('L');
  assert.equal(o.hp, hp);
});
test('Real hold, true two-stage cooldown and failed hits', () => {
  const { g, f, o, wait, press } = arena('newton', 390);
  f.hold = true;
  g.input(f, 'two');
  wait(0.25);
  assert.equal(f.mp, 0);
  wait(0.61);
  assert(f.mark.sound);
  assert.equal(f.mp, 1);
  f.hold = false;
  press('L', 0.3);
  assert.equal(f.mp, 1);
  assert(!f.follow);
  assert(f.cd[1] > 0);
  assert(Math.abs(f.x - o.x) < 130);
  assert.equal(f.y, o.y);
  const duel = arena('shen', 1100);
  duel.press('L');
  assert.equal(duel.f.mp, 0);
  assert.equal(duel.f.follow, 0);
});
test('Book FIFO, duplicates, mirrored players, relay and spend', () => {
  const { g, f, o, press, wait } = arena('shen', 990);
  g.free = true;
  for (const pair of ['KL', 'Kl', 'KL', 'kl', 'kL']) {
    press(pair[0]);
    press(pair[1]);
  }
  assert.deepEqual(f.pages, [1, 0, 3, 2]);
  assert.equal(f.mp, 0);
  assert.deepEqual(o.pages, []);
  const r = new Relay(
    [
      ['shen', 'gauss', 'newton'],
      ['shen', 'darwin', 'tesla'],
    ],
    [
      [true, true, true],
      [true, true, true],
    ],
  );
  g.win(f);
  r.advance(r.settle(g));
  const next = new Battle(true, undefined, r.lineup());
  r.enter(next);
  const h = next.f[0];
  assert.deepEqual(h.pages, [1, 0, 3, 2]);
  assert(!h.mirror && !h.oil.length);
  assert(canUltimate(h));
  assert(next.start(h, 'ult'));
  assert.equal(h.pages.length, 0);
  assert(!canUltimate(h));
  assert.deepEqual(f.pages, [1, 0, 3, 2]);
  next.win(h);
  r.advance(r.settle(next));
  const last = new Battle(true, undefined, r.lineup());
  r.enter(last);
  assert.deepEqual(last.f[0].pages, []);
});
test('All page counts and full scroll KO', () => {
  for (let i = 0; i <= 4; i++) {
    const { g, f, o, press, wait } = arena('newton', 188);
    f.pages = Array(i).fill(4);
    f.mp = 3 - i;
    if (i !== 4) {
      assert(!g.start(f, 'ult'));
      assert.equal(f.pages.length, i);
    }
    f.mp = 4 - i;
    press('U', 5.55);
    assert(!o.held);
    assert.equal(f.mp, 0);
    assert.equal(13000 - o.hp, 1420 + i * (255 + 212));
    assert(f.ultCD > 0);
    assert(!f.pages.length);
    f.mp = 4;
    assert(!canUltimate(f));
  }
  const { g, f, o, press } = arena('newton', 171);
  f.mp = 4;
  o.hp = 60;
  press('U', 5.2);
  assert.equal(g.end.art, 12);
});
test('Tagged arrows, no shooting through a screen, no blocking from behind', () => {
  const { g, f, o, press } = arena('gauss', 750);
  press('k');
  const arrow = shots.define('test.shen.arrow'),
    pass = shots.define('test.shen.pass', { blockable: false });
  assert(arrow.tags.includes('飞行物'));
  assert(!shots.trace(g, o, arrow, f));
  assert.equal(f.mp, 0);
  assert(shots.trace(g, o, pass, f));
  f.x = f.mirror.x + 98;
  assert(shots.trace(g, o, arrow, { x: 200, y: f.y }));
  assert(characters.every((c) => c.traits?.atk));
});
test('Future igniting projectile, Tesla discharge, Hawking suction give Shen no credit', () => {
  const kind = shots.define('test.shen.flame', { tags: ['点火'] });
  const { g, f, o, press } = arena('newton', 710);
  press('K');
  assert(shots.trace(g, o, kind, f));
  assert(f.oil.some((q) => q.burn));
  assert(!f.mp && !f.pages.length);
  const b = arena('tesla', 350);
  b.press('K', 1.14);
  assert(b.g.start(b.o, 'two'));
  b.wait(0.28);
  b.g.start(b.o, 'two');
  b.wait(0.24);
  assert(b.f.oil.some((q) => q.burn));
  const a = arena('hawking', 521);
  a.press('K');
  const size = a.f.oil.length;
  a.o.hold = true;
  a.g.start(a.o, 'two');
  a.wait(0.25);
  assert(a.f.oil.length < size);
  assert.equal(a.o.mass < 2, true);
});
test('Evasion draws distinct dodge and substitution art for both Turing skins, Neumann and Shen', (t) => {
  const calls = [];
  const capture =
    (type) =>
    (...args) => {
      calls.push([type, ...args]);
    };
  const stubs = {
    images: { skArts: { width: 1254 } },
    pi: Math.PI,
    tau: 2 * Math.PI,
    gold: '#ffd473',
    c: new Proxy({}, { get: (_, method) => capture(method) }),
    ring: capture('ring'),
    rect: capture('rect'),
    path: capture('path'),
    grad: (...args) => args,
  };
  const restore = Object.getOwnPropertyDescriptors(globalThis);
  t.after(() => {
    for (const key in stubs) {
      if (restore[key]) Object.defineProperty(globalThis, key, restore[key]);
      else delete globalThis[key];
    }
  });
  Object.assign(globalThis, stubs);
  for (const [id, skin] of [['turing', false], ['turing', true], ['neumann'], ['shen']]) {
    const f = new Battle(true, undefined, [id, 'newton']).f[0];
    if (f.brain) f.brain.skin = skin;
    const view = f.character.view();
    function render(stun, held) {
      calls.length = 0;
      view.icon({ ...f, stun, held }, 4, 51);
      assert.ok(
        calls.filter(([fn]) => ['ring', 'rect', 'path', 'fill', 'drawImage'].includes(fn)).length > 3,
        id + ' empty icon',
      );
      return JSON.stringify(calls);
    }
    const free = render(0, false),
      caught = render(0.2, false);
    assert.notEqual(free, caught, id + ' missing escape art');
    assert.equal(caught, render(0, true));
    if (id === 'neumann') {
      f.coding = true;
      assert.equal(free, render(0, false));
    }
  }
});

test('Chinese scholars share the ink finish with Chinese title and verse only', () => {
  const roles = characters.filter((c) => c.origin === 'CN');
  assert.ok(roles.some((c) => c.id === 'shen'));
  for (const role of roles) {
    const card = role.view().inkFinish;
    assert.ok(card, role.id);
    for (const field of ['title', 'verse']) {
      assert.match(card[field], /^[\p{Script=Han}，。！？、……「」\s]+$/u);
    }
    assert.equal(card.subtitle, undefined);
    for (const field of ['art', 'titleArt', 'verseArt']) assert.ok(role.images[card[field]]);
  }
});
