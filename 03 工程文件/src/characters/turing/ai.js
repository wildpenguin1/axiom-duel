'use strict';
const { botDecision } = require('../../core/difficulty.js');
const { tactics } = require('../../core/bot.js');
module.exports = function (g, f, o, dt) {
  if (!botDecision(g, f, o, dt)) return;
  const plan = tactics(g, f, o),
    go = (k) => g.botAction(f, k);
  if (f.stun || f.held) {
    if (f.combo > 1 || plan.defend) go('dodge');
    return;
  }
  const x = Math.abs(o.x - f.x),
    y = Math.abs(o.y - f.y);
  f.dx = x > 91 ? Math.sign(o.x - f.x) : 0;
  f.dy = y > 18 ? Math.sign(o.y - f.y) : 0;
  if (f.a || o.rising || o.down) return;
  if (!f.brain.mode && f.brain.iq > 12) go('one');
  if (f.mp === 4 && !plan.save && x < 306 && y < 49 && go('ult')) return;
  if (x < 193 && y < 39 && go('atk')) return;
  if (x < 637 && y < 80 && !f.cd[1]) go('two');
};
