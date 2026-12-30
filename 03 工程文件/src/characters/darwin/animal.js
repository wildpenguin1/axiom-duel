'use strict';
const { Armor, field, clamp } = require('../../core/rules.js');
const { move, face, point, axis, near, trail, strike, hold, release, ground, follow } = require('./forms.js');
const { fire } = require('./field.js');
const unit = (t) => clamp(t, 0, 1);
function arc(f, a, u, z) {
  point(f, a.sx + (a.x - a.sx) * u, a.sy + (a.y - a.sy) * u);
  f.z = z;
}
function aim(f, dx = f.dx, dy = f.dy, half = f.auto) {
  const p = {},
    r = Math.max(1, Math.hypot(dx, dy)) * (half ? 2 : 1);
  point(p, f.x + (dx * 480) / r, f.y + (dy * 220) / r);
  return p;
}
function leap(g, f) {
  const [dx, dy] = axis(f),
    x = 340 * dx,
    y = 230 * dy;
  const side = x ? (x > 0 ? field.right - f.x : field.left - f.x) / x : Infinity;
  const top = y < 0 ? (field.top - f.y) / y : Infinity;
  const fraction = Math.min(1, side, top);
  let wall = null;
  if (Math.hypot(f.dx, f.dy) > 0.12 && Math.min(side, top) <= 1)
    wall =
      top < side || (top === side && Math.abs(y / 230) >= Math.abs(x / 340))
        ? 'top'
        : x < 0
          ? 'left'
          : 'right';
  const a = move(g, f, 'leap', 0.68, 0.43, { wall, flying: true });
  point(a, f.x + x * fraction, f.y + y * fraction);
  f.air = 1;
}
function recast(g, f, k) {
  const a = f.a;
  if (k === 'one' && a.k === 'perch') {
    const p = aim(f),
      t = 0.18 + 0.18 * Math.min(1, Math.hypot((p.x - f.x) / 480, (p.y - f.y) / 220));
    f.d = Math.sign(p.x - f.x) || f.d;
    move(g, f, 'dive', t + 0.32, t, { ...p, flying: true });
    return true;
  }
  if (k === 'two' && a.k === 'eagle' && a.t >= 0.09 && a.t < 2.09) {
    const [dx, dy] = axis(f);
    f.d = Math.sign(dx) || f.d;
    const b = move(g, f, 'swoop', 0.54, 0.32, { sz: f.z, flying: true });
    point(b, f.x + dx * 325, f.y + dy * 190);
    return true;
  }
}
function cast(g, f, k, q) {
  switch (k) {
    case 'drift': {
      const back = f.dx * face(f, g.f[1 - f.id]) < -0.2;
      const a = move(g, f, k, 0.39, 0.06, { back });
      if (back) f.things.push({ kind: 'trap', x: f.x, y: f.y, w: 118, h: 72, dmg: 390, t: 0, meter: a });
      break;
    }
    case 'virus':
      move(g, f, k, 0.33, 0.11);
      break;
    case 'fin':
      move(g, f, k, 0.48, 0.19, { dy: f.dy });
      break;
    case 'mantis':
      move(g, f, k, 0.42, 0.12);
      break;
    case 'leap':
      leap(g, f);
      break;
    case 'roll':
      move(g, f, k, 0.5, 0.115);
      break;
    case 'rhino':
      move(g, f, k, 0.82, 0.155);
      break;
    case 'eagle':
      move(g, f, k, 2.25, 0.14, { flying: true, range: 380 });
      f.air = 1;
      break;
    case 'throw':
    case 'fire': {
      const i = q?.i || 0;
      move(g, f, k, 0.34 + i * 0.04, 0.11 + 0.025 * i, { i, meter: q?.meter || {} });
      break;
    }
  }
}
function impact(g, f, o, a) {
  ground(f);
  a.done = true;
  const inside = (p) => Math.abs(p.x - f.x) <= 150 && Math.abs(p.y - f.y) <= 62;
  g.strikeProps(f, inside, 490);
  trail(f, 'shock');
  g.emit('slam', f, 1);
  if (!inside(o)) return;
  f.d = face(f, o);
  const center = Math.abs(o.x - f.x) <= 86 && Math.abs(o.y - f.y) <= 41;
  if (strike(g, f, o, center ? 610 : 380, { vz: center ? 385 : 0, stun: 0.4, high: true, push: 52 })) {
    point(f, o.x - f.d * 60, f.y);
    a.len = a.t + 0.145;
  }
}
function carry(g, f, o, a) {
  const u = unit((a.t - a.caught) / (a.k === 'roll' ? 0.64 : 0.9));
  if (!f.grasp) {
    ground(f);
    f.a = null;
    return;
  }
  if (a.k === 'roll') {
    point(o, f.x + a.dir * 70 * Math.cos(u * 2 * Math.PI), f.y);
    o.z = Math.sin(2 * u * Math.PI) * 117;
    if (u < 0.5) return;
    f.d = -a.dir;
  } else {
    f.z = u < 0.5 ? a.sz + (910 - a.sz) * 4 * u * u : 910 * (1 - unit((u - 0.655) / 0.345) ** 2);
    point(o, f.x + f.d * 64, f.y);
    o.z = Math.max(0, f.z - 65);
    if (u < 1) return;
  }
  release(f, o);
  ground(f);
  a.done = true;
  a.caught = null;
  a.len = a.t + 0.16;
  strike(g, f, o, a.k === 'roll' ? 590 : 715, { push: 116, vz: 405, high: true });
  trail(f, 'shock', o.x, o.y);
  g.emit('slam', f, 1);
}
function tick(g, f, o, a, dt) {
  if (a.caught != null) return carry(g, f, o, a);
  if (a.done) return;
  const t = a.t,
    u = unit(t / a.at);
  switch (a.k) {
    case 'leap':
    case 'dive': {
      const up = a.k === 'leap';
      arc(f, a, u, up ? Math.sin(u * Math.PI) * 198 + (a.wall ? u * 140 : 0) : 140 * (1 - u * u));
      if (u === 1) {
        if (a.wall) move(g, f, 'perch', 2.25, 0, { wall: a.wall, flying: true });
        else impact(g, f, o, a);
      }
      return;
    }
    case 'perch':
      if (t >= a.len) move(g, f, 'drop', 0.36, 0.21, { flying: true });
      return;
    case 'drop':
      f.z = 140 * (1 - u * u);
      if (u === 1) ground(f);
      return;
    case 'eagle': {
      const h = Math.hypot(f.dx, f.dy),
        s = Math.min(a.range, 365 * dt * f.strideFactor * Math.min(1, h));
      if (h && t > 0.09 && t < 2.09) {
        a.range -= s;
        point(f, f.x + (f.dx * s) / h, f.y + (f.dy * s) / h);
        if (Math.abs(f.dx) > 0.2) f.d = Math.sign(f.dx);
      }
      f.z = 146 * unit(t / 0.22) * unit((a.len - t) / 0.22);
      if (t >= a.len) ground(f);
      return;
    }
    case 'swoop':
    case 'roll': {
      const fly = a.k === 'swoop';
      if (!fly && t < a.at) return;
      if (fly) arc(f, a, u, a.sz * (1 - u * u));
      if (
        (fly || t >= a.at) &&
        near(f, o, fly ? 128 : 201, 56) &&
        (fly || o.z < 88) &&
        strike(g, f, o, 155, { high: fly, grab: true, sweep: !fly, push: 0 })
      ) {
        hold(f, o, 1.35, fly ? 'talon' : 'jaw');
        a.caught = t;
        a.len = t + 1.2;
        a.dir = f.d;
        a.sz = f.z;
        point(f, o.x - f.d * 68, o.y);
      } else if (u === 1) {
        a.done = true;
        ground(f);
      }
      return;
    }
    case 'mantis':
      if (f.hold && t < 0.325) {
        a.at = t + 0.07;
        a.len = a.at + 0.27;
        return;
      }
      break;
    case 'fin': {
      const r = unit(t / 0.32);
      point(f, a.sx + f.d * r * 346, a.sy + a.dy * 105 * unit(r * 2));
      if (t < 0.07 || Math.abs(o.x - f.x) > 127 || Math.abs(o.y - f.y) > 55) return;
      f.d = face(f, o);
      a.done = true;
      if (strike(g, f, o, 510, { high: true, vz: 385, push: 0 })) point(o, f.x + f.d * 76, f.y);
      return;
    }
    case 'rhino':
    case 'drift': {
      const horn = a.k === 'rhino';
      if (t < a.at) return;
      const r = unit((t - a.at) / (horn ? 0.43 : 0.19));
      point(f, a.sx + f.d * (horn ? 415 * r * r : a.back ? 120 * r : 297 * r), a.sy);
      if (!a.back) g.strikeProps(f, (p) => near(f, p, horn ? 139 : 118, 50), horn ? 615 : 440, a);
      if (!a.back && near(f, o, horn ? 139 : 118, 50)) {
        a.done = true;
        if (strike(g, f, o, horn ? 615 : 440, { push: horn ? 345 : 68, vz: horn ? 490 + 155 * r * r : 0 })) {
          point(f, o.x - f.d * 71, f.y);
          a.len = t + 0.16;
        }
      } else if (r === 1) {
        a.done = true;
        if (horn && Math.abs(f.x - a.sx) < 414) a.armor = Armor.NONE;
      }
      return;
    }
  }
  if (t < a.at) return;
  a.done = true;
  if (a.k === 'throw') {
    fire(g, f, a, a.i);
    if (a.i < 2) follow(f, 0, 'throw', { i: a.i + 1, meter: a.meter });
    return;
  }
  const charge = a.k === 'mantis' && a.at >= 0.38;
  const w = charge ? 289 : a.k === 'mantis' ? 224 : a.k === 'fire' ? [202, 216, 261][a.i] : 199;
  trail(f, a.k === 'fire' ? 'flame' : 'swipe', f.x, f.y, 0, 0.24, { w, move: a.k, index: a.i, charge });
  g.strikeProps(f, (p) => near(f, p, w, 48), 420);
  if (!near(f, o, w, 48)) return;
  if (a.k === 'virus') {
    if (strike(g, f, o, 390)) f.mark = 2;
  } else if (a.k === 'mantis') {
    if (strike(g, f, o, charge ? 785 : 450, { breakArmor: charge, high: true }))
      point(f, o.x - f.d * 84, f.y);
  } else if (a.k === 'fire') {
    a.meter.hit = false;
    strike(
      g,
      f,
      o,
      [282, 322, 470][a.i],
      { high: true, push: a.i === 2 ? 460 : 20, vz: a.i === 2 ? 426 : 0 },
      a.meter,
    );
    if (a.meter.hit && a.i < 2) follow(f, 1, 'fire', { i: a.i + 1, meter: a.meter });
  }
}
module.exports = { cast, tick, recast, aim };
