'use strict';
const { horizon, pulse, ultimate } = require('./config.js');
const { forwardPoint, addWell, detonate } = require('./blackhole.js');
const { abs, field, precision, resists, protectedNow, Armor } = require('../../core/rules.js');
function recharge(f) {
  f.stock = horizon.capacity;
  f.radiation = horizon.controlCapacity;
  f.cd[0] = f.cd[1] = 0;
}
function cooldown(g, f) {
  if (g.free) return recharge(f);
  if (f.radiation < horizon.controlCapacity && !f.cd[1]) {
    if (++f.radiation < horizon.controlCapacity) f.cd[1] = horizon.control;
  }
  if (f.stock < horizon.capacity && !f.cd[0]) {
    if (++f.stock < horizon.capacity) f.cd[0] = horizon.stock;
  }
}
function castHorizon(g, f, key) {
  if (key === 'one' && f.stock) {
    if (f.stock === horizon.capacity) f.cd[0] = horizon.stock;
    f.stock--;
    g.act(f, 'seed', horizon.seedDuration, horizon.seedStart, { released: false, point: forwardPoint(f) });
  } else if (key === 'two' && f.radiation) {
    if (f.radiation === horizon.controlCapacity) f.cd[1] = horizon.control;
    f.radiation--;
    g.act(f, 'radiate', horizon.controlDuration, horizon.controlStart);
  } else if (key === 'atk') {
    const n = f.chain && f.seq < 4 ? f.seq + 1 : 1;
    f.seq = n;
    f.chain = 0;
    f.pulseHit = false;
    g.act(f, 'atk', pulse.duration[n - 1], pulse.start[n - 1], { n });
  } else if (key === 'ult' && f.mp >= ultimate.cost) {
    f.mp -= ultimate.cost;
    const o = g.f[1 - f.id];
    const ahead = (o.x - f.x) * f.d;
    const follow =
      (f.a?.k === 'atk' ? f.a.hit : !f.a && f.chain > 0 && f.pulseHit) &&
      o.grace > 0 &&
      (o.stun > 0 || o.juggled) &&
      !o.down &&
      !o.held &&
      !protectedNow(o) &&
      ahead >= -25 &&
      ahead <= pulse.range[3] + 65 &&
      abs(o.y - f.y) <= ultimate.depth;
    const start = follow ? ultimate.comboStart : ultimate.start;
    // Bridge only the confirmed normal's remaining hit reaction. The bolt still
    // has to connect, and substitution clears stun and grants its usual immunity.
    if (follow) o.stun = Math.max(o.stun, start + (Math.max(0, ahead) + 48) / ultimate.speed);
    g.act(f, 'horizon', ultimate.duration, start, { travel: 0, follow });
  } else return false;
  return true;
}
function stepHorizon(g, f, o, dt) {
  const a = f.a,
    k = a.k;
  a.t += dt;
  if (k === 'seed' && !a.released) {
    const forward = f.oneLong || a.t + 1e-8 >= horizon.hold;
    if ((f.oneHeld || f.oneLong) && !forward) return;
    f.oneLong = false;
    a.released = true;
    a.x = forward ? a.point.x : f.x;
    a.y = forward ? a.point.y : f.y;

    a.at = Math.max(horizon.seedStart, a.t + 0.025);
    a.len = a.at + 0.21;
  }

  if (!a.done && a.t >= a.at) {
    a.done = true;
    if (k === 'seed') addWell(g, f, a.x, 1, a.y);
    if (k === 'radiate') {
      if (!f.wells.length) addWell(g, f, f.x, horizon.smallMass);
      else if (f.wells.length === 1) detonate(g, f, f.wells.pop());
      else for (const h of f.wells) h.forced = true;
    }
    if (k === 'atk') {
      const n = a.n,
        range = pulse.range[n - 1];
      g.emit('pulse', f, range);
      const inside = (x, y) =>
        (x - f.x) * f.d >= -25 && (x - f.x) * f.d <= range && abs(y - f.y) <= pulse.depth;
      g.strikeProps(f, (p) => inside(p.x, p.y), pulse.damage[n - 1]);
      if (inside(o.x, o.y) || (precision(o) && inside(o.a.ox, o.a.oy)))
        g.hurt(f, o, pulse.damage[n - 1], {
          high: n >= 3,
          vz: pulse.launch[n - 1],
          push: n === 4 ? 201 : 39,
          stun: pulse.stun,
        });
    }
    if (k === 'horizon') {
      a.x = f.x;
      a.y = f.y;
      a.d = f.d;
      g.emit('release', f);
    }
  }
  if (k === 'horizon' && a.done && !a.missed) {
    const old = a.travel;
    a.travel = Math.min(ultimate.range, old + dt * ultimate.speed);
    const inside = (x, y) =>
      abs(y - a.y) <= ultimate.depth && (x - a.x) * a.d >= old - 47 && (x - a.x) * a.d <= a.travel + 32;
    g.strikeProps(f, (p) => inside(p.x, p.y), ultimate.damage, a);
    if (inside(o.x, o.y) || (precision(o) && inside(o.a.ox, o.a.oy))) {
      if (!o.down && !o.held && !resists(o, { grab: true }) && !g.perfect(o) && !protectedNow(o) && !g.blocked(f, o, a)) {
        o.character.onInterrupt?.(o, f);
        o.held = 'void';
        o.a = null;
        o.queue = o.chain = o.air = o.vx = o.vz = o.hang = o.apexHold = o.bounce = 0;
        o.sling = null;
        g.act(f, 'silence', ultimate.silence, ultimate.shatter, { origin: { x: a.x, y: a.y } });
        g.emit('silenceStart', f);
        return;
      }
      a.missed = true;
    }
    if (
      a.travel >= ultimate.range ||
      a.x + a.d * a.travel < field.left - 32 ||
      a.x + a.d * a.travel > field.right + 32
    )
      a.missed = true;
    if (a.missed) {
      a.armor = Armor.NONE;
      g.emit('miss', f);
    }
  }
  if (a.t >= a.len) {
    if (k === 'atk') {
      f.chain = 0.52;
      f.pulseHit = a.hit;
    }
    f.a = null;
  }
}
function stepSilence(g, f, dt) {
  const a = f.a,
    o = g.f[1 - f.id];
  a.t += dt;
  if (a.t >= a.at && !a.done) {
    a.done = true;
    g.emit('shatter', f);
  }
  if (a.t >= a.len) {
    o.held = false;
    o.z = 0;
    o.juggled = false;
    g.hurt(f, o, ultimate.damage, { ult: true, origin: a.origin, high: true, vz: 610, push: 365, stun: 0.8 }, a);
    f.a = null;
  }
}
module.exports = { cast: castHorizon, attack: stepHorizon, exclusive: stepSilence, recharge, cooldown };
