'use strict';
const assert = require('node:assert/strict');
const { Battle, Relay, maxHp, moveScale, Armor } = require('../src/battle.js');
const { covered } = require('../src/characters/gauss/survey.js');
const { sum } = require('../src/characters/gauss/config.js');
function setup(n = 0, id = 'newton') {
  const g = new Battle(true, undefined, ['gauss', id]);
  const [f, o] = g.f;
  f.count = n;
  o.x = 630;
  return { g, f, o };
}
function step(g, t) {
  for (let i = 0; i < Math.round(t * 120); i++) g.tick(1 / 120);
}
{
  const { g, f, o } = setup();
  assert.equal(f.mp, 0);
  assert(!g.start(f, 'ult'));
  g.hurt(o, f, 200);
  assert(g.start(f, 'dodge'));
  assert.equal(f.mp, 0);
  assert.equal(f.cd[2], 15);
  step(g, 16);
  assert(g.start(f, 'dodge'));
  assert.equal(f.cd[2], 10);
  assert(g.perfect(f));
  assert.equal(f.mp, 0);
}
for (const n of [1, 2, 3, 25, 48, 75, 99, 100]) {
  const { g, f, o } = setup(n);
  o.damage = 4500;
  o.grace = 1;
  assert(g.start(f, 'ult'));
  assert.equal(f.sumCD, n === 100 ? 10 : 20);
  assert.equal(f.count, 0);
  step(g, 0.33);
  assert.equal(maxHp - o.hp, sum(f.a.landed));
  assert(o.held);
  if (n === 100) assert(!g.start(o, 'dodge'));
  step(g, 5);
  assert.equal(maxHp - o.hp, sum(n));
  assert.equal(o.combo, n);
  assert.equal(f.count, 0);
  assert(!o.held);
}
{
  const { g, f, o } = setup(87, 'gauss');
  g.start(f, 'ult');
  step(g, 0.72);
  const m = f.a.landed;
  assert(g.start(o, 'dodge'));
  step(g, 1);
  assert.equal(f.a.total, sum(m));
  assert.equal(f.a.landed, m);
  step(g, 4);
  assert.equal(maxHp - o.hp, sum(m));
}
{
  const { g, f, o } = setup(99);
  o.x = 1600;
  g.start(f, 'ult');
  step(g, 1);
  assert.equal(f.count, 49);
  for (let j = 0; j < 60; j++) g.hurt(f, o, 1, { quiet: true });
  assert.equal(f.count, 100);
  assert(f.sumCD > 18);
}
{
  const { g, f, o } = setup(100);
  o.hp = 13;
  g.start(f, 'ult');
  step(g, 0.55);
  assert(!o.hp && !g.end);
  step(g, 5);
  assert.deepEqual(g.end, { id: 0, art: 5 });
}
{
  const { g, f, o } = setup(100, 'einstein');
  o.hp = 12;
  g.start(o, 'two');
  g.start(f, 'ult');
  step(g, 5);
  assert.equal(o.hp, 12);
  assert(!o.held && !g.end);
  assert.equal(o.recalled, 1);
}
{
  const { g, f, o } = setup();
  g.start(f, 'one');
  step(g, 0.3);
  f.x = 820;
  g.start(f, 'one');
  step(g, 1);
  assert.equal(f.count, 5);
  assert.equal(f.stock, 1);
  assert.equal(maxHp - o.hp, 100);
  assert(!o.stun);
  step(g, 1.7);
  f.y = 650;
  assert(g.start(f, 'one'));
  assert.deepEqual(f.nodes[2], { x: 820, y: 650 });
  o.y = 559;
  assert(covered(f.nodes, o));
  const n = f.count;
  step(g, 1);
  assert.equal(f.count, n + 6);
  g.free = true;
  step(g, 1);
  assert.equal(f.stock, 3);
  assert(!g.start(f, 'one'));
  step(g, 6);
  assert(!f.nodes.length);
  assert(g.start(f, 'one'));
  assert(
    !covered(
      [
        { x: 10, y: 2 },
        { x: 10, y: 2 },
        { x: 10, y: 2 },
      ],
      { x: 100, y: 2 },
    ),
  );
}
for (const ride of [false, true]) {
  const { g, f, o } = setup();
  o.x = 965;
  f.hold = ride;
  g.start(f, 'two');
  step(g, 0.48);
  if (ride) {
    assert.equal(f.a.armor, Armor.SUPER);
    assert(g.start(f, 'one'));
    assert.equal(f.x, f.nodes[0].x);
  }
  step(g, 1.6);
  assert.equal(f.x, 500);
  assert.equal(maxHp - o.hp, 800);
  assert.equal(f.count, 10);
  assert(!o.held);
}
{
  const { g, f, o } = setup(24);
  const speed = moveScale(f);
  g.hurt(f, o, 1, { quiet: true });
  assert(moveScale(f) > speed);
  f.count = 75;
  o.practiceArmor = Armor.DIAMOND;
  o.x = 900;
  f.seq = 4;
  f.chain = 1;
  g.start(f, 'atk');
  step(g, 4);
  assert.equal(f.count, 91);
  assert(!o.seriesTicks);
}
for (const winner of [0, 1]) {
  const relay = new Relay(
    [
      ['gauss', 'newton', 'hawking'],
      ['hawking', 'gauss', 'einstein'],
    ],
    [
      [1, 1, 1],
      [1, 1, 1],
    ],
  );
  const g = new Battle(true, undefined, relay.lineup());
  g.f[0].count = 63;
  g.f[1].mp = 3;
  g.win(g.f[winner], true);
  relay.advance(relay.settle(g));
  const next = new Battle(true, undefined, relay.lineup());
  relay.enter(next);
  if (winner === 0) {
    assert.equal(next.f[0].count, 88);
    assert.equal(next.f[1].count, 75);
    assert(next.f.every((x) => x.mp === 0));
  } else assert.equal(next.f[0].mp, 2);
}
// The last normal must remain reachable at the outer edge of each stance.
for (const [n, dx] of [
  [0, 90],
  [0, 192],
  [75, 478],
]) {
  const { g, f, o } = setup(n);
  o.x = f.x + dx;
  f.auto = true;
  for (let j = 0; j < 400 && o.combo < 6; j++) g.tick(1 / 120);
  assert.equal(o.combo, 6);
  assert.equal(f.count, n + 6);
}
{
  const { g, f, o } = setup(75);
  o.x = f.x + 260;
  g.start(f, 'atk');
  o.y += 110;
  step(g, 0.4);
  assert.equal(o.hp, maxHp);
}
{
  const { g, f, o } = setup(1);
  g.start(f, 'ult');
  o.x = 1300;
  step(g, 0.8);
  assert.equal(f.count, 0);
}
{
  const { g, f, o } = setup(0, 'gauss');
  g.start(f, 'two');
  step(g, 0.21);
  assert(o.stun);
  assert(g.start(o, 'dodge'));
  assert.equal(o.a.k, 'escape');
  const kept = o.hp;
  step(g, 1.8);
  assert.equal(o.hp, kept);
}
{
  const { g, f, o } = setup();
  o.x = 1500;
  assert.equal(f.stock, 3);
  for (let j = 0; j < 3; j++) {
    if (j) step(g, 0.3);
    assert(g.start(f, 'one'));
    assert.equal(f.stock, 2 - j);
  }
  assert.equal(f.nodes.length, 3);
  step(g, 2.9 - 1 / 120);
  assert.equal(f.stock, 0);
  g.tick(1 / 120);
  assert.equal(f.stock, 1);
  assert.equal(f.cd[0], 3.5);
  step(g, 3.5 - 1 / 120);
  assert.equal(f.stock, 1);
  g.tick(1 / 120);
  assert.equal(f.stock, 2);
  assert(!g.start(f, 'one'));
  step(g, 1.6);
  assert(!f.nodes.length);
  assert.equal(f.stock, 2);
  step(g, 1.9 - 1 / 120);
  assert.equal(f.stock, 2);
  g.tick(1 / 120);
  assert.equal(f.stock, 3);
  assert.equal(f.cd[0], 0);
  assert(g.start(f, 'one'));
}
{
  const { g, f, o } = setup();
  const { bell } = require('../src/characters/gauss/config.js');
  const baseline = moveScale(o);
  o.practiceArmor = Armor.SUPER;
  g.start(f, 'two');
  step(g, 0.23);
  const w = f.wave;
  assert(w.touching);
  const dx = bell.reach / (bell.travel - 0.11) / 120;
  function travel(rate) {
    const x = w.x;
    g.tick(1 / 120);
    assert(Math.abs(w.x - x - dx * rate) < 1e-6);
    assert.equal(moveScale(o), baseline);
  }
  travel(bell.onHitSpeed);
  o.y += 80;
  const hp = o.hp;
  for (let j = 0; j < 14; j++) travel(1);
  assert.equal(o.hp, hp);
  o.y -= 80;
  travel(1);
  travel(bell.onHitSpeed);
  assert(!o.juggled && !o.stun && o.x === 630);
}
for (const ride of [false, true])
  for (const side of [0, 1])
    for (const dx of [0, 110, 250, 465, 630, 'wall'])
      for (const delay of [0, 0.16, 0.3]) {
        const g = new Battle(true, undefined, ['gauss', 'gauss']);
        const f = g.f[side],
          o = g.f[1 - side],
          d = f.d;
        if (dx === 'wall') {
          o.x = side ? 62 : 1738;
          f.x = o.x - d * 450;
        } else o.x = f.x + d * dx;
        const start = f.x;
        f.hold = ride;
        g.start(f, 'two');
        let release, front, peak, back;
        for (let i = 0; i < 690 && o.combo < 16; i++) {
          g.tick(1 / 120);
          assert(!o.held && !o.down);
          const w = f.wave;
          if (w) {
            if (!ride) assert.equal(f.x, start);
            if (ride && w.crest > 5) assert(f.air && f.z === w.crest);
            if (w.carrying) {
              const offset = (o.x - w.x) * d;
              if (w.leg - w.flight > 0.25 && w.age - w.touched > 0.12) front = [offset, o.z];
              if (Math.abs(w.leg - w.flight) < 0.005) peak = [offset, o.z];
              if (w.flight - w.leg > 0.25 && !back) back = [offset, o.z];
            }
          }
          if (!release && f.count === 10) {
            assert.equal(o.hp, maxHp - 800);
            assert.equal(f.x, start);
            assert(!f.z && !f.air && !w);
            assert(o.vz > 0 && o.vx * d < 0 && f.d === -d);
            assert(back[0] < -55);
            if (dx === 250) {
              assert(front[0] > 55 && Math.abs(peak[0]) < 6);
              assert(peak[1] > front[1] && peak[1] > back[1]);
              if (ride) assert(peak[1] > 320);
            }
            release = g.t;
          }
          if (release && g.t - release >= delay) f.auto = true;
        }
        assert.equal(o.combo, 16, 'wave follow-up ' + ride + ' ' + side + ' ' + dx);
      }
for (const ride of [false, true]) {
  const { g, f, o } = setup();
  o.g = true;
  g.up(o);
  step(g, 0.45);
  assert(o.air && o.z > 160);
  o.air = 3; // Keep both passes airborne. Newton would otherwise land before the return.
  f.hold = ride;
  g.start(f, 'two');
  step(g, 2.15);
  assert.equal(o.hp, maxHp - (ride ? 800 : 0));
  assert.equal(f.count, ride ? 10 : 0);
}
for (const ride of [false, true]) {
  const { g, f, o } = setup(0, 'gauss');
  f.hold = ride;
  g.start(f, 'two');
  step(g, 1.32);
  assert(f.wave.back && o.stun && !o.held);
  assert(g.start(o, 'dodge'));
  const hp = o.hp;
  step(g, 1);
  assert.equal(o.hp, hp);
  assert(!f.air && !f.wave);
}
{
  const { g, f, o } = setup();
  f.hold = true;
  g.start(f, 'two');
  step(g, 0.48);
  assert(f.air && f.z > 175);
  assert(!g.hurt(o, f, 100, { skill: true }));
  assert(g.hurt(o, f, 100, { skill: true, high: true }));
  assert(f.a.ride);
  assert(g.hurt(o, f, 100, { skill: true, high: true, grab: true, pin: true }));
  assert(!f.a && !f.air && !f.wave);
  step(g, 0.8);
  assert.equal(f.z, 0);
}
// One tap just before the crossover must not start a swing in the old direction.
for (const side of [0, 1]) {
  const g = new Battle(true, undefined, ['gauss', 'gauss']);
  const f = g.f[side],
    o = g.f[1 - side];
  o.x = f.x + f.d * 250;
  g.start(f, 'two');
  step(g, 1.72);
  assert(f.wave.back);
  g.input(f, 'atk');
  assert(f.queue && !f.a);
  step(g, 0.45);
  assert.equal(o.combo, 11);
  assert(f.a.hit);
}
// A missed outbound wave can connect on the return.
for (const ride of [false, true]) {
  const { g, f, o } = setup();
  o.x = f.x + 350;
  o.y += 90;
  f.hold = ride;
  g.start(f, 'two');
  step(g, 1.13);
  assert(f.wave.back && o.hp === maxHp);
  o.y = f.y;
  step(g, 0.45);
  assert(o.z > 0 && o.stun && !o.held);
}
for (const id of ['newton', 'hawking', 'einstein', 'gauss']) {
  for (const kind of ['line', 'triangle', 'series']) {
    const { g, f, o } = setup(0, id);
    const events = [];
    g.fx = (k, who, amount) => events.push([k, who.id, amount]);
    if (kind === 'series') {
      o.seriesTicks = 2;
      o.seriesDelay = 0.001;
    } else {
      f.nodes = [
        { x: o.x - 50, y: o.y },
        { x: o.x + 50, y: o.y },
      ];
      if (kind === 'triangle') {
        f.nodes.push({ x: o.x, y: o.y + 80 });
        f.fieldLife = 8;
      }
      f.fieldPulse = 0.001;
    }
    g.start(o, 'atk');
    const action = o.a;
    assert(action);
    g.tick(1 / 120);
    const amount = kind === 'triangle' ? 25 : 20;
    assert.equal(o.hp, maxHp - amount);
    assert.equal(f.count, 1);
    assert.equal(o.a, action);
    assert(!o.stun && !o.flash && !o.vz && !o.vx && !g.stop);
    assert.deepEqual(
      events.filter((x) => x[0] === 'hit' || x[0] === 'damageTick'),
      [['damageTick', 1, amount]],
    );
  }
}
{
  const { g, f, o } = setup();
  const events = [];
  g.fx = (k) => events.push(k);
  g.start(f, 'two');
  step(g, 0.45);
  assert(f.count > 1 && o.stun && o.juggled && !o.held);
  assert.equal(events.filter((k) => k === 'hit').length, 1);
  assert.equal(events.filter((k) => k === 'damageTick').length, f.count - 1);
}
// The fifth stroke launches, the new baseline pulls back and the second arc connects.
for (const side of [0, 1])
  for (const dx of [0, 90, 150, 192, 230, 266, 287]) {
    const g = new Battle(true, undefined, ['gauss', 'gauss']);
    const f = g.f[side],
      o = g.f[1 - side];
    o.x = f.x + dx * f.d;
    f.auto = true;
    let pushed = 0,
      pulled = 0;
    for (let i = 0; i < 1000 && o.combo < 18; i++) {
      g.tick(1 / 120);
      assert(!o.down);
      if (f.a?.returning) assert.equal(f.a.armor, Armor.HARD);
      if (o.combo === 6) pushed = Math.max(pushed, Math.abs(o.x - f.x));
      if (o.combo === 8) pulled = Math.abs(o.x - f.x);
    }
    assert.equal(o.combo, 18);
    assert(pushed > dx + 50 && pulled < pushed && pulled <= 112);
    step(g, 2);
    assert(o.down || o.rising);
  }
for (const area of [false, true])
  for (const condition of ['ground', 'out', 'flying', 'juggled', 'wake', 'armor', 'down']) {
    const { g, f, o } = setup();
    f.nodes = [
      { x: 400, y: 440 },
      { x: 900, y: 440 },
    ];
    f.x = 640;
    f.y = 650;
    o.x = condition === 'out' ? 1100 : 640;
    o.y = 530;
    if (!area) {
      f.nodes = [{ x: 400, y: 530 }];
      f.x = 900;
      f.y = 530;
    }
    if (condition === 'flying') {
      o.g = true;
      g.up(o);
    }
    if (condition === 'juggled') {
      o.z = 45;
      o.vz = 100;
      o.juggled = true;
    }
    if (condition === 'wake') o.wake = 0.4;
    if (condition === 'armor') o.practiceArmor = Armor.SUPER;
    if (condition === 'down') o.down = 0.4;
    if (condition === 'ground') assert(g.start(o, 'atk'));
    assert(g.start(f, 'one'));
    assert.equal(o.hp, maxHp);
    assert.equal(f.count, 0);
    assert.equal(o.x, condition === 'out' ? 1100 : 640);
    if (condition === 'ground') {
      assert(!o.a && o.stun === 0.22 && !o.vx && !o.vz && !o.z && !o.held);
      o.dx = 1;
      step(g, 0.2);
      assert.equal(o.x, 640);
      assert.equal(o.hp, maxHp - (area ? 25 : 20));
      step(g, 0.1);
      assert(!o.stun && o.x > 640);
    } else assert(!o.stun);
    if (condition === 'out') {
      o.x = 640;
      step(g, 0.2);
      assert(o.hp < maxHp && !o.stun);
    }
    if (condition === 'flying' || condition === 'juggled') {
      step(g, 0.2);
      assert.equal(o.hp, maxHp);
      assert(!o.surveySlow);
    }
  }
for (const dx of [-5, 0, 230, 266, 287, 288, 330]) {
  const { g, f, o } = setup();
  o.x = f.x + dx;
  g.start(f, 'atk');
  step(g, 0.32);
  assert.equal(o.hp, maxHp - (dx <= 287 ? 205 : 0));
}
for (const side of [0, 1])
  for (const n of [1, 2, 3, 4, 5])
    for (const delay of [0, 0.14, 0.3, 0.42]) {
      const g = new Battle(true, undefined, ['gauss', 'gauss']);
      const f = g.f[side],
        o = g.f[1 - side];
      f.count = 75;
      f.auto = true;
      o.x = f.x + f.d * 478;
      for (let i = 0; i < 510; i++) {
        g.tick(1 / 120);
        if (f.a?.n === n && f.a.hit) break;
      }
      assert(f.a?.n === n && f.a.hit);
      f.auto = false;
      step(g, delay);
      g.input(f, 'ult');
      step(g, 0.58);
      assert.equal(o.held, 'sum', 'ranged ' + side + '/' + n + '/' + delay);
      assert(f.a.landed > 0 && f.a.x === o.x);
    }
{
  const { g, f, o } = setup(75);
  o.x = f.x + 478;
  g.start(f, 'ult');
  step(g, 0.45);
  assert(f.a.missed && f.count === 37);
}
{
  const { g, f, o } = setup(75, 'gauss');
  o.x = f.x + 478;
  g.start(f, 'atk');
  step(g, 0.28);
  assert(g.start(f, 'ult'));
  assert(g.start(o, 'dodge'));
  step(g, 0.4);
  assert(f.a.missed && !o.held);
}
for (const count of [0, 75]) {
  for (const opts of [{}, { skill: true }, { grab: true }, { ult: true }]) {
    const { g, f, o } = setup(count);
    assert(g.start(f, 'atk'));
    assert.equal(f.a.armor, Armor.HARD);
    assert(g.start(o, 'atk'));
    assert(g.hurt(o, f, 100, opts));
    assert.equal(f.hp, maxHp - 100);
    if (Object.keys(opts).length) assert(!f.a && f.stun);
    else {
      assert(f.a?.n === 1 && !f.stun && !f.vz && f.armorFlash);
      step(g, 0.55);
      assert(!f.a);
      assert(g.start(f, 'atk'));
      assert.equal(f.a.n, 2);
      assert.equal(f.a.armor, Armor.NONE);
      assert(g.hurt(o, f, 100));
      assert(!f.a && f.stun);
    }
  }
}
for (const area of [false, true]) {
  const { g, f, o } = setup();
  f.nodes = [
    { x: 450, y: 460 },
    { x: 970, y: 460 },
  ];
  if (area) {
    f.nodes.push({ x: 640, y: 650 });
    f.fieldLife = 8;
  }
  o.x = 640;
  o.y = area ? 535 : 460;
  o.dx = 1;
  const speed = moveScale(o);
  step(g, 0.25);
  assert(Math.abs(o.x - 640 - 490 * 0.25 * 0.7 * speed) < 1e-6);
  assert.equal(moveScale(o), speed * 0.7);
  assert(!o.stun && !o.flash);
  Object.assign(o, { x: 450, y: 460 });
  g.tick(1 / 120);
  assert.equal(moveScale(o), speed * 0.7);
  o.dx = 0;
  o.y = 630;
  const hp = o.hp;
  step(g, 0.4);
  assert.equal(moveScale(o), speed * 0.7);
  assert.equal(o.hp, hp);
  o.y = 460;
  g.tick(1 / 120);
  o.y = 630;
  step(g, 0.5);
  assert.equal(moveScale(o), speed * 0.7);
  g.tick(1 / 120);
  assert.equal(moveScale(o), speed);

  o.y = 460;
  o.safe = 0.5;
  g.tick(1 / 120);
  assert.equal(moveScale(o), speed);
  o.safe = 0;
  if (area) {
    f.fieldLife = 0.001;
    g.tick(1 / 120);
    assert.equal(moveScale(o), speed * 0.7);
    step(g, 0.52);
    assert.equal(moveScale(o), speed);
  }
}
const { formula } = require('../src/characters/gauss/proof.js');
assert.equal(formula(23), '(1 + 23) × 11 + 12');
assert.equal(formula(100), '(1 + 100) × 50');
console.log('Gauss mechanics OK');
