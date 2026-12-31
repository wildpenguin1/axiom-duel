'use strict';
const { botDecision } = require('../../core/difficulty.js');
const { tactics } = require('../../core/bot.js');
const { oneReady, twoReady, keys, decode } = require('./program.js');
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
  if (x < 176 && y < 30 && !o.down && o.hp <= 100 && go('atk')) return;
  const kind = decode(f.memory);
  const close = x < 225 && y < 90;
  const fits = [
    x < 555 && y < 55,
    close,
    x < 468 && y < 68,
    x > 145 && x < 490 && y < 85,
    x < 690,
    !!o.a && x < 450,
    x > 88 && x < 440,
    x < 683,
    x < 590,
    x < 618 && y < 62,
    x < 590 && y < 58,
    x < 457 && y < 77,
    close,
    x > 254 && x < 729,
  ][kind];
  if (twoReady(f) && fits && !o.down && (f.memory.length === 2 || close || !oneReady(f) || plan.defend)) {
    f.d = Math.sign(dx) || f.d;
    if (go('two')) return;
  }
  if (oneReady(f)) {
    const first = f.memory[0];
    const pick =
      first == null
        ? close
          ? 1
          : x > 585
            ? 0
            : y > 58
              ? 3
              : 2
        : [
            y > 45 ? 0 : x > 400 ? 3 : plan.defend ? 1 : 2,
            close ? (o.a ? 1 : 3) : x > 460 ? 0 : 2,
            x > 475 ? 3 : y > 48 ? 1 : close ? 2 : 0,
            x > 480 ? 2 : close ? 1 : y > 48 ? 3 : 0,
          ][first];
    if (go('one')) {
      g.start(f, keys[pick]);
      return;
    }
  }
  if (x < 176 && y < 30 && !o.down) go('atk');
};
