'use strict';
// All tiers use the same fighter stats, collision windows and resource costs.
// Nightmare keeps the original decision cadence and full action repertoire.
const difficulties = [
  {
    name: '简单',
    delay: 0.37,
    jitter: 0.16,
    defend: 0.16,
    confirm: 0.08,
    hesitate: 0.32,
    lead: 0,
    pressure: 2,
    reset: 0.76,
  },
  {
    name: '中等',
    delay: 0.24,
    jitter: 0.105,
    defend: 0.45,
    confirm: 0.38,
    hesitate: 0.17,
    lead: 0.38,
    pressure: 3,
    reset: 0.48,
  },
  {
    name: '困难',
    delay: 0.155,
    jitter: 0.09,
    defend: 0.76,
    confirm: 0.75,
    hesitate: 0.065,
    lead: 0.77,
    pressure: 5,
    reset: 0.25,
  },
  {
    name: '噩梦',
    delay: 0.105,
    jitter: 0.085,
    defend: 1,
    confirm: 1,
    hesitate: 0,
    lead: 1,
    pressure: Infinity,
    reset: 0,
  },
];
function abilityRoll(chance) {
  return chance >= 1 || (chance > 0 && Math.random() < chance);
}
function botDecision(g, f, o, dt) {
  f.think -= dt;
  if (f.think > 0) return false;
  const level = g.level;
  f.think = level.delay + Math.random() * (level.jitter + (f.character.jitter || 0));
  if (!f.a) {
    f.dx = f.dy = 0;
  }
  if (f.stun || f.held) return true;
  if (f.a) return abilityRoll(level.confirm);
  // Less experienced bots break off a successful string and leave a real opening.
  if (g.t < f.restUntil) return false;
  if (o.grace && o.combo >= level.pressure && f.lastBreak !== o.combo) {
    f.lastBreak = o.combo;
    f.restUntil = g.t + level.reset;
    return false;
  }
  if (!o.grace) f.lastBreak = 0;
  return !abilityRoll(level.hesitate);
}
module.exports = { difficulties, abilityRoll, botDecision };
