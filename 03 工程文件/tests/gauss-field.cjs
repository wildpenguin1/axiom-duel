'use strict';
const assert = require('node:assert/strict');
const { Battle, Armor, maxHp } = require('../src/battle.js');
const { bell } = require('../src/characters/gauss/config.js');
const { sheltered, outside } = require('../src/characters/gauss/territory.js');
const { detonate } = require('../src/characters/hawking/blackhole.js');
const { seed } = require('../src/characters/mendel/garden.js');

function setup(enemy = 'newton', side = 0, hz = 120) {
  const g = new Battle(true, undefined, side ? [enemy, 'gauss'] : ['gauss', enemy]);
  const f = g.f[side], o = g.f[1 - side];
  const x = (v) => side ? 1800 - v : v;
  Object.assign(f, {
    x: x(500), y: 510, fieldLife: 8, fieldPulse: 1 / 6,
    nodes: [{ x: x(400), y: 450 }, { x: x(600), y: 450 }, { x: x(500), y: 630 }],
  });
  Object.assign(o, { x: x(1500), y: 625 });
  const tick = (n = 1) => { for (let i = 0; i < n; i++) g.tick(1 / hz); };
  return { g, f, o, x, tick };
}
function free(o) {
  assert(!o.stun && !o.held && !o.down && !o.juggled && !o.vx && !o.z && !o.vz);
}

for (const side of [0, 1]) {
  for (const opts of [{}, { skill: true }, { periodic: true }, { ult: true }, { grab: true }]) {
    const { g, f, o, x } = setup('newton', side);
    assert(sheltered(f) && outside(f, o));
    assert(!g.hurt(o, f, 250, opts));
    assert.equal(f.hp, maxHp);
    assert.equal(o.mp, 2);
    assert(!f.combo);
    o.x = x(520); o.y = 500;
    assert(g.hurt(o, f, 250, opts));
    assert.equal(f.hp, maxHp - 250);
  }
  for (const inside of [false, true]) {
    const { g, f, o, x } = setup('hawking', side);
    const origin = { id: o.id, x: x(inside ? 520 : 610), y: 510, m: 1 };
    if (!inside) Object.assign(o, { x: x(510), y: 500 });
    detonate(g, o, origin);
    assert.equal(f.hp < maxHp, inside, 'blast origin');
    assert.equal(!!o.implosion, inside);
  }
  for (const inside of [false, true]) for (const kind of [0, 1, 2, 3]) {
    const { f, o, x, tick } = setup('mendel', side);
    if (!inside) Object.assign(o, { x: x(510), y: 500 });
    const p = seed({ x: x(inside ? 510 : 610), y: 510 }, kind);
    p.t = p.grow;
    o.plants = [p];
    tick(50);
    assert.equal(f.hp < maxHp, inside, 'plant origin ' + kind);
    assert.equal(!!f.held, inside && !!(kind % 2));
  }
  for (const inside of [false, true]) {
    const { g, f, o, x, tick } = setup('newton', side);
    o.g = true;
    o.x = x(inside ? 580 : 720); o.y = f.y;
    g.up(o);
    assert(g.start(o, 'atk'));
    tick(19);
    o.x = x(inside ? 720 : 510);
    tick(25);
    assert.equal(f.hp < maxHp, inside, 'shot source stays at release');
  }
  for (const hz of [30, 60, 120]) {
    for (const count of [0, 75]) {
      const { g, f, o, tick } = setup('newton', side, hz);
      f.count = count;
      f.d *= -1;
      f.auto = true;
      o.dy = -1;
      tick(Math.round(hz * 0.25));
      assert.equal(o.hp, maxHp - 205);
      assert(o.y < 566);
      o.dy = 0;
      tick(Math.round(hz * 1.5));
      assert.equal(o.combo, 6);
      assert.equal(f.count, count + 6);
      free(o);
      assert.equal(g.stop, 0);
    }
    const { g, f, o, x, tick } = setup('newton', side, hz);
    f.d *= -1;
    assert(g.start(f, 'two'));
    let turn = false, apex = 0;
    for (let i = 0; i < hz * 4; i++) {
      if (i === Math.floor(hz * 0.4)) o.y = 435;
      if (i === Math.floor(hz * 0.7)) o.x = x(1350);
      tick();
      const w = f.wave;
      if (!w) continue;
      assert(w.tracking && !w.carrying);
      free(o);
      if (!turn && w.back) {
        turn = true;
        apex = w.x;
        assert.equal(w.y, o.y);
        assert.equal(Math.abs(w.x - o.x), bell.radius);
        assert(w.terms >= 2);
      }
      if (turn) assert(Math.abs(w.x - f.x) <= Math.abs(apex - f.x));
    }
    assert(turn && !f.wave && f.count > 1 && f.count <= 10);
    assert.equal(maxHp - o.hp, f.count * 80);
  }
}
{
  const { f, o, g, tick } = setup();
  assert(g.start(f, 'atk'));
  assert(g.start(o, 'one'));
  const action = o.a;
  tick(17);
  assert(o.hp < maxHp && o.a === action && !o.stun);
  assert(!f.armorFlash && !g.stop);
}
for (const reason of ['entry', 'exit', 'timeout', 'flat']) {
  const { g, f, o, tick } = setup();
  f.seq = 2; f.chain = 0.5;
  assert(g.start(f, 'atk'));
  tick(10);
  if (reason === 'entry') {
    f.nodes[1].x = 840;
    Object.assign(o, { x: 675, y: 510 });
  }
  if (reason === 'exit') f.x = 820;
  if (reason === 'timeout') f.fieldLife = 0.01;
  if (reason === 'flat') f.nodes[2] = { x: 540, y: 450 };
  tick(17);
  if (reason === 'entry') assert(o.juggled && o.stun && o.vz > 0);
  else {
    assert.equal(o.hp, maxHp);
    assert(g.hurt(o, f, 250));
  }
}
{
  const { g, f, o, tick } = setup();
  f.hold = true;
  assert(g.start(f, 'two'));
  let guided = false, left = false, furthest = 0;
  for (let i = 0; i < 360; i++) {
    tick();
    if (!f.wave) continue;
    assert.equal(f.a.armor, Armor.HARD);
    guided ||= f.wave.tracking;
    left ||= !f.wave.tracking && f.x > 630;
    furthest = Math.max(furthest, f.x);
  }
  assert(guided && left && !f.wave && !f.a);
  assert.equal(furthest, 920);
  assert.equal(f.x, 500);
  assert.equal(f.y, 510);
  assert.equal(o.hp, maxHp);
}
{
  const { g, f, o, tick } = setup();
  assert(g.start(f, 'two'));
  tick(14);
  assert(f.wave.tracking);
  Object.assign(o, { x: 555, y: 510 });
  tick(2);
  assert(!f.wave.tracking && f.wave.carrying && o.juggled);
}
{
  const { g, f, o, tick } = setup();
  f.nodes = []; f.fieldLife = 0;
  o.x = 1040; o.y = f.y;
  assert(g.start(f, 'two'));
  tick(270);
  assert.equal(o.hp, maxHp);
}
// A moving opponent can keep attacking or just walk through the tail.
{
  const { g, f, o, tick } = setup();
  o.x = 1210; o.y = 620;
  assert(g.start(f, 'two'));
  tick(75);
  assert(f.wave.tracking && !f.wave.terms);
  assert(g.start(o, 'atk'));
  const act = o.a;
  tick(19);
  assert(o.hp < maxHp && o.a === act && !g.stop);
  free(o);
  o.dy = -1;
  tick(60);
  // The normal's own recovery leaves forty full steps to move.
  assert(Math.abs(o.y - (620 - 40 * 280 / 120)) < 1e-6);
  free(o);
}
// The long press loses pursuit on the very tick the rider leaves the triangle.
{
  const { g, f, o, tick } = setup();
  f.hold = true;
  o.x = 837; o.y = 510;
  assert(g.start(f, 'two'));
  let lifted = false;
  for (let i = 0; i < 180; i++) {
    tick();
    if (f.wave) assert.equal(f.wave.tracking, outside(f, o));
    if (o.juggled) lifted = true;
  }
  assert(lifted);
}
console.log('Triangle: origins, air, quiet strikes, steering, tail reversal, ride and boundary changes passed');
