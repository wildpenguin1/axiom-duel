'use strict';
const { field, clamp, protectedNow, resists } = require('../../core/rules.js');
const shots = require('../../core/projectiles.js');
const ray = shots.define('neumann.ray');
const keys = ['atk', 'one', 'two', 'ult'];
const names = [
  '脉冲',
  '中断',
  '牵引',
  '过载',
  '并行计算',
  '系统崩溃',
  '死锁',
  '链式反应',
  '逻辑门',
  '地址跳转',
  '延时炸弹',
  '栈交换',
  '异常终止',
  '奇点运算',
];
const matrix = [
  [4, 8, 9, 10],
  [8, 5, 11, 12],
  [9, 11, 6, 13],
  [10, 12, 13, 7],
];
const decode = ([a, b]) => (b == null ? a : matrix[a][b]);
const choices = (f) => (f.memory.length ? matrix[f.memory[0]] : [0, 1, 2, 3]);
const oneReady = (f) => f.memory.length < 2 && f.cd[0] <= 1e-8;
const twoReady = (f) => !!f.memory.length && f.cd[1] <= 1e-8;
const limit = (x) => clamp(x, field.left, field.right);
const near = (v, x, y, w, h) => Math.abs(v.x - x) <= w && Math.abs(v.y - y) <= h;
const locked = (f) =>
  f.stun || f.held || f.down || f.rising || f.forced || f.juggled || (f.a && f.a.k !== 'atk');
const gateX = (p) => limit(p.x + p.d * (32 + 675 * p.t));
const fan = [-1, 0, 1];
const slope = 0.235;
const chains = [155, 356, 557];
const nextBlast = (i) => 0.19 + 0.16 * i;
const length = [0.4, 0.43, 0.52, 0.85, 0.51, 0.81, 1.15, 0.94, 0.91, 0.62, 1.36, 0.61, 1.58, 1.22];

function filterInput(g, f, key) {
  // A selection is private. Never put it in the ordinary attack buffer or report
  // the redirected U as a real ultimate to the opponent's prediction system.
  if (!f.coding || !keys.includes(key)) return false;
  f.auto = false;
  g.start(f, key);
  return true;
}
function command(g, f, key) {
  if (key === 'dodge') {
    f.coding = false;
    return;
  }
  if (!keys.includes(key) || (!f.coding && key !== 'one' && key !== 'two')) return;
  if (locked(f)) return false;
  if (f.coding) {
    if (!oneReady(f)) return false;
    f.coding = false;
    f.auto = false;
    f.queue = 0;
    f.memory.push(keys.indexOf(key));
    f.cd[0] = g.free ? 0 : 4;
    f.writing = 0.34;
    g.emit('registerN', f);
    return true;
  }
  if (key === 'one') {
    if (!oneReady(f)) return false;
    f.auto = false;
    f.queue = 0;
    f.coding = true;
    g.emit('selectN', f);
    return true;
  }
  if (!twoReady(f)) return false;
  const k = decode(f.memory);
  f.memory.length = 0;
  f.cd[1] = g.free ? 0 : 6;
  f.wake = f.safe = f.writing = 0;
  const p = { k, x: f.x, y: f.y, d: f.d, t: 0, step: 0, end: length[k] };
  if (k === 12) f.x = limit(f.x - 236 * f.d);
  f.programs.push(p);
  g.lab?.action(f, { k: 'vn' + k });
  g.emit('runN', f, k);
  return true;
}
// The device is the hit record. All of its pulses share a single hit award.
// It must never confirm a punch in progress or award meter for hitting a prop.
function impact(g, f, p, inside, damage, flags = {}, origin = p) {
  const o = g.f[1 - f.id],
    serial = o.recalled;
  g.strikeProps(f, inside, damage, p);
  if (!inside(o)) return false;
  const opts = {
    skill: true,
    meterGain: p.k < 4 ? 1 : 2,
    high: true,
    origin,
    fromX: origin.x,
    stun: 0.56,
    push: 0,
    ...flags,
  };
  const armored = resists(o, opts);
  return (
    g.hurt(f, o, damage, opts, p) &&
    !armored &&
    !g.end &&
    serial === o.recalled &&
    !protectedNow(o, opts) &&
    o.hp > 0
  );
}
function beam(g, f, p, range, depth, damage, flags, spread = false) {
  const o = g.f[1 - f.id];
  const lane = (v) => {
    const dx = (v.x - p.x) * p.d;
    if (dx < -23 || dx > range) return;
    const angle = spread ? clamp(Math.round((v.y - p.y) / (slope * Math.max(1, dx))), -1, 1) : 0;
    if (Math.abs(v.y - p.y - angle * slope * dx) <= depth) return angle;
  };
  const target = lane(o);
  p.rays = [];
  let connected = false;
  for (const dir of spread ? fan : [0]) {
    const dx = target === dir ? (o.x - p.x) * p.d : range;
    const to = { x: p.x + dx * p.d, y: p.y + dir * slope * dx };
    const projectile = shots.trace(g, f, ray, to, p);
    if (!projectile) continue;
    p.rays.push(dir);
    if (
      impact(g, f, p, (v) => lane(v) === dir && (v.x - p.x) * p.d <= dx + 1, damage, { projectile, ...flags })
    )
      connected = true;
    if (g.end) break;
  }
  return connected;
}
function intercept(g, f, shot, path) {
  if (!shot.projectile.absorbable) return;
  for (const p of f.programs) {
    if (p.k !== 8 || p.t > 0.86) continue;
    const x = gateX(p),
      hit = shots.closest(path, { x, y: p.y }, 0.45);
    if (near(hit, x, p.y, 42, 100)) {
      p.shield = p.t;
      return 'absorb';
    }
  }
}
function damageProps(g, f, inside) {
  for (const p of f.programs) if (p.k === 12 && !p.step && inside(p)) p.trip = true;
}
function parry(g, f, attacker, opts) {
  if (opts.ult || opts.grab || opts.periodic || opts.lock || opts.retaliation || locked(f)) return false;
  const p = f.programs.find((p) => p.k === 5 && !p.step && p.t < 0.78);
  if (!p) return false;
  p.step = 1;
  p.trigger = p.t;
  p.end = p.t + 0.43;
  p.x = f.x;
  p.y = f.y;
  p.tx = attacker.x;
  p.ty = attacker.y;
  g.emit('burstN', f, 5);
  impact(g, f, p, (v) => near(v, p.tx, p.ty, 100, 60), 1040, { vz: 520, push: 285, retaliation: true });
  return true;
}
function advance(g, f, p) {
  const o = g.f[1 - f.id];
  const { k, x, y, d, t } = p;
  const ahead = (v, range, h) => (v.x - x) * d >= -28 && (v.x - x) * d <= range && Math.abs(v.y - y) <= h;
  const once = (at) => {
    if (p.step || t + 1e-8 < at) return false;
    p.step++;
    g.emit('burstN', f, k);
    return true;
  };
  const blast = (cx, cy, w, h, dmg, flags) =>
    impact(g, f, p, (v) => near(v, cx, cy, w, h), dmg, flags, { x: cx, y: cy });
  switch (k) {
    case 0: // Pulse
      if (once(0.09)) beam(g, f, p, 565, 58, 550, { stun: 0.76, push: 24 });
      break;
    case 1: // Interrupt, both sides
      if (once(0.05)) blast(x, y, 245, 96, 520, { push: 655, vz: 310 });
      break;
    case 2: // Pull to the caster's front over several frames
      if (once(0.16) && impact(g, f, p, (v) => ahead(v, 480, 71), 480, { pin: true, stun: 0.72 })) {
        p.tx = o.x;
        p.ty = o.y;
        p.pull = true;
      }
      if (p.pull && t < 0.36) {
        if (!o.stun || o.forced || protectedNow(o) || o.held) {
          p.pull = false;
          break;
        }
        const u = clamp((t - 0.16) / 0.17, 0, 1);
        o.x = limit(p.tx + (x + 104 * d - p.tx) * u);
        o.y = p.ty + (y - p.ty) * u;
      }
      break;
    case 3: // Tube overload
      if (once(0.46)) blast(limit(x + 325 * d), y, 187, 88, 795, { sweep: true, push: 120, vz: 476 });
      break;
    case 4:
      if (once(0.105)) beam(g, f, p, 710, 57, 815, { stun: 0.79, push: 22 }, true);
      break;
    case 5: // Parry is triggered by the incoming attack, never by the timer.
      if (!p.step) {
        p.x = f.x;
        p.y = f.y;
      }
      break;
    case 6:
    case 13: {
      const far = k === 13,
        cx = limit(x + (far ? 505 : 270) * d),
        finish = far ? 0.83 : 0.76;
      const due = far ? [0.29, 0.53, finish] : [0.16, 0.36, 0.56, finish];
      if (t + 1e-8 < due[p.step] || p.step >= due.length) break;
      ++p.step;
      if (p.step === due.length) {
        g.emit('burstN', f, k);
        blast(cx, y, far ? 223 : 150, far ? 105 : 82, far ? 818 : 453, {
          vz: far ? 536 : 430,
          push: far ? 248 : 420,
        });
      } else if (
        blast(cx, y, far ? 248 : 178, far ? 110 : 89, far ? 105 : 152, { pin: true, stun: far ? 0.24 : 0.25 })
      ) {
        o.vx = (cx - o.x) * (far ? 5 : 6);
        o.y += (y - o.y) * 0.48;
      }
      break;
    }
    case 7:
      if (p.step < chains.length && t + 1e-8 >= nextBlast(p.step)) {
        const cx = limit(x + chains[p.step++] * d);
        g.emit('burstN', f, k);
        const last = p.step === chains.length;
        blast(cx, y, 146, 79, last ? 512 : 321, {
          sweep: true,
          stun: 0.46,
          push: last ? 190 : 1140,
          vz: last ? 485 : 0,
          fromX: x - d * 30,
        });
      }
      break;
    case 8: {
      const cx = gateX(p);
      if (!p.step && t <= 0.86 && blast(cx, y, 66, 98, 780, { push: 424, vz: 417 })) {
        p.step = 1;
        g.emit('burstN', f, k);
      } else if (p.hit) p.step = 1;
      break;
    }
    case 9:
      if (once(0.1) && beam(g, f, p, 637, 65, 365, { stun: 0.55, pin: true })) {
        p.link = true;
        p.tx = o.x;
        p.ty = o.y;
      }
      if (p.link && t >= 0.225) {
        p.link = false;
        if (locked(f) || !o.stun || protectedNow(o) || o.held || o.forced || !near(o, p.tx, p.ty, 94, 72))
          break;
        const side = (limit(o.x + d * 95) - o.x) * d < 56 ? -d : d;
        f.x = limit(o.x + side * 95);
        f.y = o.y;
        f.d = -side;
        p.jump = t;
        p.bx = f.x;
        blast(f.x, f.y, 165, 61, 545, { stun: 0.64, push: 100 });
      }
      break;
    case 10:
      if (once(0.12)) {
        if (beam(g, f, p, 604, 59, 295, { stun: 0.34 })) p.attached = true;
        else p.end = 0.43;
      }
      if (p.attached) {
        p.tx = o.x;
        p.ty = o.y;
        if (t >= 0.96) {
          p.attached = false;
          g.emit('burstN', f, k);
          blast(p.tx, p.ty, 181, 91, 707, { vz: 500, push: 155 });
        }
      }
      break;
    case 11:
      if (
        once(0.17) &&
        impact(g, f, p, (v) => ahead(v, 470, 81), 805, { stun: 0.74, pin: true }) &&
        !locked(f)
      ) {
        p.tx = o.x;
        p.ty = o.y;
        o.x = f.x;
        o.y = f.y;
        f.x = p.tx;
        f.y = p.ty;
        f.d = -d;
        o.d = d;
      }
      break;
    case 12:
      if (once(p.trip ? 0 : 1.15)) {
        p.trigger = t;
        p.end = t + 0.43;
        blast(x, y, 252, 99, 955, { sweep: true, vz: 515, push: 212 });
      }
      break;
  }
}
function tick(g, f, dt) {
  f.polish = Math.max(0, f.polish - dt);
  f.writing = Math.max(0, f.writing - dt);
  for (const p of f.programs) {
    p.t += dt;
    advance(g, f, p);
    if (g.end) return;
  }
  f.programs = f.programs.filter((p) => p.t < p.end);
}
module.exports = {
  names,
  keys,
  decode,
  choices,
  oneReady,
  twoReady,
  filterInput,
  command,
  tick,
  parry,
  damageProps,
  intercept,
  gateX,
  chains,
  nextBlast,
  limit,
  slope,
  fan,
};
