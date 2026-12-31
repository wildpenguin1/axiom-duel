'use strict';
const { Armor } = require('../../core/rules.js');
const { classic, gravity } = require('./config.js');
const { up, fly, returnSling } = require('./gravity.js');
const skills = require('./skills.js');
module.exports = {
  setup(game) {
    game.shots = [];
    game.waves = [];
  },
  id: 'newton',
  traits: require('../../core/traits.js').moves({"dash":"突进 冲击","charge":"蓄力","smash":"范围 冲击","press":"范围 重力","drop":"重力 冲击","lift":"浮空","rise":"移动","spin":"抓取 牵引","shift":"变身","grab":"抓取","rush":"奥义 突进","meteor":"奥义 范围"}),
  name: '牛顿',
  form: (f) => (f.g ? '万有引力' : '经典力学'),
  speed: (f) =>
    (f.g ? gravity.speed : classic.speed) * (f.air && f.a?.k !== 'escape' ? gravity.flightSpeed : 1),
  skills: ['dash', 'smash', 'press', 'drop', 'lift', 'spin'],
  charging: (a) => a.k === 'charge',
  labels: {
    dash: '惯性冲撞',
    charge: '蓄力',
    smash: '动量爆发',
    press: '重力压制',
    drop: '重力坠落',
    lift: '失重',
    rise: '升空',
    spin: '引力弹弓',
    shift: '苹果落下之时',
    grab: '擒抱',
    rush: '绝对作用力',
    meteor: '天体坠落',
  },
  armor: {
    dash: Armor.SUPER,
    charge: Armor.HARD,
    smash: Armor.HARD,
    press: Armor.HARD,
    drop: Armor.HARD,
    lift: Armor.HARD,
    rise: Armor.HARD,
    spin: Armor.HARD,
    grab: Armor.DIAMOND,
    rush: Armor.DIAMOND,
    meteor: Armor.DIAMOND,
    shift: Armor.DIAMOND,
  },
  longPress: gravity.hold,
  ...skills,
  ai: require('./ai.js'),
  up,
  fly,
  returnSling,
  art: (f) => +f.g,
  unbreakableHold: 'rush',
  autoAttack: (a) => a.k === 'rise',
  canMove: (f) => f.air && ['atk', 'spin', 'rise', 'meteor'].includes(f.a.k),
  onCancel(game, f, a) {
    if (a.k === 'spin') up(game, f);
    if (a.k === 'atk' && a.n === 6) f.air = f.z = 0;
  },
  onEscape(o) {
    if (o.a?.k === 'spin') o.a.detached = true;
  },
  onCounter(f) {
    if (f.a.k === 'charge') f.cd[1] = skills.cooldowns(f)[1];
  },
  onInterrupt(o, f) {
    if (o.a?.k === 'spin' && f.held === 'spin') {
      f.held = false;
      f.juggled = true;
      f.vz = 0;
    }
  },
  delayKO: (a, opts) =>
    (opts.lock && a?.k === 'rush') || (a?.k === 'meteor' && a.t < gravity.meteor.finishAt),
  suspendLanding: (a) => a?.k === 'meteor' || a?.k === 'rush',
  images: {
    cosmosStage: 'portraits/cosmos-stage.webp',
    cosmosActor: 'portraits/cosmos-actor.webp',
    impactStage: 'portraits/impact-stage.webp',
    impactActor: 'portraits/impact-actor.webp',
    titan: 'titan.png',
    titanFist: 'nw-fist.webp',
    titanRun: 'nw-stride.webp',
    titanHurt: 'nw-hurt.webp',
    impact: 'newton-classic.webp',
    cosmos: 'newton-gravity.webp',
    impulse: 'newton-impulse.webp',
    celestial: 'newton-fall.webp',
  },
  view: () => require('./view.js'),
  api: { airShot: gravity.airShot },
};
