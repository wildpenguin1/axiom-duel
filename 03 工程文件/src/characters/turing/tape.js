'use strict';
const { field, clamp, protectedNow, resists } = require('../../core/rules.js');
const { tape } = require('./kit.js');
const net = require('./brain.js');
const limit = (x) => clamp(x, field.left, field.right);
function release(o) {
  if (o.held === 'readTape') {
    o.held = false;
    o.stun = 0.13;
  }
}
function start(g, f) {
  if (f.cd[1]) return false;
  f.cd[1] = tape.cooldown;
  g.act(f, 'readTape', tape.length, tape.active, { d: f.d, reach: tape.reach, choice: -1 });
  return true;
}
function plan(f, o, a) {
  const b = f.brain;
  const { vec, x } = net.situation(b, f, o);
  const v = net.scores(b, vec).values;
  const wall = limit(o.x + a.d * 114) !== o.x + a.d * 114;
  // Pull into a combo, close for damage, cross behind, or reverse a corner.
  const priors = [
    x > 345 ? 47 : 24,
    o.hp <= 590 ? 74 : x < 190 ? 36 : 16,
    wall ? -Infinity : x > 185 ? 38 : 12,
    x > 155 && (a.d > 0 ? f.x - field.left : field.right - f.x) < 160 ? 60 : -Infinity,
  ];
  // A grab normally guarantees its follow-up. Repeated hits alone are weak
  // evidence that the same route fits another range. Keep geometry dominant.
  const score = priors.map((p, i) => {
    const learned = clamp(Math.trunc(v[7 + i] / 4), -6, 6);
    const repeat = o.hp > 590 && i === b.lastRoute ? [0, 5, 17, 32, 48][b.routeRun] : 0;
    return p + learned - repeat;
  });
  const legal = [0, 1, 2, 3]
    .filter((i) => Number.isFinite(score[i]))
    .sort((i, j) => score[j] - score[i] || i - j);
  // Always follow a confirmed grab. Even a misjudgment must have a valid landing.
  a.choice = net.select(b, legal, true);
  b.routeRun = a.choice === b.lastRoute ? Math.min(4, b.routeRun + 1) : 1;
  b.lastRoute = a.choice;
  a.vec = vec;
  a.tx = o.x;
  a.ty = o.y;
  a.fx = f.x;
  a.fy = f.y;
  a.begin = a.t;
  const duration = [0.23, 0.14, 0.195, 0.21][a.choice];
  a.strike = a.begin + duration;
  a.len = a.strike + 0.175;
  a.face = a.choice >= 2 ? -a.d : a.d;
  if (a.choice === 3) {
    a.destX = limit(f.x + a.d * 108);
    a.targetX = f.x;
  } else if (a.choice === 0) {
    a.destX = limit(f.x - a.d * Math.max(0, 107 - x));
    a.targetX = limit(a.destX + a.d * 107);
  } else {
    a.destX = limit(o.x - a.face * 108);
    a.targetX = o.x;
  }
  a.row = a.choice === 0 ? f.y : o.y;
}
function tick(g, f, o, a) {
  if (!a.done && a.t >= a.at) {
    a.done = true;
    const x = (o.x - f.x) * a.d;
    const touch = (q) =>
      (q.x - f.x) * a.d >= -16 && (q.x - f.x) * a.d <= a.reach && Math.abs(q.y - f.y) <= tape.depth;
    g.strikeProps(f, touch, 230, a);
    const flags = { skill: true, high: true, grab: true, pin: true, push: 0, stun: 0.44 };
    const stamp = o.recalled;
    if (
      x >= -16 &&
      touch(o) &&
      !resists(o, flags) &&
      g.hurt(f, o, 230, flags, a) &&
      !g.end &&
      f.a === a &&
      o.recalled === stamp &&
      !protectedNow(o) &&
      o.stun
    ) {
      o.held = 'readTape';
      o.stun = o.z = o.vz = o.vx = o.air = o.hang = 0;
      o.juggled = false;
      plan(f, o, a);
      g.emit('spoolT', f);
    }
  }
  if (a.choice >= 0 && !a.fired && o.held === 'readTape') {
    const u = clamp((a.t - a.begin) / (a.strike - a.begin), 0, 1),
      p = u * u * (3 - 2 * u);
    f.x = a.fx + (a.destX - a.fx) * p;
    f.y = a.fy + (a.row - a.fy) * p;
    o.x = a.tx + (a.targetX - a.tx) * p;
    o.y = a.ty + (a.row - a.ty) * p;
    if (u >= 1) {
      a.fired = true;
      f.d = a.face;
      release(o);
      const ok = g.hurt(
        f,
        o,
        [410, 590, 470, 445][a.choice],
        { skill: true, high: true, stun: 0.66, push: 38, vz: a.choice === 1 ? 390 : 0 },
        a,
      );
      // A successful second hit may still be reversed after substitution.
      const q = f.brain.reward;
      if (a.machine && q && ok) q.route = { x: a.vec, index: 7 + a.choice };
      else net.train(f.brain, a.vec, 7 + a.choice, ok ? 2 : -3);
      g.emit('punchT', o);
    }
  }
  if (a.t >= a.len && f.a === a) {
    release(o);
    f.a = null;
  }
}
function escape(f) {
  const a = f.a;
  if (a?.k === 'readTape' && a.vec && !a.fired) {
    net.train(f.brain, a.vec, 7 + a.choice, -4);
    a.fired = true;
    a.len = a.t + 0.14;
  }
}
module.exports = { start, tick, release, escape };
