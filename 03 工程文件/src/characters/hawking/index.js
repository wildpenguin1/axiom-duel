'use strict';
const { Armor, holdThreshold } = require('../../core/rules.js');
const { pulse, shot, ultimate, comboLimits } = require('./config.js');
const mass = require('./mass.js');
const disk = require('./accretion.js');
const orb = require('./blackhole.js');
module.exports = {
  createState: () => ({ mass: 0, orb: null, disk: null, implosion: null, grip: null }),
  id: 'hawking',
  traits: require('../../core/traits.js').moves({"seed":"发射 牵引","radiate":"范围 吞吸","horizon":"奥义 抓取","silence":"奥义"}), name: '霍金', comboLimits,
  form: () => '黑洞物理',
  canMove: (f) => f.a?.k === 'atk',
  speed: (f) => mass.speed(f.mass) * (f.a?.k === 'atk' ? pulse.moveScale : 1),
  jitter: 0.01,
  skills: ['seed', 'radiate'],
  labels: { seed: '引力坍缩', radiate: '吸积盘', horizon: '黑洞蒸发', silence: '霍金辐射' },
  armor: { seed: Armor.HARD, radiate: Armor.HARD, horizon: Armor.DIAMOND, silence: Armor.DIAMOND },
  cost: () => ultimate.cost,
  longPress: holdThreshold,
  oneReady: (f) => !f.disk && !f.orb && !f.cd[0],
  twoReady: (f) => !f.disk && !f.cd[1],
  cooldowns: () => [shot.cd, 10],
  art: () => 2,
  unbreakableHold: 'gravity',
  followHold: (f) => !!f.grip?.hand,
  suspendLanding: (a) => a?.k === 'horizon' && a.follow && !a.missed,
  isExclusive: (f) => f.a?.k === 'silence',
  beforeClock(g, f, dt) {
    if (f.a?.k !== 'horizon') orb.tick(g, f, dt);
  },
  // The disk closes before this tick's normal CD subtraction.
  cooldown(g, f, dt) {
    if (f.justClosed && !g.free) f.cd[1] += dt;
    f.justClosed = false;
  },
  intercept: disk.intercept,
  onAbsorb: disk.onAbsorb,
  projectileScale: (f) => f.mass >= 75 ? 0.5 : 1,
  onPerfect: (f) => mass.add(f, 8),
  signature(f) {
    const h = f.orb, d = f.disk, b = f.grip;
    return [Math.round(f.mass * 1e6), h && Math.round(h.x * 100), h?.y, h?.d,
      d?.remote, d && Math.round(d.used * 1e6), d?.gained, b && Math.round(b.left * 120),
      f.implosion?.left, f.a?.m, f.a?.deploy];
  },
  ...require('./skills.js'),
  ai: require('./ai.js'),
  hazard: require('./avoid.js'),
  images: {
    scholarStage: 'portraits/scholar-stage.webp',
    scholarActor: 'portraits/scholar-actor.webp',
    scholar: 'hawking-cambridge.webp',
    singularity: 'hawking-horizon.webp',
    seat: 'compiled/seat.webp',
    reaction: 'compiled/reaction.webp',
    ascend: 'compiled/ascend.webp',
    phantom: 'compiled/phantom.webp',
  },
  view: () => require('./view.js'),
};
