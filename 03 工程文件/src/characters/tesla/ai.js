'use strict';
const { botDecision } = require('../../core/difficulty.js');
const { tactics } = require('../../core/bot.js');
const { select } = require('./phase.js');
module.exports = function (g, f, o, dt) {
  if (!botDecision(g, f, o, dt)) return;
  const go = (k) => g.botAction(f, k),
    plan = tactics(g, f, o);
  if (f.stun || f.held) {
    if (f.combo > 1 || plan.defend) go('dodge');
    return;
  }
  const a = f.a,
    p = a?.orb || f,
    dx = o.x - p.x,
    dy = o.y - p.y,
    x = Math.abs(dx),
    y = Math.abs(dy);
  f.dx = x > 85 ? Math.sign(dx) : 0;
  f.dy = y > 18 ? Math.sign(dy) : 0;
  if (a?.k === 'leader') {
    if (x < 122 && y < 53) go('two');
    return;
  }
  if (a) return;
  if (o.down || o.rising) {
    f.dx = x < 165 ? -Math.sign(dx) : f.dx;
    return;
  }
  if (select(f) && o.a && x < 230 && y < 46 && go('atk')) return;
  if (f.mp >= 4 && !plan.save && x < 427 && y < 34 && go('ult')) return;
  if (f.reverse && x > 136 && y < 42 && go('one')) return;
  if (x < 198 && y < 29 && go('atk')) return;
  if (y < 37 && x < 460 && go('one')) return;
  if (!f.cd[1] && (x > 320 || y > 75)) go('two');
};
