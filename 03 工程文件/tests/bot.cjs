'use strict';
const assert = require('node:assert/strict');
const { Battle, Relay, characters, maxHp } = require('../src/battle.js');
const { observe, tactics } = require('../src/core/bot.js');
const ids = characters.map((c) => c.id);
const fill = (f) => {
  if (f.character.meter) f.character.meter.enter(f, 4);
  else f.mp = 4;
};
const units = (f) => f.character.meter?.exit(f) ?? f.mp;
const random = Math.random;
function seed(x) {
  Math.random = () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function setup(id, op = 'newton', tier = 3) {
  const g = new Battle(false, undefined, [op, id], tier),
    [o, f] = g.f;
  f.x = 770;
  o.x = 540;
  return {
    g,
    f,
    o,
    run: (n) => {
      for (let i = 0; i < n && !g.end; i++) g.tick(1 / 120);
    },
  };
}
try {
  for (const id of ids) {
    for (const domain of [true, false]) {
      const { g, f, o } = setup(id, 'einstein');
      if (domain)
        o.domain = {
          space: true,
          shown: 0,
          get avatar() {
            throw Error('hidden projection');
          },
        };
      for (const k of [
        'dx',
        'dy',
        'auto',
        'q',
        'queue',
        'oneHeld',
        'hold',
        'watch',
        'cd',
        'oneLong',
        'twoLong',
      ])
        Object.defineProperty(o, k, {
          get() {
            throw Error('bot tried to read ' + k);
          },
        });
      for (let i = 0; i < 8; i++) {
        g.t += 0.12;
        g.ai(f, o, 0.12);
      }
      if (domain) assert(!f.a && f.mp === (f.character.meter ? 0 : 2));
    }
    const { g, f, o } = setup(id, 'einstein');
    const teams = [
      ['einstein', 'hawking', 'newton'],
      [id, ...ids.filter((v) => v !== id).slice(0, 2)],
    ];
    const r = new Relay(teams, [
      [false, false, false],
      [false, false, false],
    ]);
    r.enter(g);
    f.hp = 900;
    fill(f);
    f.x = o.x + 122;
    assert(tactics(g, f, o).save);
    g.ai(f, o, 1 / 120);
    assert.equal(units(f), 4, 'reserve inherited points ' + id);
    r.index[1] = 2;
    assert(!tactics(g, f, o).save);
    assert(tactics(g, f, o).push);
    o.hp = 60;
    assert(tactics(g, f, o).save);
    const fresh = setup(id, 'einstein');
    fresh.o.hp = 1;
    fill(fresh.f);
    fresh.f.x = fresh.o.x + 119;
    r.index[1] = 0;
    r.enter(fresh.g);
    fresh.g.ai(fresh.f, fresh.o, 1 / 120);
    assert.equal(fresh.f.a.k, 'atk');
    assert.equal(units(fresh.f), 4);
  }
  {
    const { g, f, o } = setup('hawking');
    o.dx = 1;
    assert.equal(observe(g, f, o).vx, 0);
    o.x += 25;
    g.t = 0.1;
    o.dx = -1;
    assert.equal(observe(g, f, o).vx, 250);
    o.x += 450;
    g.t = 0.2;
    assert.equal(observe(g, f, o).vx, 0);
  }
  const damage = [];
  for (let tier = 0; tier < 4; tier++) {
    let sum = 0;
    for (let rep = 0; rep < 10; rep++) {
      seed(42 + rep);
      const { g, f, o, run } = setup('einstein', 'newton', tier);
      f.mp = 4;
      f.cd[0] = f.cd[1] = 6;
      assert(g.start(f, 'ult'));
      run(450);
      assert.equal(o.hp, maxHp);
      assert.equal(f.mp, 0);
      run(32);
      sum += maxHp - o.hp;
      assert(f.space && !f.domain && o.combo === 1);
    }
    damage.push(sum / 10);
    if (tier) assert(damage[tier] > damage[tier - 1]);
  }
  {
    seed(12);
    const { g, f, o, run } = setup('einstein');
    f.space = true;
    f.mp = 4;
    assert(g.start(f, 'ult'));
    let charged = 0,
      locked = false;
    for (let n = 0; n < 720; n++) {
      run(1);
      if (f.domain?.charging != null && f.oneHeld) charged++;
      if (o.locked?.kind === 'pull' && o.locked.t > 0.5) locked = true;
    }
    assert(charged >= Math.floor(f.character.longPress * 120) - 2 && locked);
  }
  {
    seed(21);
    const { g, f, run } = setup('einstein');
    f.x = 1050;
    let both = false;
    for (let i = 0; i < 500; i++) {
      run(1);
      if (f.young && f.elder) both = true;
    }
    assert(both && f.recalled >= 1);
  }
  {
    const { g, f, o } = setup('newton', 'einstein');
    o.young = { x: f.x - 116, y: f.y, d: 1 };
    f.think = 1;
    g.ai(f, o, 0.01);
    assert(!f.a);
    g.t += 0.12;
    g.ai(f, o, 0.01);
    assert.equal(f.a?.k, 'dodge');
  }
  {
    const { f, o, g } = setup('einstein', 'newton');
    f.space = true;
    f.x = 970;
    f.gates = [
      { x: 560, y: 530, d: 1, sides: [0, 0] },
      { x: 1175, y: 530, d: -1, sides: [0, 0] },
    ];
    g.ai(f, o, 1 / 120);
    assert(f.hold && f.a.k === 'bridge');
    for (let n = 0; n < 26; n++) g.tick(1 / 120);
    assert.equal(f.a?.k, 'travel');
  }
  console.log('Bot perception, relay budgets, domains, portals and counters passed', damage);
} finally {
  Math.random = random;
}
