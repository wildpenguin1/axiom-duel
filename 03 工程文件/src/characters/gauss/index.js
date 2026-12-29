'use strict';
const { Armor, holdThreshold } = require('../../core/rules.js');
const { survey, bell, series, strikes } = require('./config.js');
const zone = require('./survey.js'),
  wave = require('./wave.js'),
  ult = require('./summation.js');
const construction = require('./construction.js');
const { outside } = require('./territory.js');
function cast(g, f, key) {
  if (key === 'ult') return ult.begin(g, f);
  if (key === 'atk') {
    const n = f.chain && f.seq < 5 ? f.seq + 1 : 1,
      s = strikes[n - 1];
    const diagram = construction.draft(f, g.f[1 - f.id], n);
    f.seq = n;
    f.chain = 0;
    g.act(f, 'atk', s.len, s.hits[0], diagram);
    return true;
  }
  if (key === 'one' && zone.plant(g, f)) {
    g.act(f, 'measure', 0.23, 0.055);
    return true;
  }
  if (key === 'two' && !f.cd[1] && !f.wave) {
    f.cd[1] = bell.cd;
    g.act(f, 'curve', 0.38, 0.065);
    return true;
  }
  return false;
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (a.k === 'atk') construction.strike(g, f, o, a);
  if (a.k === 'sum') ult.update(g, f, o, a);
  if (!a.done && a.t >= a.at && a.k !== 'atk') {
    if (a.k === 'curve') {
      if (f.hold && !f.twoLong && a.t + 1e-8 < holdThreshold) return;
      wave.launch(g, f, a);
    }
    if (a.k === 'measure') a.done = true;
  }
  if (a.t >= a.len) {
    if (a.k === 'atk') {
      f.chain = 0.55;
      f.sketch = a;
    }
    f.a = null;
  }
}
module.exports = {
  id: 'gauss',
  name: '高斯',
  form: () => '数列',
  createState: () => ({
    count: 0,
    nodes: [],
    stock: survey.capacity,
    fieldPulse: 0,
    fieldLife: 0,
    sumCD: 0,
    wave: null,
  }),
  speed: (f) => (f.count >= 25 ? series.speed : 1),
  blocksDamage(f, source) {
    if (!outside(f, source)) return false;
    f.wardFlash = 0.2;
    f.wardSide = Math.sign(source.x - f.x) || f.d;
    return true;
  },
  escapeCost: 0,
  escapeCD: series.escape,
  meter: {
    enter(f, mp) {
      f.count = mp * series.unit;
    },
    exit: (f) => Math.floor(f.count / series.unit),
  },
  saveForm: (f, bonus) => Math.min(series.max, f.count + (bonus ? series.unit : 0)),
  restoreForm(f, count) {
    f.count = count;
  },
  cost: () => 0,
  ultimateReady: ult.ready,
  oneReady: zone.ready,
  twoReady: (f) => !f.wave && !f.cd[1],
  skills: ['measure', 'curve'],
  labels: { measure: '大地测量', curve: '正态分布', sum: '等差数列求和' },
  armor: { measure: Armor.HARD, curve: Armor.HARD, sum: Armor.DIAMOND },
  longPress: holdThreshold,
  charging: (a) => a.k === 'curve' && !a.done,
  cooldowns: () => [survey.cd, bell.cd],
  cooldown(g, f, dt) {
    if (g.train) f.mp = 0;
    zone.recharge(g, f);
    f.sumCD = g.free ? 0 : Math.max(0, f.sumCD - dt);
  },
  recharge(f) {
    f.stock = survey.capacity;
  },
  beforeClock(g, f, dt) {
    const o = g.f[1 - f.id];
    if (!o.hp) return;
    if (f.wardFlash) f.wardFlash = Math.max(0, f.wardFlash - dt);
    zone.tick(g, f, o, dt);
    if (!g.end) wave.advance(g, f, o, dt);
  },
  onDamage(g, f, o, opts) {
    if (f.wave?.carrying && !opts.wave && !opts.periodic && !opts.quiet) f.wave.lost = true;
    if (opts.term || f.count >= series.max) return;
    f.count++;
    if (f.count % series.unit === 0) g.emit('milestone', f, f.count);
  },
  delayKO: (a) => a?.k === 'sum',
  unbreakableHold: 'sealedSum',
  onInterrupt(f) {
    if (f.a?.ride) f.wave = null;
  },
  onEscape(f) {
    if (f.a?.k === 'sum') f.a.detached = true;
    if (f.wave?.touched) f.wave.lost = true;
  },
  command(g, f, key) {
    const w = f.wave;
    // Let an early tap wait for the target to cross the caster. Explicit
    // movement, other skills and swings outside the landing lane remain free.
    if (
      key === 'atk' &&
      !f.a &&
      !f.stun &&
      !f.held &&
      !f.down &&
      !f.rising &&
      !f.forced &&
      w?.carrying &&
      !w.lost &&
      w.back &&
      2 * w.leg - w.flight <= 0.24 &&
      Math.abs(f.dx) < 0.18 &&
      Math.abs(f.x - w.start) < 120 &&
      Math.abs(f.y - w.y) <= bell.width
    ) {
      if (!f.queue) {
        f.q = 'atk';
        f.queue = 0.34;
      }
      return false;
    }
    if (key === 'one' && f.a?.ride && !f.stun && !f.held) return zone.plant(g, f);
  },
  cast,
  attack,
  art: () => 5,
  ai: require('./ai.js'),
  hazard: require('./ai.js').avoid,
  signature: (f) => [
    f.count,
    Math.round(f.sumCD * 120),
    f.a?.landed,
    f.wave?.terms,
    f.wave?.tracking,
    f.wave?.back,
    f.wave && Math.round(f.wave.x * 100),
    f.wave && Math.round(f.wave.y * 100),
    f.wave && Math.round(f.wave.flight * 120),
    Math.round(f.fieldLife * 120),
    ...f.nodes.flatMap((p) => [Math.round(p.x), Math.round(p.y)]),
  ],
  images: {
    gaStance: 'ga-stance.webp',
    gaWalk: 'ga-walk.webp',
    gaGesture: 'ga-gesture.webp',
    gaDraft: 'ga-draft.webp',
    gaRecover: 'ga-recover.webp',
    gaTrace: 'ga-trace.webp',
    gaOrbit: 'ga-orbit.webp',
    gaPortrait: 'ga-portrait.webp',
    gaSum: 'ga-sum.webp',
  },
  view: () => require('./view.js'),
};
