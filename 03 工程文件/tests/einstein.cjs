'use strict';
const assert = require('node:assert/strict');
const { Battle, field, holdThreshold } = require('../src/battle.js');
const { deploy } = require('../src/characters/einstein/space.js');
function setup(space = false, role = 'newton') {
  const g = new Battle(true, undefined, ['einstein', role], 3),
    [p, o] = g.f;
  p.space = space;
  o.x = 1000;
  const run = (sec) => {
    for (let i = 0; i < Math.round(sec * 120); i++) g.tick(1 / 120);
  };
  return { p, o, g, run };
}
{
  const { p, o, g, run } = setup();
  Object.assign(p, { x: 470, mp: 2, hp: 1800, dragTime: 0.5, dragScale: 0.88 });
  p.cd[2] = 3;
  assert(g.start(p, 'two'));
  p.x = 810;
  p.mp = 3;
  p.cd[2] = 0;
  p.stun = 0.4;
  assert(g.start(p, 'two'));
  assert.equal(p.x, 470);
  assert.equal(p.mp, 3);
  assert.equal(p.cd[2], 3);
  assert.equal(p.stun, 0);
  run(0.11); // Let arrival protection expire before testing a second fatal hit.
  p.cd[1] = 0;
  p.cd[0] = 5;
  assert(g.start(p, 'two'));
  p.x = 180;
  p.mp = 0;
  g.hurt(o, p, 9000, { ult: true });
  assert.equal(p.hp, 1800);
  assert(!g.end);
  assert.equal(p.mp, 3);
  assert.equal(p.cd[0], 5);
  p.cd[1] = 0;
  g.start(p, 'two');
  p.x = 750;
  run(5.1);
  assert(!p.watch);
  assert.equal(p.x, 470);
  assert(p.cd[1] > 17);
}
for (const oldFirst of [true, false]) {
  const { p, o, g, run } = setup();
  o.x = 764;
  g.input(p, 'two');
  p.oneHeld = oldFirst;
  g.input(p, 'one');
  run(0.35);
  assert(oldFirst ? !!p.elder : !!p.young);
  assert(g.start(p, 'two'));
  g.input(p, 'one');
  run(0.22);
  assert(p.young && p.elder);
  p.cd[0] = 0;
  assert(!g.start(p, 'one'));
  p.oneHeld = false;
  g.input(p, 'atk');
  run(1);
  assert.equal(p.mp, 4);
  assert(p.elder);
  const hp = o.hp;
  o.a = { k: 'dodge', t: 0.3, len: 3, done: true };
  g.hurt(o, p, 180);
  run(0.26);
  assert(!p.elder);
  assert(o.hp < hp);
  assert.equal(o.a.k, 'dodge');
}
{
  const { g, p, o, run } = setup();
  p.mp = 4;
  p.cd[1] = 0.4;
  assert(g.start(p, 'ult'));
  assert(p.domain.runner && !p.domain.old);
  const hp = o.hp;
  run(0.6);
  assert(!p.domain.old);
  assert(!g.start(o, 'atk'));
  assert(g.start(p, 'two'));
  run(3);
  assert.equal(o.hp, hp);
  assert.equal(p.mp, 2);
  assert.equal(g.t, 0);
  run(0.55);
  assert(p.space && !p.domain);
  assert(o.hp < hp);
  assert.equal(o.combo, 1);
  assert.equal(p.cd[0], 0);
}
{
  const { g, p, o, run } = setup();
  p.mp = 4;
  o.hp = 1;
  g.start(p, 'ult');
  run(4.2);
  assert.equal(g.end.art, 3);
}
{
  const { g, p, run } = setup(true);
  p.x = 380;
  assert(g.start(p, 'two'));
  run(1.3);
  assert.equal(p.x, 380);
  p.x = 730;
  assert(g.start(p, 'two'));
  run(0.13);
  assert.deepEqual(
    p.gates.map((m) => m.x),
    [380, 730],
  );
  assert.equal(p.x, 380);
  assert.equal(p.d, 1);
  assert(p.gateBlock);
  run(1.3);
  assert.equal(p.x, 380);
  assert.equal(p.mp, 2);
  p.x = 620;
  assert(g.start(p, 'two'));
  run(0.3);
  assert.deepEqual(
    p.gates.map((m) => m.x),
    [730, 620],
  );
  assert.equal(p.x, 730);
  run(1.2);
  p.x = 1270;
  assert(g.start(p, 'two'));
  run(0.3);
  assert.deepEqual(
    p.gates.map((m) => m.x),
    [620, 1270],
  );
  assert.equal(p.x, 620);
  assert.equal(p.mp, 2);
}
// Turning back across the exit must be safe even after leaving its radius.
// The timer expiring while still on the gate is not another entry.
for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
  const { g, p, o, run } = setup(true);
  p.x = 610;
  p.y = 540;
  p.d = dx > 0 ? -1 : 1;
  deploy(g, p);
  p.x = 1480;
  deploy(g, p);
  p.dx = dx;
  p.dy = dy;
  run(0.325);
  p.dx = -dx;
  p.dy = -dy;
  run(0.325);
  assert(Math.abs(p.x - 610) < 1 && Math.abs(p.y - 540) < 1);
  p.dx = p.dy = 0;
  run(1.1);
  assert(p.gateBlock && Math.abs(p.x - 610) < 1);
  p.dx = dx;
  p.dy = dy;
  run(0.28);
  assert(!p.gateBlock);
  p.dx = -dx;
  p.dy = -dy;
  run(0.28);
  assert(p.gateBlock && Math.abs(p.x - 1480) < 45);
  assert.equal(p.safe, 0);
  assert(g.hurt(o, p, 50));
}
{
  const { g, p, o, run } = setup(true);
  p.x = 610;
  deploy(g, p);
  p.x = 1480;
  deploy(g, p);
  o.x = 1480;
  run(1 / 120);
  assert.equal(o.x, 610);
  o.x = 760;
  run(95 / 120);
  assert(o.gateBlock);
  o.x = 610;
  run(1 / 120);
  assert(o.gateBlock);
  run(0.3);
  assert.equal(o.x, 610);
  o.x = 695;
  run(1 / 120);
  assert(!o.gateBlock);
  o.x = 610;
  run(1 / 120);
  assert.equal(o.x, 1480);
}
// Deployment and normal transit work independently of the exit facing.
for (const dir of [-1, 1]) {
  const { g, p, o, run } = setup(true);
  p.x = 380;
  p.d = -dir;
  deploy(g, p);
  p.x = 860;
  p.d = dir;
  p.dx = dir;
  deploy(g, p);
  assert.equal(p.x, 380);
  assert.equal(p.d, dir);
  run(0.04);
  p.dx = 0;
  run(0.65);
  assert(Math.abs(p.x - 380) < 24 && p.gateBlock);
  p.dx = dir;
  run(0.18);
  assert(!p.gateBlock);
  p.dx = -dir;
  run(0.19);
  assert(Math.abs(p.x - 860) < 50);
  p.dx = 0;
  o.x = 380 - 60 * dir;
  o.dx = dir;
  run(0.1);
  assert(Math.abs(o.x - 860) < 25);
  assert.equal(o.d, dir);
  o.dx = 0;
  run(1);
  assert(Math.abs(o.x - 860) < 25);
  assert.equal(o.mp, 2);
  assert.equal(o.safe, 0);
  assert(g.hurt(p, o, 100));
}
for (const dy of [-1, 1]) {
  const { g, p, o, run } = setup(true);
  p.x = 380;
  deploy(g, p);
  p.x = 850;
  deploy(g, p);
  o.x = 850;
  o.y = p.y - 70 * dy;
  o.dy = dy;
  run(0.09);
  assert.equal(o.x, 380);
  o.dy = -dy;
  run(0.2);
  assert.equal(o.x, 380);
  o.dy = dy;
  run(0.59);
  assert.equal(o.x, 380);
  assert(!o.gateBlock);
  o.dy = -dy;
  run(0.35);
  assert.equal(o.x, 850);
}
{
  const { g, p, o, run } = setup(true, 'einstein');
  o.space = true;
  p.x = field.left;
  deploy(g, p);
  p.x = 860;
  deploy(g, p);
  o.x = field.left;
  deploy(g, o);
  o.x = 1200;
  deploy(g, o);
  p.dx = -1;
  run(1.2);
  assert.equal(p.x, field.left);
  assert.equal(o.x, field.left);
  p.dx = 1;
  run(0.35);
  assert(!p.gateBlock);
  p.dx = -1;
  run(0.36);
  assert(Math.abs(p.x - 860) < 35);
}
for (const bot of [false, true]) {
  const { g, p, o } = setup();
  g.bot = bot;
  g.refillOpponent = true;
  const full = o.hp;
  o.hp = 100;
  assert(g.hurt(p, o, 100, { quiet: true }));
  assert.equal(o.hp, full);
  assert(g.hurt(p, o, full + 1, { quiet: true, ult: true }));
  assert.equal(o.hp, full);
  assert.equal(o.combo, 2);
  assert.equal(o.damage, full + 101);
  assert(!g.end);
  assert(g.hurt(o, p, full, { quiet: true }));
  assert.equal(g.end.id, o.id);
}
function doors(g, p) {
  for (const x of [270, 605, 1200]) {
    p.x = x;
    deploy(g, p);
  }
  assert.deepEqual(
    p.gates.map((v) => v.x),
    [605, 1200],
  );
  p.x = 300;
  p.cd[1] = 0;
}
{
  const { g, p, o, run } = setup(true);
  doors(g, p);
  o.x = 639;
  o.dx = -1;
  run(0.1);
  assert(o.x > 1100 && !o.held);
  assert.equal(o.mp, 2);
  o.x = 800;
  o.dx = 0;
  run(0.82);
  assert(!o.gateBlock);
  Object.assign(o, { x: 618, juggled: true, z: 44, vx: -200 });
  run(0.05);
  assert.equal(o.held, 'metric');
  assert(o.x > 1100);
  run(0.7);
  assert(!o.held);
  assert.equal(p.gates.length, 2);
}
for (const index of [0, 1, -1]) {
  const { p, o, g, run } = setup(true);
  doors(g, p);
  p.hold = true;
  o.x = index === -1 ? 702 : 1550;
  assert(g.start(p, 'two'));
  run(0.53);
  assert.equal(p.gates.length, 2);
  assert.equal(p.x, 605);
  if (index === -1) {
    run(1.4);
    assert.equal(p.gates.length, 0);
    assert.equal(o.combo, 2);
    assert.equal(p.mp, 3);
    assert.equal(p.x, 1200);
    continue;
  }
  if (index === 1) run(0.51);
  assert.equal(p.gates.length, 2 - index);
  o.mp = 4;
  o.x = p.x + 106;
  o.d = -1;
  assert(g.start(o, 'ult'));
  run(0.13);
  assert.equal(p.held, 'rush');
  assert.equal(p.gates.length, 1 - index);
}
{
  const { p, o, g, run } = setup(true);
  p.mp = 4;
  o.x = 802;
  g.start(p, 'ult');
  assert(!g.hurt(o, p, 13000, { ult: true }));
  p.dx = 1;
  run(0.95);
  assert.equal(p.x, 500);
  assert(p.domain.avatar.x > o.x);
  p.dx = 0;
  p.oneHeld = true;
  g.input(p, 'one');
  run(0.32);
  assert(o.held && o.x < 650);
  assert.equal(p.mp, 1);
  run(1);
  assert(!o.held);
  p.dx = -1;
  run(0.29);
  p.dx = 0;
  const x = o.x;
  g.input(p, 'two');
  assert.equal(o.x, x);
  assert.equal(o.locked.kind, 'shards');
  assert.equal(p.mp, 2);
  run(5);
  assert(!p.space && !p.domain);
  assert.equal(p.x, 500);
}
{
  const { p, o, g, run } = setup(true);
  p.mp = 4;
  o.hp = 1;
  o.x = 743;
  g.start(p, 'ult');
  g.input(p, 'two');
  assert.equal(g.end.art, 4);
}
for (const role of ['newton', 'einstein', 'hawking'])
  for (const long of [true, false]) {
    const { g, o, p, run } = setup(false, role);
    o.g = role === 'newton';
    o.oneHeld = o.hold = true;
    assert.equal(o.character.longPress, holdThreshold);
    g.input(o, o.g ? 'two' : 'one');
    run(long ? holdThreshold + 0.01 : holdThreshold - 0.04);
    o.oneHeld = o.hold = false;
    run(0.095);
    if (o.g) assert.equal(!!o.air, long);
    if (role === 'einstein') assert(long ? o.elder : o.young);
    if (role === 'hawking') assert(o.orb && o.orb.x < 1000 && o.orb.travel > 0);
  }
{
  const { p, g, run } = setup();
  p.mp = 4;
  assert(g.start(p, 'ult'));
  const initial = p.walk;
  p.dx = 1;
  run(0.24);
  assert(p.moving && p.walk > initial);
  p.dx = 0;
  const stopped = p.walk;
  run(0.1);
  assert(!p.moving && p.walk === stopped);
  p.dy = -1;
  run(0.1);
  assert(p.moving && p.walk > stopped);
  p.y = field.top;
  const wall = p.walk;
  run(0.1);
  assert(!p.moving && p.walk === wall);
}
for (const mode of ['manual', 'timeout', 'fatal']) {
  const { p, o, g, run } = setup();
  p.hp = 500;
  assert(g.start(p, 'two'));
  p.x += 230;
  if (mode === 'manual') assert(g.start(p, 'two'));
  if (mode === 'timeout') run(5);
  if (mode === 'fatal') g.hurt(o, p, 700);
  assert.equal(p.recalled, 1);
  assert(p.wake > 0.09 && p.wake <= 0.1);
  assert(!g.hurt(o, p, 700, { grab: true }));
  p.dx = 1;
  run(0.075);
  assert(!g.hurt(o, p, 700));
  assert.equal(p.hp, 500);
  run(0.035);
  assert(g.hurt(o, p, 50));
  assert.equal(p.hp, mode === 'fatal' ? 451 : 450); // Fatal recall retains combo scaling.
}
{
  const { p, o, g } = setup();
  g.start(p, 'two');
  g.start(p, 'two');
  assert(g.start(p, 'atk'));
  assert(!p.wake && g.hurt(o, p, 50));
}
for (const returning of [false, true]) {
  const { p, o, g } = setup();
  o.x = 1290;
  o.y = returning ? field.top : p.y;
  g.input(p, 'one');
  let wall = false,
    launched = false,
    contact = false;
  for (let n = 0; n < 700; n++) {
    g.tick(1 / 120);
    const y = p.young;
    if (y?.x === field.right) wall = true;
    if (y?.back && returning) o.y = p.y;
    if (y?.stage && !contact) {
      assert.equal(!!y.back, returning);
      contact = true;
    }
    if (o.z > 55) launched = true;
  }
  assert.equal(wall, returning);
  assert(contact && launched && !p.young);
  assert.equal(o.hp, 13000 - 1276);
  assert.equal(p.mp, 3);
}
{
  const { p, o, g, run } = setup();
  o.x = 820;
  g.input(p, 'one');
  run(0.52);
  assert.equal(o.combo, 1);
  assert(g.start(o, 'dodge'));
  run(1.4);
  assert.equal(o.hp, 12700);
}
console.log('Einstein, portals, domains and input checks passed');
