'use strict';
const { botDecision, abilityRoll } = require('../../core/difficulty.js');
const { protectedNow, resists } = require('../../core/rules.js');
const { tactics } = require('../../core/bot.js');
const { covered, ready } = require('./survey.js');
const { reach } = require('./summation.js');
const { outside, sheltered } = require('./territory.js');
const { sum, series, normal, bell } = require('./config.js');
function plan(g, f, o, dt) {
  if (f.a?.k !== 'curve') f.hold = false;
  if (!botDecision(g, f, o, dt)) return;
  const go = (k) => g.botAction(f, k),
    r = Math.abs(f.x - o.x),
    lane = Math.abs(f.y - o.y),
    d = Math.sign(o.x - f.x) || f.d;
  const team = tactics(g, f, o);
  if (f.stun || f.held) {
    if (f.held || f.juggled || f.combo >= 2 || team.defend) go('dodge');
    return;
  }
  if (o.down || protectedNow(o)) {
    if (ready(f) && !f.nodes.length) go('one');
    else f.dy = f.y > 540 ? -1 : 1;
    return;
  }
  if (!f.a && outside(f, o)) {
    f.dx = f.dy = 0;
    if (!f.cd[1] && !f.wave && !o.air && r > bell.reach && go('two')) return;
    if (go('atk')) return;
  }
  const lethal = sum(f.count) >= o.hp;
  if (
    !team.save &&
    r < reach(f, o) - 12 &&
    lane < 64 &&
    (lethal ||
      f.count === 100 ||
      (f.count >= 45 && (o.escapeSpent || o.mp === 0 || team.push || f.hp < 1700))) &&
    !resists(o, { grab: true }) &&
    (o.stun || o.a?.done || r < 165) &&
    go('ult')
  )
    return;
  if (f.a) {
    if (f.a.ride && f.nodes.length === 1 && Math.abs(f.nodes[0].x - f.x) > 335) go('one');
    return;
  }
  if (!f.cd[1] && !f.wave && r < bell.reach && lane < 53 && (o.air || o.z > 0)) {
    f.hold = true;
    if (go('two')) return;
    f.hold = false;
  }
  const depth = f.count >= series.unit * 3 ? normal.rangedDepth : normal.depth;
  if (team.cheap && lane <= depth && !o.air && r < 185 && go('atk')) return;
  const [a, b] = f.nodes;
  if (
    ready(f) &&
    ((!a && r < 740) ||
      (a && !b && Math.hypot(f.x - a.x, f.y - a.y) > 255) ||
      (b && Math.abs(f.y - (a.y + b.y) / 2) > 77))
  ) {
    if (go('one')) return;
  }
  if (!o.air && lane <= depth && r < (f.count >= 75 ? 440 : 245) && (!resists(o, {}) || o.stun)) {
    go('atk');
    return;
  }
  if (!f.cd[1] && r < bell.reach && lane < 53 && !o.air) {
    f.hold = r > 260 && f.count < 75;
    if (go('two')) return;
  }
  if (ready(f) && b && r > 200) {
    f.dy = a.y + b.y > 1080 ? -1 : 1;
    f.dx = d;
    return;
  }
  f.dx = r > (f.count >= 75 ? 355 : 125) ? d : 0;
  f.dy = lane > 17 ? Math.sign(o.y - f.y) : 0;
}
plan.avoid = (g, f, o) => {
  if (f.a || f.held || f.stun || f.air || protectedNow(f) || f.domain) return false;
  // Enter the opponent's active triangle before trying to hit through it.
  if (g.difficulty >= 2 && sheltered(o) && !covered(o.nodes, f) && !sheltered(f)) {
    const cx = o.nodes.reduce((x, p) => x + p.x / 3, 0);
    const cy = o.nodes.reduce((y, p) => y + p.y / 3, 0);
    f.dx = Math.sign(cx - f.x);
    f.dy = Math.abs(cy - f.y) > 10 ? Math.sign(cy - f.y) : 0;
    return true;
  }
  const w = o.wave,
    dx = Math.abs(o.x - f.x),
    lane = Math.abs(o.y - f.y);
  const threat =
    w &&
    !w.touched &&
    Math.abs(w.y - f.y) < 64 &&
    (f.x - w.x) * w.d * w.front > 0 &&
    Math.abs(f.x - w.x) < 320
      ? w
      : o.a?.k === 'sum' && !o.a.done && dx < o.a.range && lane < series.depth
        ? o.a
        : null;
  if (threat && threat !== f.seenMath) {
    f.seenMath = threat;
    f.evadeAt = g.t + g.level.delay;
    f.evade = abilityRoll(g.level.defend);
  }
  if (threat && f.evade && g.t >= f.evadeAt) {
    f.dx = 0;
    f.dy = f.y > 540 ? -1 : 1;
    if (!f.cd[2]) g.botAction(f, 'dodge');
    return true;
  }
  if (g.difficulty >= 2 && dx > 250 && !sheltered(o) && covered(o.nodes, f) && !o.down && !o.stun) {
    f.dy = f.y > 540 ? -1 : 1;
    f.dx = Math.sign(o.x - f.x);
    return true;
  }
  return false;
};
module.exports = plan;
