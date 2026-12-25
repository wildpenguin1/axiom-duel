'use strict';
const { separation } = require('./blackhole.js');
const { horizon, ultimate } = require('./config.js');
const { botDecision, abilityRoll } = require('../../core/difficulty.js');
const { abs, field, moveSpeed, protectedNow, resists } = require('../../core/rules.js');
function planHorizon(g, f, o, dt) {
  if (f.a?.k === 'seed') {
    f.oneHeld = f.a.t < (f.longCast ? 0.41 : 0);
    return;
  }
  f.oneHeld = false;
  if (!botDecision(g, f, o, dt)) return;
  const dx = o.x - f.x,
    r = abs(dx),
    lane = abs(f.y - o.y),
    d = Math.sign(dx) || f.d,
    hs = f.wells;
  const walk = (dir, y) => {
    f.dx = dir;
    f.dy = abs(y - f.y) > 11 ? Math.sign(y - f.y) : 0;
  };
  const go = (k) => g.botAction(f, k);
  const seed = (long) => {
    f.oneHeld = f.longCast = long;
    return go('one');
  };
  const side = o.y < 540 ? 1 : -1;
  walk(0, f.y);
  if (f.stun || f.held) {
    if (f.held || f.combo >= 3 || f.damage > 500 || f.hp < 1400) go('dodge');
    return;
  }
  if (f.a) {
    if (f.a.k === 'atk') walk(r < 136 ? -d : r > 218 ? d : 0, o.y);
    if (
      f.a.k === 'atk' &&
      f.a.hit &&
      f.a.n >= 3 &&
      o.juggled &&
      f.mp >= ultimate.cost &&
      r < 285 &&
      lane < 52
    )
      go('ult');
    return;
  }
  if (o.down || protectedNow(o)) {
    walk(r < 250 ? -d : 0, o.y + side * 80);
    return;
  }
  const threat = o.a?.k;
  if (
    ((threat === 'dash' && lane < 61 && r < 360) ||
      (threat === 'charge' && r < 520 && lane < 78) ||
      (threat === 'horizon' && o.a.t > 0.2 && !o.a.missed && lane < 70 && r < 770)) &&
    abilityRoll(g.level.defend)
  ) {
    if (threat === 'charge' && r < 215 && lane < 45 && o.a.t > 0.08 && g.difficulty >= 2) {
      go('atk');
      return;
    }
    walk(0, o.y + side * 155);
    if (!f.cd[2]) go('dodge');
    return;
  }
  if (
    f.mp >= ultimate.cost &&
    lane < 54 &&
    r < 690 &&
    !resists(o, { grab: true }) &&
    (o.stun || o.a?.done || (o.cd[2] && r < 315) || (r < 241 && !o.moving))
  ) {
    go('ult');
    return;
  }
  // Aim for the barycentre. A moving opponent can sidestep before the collision.
  const predict = g.level.lead * (o.moving ? 0.2 : 0);
  const expected = { x: o.x + o.dx * moveSpeed.x * predict, y: o.y + o.dy * moveSpeed.y * predict };
  if (hs.length === 2 && !hs[0].forced && f.stock && separation(hs[0], expected) < 123 && !protectedNow(o)) {
    seed(false);
    return;
  }
  if (hs.length && !f.cd[1]) {
    const [a, b] = hs,
      sum = b ? a.m + b.m : a.m;
    const center = b ? { x: (a.x * a.m + b.x * b.m) / sum, y: (a.y * a.m + b.y * b.m) / sum } : a;
    if (separation(center, expected) < (b ? 165 : 133) && !a.forced) {
      go('two');
      return;
    }
    // Plant the other end of a trap instead of chasing a retreating target.
    if (
      !b &&
      f.stock &&
      g.difficulty >= 2 &&
      separation(a, f) > 218 &&
      r < 380 &&
      separation({ x: (a.x * a.m + f.x) / (1 + a.m), y: (a.y * a.m + f.y) / (1 + a.m) }, expected) < 121
    ) {
      seed(false);
      return;
    }
  }
  if (f.stock && (!hs.length || (hs.length === 1 && separation(hs[0], f) < 130)) && r < 178 && lane < 90) {
    seed(false);
    return;
  }
  if (
    f.stock &&
    hs.length < 2 &&
    r > 350 &&
    r < 590 &&
    lane < 94 &&
    (d > 0 ? field.right - f.x : f.x - field.left) > 420
  ) {
    seed(true);
    return;
  }
  if (!hs.length && !f.cd[1] && r < 140) {
    go('two');
    return;
  }
  if (
    f.stock === horizon.capacity &&
    hs.length === 2 &&
    !hs[0].forced &&
    r < 145 &&
    lane < 68 &&
    hs.every((h) => separation(h, o) > 340)
  ) {
    seed(false);
    return;
  }
  if (lane < 46 && r < 233 && !resists(o, {})) {
    go('atk');
    return;
  }
  if (r < 138 && f.x - d * 118 > field.left && f.x - d * 118 < field.right) walk(-d, o.y + side * 95);
  else walk(r > 211 ? d : 0, o.y);
}
module.exports = planHorizon;
