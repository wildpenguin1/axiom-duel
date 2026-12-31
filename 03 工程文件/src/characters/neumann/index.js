'use strict';
const { Armor, resists, protectedNow } = require('../../core/rules.js');
const program = require('./program.js'),
  combo = require('./combo.js');
function cast(g, f, key) {
  if (key === 'atk') return combo.begin(g, f);
  if (key !== 'ult' || f.mp < 4) return false;
  f.mp -= 4;
  g.act(f, 'solve', 0.49, 0.17, { d: f.d });
  return true;
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (a.k === 'atk') combo.tick(g, f, o, a);
  else if (!a.done && a.t >= a.at) {
    a.done = true;
    const flags = { ult: true, grab: true, high: true, pin: true, push: 0, quiet: true },
      x = (o.x - f.x) * a.d,
      serial = o.recalled;
    if (
      x >= -28 &&
      x <= 330 &&
      Math.abs(o.y - f.y) <= 54 &&
      !resists(o, flags) &&
      g.hurt(f, o, 300, flags, a) &&
      !g.end &&
      serial === o.recalled &&
      !protectedNow(o)
    ) {
      o.a = null;
      o.held = 'minimax';
      o.queue = o.air = o.z = o.vz = o.vx = o.hang = o.stun = 0;
      o.juggled = false;
      o.sling = null;
      g.act(f, 'minimax', 4.9, 0, { lethal: a.lethal, ticks: 0, side: a.d });
      return;
    }
  }
  if (f.a === a && a.t >= a.len) {
    if (a.k === 'atk') combo.finish(f, a);
    f.a = null;
  }
}
function exclusive(g, f, dt) {
  const a = f.a,
    o = g.f[1 - f.id];
  a.t += dt;
  const times = [1.13, 1.52, 1.84, 2.1, 3.44];
  while (a.ticks < times.length && a.t >= times[a.ticks]) {
    const last = ++a.ticks === times.length;
    if (o.hp) g.hurt(f, o, last ? 1700 : 150, { ult: true, lock: true, grab: true, quiet: true, high: true });
    g.emit(last ? 'blastN' : 'eraseN', f, a.ticks);
  }
  if (a.t < a.len) return;
  o.held = false;
  o.stun = 0.57;
  o.vz = 620;
  o.vx = a.side * 380;
  o.juggled = true;
  f.a = null;
  if (!o.hp) g.win(f, true);
}
module.exports = {
  id: 'neumann',
  traits: require('../../core/traits.js').moves({"solve":"抓取","minimax":"奥义","program":"状态"}),
  name: '冯·诺依曼',
  form: () => '存储程序',
  speed: () => 1,
  restartGap: 0.23,
  holdFacing: combo.holdFacing,
  cost: () => 4,
  art: () => 10,
  skills: ['solve'],
  labels: { solve: '极小极大', minimax: '最优解' },
  armor: { solve: Armor.HARD, minimax: Armor.DIAMOND },
  createState: () => ({
    memory: [],
    coding: false,
    programs: [],
    writing: 0,
    bus: null,
    branchD: 0,
    branchTurn: '',
    polish: 0,
  }),
  cooldowns: () => [4, 6],
  oneReady: program.oneReady,
  twoReady: program.twoReady,
  command: program.command,
  beforeClock: program.tick,
  filterInput: program.filterInput,
  parry: program.parry,
  damageProps: program.damageProps,
  intercept: program.intercept,
  onPerfect(f) {
    f.polish = 0.58;
  },
  cast,
  attack,
  exclusive,
  unbreakableHold: 'minimax',
  isExclusive: (f) => f.a?.k === 'minimax',
  delayKO: (a, opts) => opts.ult && (a?.k === 'minimax' || a?.k === 'solve'),
  ai: require('./ai.js'),
  signature: (f) => [
    f.seq,
    f.a?.n,
    f.a?.turn,
    f.a?.buffer,
    f.branchD,
    f.branchTurn,
    f.bus?.d,
    f.a?.ticks,
    f.bus?.x,
    f.bus?.y,
    f.memory.slice(),
    f.coding,
    ...f.programs.map((p) => ({ ...p })),
  ],
  images: {
    vnPortraitStage: 'portraits/vnPortrait-stage.webp',
    vnPortraitActor: 'portraits/vnPortrait-actor.webp',
    vnCommand: 'vn-command.webp',
    vnStride: 'vn-stride.webp',
    vnMachine: 'vn-machine.webp',
    vnFall: 'vn-fall.webp',
    vnPortrait: 'vn-portrait.webp',
    vnVictory: 'vn-victory.webp',
    vnCloud: 'vn-cloud.webp',
  },
  view: () => require('./view.js'),
};
