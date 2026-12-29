'use strict';
const shots = require('../../core/projectiles.js');
const ray = shots.define('einstein.ray');
const { field, clamp } = require('../../core/rules.js');
const { mark, near, place, pos, unlock, rayDepth } = require('./common.js');
const buffs = ['safe', 'wake', 'escapeSafe', 'chase', 'practiceArmor', 'dragTime', 'dragScale', 'seriesTicks', 'seriesDelay', 'surveySlow'];
function save(f) {
  const state = { ...pos(f), hp: f.hp, mp: f.mp, cd: f.cd[0], escape: f.cd[2], left: 5 };
  for (const k of buffs) state[k] = f[k];
  f.watch = state;
}
function recall(g, f) {
  const s = f.watch;
  if (!s) return false;
  f.watch = null;
  f.recalled++;
  f.notice = { label: '已回溯', left: 0.85 };
  const o = g.f[1 - f.id];
  if (o.implosion) o.implosion = null;
  if (f.held && ['spin', 'rush', 'silence'].includes(o.a?.k)) o.a = null;
  unlock(f);
  f.held = false;
  for (const k of buffs) f[k] = s[k];
  Object.assign(f, {
    x: s.x,
    y: s.y,
    d: s.d,
    hp: s.hp,
    mp: Math.max(s.mp, f.mp),
    a: null,
    sling: null,
    forced: false,
    juggled: false,
    q: '',
  });
  for (const k of [
    'vx',
    'vz',
    'z',
    'air',
    'hang',
    'apexHold',
    'bounce',
    'stun',
    'rising',
    'down',
    'queue',
    'chain',
    'flash',
  ])
    f[k] = 0;
  // Protect the arrival for six frames at 60 Hz. A committed attack breaks wake as usual.
  f.wake = Math.max(f.wake, 0.1);
  f.cd[0] = s.cd;
  f.cd[1] = 18;
  f.cd[2] = s.escape;
  return true;
}
function summon(f, long) {
  if (f.young && f.elder) return;
  f.cd[0] = 9;
  if (f.young || (long && !f.elder)) f.elder = { ...pos(f), life: 6, age: 0, fire: 0 };
  else f.young = { ...pos(f), age: 0, back: false, touched: false };
}
function assist(f, n) {
  const e = f.elder;
  if (!e) return;
  e.fire = 0.23;
  const count = n === 2 || n === 4 ? 2 : 1;
  for (let i = 0; i < count; i++)
    f.rays.push({
      ...pos(e),
      origin: pos(e),
      d: f.d,
      life: 0.76,
      delay: i * 0.075,
      n,
      source: e,
      damage: [80, 90, 124, 106, 184][n - 1] / count,
    });
}
function damaged(g, f, o, opts) {
  if (f.elder && !opts.quiet) {
    const e = f.elder;
    f.elder = null;
    mark(f, 'ray', e, o, 0.29);
    // Resolve after the incoming action. A counter must never interrupt or recursively counter.
    f.reply = e;
  }
  if (!f.hp && f.watch) return recall(g, f);
}
function normal(g, f, o, dt) {
  if (f.reply) {
    const e = f.reply;
    f.reply = null;
    const p = shots.trace(g, f, ray, o, e);
    if (p) g.hurt(f, o, 650, { quiet: true, high: true, skill: true, origin: e, projectile: p }, e);
  }
  if (f.watch && (f.watch.left -= dt) <= 1e-8) recall(g, f);
  const e = f.elder;
  if (e) {
    e.age += dt;
    e.fire = Math.max(0, e.fire - dt);
    e.d = f.d;
    const k = 1 - Math.exp(-dt * 10);
    place(e, e.x + (f.x - f.d * 96 - e.x) * k, e.y + (f.y - e.y) * k);
    if ((e.life -= dt) <= 0) f.elder = null;
  }
  f.rays = f.rays.filter((r) => {
    if ((r.delay -= dt) > 0) return true;
    if (!r.projectile) shots.launch(f, ray, r, r.origin);
    if (!shots.straight(g, r, 1060, dt)) return false;
    g.strikeProps(f, (p) => near(p, r, 35, rayDepth), r.damage, r);
    if (
      near(o, r, 35, rayDepth) &&
      g.hurt(
        f,
        o,
        r.damage,
        { high: true, origin: r.origin, projectile: r, skill: true, stun: 0.29, push: 20, vz: r.n === 3 ? 360 : 0 },
        r.source,
      )
    )
      return false;
    return (r.life -= dt) > 0;
  });
  const y = f.young;
  if (!y) return;
  y.age += dt;
  if (y.punch != null) {
    y.punch += dt;
    // The youth plants his feet. A substitution or sidestep can escape the remaining blows.
    if (y.stage === 1 && y.punch >= 0.17) {
      y.stage = 2;
      strike(g, f, o, y, 1);
    }
    if (y.stage === 2 && y.punch >= 0.4) {
      y.stage = 3;
      strike(g, f, o, y, 2);
    }
    if (y.punch >= 0.64) {
      y.punch = null;
      y.back = true;
      y.d = Math.sign(f.x - y.x) || -y.d;
    }
    return;
  }
  if (!y.back) {
    y.x = clamp(y.x + y.d * 610 * dt, field.left, field.right);
    if (y.x === field.left || y.x === field.right) y.turn ??= 0.12;
  } else {
    const x = f.x - y.x,
      b = f.y - y.y,
      l = Math.hypot(x, b);
    y.d = Math.sign(x) || y.d;
    const step = Math.min(1, (dt * 755) / (l || 1));
    y.x += x * step;
    y.y += b * step;
  }
  g.strikeProps(f, (p) => (p.x - y.x) * y.d >= -12 && near(p, y, 99, 68), 300, y);
  const ahead = (o.x - y.x) * y.d;
  y.guard = !y.touched && ahead > 99 && ahead < 146 && Math.abs(y.y - o.y) < 68;
  if (!y.touched && ahead >= -12 && ahead <= 99 && near(o, y, 100, 68) && strike(g, f, o, y, 0)) {
    y.touched = true;
    y.stage = 1;
    y.punch = 0;
    return;
  }
  if (y.back && Math.hypot(f.x - y.x, f.y - y.y) < 18) f.young = null;
  if (!y.back && y.turn != null && (y.turn -= dt) <= 0) {
    y.back = true;
    y.d = Math.sign(f.x - y.x) || -y.d;
  }
}
function strike(g, f, o, y, i) {
  if ((o.x - y.x) * y.d < -12 || !near(o, y, 138, 72)) return false;
  return g.hurt(
    f,
    o,
    [300, 360, 640][i],
    {
      skill: true,
      high: true,
      origin: y,
      fromX: y.x,
      push: i === 2 ? 162 : 12,
      stun: i === 2 ? 0.52 : 0.31,
      vz: i === 2 ? 515 : 0,
    },
    y,
  );
}
module.exports = { save, recall, summon, assist, damaged, normal };
