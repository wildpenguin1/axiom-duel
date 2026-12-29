'use strict';
const { tactics } = require('../../core/bot.js');
const { botDecision, abilityRoll } = require('../../core/difficulty.js');
const { protectedNow } = require('../../core/rules.js');
const mass = require('./mass.js');
module.exports = function plan(g, f, o, dt) {
  const x = o.x - f.x, y = o.y - f.y, r = Math.abs(x), lane = Math.abs(y);
  const team = tactics(g, f, o), go = (k) => g.botAction(f, k);
  const expert = g.difficulty >= 2, ahead = x * f.d;
  f.hold = !!f.disk && f.disk.used < (expert ? 0.84 : 0.55);
  if (!botDecision(g, f, o, dt)) return;
  if (f.stun || f.held) {
    if (!team.reserve && (f.held || f.combo >= 3 || f.hp < 1400)) go('dodge');
    return;
  }
  if (o.domain?.space) { f.dx = r < 460 ? -Math.sign(x) : 0; return; }
  const face = Math.sign(x) || f.d;
  f.dx = face;
  f.dy = lane > 12 ? Math.sign(y) : 0;
  if (f.orb && !f.disk) {
    const dx = (o.x - f.orb.x) * f.orb.d;
    if (Math.abs(dx) < mass.radius(f.mass) * 0.93 && lane < 78 && (!expert || f.cd[1])) {
      if (go('one')) return;
    }
    if (dx < (expert ? 330 : 180) && !f.cd[1] && Math.abs(dx) < 425 && go('two')) {
      f.hold = true;
      return;
    }
  }
  if (f.disk && !f.disk.remote) return;
  if (r < 150) f.dx = 0;
  if (o.down || protectedNow(o)) return;
  const confirmed = f.a?.hit || o.stun || f.grip || o.juggled;
  if (!team.save && f.mp >= 4 && lane <= 64 && ahead > -20 && r < mass.range(f.mass) &&
      (confirmed || o.hp <= mass.release(f.mass) || f.mass >= 75 || team.push) &&
      (!f.a || abilityRoll(g.level.confirm)) && go('ult')) return;
  if (f.a) return;
  if (r <= 237 && lane <= 26 && go('atk')) return;
  if (f.disk || f.orb) return;
  const incoming = g.shots.some((s) => s.owner !== f.id && Math.abs(s.y - f.y) < 45) ||
    (o.wave && !o.wave.ride) || o.orb || o.rays?.length;
  if ((r < 320 || (expert && incoming)) && !f.cd[1] && lane < 110 && go('two')) {
    f.hold = true;
    return;
  }
  if (r < 925 && !f.cd[0] && lane < mass.radius(f.mass) * 0.68 && go('one')) return;
  f.dx = r > 175 ? face : 0;
};
