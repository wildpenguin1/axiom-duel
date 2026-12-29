'use strict';
const { botDecision } = require('../../core/difficulty.js');
const { tactics } = require('../../core/bot.js');
const { depth } = require('./combo.js');
const { near, capacity, growTime } = require('./garden.js');
function plan(g, f, o, dt) {
  if (!botDecision(g, f, o, dt)) return;
  const go = (k) => g.botAction(f, k),
    team = tactics(g, f, o),
    r = Math.abs(f.x - o.x),
    lane = Math.abs(f.y - o.y);
  if (f.held || f.stun) {
    if (f.held || f.combo > 1 || team.defend) go('dodge');
    return;
  }
  if (f.a) return;
  if (
    !team.save &&
    f.mp >= 4 &&
    !o.down &&
    (o.stun || o.held || o.escapeSpent || f.plants.length >= 2 || f.hp < 2900) &&
    go('ult')
  )
    return;
  if (r < 218 && lane <= depth && !o.down && go('atk')) return;
  if (
    f.stock &&
    f.plants.length < capacity &&
    (!f.plants.length || f.plants.every((p) => p.t > 0.75 || !near(f, p, 195)))
  ) {
    const round = f.plants.some((p) => p.kind % 2 === 0 && p.t < p.grow);
    const sweep = o.down > growTime(3) && near(f, o);
    const traits = sweep ? 3 : round ? 1 : r < 285 ? 3 : o.air || r > 590 ? 0 : 2;
    if ((traits ^ f.traits) & 2) g.start(f, 'one');
    if ((traits ^ f.traits) & 1) g.start(f, 'two');
    if (go('sow')) return;
  }
  f.dx = r > 130 ? Math.sign(o.x - f.x) : 0;
  f.dy = lane > 16 ? Math.sign(o.y - f.y) : 0;
}
plan.avoid = (g, f, o) => {
  if (g.difficulty < 2 || f.stun || f.held || f.a || f.think > 0) return false;
  const p = o.plants.find((p) => p.t < p.grow && near(p, f, 145));
  if (!p || Math.abs(p.y - f.y) > 52 || (p.x - f.x) * (o.x - f.x) < 0) return false;
  f.think = g.level.delay;
  return g.botAction(f, 'atk');
};
module.exports = plan;
