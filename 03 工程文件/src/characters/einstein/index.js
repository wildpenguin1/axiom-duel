'use strict';
const { Armor } = require('../../core/rules.js');
const { mark, near, place, fade, basicDepth, projectionDepth } = require('./common.js');
const timeKit = require('./time.js'),
  spaceKit = require('./space.js'),
  domain = require('./domain.js');
const createState = () => ({
  space: false,
  domain: null,
  gates: [],
  rays: [],
  traces: [],
  pocket: [0, 0],
  travelCD: 0,
  recalled: 0,
});
function command(g, f, key) {
  if (f.domain) return domain.command(g, f, key);
  if (key === 'two' && !f.space) {
    if (f.watch) return timeKit.recall(g, f);
    if (f.cd[1] || f.stun || f.held || f.down || f.rising || f.forced) return false;
    timeKit.save(f);
    f.notice = { label: '已记录', left: 0.85 };
    return true;
  }
}
function cast(g, f, key) {
  if (key === 'ult') return domain.begin(g, f);
  if (key === 'atk') {
    const n = g.basicStep(f, 5);
    f.seq = n;
    f.chain = 0;
    if (f.domain?.space) f.domain.shown = 0.28;
    const k = f.domain && !f.space ? 0.74 : 1;
    g.act(f, 'atk', [0.26, 0.27, 0.32, 0.33, 0.45][n - 1] * k, 0.115 * k, { n });
    return true;
  }
  if (f.domain) return false;
  if (key === 'one' && !f.cd[0]) {
    if (f.space) {
      f.cd[0] = 8;
      g.act(f, 'metric', 0.49, 0.21);
    } else {
      if (f.young && f.elder) return false;
      g.act(f, 'twins', 0.2, 0.08);
    }
    return true;
  }
  if (key === 'two' && f.space && !f.cd[1]) {
    g.act(f, 'bridge', 0.22, 0.1);
    return true;
  }
  return false;
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (a.k === 'travel') return spaceKit.travel(g, f, o, a);
  if (!a.done && a.t >= a.at) {
    if (a.k === 'twins') {
      if (f.oneHeld && !f.oneLong && !f.young && !f.elder && a.t + 1e-8 < f.character.longPress) return;
      timeKit.summon(f, f.oneLong || a.t + 1e-8 >= f.character.longPress);
      f.oneLong = false;
      a.len = a.t + 0.1;
    }
    if (a.k === 'metric') spaceKit.fold(g, f, o, a);
    if (a.k === 'bridge') {
      if (f.hold && !f.twoLong && a.t + 1e-8 < f.character.longPress) return;
      if ((a.t + 1e-8 >= f.character.longPress || f.twoLong) && f.gates.length && !f.travelCD) {
        f.travelCD = 8;
        f.notice = { label: '穿越启动', left: 0.85 };
        g.act(f, 'travel', 1.3, 0.45);
        return;
      }
      if (f.gates.length && (f.twoLong || a.t + 1e-8 >= f.character.longPress)) {
        f.notice = { label: '穿越冷却中', left: 0.85 };
      } else {
        const count = f.gates.length;
        spaceKit.deploy(g, f);
        f.notice = { label: ['入口已放置', '双门已连通', '入口已替换'][count], left: 0.85 };
      }
      a.len = a.t + 0.08;
    }
    if (a.k === 'atk') {
      const n = a.n,
        d = f.domain,
        p = d?.space ? d.avatar : f;
      if (d && !d.space && n === 1 && !near(f, o, 150, basicDepth)) {
        mark(f, 'thread', f, o);
        f.d = Math.sign(o.x - f.x) || f.d;
        place(f, o.x - f.d * 112, o.y);
      }
      if (!d && !f.space) timeKit.assist(f, n);
      const end = { x: p.x + p.d * (d?.space ? 222 : 152), y: p.y };
      mark(f, f.space ? 'edge' : 'arc', p, end, 0.18);
      const damage = [200, 225, 310, 290, 460][n - 1];
      const inside = (q) => (q.x - p.x) * p.d >= -32 &&
        near(p, q, d?.space ? 235 : 184, d?.space ? projectionDepth : basicDepth);
      g.strikeProps(f, inside, damage);
      if (inside(o)) {
        if (d && !d.space) domain.accrue(f, o, Math.round(damage * 0.36));
        else
          g.hurt(f, o, damage, {
            origin: p,
            high: n >= 3 || !!d,
            stun: 0.43,
            push: n === 5 ? 370 : 34,
            vz: n === 3 ? 430 : n === 5 ? 335 : 0,
            lock: o.locked?.owner === f.id,
          });
      }
    }
    a.done = true;
  }
  if (a.t >= a.len) {
    if (a.k === 'atk') f.chain = 0.5;
    f.a = null;
  }
}
function beforeClock(g, f, dt) {
  fade(f, dt);
  if (f.notice && (f.notice.left -= dt) <= 0) f.notice = null;
  f.pocket = f.pocket.map((v) => Math.max(0, v - dt));
  timeKit.normal(g, f, g.f[1 - f.id], dt);
}
module.exports = {
  id: 'einstein',
  traits: require('../../core/traits.js').moves({"metric":"牵引 抓取","bridge":"场上物 空间","twins":"召唤","travel":"位移 空间","still":"奥义 时停","warp":"奥义 空间"}),
  name: '爱因斯坦',
  createState,
  saveForm: (f) => f.space,
  restoreForm(f, space) {
    f.space = !!space;
  },
  command,
  cast,
  attack,
  beforeClock,
  skills: ['metric', 'bridge', 'twins'],
  labels: {
    metric: '长度收缩',
    bridge: '爱因斯坦–罗森桥',
    twins: '双生子效应',
    travel: '穿越',
    still: '时间膨胀',
    warp: '时空曲率',
  },
  armor: { metric: Armor.HARD, bridge: Armor.SUPER, twins: Armor.HARD, travel: Armor.SUPER },
  longPress: require('../../core/rules.js').holdThreshold,
  form: (f) => (f.domain ? (f.space ? '空间扭曲' : '时间停止') : f.space ? '空间' : '时间'),
  speed: () => 1,
  cost: () => 4,
  cooldowns: (f) => (f.space ? [8, 1] : [9, 18]),
  oneReady: (f) => !f.cd[0] && !(f.young && f.elder) && !f.domain?.used[0],
  art: (f) => (f.space ? 4 : 3),
  finishHit: (f) => !!f.domain,
  onDamaged: timeKit.damaged,
  onDamage(g, f, o) {
    if (f.space) {
      o.dragScale = f.domain?.space ? 0.75 : 0.88;
      o.dragTime = 1.5;
    }
  },
  onInterrupt: spaceKit.interrupt,
  worldTick: spaceKit.worldTick,
  untouchable: (f) => !!(f.phased || f.domain?.space),
  controlTick: domain.controlTick,
  freezeTick: domain.freezeTick,
  ai: require('./ai.js'),
  view: () => require('./view.js'),
  images: {
    relativityStage: 'portraits/relativity-stage.webp',
    relativityActor: 'portraits/relativity-actor.webp',
    relativity: 'einstein-station.webp',
    relMoves: 'rel-moves.webp',
    relCalm: 'rel-calm.webp',
    relWalk: 'rel-walk.webp',
    relTwins: 'rel-twins.webp',
    relJab: 'rel-jab.webp',
    relUpper: 'rel-upper.webp',
    relFinish: 'rel-finish.webp',
    relSpace: 'rel-space.webp',
  },
};
