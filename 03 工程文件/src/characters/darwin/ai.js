'use strict';
const { botDecision } = require('../../core/difficulty.js');
const { tactics } = require('../../core/bot.js');
const { slot } = require('./forms.js');
module.exports = function (g, f, o, dt) {
  if (!botDecision(g, f, o, dt)) return;
  const go = (k) => g.botAction(f, k),
    team = tactics(g, f, o);
  if (f.held || f.stun) {
    if (f.held || f.combo > 1 || team.defend) go('dodge');
    return;
  }
  const dx = o.x - f.x,
    dy = o.y - f.y,
    x = Math.abs(dx),
    y = Math.abs(dy),
    n = slot(f);
  f.dx = x > 108 ? Math.sign(dx) : 0;
  f.dy = y > 16 ? Math.sign(dy) : 0;
  if (f.a) {
    if (f.a.k === 'perch') {
      f.dx = dx / 480;
      f.dy = dy / 220;
      go('one');
    }
    if (f.a.k === 'eagle' && x < 315 && y < 90) go('two');
    if (f.a.k === 'burrow' && x < 248) go('one');
    if (f.a.k === 'rest' && f.a.stored > 150) go('two');
    return;
  }
  if (
    y < 37 &&
    !o.down &&
    (f.follow[2] || (!team.save && x < (f.flora ? 155 : 360) && f.mp >= 4)) &&
    go('ult')
  )
    return;
  // Don't abandon a primed shot just because the target has moved past melee range.
  if (
    !o.down &&
    y <= 24 &&
    ((f.seq === 2 && f.chain && f.evo === 5 && x <= 360) || (f.link && o.stun)) &&
    go('atk')
  )
    return;
  if (n === 5 && !f.kelp && x < 340 && go('two')) return;
  if (n === 8 && x > 320 && f.hp < 12000 && go('two')) return;
  if (y > 34) return;
  if ((f.follow[1] || (n === 7 && x > 170) || (n === 2 && x < 135)) && go('two')) return;
  if ((f.follow[0] || (x > 145 && x < 435) || n === 5) && go('one')) return;
  if (x < 165 && !o.down && go('atk')) return;
  if (x < 415 && go('two')) return;
  if (x > 380 && n !== 4 && n !== 7 && n !== 8) go('atk');
};
