'use strict';
const { Armor } = require('../../core/rules.js');
const garden = require('./garden.js'),
  ult = require('./experiment.js');
const combo = require('./combo.js');
function command(g, f, k) {
  if (k === 'sow' && (!f.stock || f.plants.length >= garden.capacity)) {
    f.notice = { blocked: true, left: 0.18 };
    return false;
  }
  if (k !== 'one' && k !== 'two') return;
  if (f.a?.k === 'cross') return false;
  f.traits ^= k === 'one' ? 2 : 1;
  g.emit('trait', f);
  return true;
}
function cast(g, f, k) {
  if (k === 'ult') return ult.begin(g, f);
  if (k === 'sow') return garden.plant(g, f);
  if (k !== 'atk') return false;
  return combo.start(g, f);
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (a.k === 'cross') return ult.step(g, f, o, a);
  if (a.k === 'atk') combo.advance(g, f, o, a);
  if (a.t >= a.len) {
    if (a.k === 'atk') f.chain = 0.52;
    f.a = null;
  }
}
module.exports = {
  id: 'mendel',
  traits: require('../../core/traits.js').moves({"sow":"召唤 植物","cross":"奥义 召唤"}),
  unbreakableHold: 'vine',
  name: '孟德尔',
  form: (f) => garden.names[f.traits],
  speed: () => 1,
  cost: () => 4,
  art: () => 6,
  createState: () => ({ stock: garden.capacity, traits: 0, plants: [], bind: null, pollen: 0 }),
  skills: [],
  labels: { sow: '播种', cross: '自由组合定律' },
  armor: { sow: Armor.HARD, cross: Armor.DIAMOND },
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
    mePortraitStage: 'portraits/mePortrait-stage.webp',
    mePortraitActor: 'portraits/mePortrait-actor.webp',
    mePlants: 'me-plants.webp',
    mePortrait: 'me-portrait.webp',
    meFinish: 'me-finish.webp',
    meGarden: 'me-garden.webp',
    meWalk: 'me-walk.webp',
    meFight: 'me-fight.webp',
    meFlick: 'me-flick.webp',
    meStride: 'me-stride.webp',
    meSweep: 'me-sweep.webp',
    meBloom: 'me-bloom.webp',
    meIcons: 'me-icons.webp',
    meCast: 'me-cast.webp',
    meHurt: 'me-hurt.webp',
  },
  view: () => require('./view.js'),
};
