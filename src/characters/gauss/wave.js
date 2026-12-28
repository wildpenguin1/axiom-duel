'use strict';
const { field, clamp, resists, Armor, protectedNow } = require('../../core/rules.js');
const { bell: b } = require('./config.js');
const bellHeight = (t) => Math.exp(-0.5 * ((t - 0.5) / 0.18) ** 2);
function launch(g, f, a) {
  const ride = !!(f.twoLong || (f.hold && a.t + 1e-8 >= f.character.longPress));
  f.twoLong = false;
  a.ride = ride;
  a.done = true;
  a.len = a.t + (ride ? b.travel : 0.24);
  if (ride) a.armor = Armor.SUPER;
  g.emit('bellWave', f);
  f.wave = { x: f.x, start: f.x, y: f.y, d: f.d, age: 0, flight: 0, ride, terms: 0, next: 0 };
}
function overlaps(w, o) {
  const dx = (o.x - w.x) * w.d;
  return dx >= -b.radius && dx < b.radius && Math.abs(w.y - o.y) < b.width && o.z <= b.height;
}
function move(w, dt, scale) {
  w.flight = Math.min(b.travel, w.flight + dt * scale);
  w.x = clamp(w.start + (w.d * b.reach * w.flight) / b.travel, field.left, field.right);
}
// The projectile's clock slows only inside the hurtbox. Never alter the target's movement scale.
// Tick only while overlapping. Missed ticks do not accumulate for a later re-entry.
function tap(g, f, o, w, dt) {
  const active = !w.lost && w.terms < b.hits;
  const slow = active && w.touching && overlaps(w, o) && !protectedNow(o) && !o.held && !o.down;
  move(w, dt, slow ? b.onHitSpeed : 1);
  const inside = active && overlaps(w, o) && !o.held && !o.down;
  if (!inside || (w.touched && protectedNow(o))) w.touching = false;
  else if (w.age + 1e-8 >= w.next) {
    const repeat = w.touching;
    const interval = b.carry / (b.hits - 1);
    const opts = {
      skill: true,
      high: true,
      exact: true,
      push: 0,
      stun: interval + 0.06,
      noLift: true,
      vz: o.vz,
      periodic: w.terms > 0,
      quiet: w.terms > 0,
    };
    w.touching = g.hurt(f, o, b.damage, opts, w) && !o.wake && !o.forced;
    if (w.touching) {
      w.touched ??= w.age;
      w.terms++;
      w.next = (repeat ? w.next : w.age) + interval;
    }
  }
  // The leading edge can make contact at maximum reach. Finish those pulses at the edge.
  if (w.flight >= b.travel && (!w.touching || w.terms >= b.hits)) f.wave = null;
}
function ride(g, f, o, w, dt) {
  move(w, dt, 1);
  if (f.a?.ride) {
    f.x = w.x;
    f.y = w.y;
  }
  if (!w.touched && overlaps(w, o) && (o.x - w.x) * w.d >= -48) {
    const opts = { skill: true, high: true, exact: true, push: 0, stun: b.carry + 0.08 };
    const armored = resists(o, opts);
    if (g.hurt(f, o, b.damage, opts, w)) {
      w.touched = w.age;
      w.terms = 1;
      w.armored = armored;
      // Carry from the actual contact point, including point-blank and late hits.
      w.from = o.x;
      w.to = clamp(w.start + w.d * (b.reach + b.lead), field.left, field.right);
      w.slide = clamp(b.travel - w.age, 0.18, b.carry);
    }
  }
  if (w.touched && !w.lost) {
    const p = clamp((w.age - w.touched) / b.carry, 0, 1);
    if (o.held || protectedNow(o) || (!w.armored && !o.stun)) w.lost = true;
    if (!w.armored && !w.lost) {
      o.x = w.from + (w.to - w.from) * Math.min(1, (w.age - w.touched) / w.slide);
      o.z = 140 * bellHeight(p);
      o.vz = 0;
      o.juggled = true;
    }
    const count = 1 + Math.floor(p * (b.hits - 1));
    while (!w.lost && w.terms < count) {
      if (!g.hurt(f, o, b.damage, { high: true, exact: true, quiet: true }, w) || o.wake) {
        w.lost = true;
        break;
      }
      w.terms++;
    }
    if (p >= 1 && !w.lost) {
      if (!w.armored) Object.assign(o, { vz: b.lift, vx: b.push * w.d, stun: 0.46 });
      w.lost = true;
    }
  }
  if (w.flight >= b.travel && (!w.touched || w.lost)) f.wave = null;
}
function advance(g, f, o, dt) {
  const w = f.wave;
  if (!w) return;
  w.age += dt;
  if (w.ride) ride(g, f, o, w, dt);
  else tap(g, f, o, w, dt);
}
module.exports = { launch, advance, bellHeight };
