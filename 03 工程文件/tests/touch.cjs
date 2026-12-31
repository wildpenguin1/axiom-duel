'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { Battle } = require('../src/battle.js');
const play = fs.readFileSync('src/play.js', 'utf8');
const input = play.slice(play.indexOf('function move()'), play.indexOf('window.onkeydown ='));
const controls = play.slice(play.indexOf('const controls ='), play.indexOf('const views ='));
function setup(role) {
  const events = {},
    window = {
      ontouchstart: null,
      addEventListener(type, fn) {
        events[type] = fn;
      },
    };
  const surface = {
    addEventListener(type, fn) {
      events[type] = fn;
    },
    setPointerCapture() {
      throw Error('Capture unavailable');
    },
    getBoundingClientRect() {
      return { left: 160, top: 0, width: 1280, height: 720 };
    },
  };
  const game = new Battle(true, undefined, [role, 'newton']);
  const pointers = new Map();
  const ctx = vm.createContext({
    game,
    pointers,
    window,
    canvas: surface,
    navigator: { maxTouchPoints: 5 },
    keys: new Set(),
    joy: { x: 144, y: 559 },
    abs: Math.abs,
    lan: { playing: false },
    localSide: () => 0,
    unlock() {},
    performance,
    scene: 'fight',
    time: 0,
    intro: 0,
    hot: [],
  });
  vm.runInContext(fs.readFileSync('src/touch.js', 'utf8') + '\n' + controls + '\n' + input, ctx);
  function finger(identifier, x, y) {
    return { identifier, clientX: x + 160, clientY: y, target: surface };
  }
  function send(type, touches, changedTouches) {
    events[type]({ type, touches, changedTouches });
  }
  return { game, p: game.f[0], finger, send, surface, events, pointers };
}
for (const id of ['gauss', 'newton', 'hawking', 'einstein']) {
  const { p, game, finger, send, surface, events, pointers } = setup(id);
  const joy = finger(1, 206, 559),
    atk = finger(2, 1162, 602);
  const pointer = { pointerId: 1, pointerType: 'touch', clientX: 366, clientY: 559 };
  surface.onpointerdown(pointer);
  assert.equal(pointers.size, 0);
  send('touchstart', [joy, atk], [joy, atk]);
  assert.equal(pointers.size, 2);
  assert(p.auto && p.dx === 1);
  surface.onlostpointercapture({ ...pointer, buttons: 0 });
  events.pointercancel(pointer);
  const left = finger(1, 82, 559);
  send('touchmove', [left, atk], [left]);
  assert(p.auto && p.dx === -1);
  const second = finger(3, 1162, 602);
  send('touchstart', [left, atk, second], [second]);
  send('touchend', [left, second], [atk]);
  assert(p.auto);
  send('touchcancel', [left], [second]);
  assert(!p.auto && p.dx === -1);
  const x = p.x;
  for (let i = 0; i < 100; i++) game.tick(1 / 120);
  assert(p.x < x && !p.a);
  send('touchend', [], [left]);
  assert(!p.dx && !p.dy && !pointers.size);
  // A missing end event must not let a stale stick override the next thumb.
  send('touchstart', [joy], [joy]);
  const next = finger(4, 82, 559);
  send('touchstart', [next], [next]);
  assert(p.dx === -1 && pointers.size === 1);
  send('touchstart', [next, joy], [joy]);
  assert.equal(p.dx, -1);
  send('touchend', [joy], [next]);
  assert.equal(p.dx, 1);
  send('touchcancel', [], [joy]);
  assert(!p.dx && !pointers.size);
  // Capture failure must not drop mouse input or leave a stuck press.
  surface.onpointerdown({ ...pointer, pointerType: 'mouse' });
  assert.equal(p.dx, 1);
  events.pointerup(pointer);
  assert(!p.dx && !pointers.size);
}
{
  const { p, game, finger, send, pointers } = setup('gauss');
  const one = finger(1, 990, 609),
    two = finger(2, 1042, 473);
  send('touchstart', [one], [one]);
  send('touchend', [], [one]);
  assert.equal(p.nodes.length, 1);
  for (let i = 0; i < 40; i++) game.tick(1 / 120);
  send('touchstart', [two], [two]);
  for (let i = 0; i < 22; i++) game.tick(1 / 120);
  assert(p.wave.ride);
  send('touchcancel', [], [two]);
  assert(!p.hold && !pointers.size);
  for (let i = 0; i < 260; i++) game.tick(1 / 120);
  assert(!p.wave && !p.air && !p.a && !p.z);
  const stick = finger(2, 206, 559);
  send('touchstart', [stick], [stick]);
  const x = p.x;
  game.tick(1 / 120);
  assert(p.x > x);
}
for (const reverse of [false, true]) {
  const { p, game, finger, send } = setup('mendel');
  const a = finger(1, 990, 609),
    b = finger(1, 1042, 473);
  const [from, to] = reverse ? [b, a] : [a, b];
  send('touchstart', [from], [from]);
  send('touchcancel', [], [from]);
  assert.equal(p.traits, 0);
  send('touchstart', [from], [from]);
  send('touchend', [], [from]);
  assert.equal(p.traits, reverse ? 1 : 2);
  assert.equal(p.stock, 3);
  for (let i = 0; i < 3; i++) {
    send('touchstart', [from], [from]);
    if (i !== 1) send('touchmove', [to], [to]);
    send('touchend', [], [to]);
    assert.equal(p.plants.length, i + 1);
    assert.equal(p.plants[i].kind, reverse ? 1 : 2);
    for (let j = 0; j < 34; j++) game.tick(1 / 120);
  }
  send('touchstart', [from], [from]);
  send('touchend', [], [from]);
  assert.equal(p.traits, 0);
  assert.equal(p.stock, 0);
}
for (const [dx, dy, turn] of [[0, -1, 'up'], [0, 1, 'down'], [-1, 0, 'back']]) {
  const { game, p, finger, send } = setup('neumann');
  const o = game.f[1];
  o.x = p.x + 155;
  const stick = finger(1, 144, 559);
  const flick = finger(1, 144 + dx * 62, 559 + dy * 62);
  const atk = finger(2, 1162, 602);
  const advance = (n) => {
    for (let i = 0; i < n; i++) game.tick(1 / 120);
  };
  send('touchstart', [stick, atk], [stick, atk]);
  advance(53);
  send('touchmove', [flick, atk], [flick]);
  advance(5);
  send('touchend', [atk], [flick]);
  advance(29);
  assert.equal(p.a.turn, turn);
  assert.equal(o.combo, 3);
  send('touchend', [], [atk]);
  advance(30);
  assert(!p.a);
  send('touchstart', [atk], [atk]);
  assert.equal(p.a.n, 4);
  advance(70);
  send('touchend', [], [atk]);
  assert.equal(o.combo, 5);
}
// Keep the left thumb down through both taps. Choosing a new icon consumes
// the button press; holding the attack icon must not start a normal attack.
for (const [i, [x, y]] of [
  [1162, 602],
  [990, 609],
  [1042, 473],
  [1183, 419],
].entries()) {
  const { game, p, finger, send } = setup('neumann');
  const stick = finger(1, 144, 502),
    first = finger(2, 990, 609),
    pick = finger(3, x, y);
  p.mp = 4;
  send('touchstart', [stick], [stick]);
  send('touchstart', [stick, first], [first]);
  send('touchend', [stick], [first]);
  assert(p.coding);
  send('touchstart', [stick, pick], [pick]);
  for (let j = 0; j < 36; j++) game.tick(1 / 120);
  assert.deepEqual(p.memory, [i]);
  assert(!p.auto && !p.a && !p.coding && !p.programs.length);
  assert(p.dy < 0 && p.mp === 4);
  send('touchend', [], [stick, pick]);
}
console.log('Multi-touch continuity, release, cancel, move, mouse fallback and Gauss ride passed');
