'use strict';
const shots = require('../../core/projectiles.js');
const wave = shots.define('gauss.wave');
const { field, clamp, resists, Armor, protectedNow } = require('../../core/rules.js');
const { outside } = require('./territory.js');
const { guide } = require('./pursuit.js');
const { bell: b } = require('./config.js');
const bellHeight = (t) => Math.exp(-0.5 * ((t - 0.5) / 0.18) ** 2);

function launch(g, f, a) {
  const ride = !!(f.twoLong || (f.hold && a.t + 1e-8 >= f.character.longPress));
  f.twoLong = false;
  const end = clamp(f.x + f.d * b.reach, field.left, field.right);
  // Reverse early at the wall, retaining enough time for a short rise and landing.
  const leg = Math.max(b.minLeg, (b.travel * Math.abs(end - f.x)) / b.reach);
  a.ride = ride;
  a.done = true;
  a.len = a.t + (ride ? 2 * leg : 0.24);
  if (ride) {
    a.armor = Armor.HARD;
    f.air = 2 * leg;
  }
  g.emit('bellWave', f);
  f.wave = {
    x: f.x,
    start: f.x,
    origin: { x: f.x, y: f.y },
    tracking: outside(f, g.f[1 - f.id]),
    front: 1,
    end,
    leg,
    y: f.y,
    d: f.d,
    age: 0,
    flight: 0,
    ride,
    terms: 0,
    next: 0,
    crest: 0,
  };
}
function grounded(o) {
  return !o.air && !o.juggled && !o.z && !o.vz;
}
function overlaps(w, o) {
  const dx = (o.x - w.x) * w.d;
  return (
    dx >= -b.radius &&
    dx <= b.radius &&
    Math.abs(w.y - o.y) <= b.width &&
    (w.ride ? o.z <= b.height : grounded(o))
  );
}
function arc(w, o, dt) {
  // Short pulses slow at contact. After lift the wave can travel at its normal speed.
  const contactSlow = w.carrying ? w.age - w.touched < 0.1 : overlaps(w, o);
  const slow = !w.ride && w.touching && !w.lost && contactSlow && !protectedNow(o) && !o.held && !o.down;
  w.flight = Math.min(2 * w.leg, w.flight + dt * (slow ? b.onHitSpeed : 1));
  const toTurn = w.leg - w.flight;
  const bend = Math.min(0.22, w.leg * 0.6);
  const distance = Math.abs(toTurn);
  w.back = toTurn <= 0;
  // Brake to zero at the apex. Sweep the leading shoulder over the peak
  // before changing sides, instead of mirroring the victim on a single tick.
  w.front = Math.sin((clamp(toTurn / bend, -1, 1) * Math.PI) / 2);
  const gap = distance < bend ? distance ** 2 / (2 * bend) : distance - bend / 2;
  w.x = w.end - ((w.end - w.start) * gap) / (w.leg - bend / 2);
}
function setTracking(w, active) {
  if (active === w.tracking) return;
  // Discard the old contact, never the shared hit count or a completed escape.
  w.carrying = w.touching = w.touched = w.passing = false;
  w.tracking = active;
}
function move(f, w, o, dt) {
  setTracking(w, outside(f, o));
  if (w.routed || (w.tracking && !w.back)) guide(w, o, dt);
  else arc(w, o, dt);
  const rise = clamp(Math.min(w.age, 2 * w.leg - w.flight) / 0.23, 0, 1);
  w.crest = (w.ride ? b.peak : b.lowPeak) * rise * rise * (3 - 2 * rise);
  if (w.ride && f.a?.ride) {
    // A steering wave may change its return time. Landing ends the ride.
    f.a.len = f.a.t + 2 * w.leg - w.flight + 0.1;
    f.x = w.x;
    f.d = w.back ? -w.d : w.d;
    f.y = w.y;
    setTracking(w, outside(f, o));
    f.z = w.crest;
    f.air = Math.max(0, 2 * w.leg - w.flight);
  }
}
function contact(g, f, o, w) {
  const opts = {
    origin: w.origin,
    projectile: w.shot,
    skill: true,
    high: w.ride,
    exact: true,
    push: 0,
    stun: w.tracking ? 0 : 0.24,
    vz: w.tracking ? 0 : b.lift,
    quiet: w.tracking,
    wave: true,
  };
  const armored = resists(o, opts);
  if (!g.hurt(f, o, b.damage, opts, w)) return;
  w.touched = w.age;
  w.terms++;
  w.touching = true;
  w.carrying = !w.tracking && !armored && o.juggled && !o.forced && !!o.hp;
  w.lost = !!(o.wake || o.forced);
  // Share one damage budget across both legs. A late return hit never dumps missed ticks.
  w.interval = w.tracking ? b.interval : Math.max(b.interval, (2 * w.leg - w.flight) / Math.max(1, b.hits - w.terms));
  w.next = w.flight + w.interval;
}
// A moving launch, not a grab. Use ordinary velocity, stun and juggle physics;
// never pin coordinates or override an escape, armour, portal or another hit.
function carry(o, w, dt) {
  // A rider occupies the crest. Arc the launched opponent over their head,
  // tapering the extra spacing before the return so the follow-up still reaches.
  const lift = w.ride ? Math.cos((Math.min(1, Math.abs(w.leg - w.flight) / 0.32) * Math.PI) / 2) ** 2 : 0;
  const lead = b.lead + (w.ride ? (56 * w.crest) / b.peak : 0);
  const goal = clamp(w.x + w.d * lead * w.front, field.left, field.right);
  const height = 24 + w.crest * bellHeight(0.5 + (goal - w.x) / 430) + lift * 151;
  // Bounded approach on first impact. Once on the shoulder, track its velocity.
  o.vx = clamp((goal - o.x) / dt, -1250, 1250);
  o.vz = clamp((height - o.z) * (w.ride ? 34 : 22), -1450, w.ride ? 1650 : 670);
  o.stun = Math.max(o.stun, 0.12);
}
function advance(g, f, o, dt) {
  const w = f.wave;
  if (!w) return;
  if (w.ride && !f.a?.ride) {
    f.air = 0;
    f.wave = null;
    return;
  }
  w.age += dt;
  if (!w.ride && !w.shot) w.shot = shots.launch(f, wave, { d: w.d }, w);
  move(f, w, o, dt);
  if (w.shot && !shots.advance(g, w.shot, w.x, w.y)) {
    f.wave = null;
    return;
  }
  if ((w.propDelay = (w.propDelay || 0) - dt) <= 0) {
    g.strikeProps(f, (p) => overlaps(w, p), b.damage);
    w.propDelay = b.interval;
  }
  const done = w.flight >= 2 * w.leg - 1e-8;
  if (
    w.carrying &&
    (!o.juggled ||
      o.held ||
      o.down ||
      protectedNow(o) ||
      o.air ||
      !o.stun ||
      Math.abs(o.y - w.y) > b.width ||
      Math.abs(o.x - w.x) > 215)
  )
    w.lost = true;
  if (!w.lost && !o.held && !o.down) {
    if (!w.touched) {
      if (w.terms < b.hits && overlaps(w, o)) contact(g, f, o, w);
    } else {
      w.touching = w.carrying || (!protectedNow(o) && overlaps(w, o));
      if (w.touching && w.terms < b.hits && (w.tail || w.flight + 1e-8 >= w.next)) {
        if (
          g.hurt(
            f,
            o,
            b.damage,
            { origin: w.origin, projectile: w.shot, high: w.ride, skill: true, exact: true, quiet: true, periodic: true, wave: true },
            w,
          ) &&
          !o.wake
        ) {
          w.terms++;
          w.next = Math.max(w.next + w.interval, w.flight + b.interval * 0.5);
        } else w.lost = true;
      }
    }
    if (w.carrying && !w.lost) {
      if (done) {
        Object.assign(o, { vz: b.lift, vx: -w.d * b.push, stun: 0.46, hang: 0 });
        if (!f.a && !f.stun && !f.held && Math.abs(f.dx) < 0.18) f.d = Math.sign(o.x - f.x) || -w.d;
      } else carry(o, w, dt);
    }
  }
  w.tail = false;
  if (done) {
    if (w.ride && f.a?.ride) {
      f.air = f.z = 0;
      f.x = w.start;
      f.y = w.origin.y;
      f.a = null;
    }
    f.wave = null;
  }
}
module.exports = { launch, advance, bellHeight, grounded };
