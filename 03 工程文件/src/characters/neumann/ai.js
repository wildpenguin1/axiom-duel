'use strict';
const { botDecision } = require('../../core/difficulty.js');
const { tactics } = require('../../core/bot.js');
const { oneReady, twoReady, inside } = require('./program.js');
module.exports = function (g, f, o, dt) {
  if (!botDecision(g, f, o, dt)) return;
  const go = (k) => g.botAction(f, k),
    plan = tactics(g, f, o);
  if (f.stun || f.held) {
    if (f.combo > 1 || plan.defend) go('dodge');
    return;
  }
  const dx = o.x - f.x,
    dy = o.y - f.y,
    x = Math.abs(dx),
    y = Math.abs(dy);
  f.dx = x > 88 ? Math.sign(dx) : 0;
  f.dy = y > 17 ? Math.sign(dy) : 0;
  if (f.a || o.rising) return;
  if (f.mp >= 4 && !plan.save && x < 305 && y < 39 && !o.down && go('ult')) return;
  if (twoReady(f) && (!f.repeat || f.repeat < 2.4) && (inside(f, f.memory[0], o) || x > 300 || f.repeat))
    if (go('two')) return;
  if (x < 176 && y < 30 && !o.down && go('atk')) return;
  if (oneReady(f)) {
    const adopt = [3, 4, 0, 1, 2].find((k) => inside(f, k, o));
    const old = [f.dx, f.dy];
    f.dx = adopt >= 3 ? Math.sign(dx) : 0;
    f.dy = [-1, 0, 1, -1, 1][adopt] || 0;
    go('one');
    [f.dx, f.dy] = old;
  }
};
