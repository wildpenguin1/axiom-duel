'use strict';
const { maxHp, field } = require('../../core/rules.js');
const { point, ground, move, face, trail, strike, release } = require('./forms.js');
const shots = require('../../core/projectiles.js');
function heal(f, hp) {
  if (f.hp > 0) f.hp = Math.min(maxHp, f.hp + hp);
}
function returnDamage(g, f, o) {
  const a = f.a;
  if (a?.k !== 'rest' || a.returned) return;
  a.returned = true;
  const amount = a.stored || 0;
  f.a = null;
  trail(f, 'wind', f.x, f.y, 0, 0.55);
  if (!amount || !o.hp) return;
  o.hp = Math.max(0, o.hp - amount);
  g.emit('damageTick', o, amount);
  if (!o.hp) {
    if (g.train && g.refillOpponent && o.id) o.hp = maxHp;
    else g.win(f, false);
  }
}
function reduceHit(g, f, o, amt, opts) {
  if (
    f.mark > 0 &&
    o.a?.k === 'atk' &&
    !opts.skill &&
    !opts.ult &&
    !opts.grab &&
    Math.abs(o.x - f.x) < 215
  ) {
    f.mark = 0;
    f.deflect = true;
    amt = Math.round(amt * 0.5);
  }
  if (f.a?.k === 'rest') {
    // Round the accumulated reduction, not each tick of a damage-over-time effect.
    const a = f.a;
    a.incoming = (a.incoming || 0) + amt;
    const total = Math.floor(a.incoming * 0.25);
    amt -= total - (a.stored || 0);
    a.stored = total;
  }
  return amt;
}
function afterContact(g, f, o, opts, armored) {
  const free = f.deflect;
  f.deflect = false;
  if (f.a?.k === 'rest' && (opts.grab || (!armored && !opts.periodic && !opts.quiet)))
    returnDamage(g, f, o);
  if (opts.sweep && f.a?.k === 'burrow') f.a = null;
  if (free && !opts.grab) return true;
  if (!f.kelp || opts.grab || opts.lock || opts.periodic || opts.quiet || f.held || o.a?.lethal)
    return false;
  f.kelp = 0;
  const x = f.x,
    y = f.y;
  const dir = o.x > field.right - 328 ? -1 : o.x < field.left + 328 ? 1 : face(f, o);
  interrupt(f, o);
  ground(f);
  f.held = false;
  f.sling = null;
  f.vx = f.stun = f.bounce = f.hang = f.down = 0;
  f.juggled = f.forced = false;
  f.queue = 0;
  point(f, Math.abs(o.x - x) < 320 ? o.x - dir * 225 : x - 110 * dir, y);
  f.d = dir;
  move(g, f, 'escape', 0.58, 0.26, { ox: x, oy: y });
  f.escapeSafe = true;
  f.safe = 0.58;
  f.tideLock = 0.78;
  trail(f, 'wave', x, y, 0, 0.7, { d: dir });
  g.emit('waveD', f);
  if (Math.abs(o.x - x) < 510 && Math.abs(o.y - y) < 106) {
    const stop = Math.abs(o.x - f.x) < 85;
    if (stop) point(f, o.x - 128 * dir, o.y);
    const fromX = o.x - dir * 12;
    if (strike(g, f, o, 160, { fromX, push: 1750, high: true, vz: 590, stun: 0.7 }, {})) f.waveLock = true;
  }
  return true;
}
function interrupt(f, o, g) {
  if (g && f.a?.k === 'rest') returnDamage(g, f, o);
  if (f.grasp) release(f, o);
  if (f.a?.k === 'select' || f.a?.flying || f.a?.k === 'perch' || f.a?.k === 'burrow') ground(f);
  f.link = false;
}
function intercept(g, f, p, path) {
  if (!p.projectile.absorbable) return;
  const a = f.a;
  if (a?.k === 'bloom' && !a.done && a.t >= a.at) {
    const mid = { x: f.x + f.d * 97, y: f.y };
    const spot = shots.closest(path, mid, 1.8);
    if (Math.abs(spot.x - mid.x) < 124 && Math.abs(spot.y - mid.y) < 60) {
      f.catchFlower = true;
      return 'absorb';
    }
  }
  const tree = f.follow[1];
  if (tree?.k === 'fall' && !tree.spent) {
    const spot = shots.closest(path, tree);
    if (Math.hypot(spot.x - tree.x, spot.y - tree.y) < 52) {
      tree.spent = true;
      return 'absorb';
    }
  }
}
function onAbsorb(g, f) {
  if (f.catchFlower) {
    f.catchFlower = false;
    heal(f, 1000);
    f.reclaim = 0.8;
    if (f.a?.k === 'bloom') {
      f.a.done = true;
      f.a.len = f.a.t + 0.15;
    }
    trail(f, 'bloom', f.x + f.d * 97, f.y, 70, 0.5);
    g.emit('greenD', f);
  }
}
module.exports = { returnDamage, heal, reduceHit, afterContact, interrupt, intercept, onAbsorb };
