'use strict';
const { Armor } = require('../../core/rules.js');
const { speed, pulse, horizon, ultimate, comboLimits } = require('./config.js');
const { updateWells, addWell, influence } = require('./blackhole.js');
module.exports = {
  createState: () => ({
    hawking: true,
    stock: horizon.capacity,
    radiation: horizon.controlCapacity,
    wells: [],
    implosion: null,
  }),
  id: 'hawking',
  comboLimits,
  name: '霍金',
  form: () => '黑洞物理',
  canMove: (f) => f.a?.k === 'atk',
  speed: (f) => speed * (f.a?.k === 'atk' ? pulse.moveScale : 1),
  jitter: 0.01,
  skills: ['seed', 'radiate'],
  charging: (a) => a.k === 'seed' && !a.released,
  labels: { seed: '黑洞生成', radiate: '霍金辐射', horizon: '事件视界', silence: '无声奇点' },
  armor: { seed: Armor.HARD, radiate: Armor.HARD, horizon: Armor.DIAMOND, silence: Armor.DIAMOND },
  cost: () => ultimate.cost,
  longPress: horizon.hold,
  oneReady: (f) => !!f.stock,
  twoReady: (f) => !!f.radiation,
  cooldowns: () => [horizon.stock, horizon.control],
  art: () => 2,
  unbreakableHold: 'void',
  suspendLanding: (a) => a?.k === 'horizon' && a.follow && !a.missed,
  isExclusive: (f) => f.a?.k === 'silence',
  beforeClock(g, f, dt) {
    if (f.wells.length || f.implosion) updateWells(g, f, dt);
  },
  ...require('./skills.js'),
  ai: require('./ai.js'),
  hazard: require('./avoid.js'),
  images: {
    scholar: 'hawking-cambridge.webp',
    singularity: 'hawking-horizon.webp',
    seat: 'compiled/seat.webp',
    reaction: 'compiled/reaction.webp',
    ascend: 'compiled/ascend.webp',
    phantom: 'compiled/phantom.webp',
  },
  view: () => require('./view.js'),
  api: { horizon, influence, addWell },
};
