'use strict';
const { Armor, resists, protectedNow } = require('../../core/rules.js');
const { test, restart, tape: reader } = require('./kit.js');
const brain = require('./brain.js'),
  tutor = require('./tutor.js'),
  combo = require('./combo.js'),
  tape = require('./tape.js');
function cast(g, f, key) {
  if (key === 'atk') return combo.begin(g, f);
  if (key === 'two') return tape.start(g, f);
  if (key !== 'ult' || f.mp < test.cost) return false;
  f.mp -= test.cost;
  g.act(f, 'testStart', test.length, test.active, { d: f.d });
  return true;
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (a.k === 'atk') return combo.tick(g, f, o, a);
  if (a.k === 'readTape') return tape.tick(g, f, o, a);
  if (!a.done && a.t >= a.at) {
    a.done = true;
    const flags = { ult: true, grab: true, quiet: true, pin: true, high: true, push: 0 };
    const dx = (o.x - f.x) * a.d,
      stamp = o.recalled;
    if (
      dx >= -30 &&
      dx <= test.reach &&
      Math.abs(f.y - o.y) <= test.depth &&
      !resists(o, flags) &&
      g.hurt(f, o, 300, flags, a) &&
      !g.end &&
      stamp === o.recalled &&
      !protectedNow(o)
    ) {
      o.character.onInterrupt?.(o, f, g);
      o.held = 'imitation';
      o.a = o.sling = null;
      o.juggled = false;
      o.queue = o.air = o.z = o.vz = o.vx = o.hang = o.stun = 0;
      g.act(f, 'imitation', 6.5, 0, { ticks: 0, side: a.d, emerged: f.brain.iq === 100, lethal: a.lethal });
      return;
    }
  }
  if (f.a === a && a.t >= a.len) f.a = null;
}
function exclusive(g, f, dt) {
  const a = f.a,
    o = g.f[1 - f.id];
  a.t += dt;
  const hits = [1.54, 2.1, 2.55, 2.93, 5.46];
  while (a.ticks < hits.length && a.t >= hits[a.ticks]) {
    const last = ++a.ticks === hits.length;
    if (o.hp) g.hurt(f, o, last ? 1640 : 165, { ult: true, lock: true, grab: true, quiet: true, high: true });
    g.emit(last ? 'verdictT' : 'keyT', f, a.ticks);
  }
  if (a.t < a.len) return;
  o.held = false;
  o.stun = 0.57;
  o.vz = 596;
  o.vx = a.side * 390;
  o.juggled = true;
  f.a = null;
  if (!o.hp) g.win(f, true);
}
module.exports = {
  id: 'turing',
  traits: require('../../core/traits.js').moves({"readTape":"抓取","testStart":"抓取","imitation":"奥义"}),
  name: '图灵',
  form: () => '机器智能',
  speed: () => 1,
  restartGap: restart,
  cost: () => test.cost,
  art: () => 11,
  skills: ['readTape', 'testStart'],
  labels: { readTape: '读写头', testStart: '图灵测试', imitation: '图灵测试' },
  armor: { readTape: Armor.HARD, testStart: Armor.HARD, imitation: Armor.DIAMOND },
  setup: tutor.setup,
  switchMode: tutor.switchMode,
  filterInput: tutor.filterInput,
  ownsInput: (f) => !!f.brain.pulse && !f.brain.acting,
  holdingBasic: (f) => f.brain.pulse?.index === 0,
  holdUlt: tutor.hold,
  steering: tutor.movement,
  canDodgeCancel: (f) => f.brain.acting && f.a?.k === 'atk' && f.a.done,
  createState: () => ({
    brain: brain.create(),
    level: 0,
    logs: [],
    nextThink: 0,
    holding: false,
    press: 0,
    idle: 0,
    letter: 0,
    changeAt: -5000,
  }),
  cooldowns: () => [0, reader.cooldown],
  oneReady: () => true,
  cast,
  attack,
  exclusive,
  onEscape: tape.escape,
  onInterrupt: (f, o) => tape.release(o),
  unbreakableHold: 'imitation',
  isExclusive: (f) => f.a?.k === 'imitation',
  delayKO: (a, opts) => opts.ult && (a?.k === 'imitation' || a?.k === 'testStart'),
  ai: require('./ai.js'),
  signature: (f) => [
    f.seq,
    f.a?.n,
    f.a?.choice,
    f.a?.ticks,
    f.nextThink,
    f.brain.pulse ? f.attackGap : 0,
    !!f.a?.machine,
    f.holding,
    Math.round(f.press * 1000),
  ],
  images: {
    atCandyStage: 'portraits/atCandy-stage.webp',
    atCandyActor: 'portraits/atCandy-actor.webp',
    atSplashStage: 'portraits/atSplash-stage.webp',
    atSplashActor: 'portraits/atSplash-body.webp',
    atBounce: 'at-bounce.webp',
    atStrike: 'at-strike.webp',
    atMove: 'at-move.webp',
    atDuo: 'at-duo.webp',
    atRun: 'at-run.webp',
    atKit: 'at-kit.webp',
    atLab: 'at-lab.webp',
    atSplash: 'portraits/atSplash-strip-still.webp',
    atIntro: 'at-splash.webp',
    atCandy: 'at-candy.webp',
    atEnd: 'at-end.webp',
    atVerdict: 'at-verdict.webp',
  },
  view: () => require('./view.js'),
};
