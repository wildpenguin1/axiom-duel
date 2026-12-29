'use strict';
const { field, clamp, protectedNow, moveSpeed } = require('../../core/rules.js');
const { pos, place, near, mark, fade, grab, lock, unlock } = require('./common.js');
function begin(g, f) {
  if (
    (!f.space && protectedNow(g.f[1 - f.id])) ||
    f.mp < 4 ||
    g.f.some((b) => b.domain || b.a?.lethal || b.held)
  )
    return false;
  f.moving = false;
  f.mp -= 4;
  if (f.watch) {
    f.watch = null;
    f.cd[1] = 18;
  }
  f.a = f.young = f.elder = null;
  f.rays = [];
  f.safe = f.wake = f.chain = f.queue = 0;
  const space = f.space;
  const d = (f.domain = {
    space,
    left: space ? 6 : 4,
    age: 0,
    avatar: { ...pos(f), z: 0 },
    used: [false, false],
    shown: 0,
    bank: 1800,
  });
  if (!space) {
    g.frozenBy = f;
    if (!f.cd[0]) invoke(f, 0);
    if (!f.cd[1]) invoke(f, 1);
  }
  g.emit(space ? 'warp' : 'still', f);
  return true;
}
function invoke(f, i) {
  const d = f.domain;
  if (d.used[i] || f.cd[i] > 0) return false;
  d.used[i] = true;
  f.cd[i] = i ? 18 : 9;
  if (i) d.old = { ...pos(f), x: clamp(f.x - 90 * f.d, field.left, field.right), next: 0 };
  else d.runner = { ...pos(f), pass: false };
  return true;
}
function accrue(f, o, value, source) {
  const d = f.domain;
  if (source && !source.award) {
    source.award = true;
    f.mp = Math.min(4, f.mp + 1);
  }
  d.bank = Math.min(4200, d.bank + value);
  mark(f, 'spark', o, { x: o.x + Math.cos(d.age * 75) * 100, y: o.y + Math.sin(d.age * 75) * 70 }, d.left);
}
function step(p, f, dt, speed) {
  const k = (dt * speed) / Math.max(1, Math.hypot(f.dx, f.dy));
  place(p, p.x + f.dx * k, p.y + f.dy * k * 0.64);
  if (Math.abs(f.dx) > 0.17) p.d = Math.sign(f.dx);
}
function flip(f) {
  f.space = !f.space;
  const next = f.pocket;
  f.pocket = f.cd.slice(0, 2);
  f.cd[0] = next[0];
  f.cd[1] = next[1];
  f.domain = null;
  f.a = null;
  f.chain = f.queue = 0;
}
function close(g, f, o) {
  const d = f.domain;
  if (!d.space) {
    g.frozenBy = null;
    if (o.locked) unlock(o);
    g.hurt(
      f,
      o,
      d.bank,
      { high: true, ult: true, sweep: true, grab: true, push: 250, vz: 530, stun: 0.7 },
      null,
    );
    g.emit('releaseTime', f);
  } else if (o.locked?.owner === f.id) unlock(o);
  flip(f);
}
function freezeTick(g, f, dt) {
  const o = g.f[1 - f.id],
    d = f.domain;
  d.age += dt;
  d.left -= dt;
  fade(f, dt);
  for (let i = 0; i < 3; i++) f.cd[i] = Math.max(0, f.cd[i] - dt);
  if (g.bot && f.id) f.character.ai.stopped(g, f);
  f.queue = Math.max(0, f.queue - dt);
  g.domainBasic(f);
  // The frozen world skips Battle's locomotion tick. Only count real strides, not attack teleports.
  f.moving = false;
  if (!f.a) {
    const { x, y } = f;
    step(f, f, dt, 545);
    const moved = Math.hypot((f.x - x) / moveSpeed.x, (f.y - y) / moveSpeed.y);
    f.moving = moved > 1e-8;
    f.walk += 1.65 * moved;
  } else g.attack(f, o, dt);
  const y = d.runner;
  if (y) {
    const old = y.x;
    y.y += clamp(o.y - y.y, -1750 * dt, 1750 * dt);
    y.x = clamp(y.x + dt * 2330 * y.d, field.left, field.right);
    if (!y.pass && (old - o.x) * (y.x - o.x) <= 0 && Math.abs(o.y - y.y) < 72) {
      accrue(f, o, 160, y);
      y.pass = true;
    }
    if (y.x === field.left || y.x === field.right) {
      mark(f, 'thread', y, { x: y.d > 0 ? field.left : field.right, y: o.y }, 0.55);
      y.d *= -1;
      y.pass = false;
    }
  }
  if (d.old && (d.old.next -= dt) <= 0) {
    d.old.next = 0.32;
    accrue(f, o, 64, d.old);
    mark(f, 'starfall', d.old, o, 0.3);
  }
  if (d.left <= 0) {
    if (f.id && g.bot) f.auto = false;
    close(g, f, o);
  }
}
function slash(g, f, o) {
  const d = f.domain,
    p = d.avatar;
  d.shown = 0.32;
  g.strikeProps(f, (q) => (q.x - p.x) * p.d >= -16 && near(p, q, 380, 78), 1050);
  mark(f, 'slash', p, { x: p.x + 380 * p.d, y: p.y }, 0.36);
  if (
    (o.x - p.x) * p.d >= -16 &&
    near(p, o, 380, 78) &&
    grab(g, f, o, 1050, {}, { origin: p, pin: false, lock: o.locked?.owner === f.id })
  ) {
    lock(o, 0.65, 'shards', f);
  }
}
function crease(g, f, o, long) {
  const d = f.domain,
    p = d.avatar;
  d.shown = 0.4;
  const x = p.x - f.x,
    y = p.y - f.y;
  const k = clamp(((o.x - f.x) * x + (o.y - f.y) * y) / (x * x + y * y || 1), 0, 1);
  mark(f, 'line', f, p, 0.45);
  g.strikeProps(
    f,
    (q) => {
      const w = clamp(((q.x - f.x) * x + (q.y - f.y) * y) / (x * x + y * y || 1), 0, 1);
      return Math.hypot(q.x - f.x - w * x, q.y - f.y - w * y) < 100;
    },
    995,
  );
  if (
    Math.hypot(o.x - f.x - k * x, o.y - f.y - k * y) < 100 &&
    grab(g, f, o, 995, {}, { origin: p, lock: o.locked?.owner === f.id })
  ) {
    const dir = Math.sign(x) || f.d;
    if (long) place(o, f.x + dir * 124, f.y);
    else place(o, p.x - dir * 92, p.y);
    p.d = -dir;
    lock(o, long ? 0.8 : 0.34, 'pull', f);
  }
}
function command(g, f, key) {
  const d = f.domain,
    i = key === 'one' ? 0 : 1;
  if (key === 'ult' || key === 'dodge') return false;
  if (key === 'atk') return f.a || d.charging != null ? false : null;
  if (!d.space) return invoke(f, i);
  if (d.used[i] || f.a || d.charging != null) return false;
  d.used[i] = true;
  if (i) slash(g, f, g.f[1 - f.id]);
  else d.charging = 0;
  return true;
}
function controlTick(g, f, o, dt) {
  const d = f.domain;
  if (!d?.space) return false;
  d.age += dt;
  d.left -= dt;
  d.shown = Math.max(0, d.shown - dt);
  if (d.charging != null) {
    d.charging += dt;
    if (!f.oneHeld || f.oneLong || d.charging + 1e-8 >= f.character.longPress) {
      crease(g, f, o, d.charging + 1e-8 >= f.character.longPress || f.oneLong);
      d.charging = null;
      f.oneLong = false;
    }
  } else if (!f.a) {
    step(d.avatar, f, dt, 560);
    g.domainBasic(f);
  }
  if (f.a) g.attack(f, o, dt);
  if (d.left <= 0 && !g.end) close(g, f, o);
  return true;
}
module.exports = { begin, command, controlTick, freezeTick, accrue };
