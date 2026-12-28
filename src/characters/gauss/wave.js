'use strict';
const { field, clamp, resists, Armor } = require('../../core/rules.js');
const { bell: b } = require('./config.js');
const bellHeight = (t) => Math.exp(-0.5 * ((t - 0.5) / 0.18) ** 2);
function launch(g, f, a) {
  const ride = f.twoLong || (f.hold && a.t + 1e-8 >= f.character.longPress);
  f.twoLong = false;
  a.ride = !!ride;
  a.done = true;
  a.len = a.t + (ride ? b.travel : 0.24);
  if (ride) a.armor = Armor.SUPER;
  g.emit('bellWave', f);
  f.wave = { x: f.x, start: f.x, y: f.y, d: f.d, age: 0, ride: !!ride, terms: 0 };
}
function advance(g, f, o, dt) {
  const w = f.wave;
  if (!w) return;
  w.age += dt;
  const t = Math.min(1, w.age / b.travel);
  w.x = clamp(w.start + w.d * b.reach * t, field.left, field.right);
  if (w.ride && f.a?.ride) {
    f.x = w.x;
    f.y = w.y;
  }
  if (!w.touched && Math.abs(w.x - o.x) < 95 && Math.abs(w.y - o.y) < b.width && (o.x - w.x) * w.d >= -48) {
    const opts = { skill: true, high: true, exact: true, push: 0, stun: b.carry + 0.08 };
    const armor = resists(o, opts);
    if (g.hurt(f, o, b.damage, opts, w)) {
      w.touched = w.age;
      w.terms = 1;
      w.armored = armor;
      w.from = o.x;
      if (o.wake || o.forced) w.lost = true;
    }
  }
  if (w.touched && !w.lost) {
    const p = clamp((w.age - w.touched) / b.carry, 0, 1);
    if (o.held || o.wake || o.safe || o.forced || (!w.armored && !o.stun)) w.lost = true;
    if (!w.armored && !w.lost) {
      o.x = clamp(w.d * Math.max(w.d * w.from + 205 * p, w.d * w.x + 96), field.left, field.right);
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
      if (!w.armored) Object.assign(o, { vz: 326, vx: 330 * w.d, stun: 0.46 });
      w.lost = true;
    }
  }
  if (t === 1 && (!w.touched || w.lost)) f.wave = null;
}
module.exports = { launch, advance, bellHeight };
