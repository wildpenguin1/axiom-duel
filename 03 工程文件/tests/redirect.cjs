'use strict';
const assert = require('node:assert/strict');
const { Battle, field, maxHp, Armor } = require('../src/battle.js');
const { center, inside, depth } = require('../src/characters/neumann/program.js');

function match(d, hz, edge = false, side = 0) {
  const g = new Battle(true, undefined, ['neumann', 'neumann']);
  const f = g.f[side], o = g.f[1 - side];
  f.x = edge ? (d > 0 ? field.left : field.right) : 900;
  f.y = o.y = 540;
  f.d = d;
  o.d = -d;
  o.x = f.x + d * 160;
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) g.tick(1 / hz);
  };
  const until = (fn) => {
    for (let i = 0; i < hz * 2; i++) {
      if (fn()) return;
      tick();
    }
    assert.fail('timeout ' + JSON.stringify([f.seq, f.a, o.combo]));
  };
  const press = (n) => {
    g.input(f, 'atk');
    assert.equal(f.a?.n, n);
  };
  return { g, f, o, tick, until, press };
}

let combos = 0;
for (const hz of [60, 120])
  for (const side of [0, 1])
    for (const d of [-1, 1])
      for (const edge of [true, false])
        for (const when of ['early', 'between', 'late'])
          for (const [turn, dx, dy] of [['up', 0, -1], ['down', 0, 1], ['back', -d, 0]]) {
            const { f, o, tick, until, press } = match(d, hz, edge, side);
            const stick = () => { f.dx = dx; f.dy = dy; };
            const release = () => { f.dx = f.dy = 0; };
            f.auto = true;
            until(() => f.a?.n === 2 && f.a.done);
            f.auto = false;
            if (when === 'early') {
              stick();
              tick(Math.round(hz * 0.09));
              release();
            }
            until(() => !f.a);
            if (when === 'between') stick();
            tick(Math.floor(hz * 0.16));
            assert.equal(f.d, d);
            release();
            const y = f.y;
            press(3);
            if (when === 'late') {
              tick(Math.floor(hz * 0.06));
              stick();
              tick(2);
              release();
            }
            until(() => f.a.done);
            assert.equal(f.a.turn, turn);
            assert.equal(f.d, d);
            assert.equal(o.combo, 3);
            until(() => !f.a);
            assert.equal(o.y, 540 + dy * 100);
            if (turn === 'back') assert((f.x - o.x) * d >= 76 - 1e-8);
            const face = turn === 'back' ? -d : d;
            assert.equal(f.d, face);
            tick(Math.floor(hz * 0.18));
            press(4);
            assert.equal(f.d, face);
            assert.deepEqual(f.a.target, { x: o.x, y: o.y });
            until(() => !f.a);
            assert.equal(o.combo, 4);
            tick(Math.floor(hz * 0.13));
            press(5);
            until(() => f.a.done);
            assert.equal(f.y, y);
            assert.equal(o.combo, 5);
            combos++;
          }
{
  const { f, o, until, g, tick } = match(1, 120);
  f.auto = true;
  until(() => f.a?.n === 2 && f.a.hit);
  f.dx = -1;
  until(() => f.a?.n === 3 && f.a.hit);
  o.mp = 4;
  assert(g.start(o, 'dodge'));
  const x = o.x;
  tick(26);
  assert.equal(f.a?.n, 4);
  assert(!f.a.target);
  assert.equal(o.x, x);
  tick(20);
  assert.equal(o.combo, 3);
}
for (const armor of [false, true]) {
  const { f, o, until } = match(1, 60);
  if (armor) o.practiceArmor = Armor.DIAMOND;
  else o.x += 350;
  f.auto = true;
  until(() => f.a?.n === 2 && f.a.done);
  f.dx = -1;
  until(() => f.a?.n === 3 && f.a.done);
  assert.equal(f.a.d, 1);
  assert.equal(f.a.turn, 'back');
  assert(!f.bus);
  f.dx = 0;
  until(() => f.a?.n === 4);
  assert(!f.a.target);
  assert(o.x > f.x);
}
const { left, right, top, bottom } = field;
const mid = (left + right) / 2;
let checks = 0;
for (const d of [-1, 1]) {
  for (let k = 0; k < 5; k++) {
    for (const x of [left, left + 192, mid, right - 192, right]) {
      const row = k < 3 ? k : 1 + ((k === 3 ? -1 : 1) * d * (x - mid)) / (mid - left);
      const y = top + (row + 0.5) * depth;
      for (const [px, py] of [[left, bottom], [mid, top], [right, top], [mid, bottom]]) {
        const p = { x: px, y: py, d };
        assert(Math.abs(center(p, k, x) - y) < 1e-8);
        for (const sign of [-1, 1]) {
          assert(inside(p, k, { x, y: y + sign * (depth / 2 - 0.01) }));
          assert(!inside(p, k, { x, y: y + sign * (depth / 2 + 0.01) }));
          checks += 2;
        }
        const { g, f, o, tick } = match(d, 120);
        Object.assign(f, { x: px, y: py, memory: [k] });
        Object.assign(o, { x, y });
        assert(g.start(f, 'two'));
        f.dx = -d;
        f.dy = py === top ? 1 : -1;
        tick(95);
        assert.equal(o.hp, maxHp);
        tick(1);
        assert(o.hp < maxHp);
      }
    }
  }
}
console.log(combos, 'redirect combos, escape, miss, armor,', checks, 'lane boundaries, 200 live casts passed');
