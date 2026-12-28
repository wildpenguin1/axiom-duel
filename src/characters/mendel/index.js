'use strict';
const { Armor } = require('../../core/rules.js');
const garden = require('./garden.js'),
  ult = require('./experiment.js');
const combo = [
  [0.32, 0.117, 205, 210],
  [0.36, 0.135, 245, 222],
  [0.39, 0.16, 310, 234],
  [0.52, 0.21, 430, 250],
];
function command(g, f, k) {
  if (k === 'sow' && (!f.stock || f.plants.length >= garden.capacity)) {
    f.notice = { label: f.plants.length >= garden.capacity ? '场上已有三株' : '种子恢复中', left: 0.65 };
    return false;
  }
  if (k !== 'one' && k !== 'two') return;
  if (f.a?.k === 'cross') return false;
  f.traits ^= k === 'one' ? 2 : 1;
  f.notice = { label: garden.names[f.traits], left: 0.72 };
  g.emit('trait', f);
  return true;
}
function cast(g, f, k) {
  if (k === 'ult') return ult.begin(g, f);
  if (k === 'sow') return garden.plant(g, f);
  if (k !== 'atk') return false;
  const n = (f.seq = f.chain && f.seq < 4 ? f.seq + 1 : 1);
  const [len, at, power, reach] = combo[n - 1];
  f.chain = 0;
  g.act(f, 'atk', len, at, { n, power, reach });
  return true;
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (a.k === 'cross') return ult.step(g, f, o, a);
  if (a.k === 'atk' && !a.done && a.t >= a.at) {
    a.done = true;
    const inside = (p) =>
      (p.x - f.x) * f.d >= -34 && (p.x - f.x) * f.d <= a.reach && Math.abs(p.y - f.y) < 69;
    g.strikeProps(f, inside, a.power);
    if (inside(o))
      g.hurt(f, o, a.power, {
        push: a.n === 4 ? 260 : 35,
        high: a.n >= 3,
        vz: a.n === 4 ? 440 : a.n === 3 ? 325 : 0,
        stun: 0.45,
      });
    g.emit('pod', f);
  }
  if (a.t >= a.len) {
    if (a.k === 'atk') f.chain = 0.52;
    f.a = null;
  }
}
module.exports = {
  id: 'mendel',
  name: '孟德尔',
  form: (f) => garden.names[f.traits],
  speed: () => 1,
  cost: () => 4,
  art: () => 6,
  createState: () => ({ stock: 3, traits: 0, plants: [], bind: null, pollen: 0 }),
  skills: [],
  labels: { sow: '播种', cross: '自由组合定律' },
  armor: { cross: Armor.DIAMOND },
  cooldowns: () => [garden.cd, garden.cd],
  cooldown: garden.cooldown,
  recharge: garden.recharge,
  oneReady: () => true,
  twoReady: () => true,
  chord: 'sow',
  damageProps: garden.damage,
  beforeClock: garden.tick,
  onEscape(f) {
    f.bind = null;
  },
  onDefeat(f, o) {
    garden.release(f, o);
    f.plants = [];
    if (f.a?.k === 'cross') f.a = null;
  },
  command,
  cast,
  attack,
  ai: require('./ai.js'),
  hazard: require('./ai.js').avoid,
  signature: (f) => [
    f.traits,
    f.pollen,
    f.a?.stage,
    f.bind && Math.round(f.bind.left * 60),
    ...f.plants.flatMap((p) => [
      p.kind,
      Math.round(p.x),
      Math.round(p.y),
      Math.round(p.t * 60),
      p.hp,
      p.shots,
      !!p.award,
    ]),
  ],
  images: {
    mePlants: 'me-plants.webp',
    mePortrait: 'me-portrait.webp',
    meFinish: 'me-finish.webp',
    meGarden: 'me-garden.webp',
    meWalk: 'me-walk.webp',
    meFight: 'me-fight.webp',
    meCast: 'me-cast.webp',
    meHurt: 'me-hurt.webp',
  },
  view: () => require('./view.js'),
};
