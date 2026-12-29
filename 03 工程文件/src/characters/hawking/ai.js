'use strict';
const { tactics } = require('../../core/bot.js');
const { separation, fieldsOverlap } = require('./blackhole.js');
const { horizon, ultimate, pulse, blast } = require('./config.js');
const { botDecision, abilityRoll } = require('../../core/difficulty.js');
const { abs, field, protectedNow, resists } = require('../../core/rules.js');
function planHorizon(g, f, o, dt) {
  const team = tactics(g, f, o);
  if (f.a?.k === 'atk' && f.a.hit && f.a.t >= f.a.confirm + 0.06 && f.a.checked !== true) {
    f.a.checked = true;
    const ahead = (o.x - f.x) * f.d;
    if (
      !team.save &&
      f.mp >= ultimate.cost &&
      o.stun &&
      !o.down &&
      !o.held &&
      !protectedNow(o) &&
      ahead >= 0 &&
      ahead < pulse.range[3] + 55 &&
      abs(o.y - f.y) < ultimate.depth &&
      (o.escapeSpent || g.difficulty === 3 || o.mp < 1 || o.hp <= ultimate.damage) &&
      abilityRoll(g.level.confirm) &&
      g.botAction(f, 'ult')
    )
      return;
  }
  if (f.a?.k === 'seed') {
    f.oneHeld = f.a.t < (f.longCast ? horizon.hold : 0);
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
    if (!team.reserve && (f.held || f.combo >= 3 || f.damage > 500 || f.hp < 1400 || team.defend))
      go('dodge');
    return;
  }
  if (f.a) {
    if (f.a.k === 'atk') walk(r < 136 ? -d : r > 218 ? d : 0, o.y);
    if (
      f.a.k === 'atk' &&
      f.a.hit &&
      f.a.n >= 3 &&
      o.juggled &&
      !team.save &&
      f.mp >= ultimate.cost &&
      r < 285 &&
      lane < 52
    )
      go('ult');
    return;
  }
  if (o.domain?.space) {
    // Retreat from the visible centre, without reading the hidden projection.
    walk(r < 590 ? -d : 0, o.y + side * 90);
    return;
  }
  if (o.down || protectedNow(o)) {
    walk(r < 250 ? -d : 0, o.y + side * 80);
    return;
  }
  const threat = o.a?.k;
  if (team.cheap && r < 230 && lane <= pulse.depth && !resists(o, {}) && go('atk')) return;
  if (g.difficulty >= 2) {
    // Cover an approach with a local well, then circle off the lane of a twin or pull.
    const closing = o.vx * d < -160 && lane < 80;
    if (closing && f.stock && !hs.length && r > 182 && r < 284 && seed(false)) return;
    if (
      ((threat === 'travel' && o.a.open) || (threat === 'metric' && o.a.done) || threat === 'charge') &&
      !team.save &&
      f.mp >= ultimate.cost &&
      lane < 53 &&
      r < 410 &&
      !resists(o, { grab: true }) &&
      go('ult')
    )
      return;
    if (o.elder && r > 248 && r < 490 && lane < 60 && threat === 'atk') {
      walk(-d, o.y + side * 115);
      return;
    }
  }
  if (
    ((threat === 'dash' && lane < 61 && r < 360) ||
      (threat === 'charge' && r < 520 && lane < 78) ||
      (threat === 'horizon' && o.a.t > 0.2 && !o.a.missed && lane < 70 && r < 770)) &&
    abilityRoll(g.level.defend)
  ) {
    if (threat === 'charge' && r < 215 && lane <= pulse.depth && o.a.t > 0.08 && g.difficulty >= 2) {
      go('atk');
      return;
    }
    walk(0, o.y + side * 155);
    if (!f.cd[2]) go('dodge');
    return;
  }
  if (
    !team.save &&
    f.mp >= ultimate.cost &&
    lane < 54 &&
    r < 690 &&
    !resists(o, { grab: true }) &&
    (o.stun || o.a?.done || (team.push && r < 290) || (o.escapeSpent && r < 315) || (r < 241 && !o.moving))
  ) {
    go('ult');
    return;
  }
  // Aim for the barycentre. A moving opponent can sidestep before the collision.
  const predict = g.level.lead * (o.moving ? horizon.controlStart : 0);
  const expected = { x: o.x + o.vx * predict, y: o.y + o.vy * predict };
  const inBlast = (h, radius) => Math.hypot(h.x - expected.x, 1.38 * (h.y - expected.y)) < radius;
  const merging = hs.length === 2 && (hs[0].forced || fieldsOverlap(...hs));
  if (hs.length === 2 && !merging && f.stock && inBlast(hs[0], 123)) {
    seed(false);
    return;
  }
  if (hs.length && f.radiation) {
    const [a, b] = hs,
      sum = b ? a.m + b.m : a.m;
    const center = b ? { x: (a.x * a.m + b.x * b.m) / sum, y: (a.y * a.m + b.y * b.m) / sum } : a;
    if (
      inBlast(
        center,
        b ? blast.mergeRange + Math.min(1, sum) * blast.extraRange - 10 : blast.evaporateRange - 10,
      ) &&
      !a.forced &&
      (!merging || (separation(a, b) > 175 && !o.stun))
    ) {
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
  // Stay on the launch lane and follow up a collapse before spending a new charge.
  if (o.juggled && o.stun && lane < pulse.depth && r < pulse.range[0] && go('atk')) return;
  if (f.stock && (!hs.length || (hs.length === 1 && separation(hs[0], f) < 130)) && r < 178 && lane < 90) {
    seed(false);
    return;
  }
  if (
    f.stock &&
    hs.length < 2 &&
    abs((expected.x - f.x) * d - horizon.reach) < 128 &&
    abs(expected.y - f.y) < 78 &&
    (!hs.length || separation(hs[0], expected) > 200 || !f.radiation) &&
    (d > 0 ? field.right - f.x : f.x - field.left) > 420
  ) {
    seed(true);
    return;
  }
  if (!hs.length && f.radiation && r < 140) {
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
  if (
    g.difficulty >= 2 &&
    hs.length === 1 &&
    f.radiation &&
    !o.stun &&
    r > 250 &&
    r < 535 &&
    separation(hs[0], f) < 98 &&
    o.vx * d < -155 &&
    lane < 72 &&
    (d > 0 ? f.x - field.left : field.right - f.x) > 175
  ) {
    walk(-d, hs[0].y);
    return;
  }
  if (lane <= pulse.depth && r < 233 && !resists(o, {}) && (!o.air || f.seq >= 2)) {
    go('atk');
    return;
  }
  // Without charges, circle into pulse range instead of waiting in the dead zone.
  if (o.air && r < 300 && !o.stun) {
    walk(r < 206 ? -d : 0, o.y + side * 112);
    return;
  }
  if (r < 138 && f.x - d * 118 > field.left && f.x - d * 118 < field.right) walk(-d, o.y + side * 95);
  else walk(r > 211 ? d : 0, o.y);
}
module.exports = planHorizon;
