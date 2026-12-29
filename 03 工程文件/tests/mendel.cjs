'use strict';
const assert = require('node:assert/strict');
const { Battle, characters, Armor, armorOf, maxHp } = require('../src/battle.js');
const { grid, offspring } = require('../src/characters/mendel/experiment.js');
const { seed } = require('../src/characters/mendel/garden.js');
function make(enemy = 'newton') {
  const g = new Battle(true, undefined, ['mendel', enemy]),
    [f, o] = g.f;
  f.x = 600;
  o.x = 717;
  const run = (t) => {
    for (let j = 0; j < Math.round(t * 120); j++) g.tick(1 / 120);
  };
  return { g, f, o, run };
}
for (let traits = 0; traits < 4; traits++) {
  const board = grid(900, traits);
  const freq = [0, 1, 2, 3].map((i) => board.filter((p) => p.kind === (traits ^ i)).length);
  assert.deepEqual(freq, [9, 3, 3, 1]);
  const sample = { pollen: 523, cd: [6, 6, 9] };
  const counts = [0, 0, 0, 0];
  for (let n = 0; n < 8000; n++) {
    offspring(sample, { all: board });
    const [a, b] = sample.plants;
    assert(a.x !== b.x || a.y !== b.y);
    for (const p of sample.plants) counts[p.kind ^ traits]++;
  }
  for (let i = 0; i < 4; i++) assert(Math.abs(counts[i] - 1000 * freq[i]) < 220);
  for (let extras = 0; extras <= 3; extras++) {
    const { g, f, o, run } = make();
    f.traits = traits;
    f.mp = 4;
    f.stock = 0;
    f.cd = [6, 6, 9];
    f.plants = Array.from({ length: extras }, (_, k) => seed(f, k));
    o.x = 1420;
    assert(g.start(f, 'ult'));
    const a = f.a;
    assert.equal(armorOf(f), Armor.DIAMOND);
    assert.equal(f.mp, 0);
    assert.equal(a.all.length, 16 + extras);
    assert.equal(f.plants.length, 0);
    g.strikeProps(o, () => true, 5000);
    assert.equal(a.all.length, 16 + extras);
    g.hurt(o, f, 500, { grab: true });
    assert.equal(f.hp, maxHp - 500);
    assert.equal(f.a, a);
    run(1.7);
    assert.equal(o.held, 'vine');
    assert(Math.abs(o.x - a.x) < 2);
    run(1.1);
    assert.equal(o.held, 'vine');
    assert.equal(o.z, 0);
    run(3);
    assert.equal(a.stage, 6);
    assert.equal(o.combo, 6);
    assert.equal(f.a, null);
    assert.equal(f.stock, 3);
    assert.equal(f.cd[0] + f.cd[1], 0);
    assert(f.cd[2] > 0);
    assert.equal(f.plants.length, 2);
    assert.equal(f.mp, 0);
    assert(!o.held);
    assert(f.plants.every((p) => p.t < p.grow && board.some((b) => b.kind === p.kind)));
  }
}
{
  const { g, f, run } = make();
  for (let k = 0; k < 3; k++) {
    assert(g.start(f, 'sow'));
    run(0.3);
  }
  assert(!g.start(f, 'sow'));
  assert.equal(f.stock, 0);
  assert.equal(f.plants.length, 3);
  const t = f.cd[0];
  assert(g.start(f, 'one'));
  assert(g.start(f, 'two'));
  assert.equal(f.traits, 3);
  assert.equal(f.cd[0], t);
  assert(f.plants.every((p) => !p.kind));
  f.character.recharge(f);
  assert(!g.start(f, 'sow'));
  assert.equal(f.stock, 3);
}
for (const role of characters) {
  const { g, f, o, run } = make(role.id);
  f.plants = [seed(f, 0)];
  f.x = 270;
  o.auto = true;
  run(1.12);
  assert.equal(f.plants.length, 0, role.id);
  assert.equal(o.mp, o.character.meter ? 0 : 2);
  f.plants = [seed(f, 0)];
  f.plants[0].t = 3;
  g.strikeProps(o, () => true, 1000);
  assert.equal(f.plants[0].hp, 300);
}
for (let k = 0; k < 4; k++) {
  const { g, f, o, run } = make();
  f.traits = k;
  f.mp = 0;
  assert(g.start(f, 'sow'));
  run(k >= 2 ? 1.17 : 2.96);
  assert.equal(o.hp, maxHp);
  run(4);
  assert(o.hp < maxHp);
  assert.equal(f.mp, 1);
  assert(!o.held);
  assert.equal(f.plants.length, 0);
}
{
  const { g, f, o, run } = make();
  f.mp = 4;
  g.start(f, 'ult');
  run(1.3);
  const mp = o.mp;
  for (const t of [0, 0.7, 1.9]) {
    run(t);
    assert.equal(o.held, 'vine');
    assert(!g.start(o, 'dodge'));
    assert.equal(o.cd[2], 0);
    assert.equal(o.mp, mp);
    assert(f.bind);
  }
  for (let j = 0; j < 120 && o.held; j++) run(1 / 120);
  assert(!o.held && !f.bind);
  assert(g.start(o, 'dodge'));
  assert.equal(o.mp, mp - 1);
}
{
  const { g, f, o, run } = make();
  f.mp = 4;
  f.hp = 1;
  g.start(f, 'ult');
  run(0.36);
  g.hurt(o, f, 500);
  assert.equal(g.end.id, 1);
  assert(!f.a && !f.plants.length && !f.bind);
}
{
  const { g, f, o, run } = make();
  f.mp = 4;
  o.hp = 1000;
  g.start(f, 'ult');
  run(6);
  assert.deepEqual(g.end, { id: 0, art: 6 });
}
{
  const { g, f, run } = make();
  f.traits = 2;
  g.start(f, 'sow');
  run(5.9);
  assert.equal(f.stock, 2);
  run(0.5);
  assert.equal(f.stock, 3);
}

// A four-hit string must connect at both edges in either facing direction.
// In particular the collision is not a single sample at the start of flight.
for (const side of [-1, 1]) {
  for (const gap of [12, 210, 240, 244]) {
    const { f, o, run } = make();
    f.d = side;
    o.x = f.x + gap * side;
    f.auto = true;
    run(1.56);
    assert.equal(o.combo, 4);
    assert.equal(maxHp - o.hp, 1158);
  }
}
{
  const { g, f, o, run } = make();
  o.x = f.x + 245;
  assert(g.start(f, 'atk'));
  run(0.27);
  assert.equal(o.hp, maxHp);
  assert(!f.a.contact);
}
{
  const { g, f, o, run } = make();
  o.x = f.x + 225;
  o.y = f.y + 85;
  assert(g.start(f, 'atk'));
  run(0.13);
  assert.equal(o.hp, maxHp);
  o.y = f.y;
  run(0.13);
  assert.equal(maxHp - o.hp, 205);
  assert.equal(f.a.contact.x, f.x + 225);
  assert.equal(o.combo, 1);
}

// Damage through a real vine remains possible until it expires. Punches must
// not move the victim, steal the bind, or grant a second skill point.
for (const kind of [1, 3]) {
  const caught = (id) => {
    const s = make(id);
    s.f.plants = [seed(s.f, kind)];
    for (let j = 0; j < 450 && !s.o.held; j++) s.run(1 / 120);
    assert.equal(s.o.held, 'vine');
    return s;
  };
  for (const role of characters) {
    const { g, o, f } = caught(role.id);
    const mp = o.mp;
    assert(!g.start(o, 'dodge'), role.id);
    assert(o.held === 'vine' && f.bind);
    assert.equal(o.mp, mp);
    assert.equal(o.cd[2], 0);
  }
  {
    const { f, o, g, run } = caught();
    const hp = o.hp, mp = f.mp;
    f.auto = true;
    run(0.67);
    assert.equal(o.combo, 3);
    assert.equal(hp - o.hp, 440);
    assert.equal(f.mp, mp);
    assert.equal(o.held, 'vine');
    assert(!o.vx && !o.vz && !o.juggled);
    f.auto = false;
    const meter = o.mp;
    assert(!g.start(o, 'dodge'));
    assert.equal(o.mp, meter);
    assert.equal(o.cd[2], 0);
    assert(o.held === 'vine' && f.bind);
    for (let j = 0; j < 120 && o.held; j++) run(1 / 120);
    assert(!o.held && !f.bind);
    assert(g.start(o, 'dodge'));
    assert.equal(o.mp, meter - 1);
  }
  {
    const { f, o, g, run } = caught();
    const hp = o.hp;
    f.plants.push({ ...seed(o, 0), t: 3 });
    run(0.52);
    assert(o.hp < hp && o.held === 'vine');
    assert(g.start(f, 'atk'));
    o.hp = 1;
    run(0.34);
    assert.equal(g.end.id, f.id);
    assert.equal(g.end.art, -1);
    assert(!o.held && !f.bind);
  }
  {
    const { f, o, g, run } = caught();
    f.seq = 3;
    f.chain = 0.5;
    const hp = o.hp;
    assert(g.start(f, 'atk'));
    run(0.42);
    assert(o.hp < hp && o.held === 'vine' && !o.vz && !o.vx);
    run(1.05);
    assert(!f.bind && !o.held);
  }
}
// Only planting has hard armor. Taking damage and losing an action are independent.
for (const attack of [{}, { skill: true }, { grab: true }]) {
  const { g, f, o, run } = make();
  assert(g.start(f, 'one') && g.start(f, 'two'));
  assert.equal(armorOf(f), Armor.NONE);
  assert(g.start(f, 'sow'));
  assert.equal(armorOf(f), Armor.HARD);
  run(0.12);
  assert(g.hurt(o, f, 100, attack));
  assert.equal(f.hp, maxHp - 100);
  assert.equal(f.a?.k, attack.skill || attack.grab ? undefined : 'sow');
  run(0.3);
  assert.equal(armorOf(f), Armor.NONE);
}
for (let k = 0; k < 4; k++) {
  const { g, f, o } = make();
  const p = seed(f, k);
  f.plants = [p];
  assert.equal(p.grow, k < 2 ? 3 : 1.2);
  assert.equal(p.hp, k % 2 ? 180 : 300);
  g.strikeProps(o, () => true, 180);
  assert.equal(f.plants.length, k % 2 ? 0 : 1);
  const adult = seed(f, k);
  adult.t = adult.grow;
  f.plants = [adult];
  g.strikeProps(o, () => true, 500);
  assert.equal(adult.hp, k % 2 ? 180 : 300);
  assert.equal(f.plants.length, 1);
}
// Real knockdowns have a vulnerable floor phase followed by protected recovery.
for (const k of [0, 1, 2, 3]) {
  for (const [dx, dy, inside] of [[220, 0, true], [221, 0, false], [0, 118, true], [0, 119, false]]) {
    const { g, f, o, run } = make();
    f.y = 480;
    o.x = f.x + dx;
    o.y = f.y + dy;
    o.down = 1.5;
    f.plants = [{ ...seed(f, k), t: k < 2 ? 3 : 1.2 }];
    run(0.46);
    const swept = k >= 2 && inside;
    assert.equal(o.hp < maxHp, swept);
    assert.equal(o.down === 0, swept);
    if (k === 3 && inside) {
      assert.equal(o.held, 'vine');
      assert(!g.start(o, 'dodge'));
    }
  }
}
for (const k of [2, 3]) {
  for (const state of [{ down: 1, safe: 1 }, { rising: 0.5 }, { z: 105, juggled: true, vz: 50 }]) {
    const { f, o, run } = make();
    f.plants = [{ ...seed(f, k), t: 1.2 }];
    Object.assign(o, state);
    run(0.08);
    assert.equal(o.hp, maxHp);
    assert(!o.held);
  }
}
console.log(
  'Mendel: traits, 16 combinations with reserves, 64000 draws, plant contact, armor, escape, KO and cooldown passed',
);
