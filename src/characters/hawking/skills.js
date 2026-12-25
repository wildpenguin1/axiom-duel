'use strict';
const { horizon, pulse, ultimate } = require('./config.js');
const { influence, addWell, detonate } = require('./blackhole.js');
const { abs, field, clamp, precision, resists, protectedNow, Armor } = require('../../core/rules.js');
function recharge(f) {
  f.stock = 2;
  f.cd[0] = 0;
}
function cooldown(g, f) {
  if (f.stock < 2 && !f.cd[0]) {
    if (g.free) recharge(f);
    else if (++f.stock < 2) f.cd[0] = horizon.stock;
  }
}
function castHorizon(g, f, key) {
  if (key === 'one' && f.stock) {
    if (f.stock === 2) f.cd[0] = horizon.stock;
    f.stock--;
    g.act(f, 'seed', horizon.seedDuration, horizon.seedStart, { released: false });
  } else if (key === 'two' && !f.cd[1]) {
    f.cd[1] = horizon.control;
    g.act(f, 'radiate', horizon.controlDuration, horizon.controlStart);
  } else if (key === 'atk') {
    const n = f.chain && f.seq < 4 ? f.seq + 1 : 1;
    f.seq = n;
    f.chain = 0;
    g.act(f, 'atk', pulse.duration[n - 1], pulse.start[n - 1], { n });
  } else if (key === 'ult' && f.mp >= ultimate.cost) {
    f.mp -= ultimate.cost;
    g.act(f, 'horizon', ultimate.duration, ultimate.start, { travel: 0 });
  } else return false;
  return true;
}
function stepHorizon(g, f, o, dt) {
  const a = f.a,
    k = a.k;
  a.t += dt;
  if (k === 'seed' && !a.released) {
    const forward = a.t >= horizon.hold;
    if (f.oneHeld && !forward) return;
    a.released = true;
    a.x = forward ? clamp(f.x + f.d * horizon.reach, field.left, field.right) : f.x;
    if (forward && abs(a.x - f.x) <= 2 * influence(1)) {
      f.stock = Math.min(2, f.stock + 1);
      if (f.stock === 2) f.cd[0] = 0;
      g.emit('blocked', f);
      f.a = null;
      return;
    }
    a.at = Math.max(horizon.seedStart, a.t + 0.045);
    a.len = a.at + 0.21;
  }

  if (!a.done && a.t >= a.at) {
    a.done = true;
    if (k === 'seed') addWell(g, f, a.x);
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
    if (inside(o.x, o.y) || (precision(o) && inside(o.a.ox, o.a.oy))) {
      if (!o.down && !o.held && !resists(o, { grab: true }) && !g.perfect(o) && !protectedNow(o)) {
        o.held = 'void';
        o.a = null;
        o.queue = o.chain = o.air = o.vx = o.vz = o.hang = o.bounce = 0;
        o.sling = null;
        g.act(f, 'silence', ultimate.silence, ultimate.shatter);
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
    if (k === 'atk') f.chain = 0.52;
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
    g.hurt(f, o, ultimate.damage, { ult: true, high: true, vz: 610, push: 365, stun: 0.8 }, a);
    f.a = null;
  }
}
module.exports = { cast: castHorizon, attack: stepHorizon, exclusive: stepSilence, recharge, cooldown };
