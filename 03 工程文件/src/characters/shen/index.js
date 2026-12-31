'use strict';
const { Armor, clamp, protectedNow, resists } = require('../../core/rules.js');
const { tactics } = require('../../core/bot.js');
const { botDecision, abilityRoll } = require('../../core/difficulty.js');
const { moves } = require('../../core/traits.js');
const book = require('./book.js');
const { bx, reflect, ink, wave } = book;
const hold = 0.3;
const cd = [5.5, 6.0];
const cost = (f) => 4 - f.pages.length;
const ready = (f) => !f.ultCD && f.mp >= cost(f);
const kit = moves({
  oil: '范围',
  bronze: '场上物 拦截 可共振',
  sun: '射线 点火 照射',
  strings: '范围 声振',
  travelS: '位移',
  scroll: '奥义 范围',
  sea: '奥义',
  image: '仅演出',
});
const chain = [
  [0.24, 0.096, 164, 44, 119],
  [0.255, 0.105, 183, 36, 123],
  [0.31, 0.13, 194, 53, 143],
  [0.34, 0.162, 210, 49, 159],
  [0.42, 0.19, 238, 26, 225],
];
function cast(g, f, key) {
  const o = g.f[1 - f.id];
  if (key === 'atk') {
    const n = g.basicStep(f, 5);
    f.seq = n;
    f.chain = 0;
    const [len, at] = chain[n - 1];
    g.act(f, 'atk', len, at, { d: f.d, n });
    return true;
  }
  if (key === 'ult') {
    if (!ready(f)) return false;
    f.mp -= cost(f);
    f.ultCD = 25;
    const pages = f.pages.splice(0);
    const counts = Array(8).fill(0);
    for (const page of pages) counts[page]++;
    f.sealTime = 0;
    f.follow = 0;
    g.act(f, 'scroll', 0.55, 0.169, { d: f.d, pages, counts });
    return true;
  }
  if (key === 'two' && f.follow) {
    f.follow = 0;
    const d = Math.sign(o.x - f.x) || f.d;
    g.act(f, 'travelS', 0.215, 0.21, { ox: f.x, oy: f.y, d });
    ink(f, 'fold', f, 0.38, { to: o.x - d * 100, ty: o.y });
    return true;
  }
  const slot = key === 'one' ? 1 : key === 'two' ? 2 : 0;
  if (!slot || f.cd[slot - 1]) return false;
  g.act(f, slot === 1 ? 'formS' : 'lawS', 0.69, 0.094, { d: f.d, slot, serial: ++f.serial });
  return true;
}
function basic(g, f, o, a, dt) {
  const [len, at, r, stride, power] = chain[a.n - 1];
  const dx = (o.x - f.x) * a.d;
  const step = (Math.max(0, Math.min(dt, at - a.t + dt)) * stride) / at;
  f.x = bx(f.x + a.d * (dx >= 0 && Math.abs(o.y - f.y) <= 46 ? Math.min(step, Math.max(0, dx - 77)) : step));
  if (a.done || a.t < at) return;
  a.done = true;
  f.chain = 0.64;
  const m = f.mirror,
    other = m && reflect(m, f);
  const inside = (from, p) =>
    (p.x - from.x) * from.d >= -25 && (p.x - from.x) * from.d <= r && Math.abs(p.y - from.y) <= 44;
  const real = inside(f, o),
    image = other && inside(other, o);
  for (const origin of other ? [f, other] : [f])
    ink(f, 'stroke', origin, 0.28, { n: a.n, ghost: origin !== f });
  g.strikeProps(f, (p) => inside(f, p) || (other && inside(other, p)), power);
  if (f.resonate && m && !f.echoCD) {
    wave(f, m.source, 'ring', m, 1, 0.1);
    f.echoCD = 0.46;
  }
  if (!real && !image) return;
  const origin = real ? f : other;
  const flags = {
    origin,
    fromX: o.x - origin.d * 6,
    push: a.n === 5 ? 425 : real ? 72 : 184,
    stun: 0.51,
    vz: [0, 0, 318, 235, 596][a.n - 1],
    high: true,
  };
  // A reflected punch is one hit, even if both sprites coincide.
  if (!g.hurt(f, o, Math.round(power * (real && image ? 1.5 : 1)), flags, image && !real ? m.source : a))
    return;
  a.hit = true;
  a.confirm = a.t;
  if (image && !m.source.award) {
    m.source.award = true;
    f.mp = Math.min(4, f.mp + 1);
  }
}
function openScroll(g, f, o, a) {
  const [, tide, , , , mirror, wind] = a.counts;
  const reach = 360 + 50 * wind + 36 * tide;
  const inside = (p) =>
    (o.x - p.x) * p.d >= -44 &&
    (o.x - p.x) * p.d <= reach &&
    Math.abs(o.y - p.y) <= 57 + 34 * tide + 18 * wind;
  const from = inside(f)
    ? f
    : mirror && f.mirror && inside(reflect(f.mirror, f))
      ? reflect(f.mirror, f)
      : null;
  const flags = {
    ult: true,
    grab: true,
    high: true,
    quiet: true,
    pin: true,
    push: 0,
    sweep: !!wind,
    origin: from,
  };
  const stamp = o.recalled;
  if (
    !from ||
    resists(o, flags) ||
    !g.hurt(f, o, 188, flags, a) ||
    g.end ||
    stamp !== o.recalled ||
    protectedNow(o)
  )
    return;
  o.character.onInterrupt?.(o, f, g);
  o.held = 'scrollSeal';
  o.a = o.sling = null;
  o.juggled = false;
  o.queue = o.down = o.air = o.z = o.vz = o.vx = o.hang = o.stun = 0;
  if (wind) {
    o.x = bx(f.x + a.d * 126);
    o.y = f.y;
  }
  g.act(f, 'sea', 4.62, 0, { counts: a.counts, pages: a.pages, d: a.d, ticks: 0, lethal: a.lethal });
}
function exclusive(g, f, dt) {
  const a = f.a,
    o = g.f[1 - f.id],
    v = a.counts;
  a.t += dt;
  const hits = [0.78, 1.46, 2.09, 2.76, 3.72];
  const total = 1420 + 255 * a.pages.length + v[2] * 158 + v[3] * 133 + v[4] * 212;
  while (a.ticks < hits.length && a.t >= hits[a.ticks]) {
    const i = a.ticks++;
    const power = [214, 252 + v[2] * 158, 209 + v[3] * 133, 225, total - 188 - 900 - v[2] * 158 - v[3] * 133][
      i
    ];
    if (o.hp) g.hurt(f, o, power, { ult: true, grab: true, high: true, quiet: true, lock: true });
    g.emit('breakS', f, i);
  }
  if (a.t < a.len) return;
  o.held = false;
  o.stun = 0.58;
  o.vz = 472;
  o.vx = a.d * (v[7] ? 80 : 398);
  o.juggled = true;
  f.a = null;
  if (!o.hp) return g.win(f, true);
  if (v[0]) wave(f, a, 'fire', o, 3 * v[0], 0.3, 0.21);
  if (v[7]) wave(f, a, 'after', o, v[7], 0.32, 0.48);
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (a.k === 'atk') basic(g, f, o, a, dt);
  else if (a.k === 'travelS') {
    const q = 1 - (1 - clamp(a.t / a.len, 0, 1)) ** 3;
    f.x = bx(a.ox + (o.x - a.d * 99 - a.ox) * q);
    f.y = a.oy + (o.y - a.oy) * q;
    f.d = Math.sign(o.x - f.x) || a.d;
  } else if (!a.done && a.t >= a.at) {
    if (a.k === 'scroll') {
      a.done = true;
      openScroll(g, f, o, a);
    } else {
      const k = a.slot === 1 ? 'one' : 'two',
        held = k === 'one' ? f.oneHeld : f.hold;
      const long = !!f[k + 'Long'] || (!!held && a.t + 1e-8 >= hold);
      if (held && !long) return;
      a.done = true;
      a.long = long;
      a.at = a.t;
      a.k = a.slot === 1 ? (long ? 'bronze' : 'oil') : long ? 'strings' : 'sun';
      a.tags = kit[a.k];
      f[k + 'Long'] = false;
      a.len = a.t + (a.slot === 1 ? 0.21 : 0.235);
      f.cd[a.slot - 1] = cd[a.slot - 1];
      g.emit(a.k, f);
      if (a.slot === 1) book.place(g, f, o, a, long);
      else book.light(g, f, o, a, long);
    }
  }
  if (a === f.a && a.t >= a.len) f.a = null;
}
function ai(g, f, o, dt) {
  if (!botDecision(g, f, o, dt)) return;
  const plan = tactics(g, f, o),
    go = (k) => g.botAction(f, k);
  if (f.stun || f.held) {
    if (f.combo > 1 || plan.defend) go('dodge');
    return;
  }
  const dx = o.x - f.x,
    dy = o.y - f.y;
  const x = Math.abs(dx),
    y = Math.abs(dy);
  f.dx = x > 129 ? Math.sign(dx) : 0;
  f.dy = y > 14 ? Math.sign(dy) : 0;
  if (f.a || o.rising) return;
  if (x < 158 && y < 42 && o.hp <= 119 && !o.down && go('atk')) return;
  if (ready(f) && x < 340 && y < 50 && !o.down && !plan.save && go('ult')) return;
  if (f.mark && !f.cd[0]) {
    f.oneLong = abilityRoll(0.52);
    if (go('one')) return;
  }
  if (f.mirror) {
    const p = reflect(f.mirror, o),
      gap = p.x - f.x;
    if (Math.abs(gap) < 160 && Math.abs(p.y - f.y) < 40) {
      f.dx = Math.sign(gap);
      if (go('atk')) {
        f.a.d = f.d = f.dx || f.d;
        return;
      }
    }
  }
  if (f.follow && (x > 152 || y > 40) && go('two')) return;
  if (!f.cd[1] && x < 800 && !f.follow) {
    f.twoLong = x < 524 && (y > 40 || abilityRoll(0.42));
    if ((y < 47 || f.twoLong) && go('two')) return;
  }
  if (!f.cd[0] && x < 719) {
    f.oneLong = x > 440 || abilityRoll(0.47);
    if (go('one')) return;
  }
  if (x < 177 && y <= 40 && !o.down) go('atk');
}
function signature(f) {
  // Bound this contribution to 8 ASCII digits regardless of the number of connected oil patches.
  const m = f.mirror;
  const state = JSON.stringify(
    [
      f.pages,
      f.ultCD,
      f.follow,
      f.mark,
      f.resonate,
      f.echoCD,
      f.stain,
      f.slip,
      f.fireTick,
      f.seq,
      f.a?.n,
      f.a?.pages,
      f.a?.ticks,
      f.serial,
      m && [m.x, m.y, m.life, m.used, m.source.award],
      f.pool?.used,
      f.oil.map((q) => [q.x, q.y, q.by, q.life, q.lit]),
      f.tides.map((q) => [q.k, q.x, q.y, q.wait, q.i, q.source.award]),
    ],
    (k, v) => (typeof v === 'number' ? Math.round(v * 1000) : v),
  );
  let hash = 2166136261;
  for (let i = 0; i < state.length; i++) hash = Math.imul(hash ^ state.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}
const labels = {
  oil: '石油',
  bronze: '铜鉴',
  sun: '阳燧',
  strings: '鸣弦',
  travelS: '缩地',
  scroll: '沧海桑田',
  sea: '沧海桑田',
};
const skills = ['oil', 'bronze', 'sun', 'strings', 'travelS'];
module.exports = {
  id: 'shen',
  origin: 'CN',
  name: '沈括',
  form: () => '梦溪笔谈',
  speed: () => 1,
  art: () => 12,
  labels,
  skills,
  traits: kit,
  armor: {
    ...Object.fromEntries(skills.map((k) => [k, Armor.HARD])),
    scroll: Armor.HARD,
    sea: Armor.DIAMOND,
  },
  createState: () => ({
    pages: [],
    serial: 0,
    mirror: null,
    oil: [],
    pool: null,
    paint: [],
    tides: [],
    mark: null,
    fireTick: [0, 0],
    slip: { x: 0, y: 0 },
    stain: 0,
    follow: 0,
    sealTime: 0,
    resonate: 0,
    echoCD: 0,
    ultCD: 0,
  }),
  saveForm: (f) => f.pages.slice(),
  restoreForm: (f, p) => {
    f.pages = p.slice();
  },
  cooldowns: () => cd,
  twoReady: (f) => !!f.follow || !f.cd[1],
  cost,
  ultimateReady: ready,
  longPress: hold,
  restartGap: 0.23,
  inputBuffer: () => 0.44,
  cast,
  attack,
  ai,
  exclusive,
  unbreakableHold: 'scrollSeal',
  isExclusive: (f) => f.a?.k === 'sea',
  delayKO: (a, opts) => opts.ult && (a?.k === 'scroll' || a?.k === 'sea'),
  surfaces: book.surfaces,
  react: book.react,
  beforeClock: book.tick,
  signature,
  images: {
    skPortrait: 'sk-portrait.webp',
    skPortraitActor: 'portraits/skPortrait-actor.webp',
    skPortraitStage: 'portraits/skPortrait-stage.webp',
    skWalk: 'sk-stride.webp',
    skCast: 'sk-cast.webp',
    skBrush: 'sk-brush.webp',
    skEnd: 'sk-end.webp',
    skCove: 'sk-cove.webp',
    skArts: 'sk-arts.webp',
    skChapters: 'sk-chapters.webp',
    skTitle: 'sk-title.webp',
    skVerse: 'sk-quote.webp',
  },
  view: () => require('./view.js'),
};
