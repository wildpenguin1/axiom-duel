'use strict';
const { Armor } = require('../../core/rules.js');
const { stages, slot, moves, state, ready, ground, settle } = require('./forms.js');
const combo = require('./combo.js'),
  field = require('./field.js'),
  defense = require('./defense.js');
const animal = require('./animal.js'),
  plant = require('./plant.js'),
  ult = require('./ultimate.js');
const labels = {
  dive: '蹬壁',
  swoop: '鹰爪',
  fall: '倒木',
  emerge: '破土',
  select: '自然选择',
  origin: '物竞天择',
};
for (const [a, b, x, y] of moves) {
  labels[a] = x;
  labels[b] = y;
}
const skills = Object.keys(labels);
const armor = Object.fromEntries(skills.map((k) => [k, Armor.HARD]));
Object.assign(armor, { rhino: Armor.SUPER, rest: Armor.SUPER, origin: Armor.DIAMOND });
function command(g, f, key) {
  if (key !== 'dodge' && (f.tideLock || f.waveLock)) return false;
  if (!f.a) return;
  if (f.a.k === 'perch' && key === 'atk') return false;
  return animal.recast(g, f, key) ?? plant.recast(g, f, key);
}
function cast(g, f, key) {
  if (key === 'atk') return combo.start(g, f);
  if (key !== 'one' && key !== 'two' && key !== 'ult') return false;
  if (key === 'ult') return ult.begin(g, f);
  const i = key === 'one' ? 0 : 1;
  if (!ready(f, i)) return false;
  // Continuations own only their original key. Fresh casts use the phase visible at key-down.
  const q = f.follow[i],
    n = slot(f, f.fromQueue ? f.queuedStage : f.evo);
  const k = q?.k || moves[n][i];
  if (q) f.follow[i] = null;
  else f.cd[i] = i ? 8 : 6;
  if (k === 'fall' || n > 4) plant.cast(g, f, k, q);
  else animal.cast(g, f, k, q);
  return true;
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  settle(f, a);
  if (a.k === 'select') return ult.cast(g, f, o, a);
  if (a.k === 'atk') combo.tick(g, f, o, a, dt);
  else if (f.flora && a.k !== 'drift' && a.k !== 'virus') plant.tick(g, f, o, a, dt);
  else animal.tick(g, f, o, a, dt);
  if (f.a === a && a.t >= a.len) {
    if (a.k === 'atk') f.chain = 0.52;
    if (a.flying) ground(f);
    f.a = null;
  }
}
const oneAgain = (f) => ['burrow', 'perch', 'fern'].includes(f.a?.k);
const twoAgain = (f) => ['rest', 'eagle'].includes(f.a?.k);
module.exports = {
  id: 'darwin',
  traits: require('../../core/traits.js').moves({"dive":"突进","swoop":"抓取","fall":"冲击","emerge":"抓取","select":"状态","origin":"突进","drift":"范围","virus":"状态","fin":"突进","mantis":"冲击","leap":"位移","roll":"抓取","rhino":"突进","eagle":"位移","throw":"发射","fire":"近身","mesh":"范围","kelp":"状态","fern":"牵引","timber":"场上物 拦截","bloom":"抓取 吞吸","fruit":"发射","burrow":"位移","rest":"恢复"}),
  name: '达尔文',
  form: (f) =>
    f.selecting ? '待选择' : (f.flora ? '植物' : '动物') + ' · ' + stages[f.evo ? slot(f) + 1 : 0],
  restartGap: 0.25,
  speed: () => 1,
  cost: () => 4,
  art: (f) => (f.flora ? 8 : 7),
  createState: state,
  skills,
  labels,
  armor,
  inputBuffer: (f, key) => (f.a.k === 'atk' && (key === 'one' || key === 'two') ? 0.4 : 0.26),
  choose(f, key, g) {
    f.flora = key === 'two';
    f.formCue = 0.78;
    g?.emit('adapt', f);
  },
  saveForm: (f) => f.evo,
  restoreForm(f, n) {
    f.evo = n || 1;
  },
  cooldowns: () => [6, 8],
  oneReady: (f) => ready(f, 0) || oneAgain(f),
  twoReady: (f) => ready(f, 1) || twoAgain(f),
  ultimateReady: (f) => !f.selecting && (f.mp >= 4 || !!f.follow[2]),
  longPress: 0.12,
  cast,
  attack,
  command,
  ai: require('./ai.js'),
  unbreakableHold: 'nature',
  onCancel(g, f) {
    if (f.a.flying) ground(f);
    f.link = false;
  },
  canMove: (f) => f.a?.k === 'burrow' && f.a.t >= 0.13,
  evades: (f, opts) => f.a?.k === 'burrow' && f.a.t >= 0.13 && !opts.sweep,
  reduceHit: defense.reduceHit,
  afterContact: defense.afterContact,
  intercept: defense.intercept,
  onAbsorb: defense.onAbsorb,
  onInterrupt: defense.interrupt,
  onEscape(f) {
    f.follow[1] = f.follow[1]?.k === 'fire' ? null : f.follow[1];
    f.link = false;
  },
  onDefeat(f, o) {
    defense.interrupt(f, o);
    f.a = null;
  },
  beforeClock: field.update,
  delayKO: (a, opts) => opts.ult && (a?.k === 'select' || (a?.k === 'origin' && a.t < 4.2)),
  isExclusive: (f) => f.a?.k === 'origin',
  exclusive: ult.exclusive,
  signature: (f) => [
    f.evo,
    f.seq,
    f.a?.phase,
    f.a?.fired,
    f.flora,
    f.selecting,
    f.lastV,
    f.kelp,
    f.a?.stored,
    f.net?.w,
    f.grasp?.kind,
    ...f.follow.map((x) => x?.k),
    ...f.things.map((p) => p.kind + Math.round(p.x)),
  ],
  images: {
    daHeroStage: 'portraits/daHero-stage.webp',
    daHeroActor: 'portraits/daHero-actor.webp',
    daTransit: 'da-transit.webp',
    daSprout: 'da-sprout.webp',
    daExtinction: 'da-extinction.webp',
    daCanopy: 'da-canopy.webp',
    daAspects: 'da-aspects.webp',
    daAdapt: 'da-adapt.webp',
    daOcean: 'da-ocean.webp',
    daIcons: 'da-icons.webp',
    daHero: 'da-hero.webp',
    daStride: 'da-stride.webp',
    daStrike: 'da-strike.webp',
    daHunt: 'da-hunt.webp',
    daPrairie: 'da-prairie.webp',
    daBeast: 'da-beast.webp',
    daMyc: 'da-myc.webp',
    daCaps: 'da-caps.webp',
    daTalon: 'da-talon.webp',
    daFang: 'da-fang.webp',
    daBloom: 'da-bloom.webp',
    daMeadow: 'da-meadow.webp',
    daPlume: 'da-plume.webp',
    daGrove: 'da-grove.webp',
    daTools: 'da-tools.webp',
  },
  view: () => require('./view.js'),
};
