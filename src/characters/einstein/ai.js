'use strict';
const { botDecision, abilityRoll } = require('../../core/difficulty.js');
module.exports = function (g, f, o, dt) {
  if (f.a?.k === 'twins' || f.a?.k === 'bridge') return;
  f.oneHeld = f.hold = false;
  if (!botDecision(g, f, o, dt)) return;
  const p = f.domain?.avatar || f,
    dx = o.x - p.x,
    dir = Math.sign(dx) || 1,
    dist = Math.abs(dx),
    lane = Math.abs(o.y - p.y);
  const use = (k) => g.botAction(f, k);
  if (f.stun || f.held) {
    if (f.watch && f.watch.hp - f.hp > 600) use('two');
    else if (f.damage > 530) use('dodge');
    return;
  }
  if (f.a) return;
  if (o.domain?.space) {
    f.dx = -dir;
    f.dy = o.y > 530 ? -1 : 1;
    return;
  }
  p.d = dir;
  f.dx = dist > 119 ? dir : 0;
  f.dy = lane > 18 ? Math.sign(o.y - p.y) : 0;
  if (f.domain) {
    if (dist < 355 && lane < 70 && use('two')) return;
    if (dist < 148 && !o.held && use('one')) return;
    if (dist < 190) use('atk');
    return;
  }
  if (f.mp === 4 && !o.down && !o.safe && !o.wake && use('ult')) return;
  if (!f.space) {
    if (!f.cd[1] && !f.watch && dist < 620) use('two');
    if (!f.cd[0] && dist < 640 && lane < 75) {
      f.oneHeld = dist < 230 || abilityRoll(0.26);
      use('one');
      return;
    }
    if (f.watch && f.cd[0] && (f.elder || f.young) && abilityRoll(g.level.confirm)) use('two');
  } else {
    if (!f.cd[0] && dist < 355 && lane < 86 && use('one')) return;
    if (!f.cd[1] && f.gates.length === 2 && !f.travelCD && f.gates.some((m) => Math.abs(m.x - o.x) < 153)) {
      f.hold = true;
      use('two');
      return;
    }
    if (!f.cd[1] && f.gates.length < 2) {
      use('two');
      return;
    }
  }
  if (dist < 176 && lane < 68) use('atk');
};
