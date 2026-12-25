'use strict';
// Read only visible enemy fields and committed casts, never future input.
const { blast, horizon, ultimate } = require('./config.js');
const { core, fieldsOverlap, separation } = require('./blackhole.js');
const { field, protectedNow } = require('../../core/rules.js');
const { abilityRoll } = require('../../core/difficulty.js');
function avoid(g, f, o) {
  if (f.stun || f.held || f.down || f.rising || f.domain || f.air || protectedNow(f) || f.a) return false;
  const a = o.a,
    hs = o.wells;
  const active = a?.k === 'radiate' && !a.done;
  const notices = [];
  if (a?.k === 'horizon' && f.character.id !== 'newton') {
    const ahead = (f.x - o.x) * o.d;
    if (ahead > 0 && ahead < ultimate.range && Math.abs(o.y - f.y) < ultimate.depth + 16 && !a.missed)
      notices.push({
        x: f.x,
        y: o.y,
        eta: Math.max(0, a.at - a.t) + (ahead - (a.travel || 0)) / ultimate.speed,
        key: a,
        beam: true,
      });
  }
  if (hs.length === 2) {
    const [u, v] = hs;
    if (u.forced || active || fieldsOverlap(u, v)) {
      const m = u.m + v.m,
        x = (u.x * u.m + v.x * v.m) / m,
        y = (u.y * u.m + v.y * v.m) / m;
      const gap = separation(u, v) - core(u.m) - core(v.m);
      if (Math.hypot(x - f.x, (y - f.y) * 1.38) < blast.mergeRange + blast.extraRange + 40)
        notices.push({
          x,
          y,
          eta: gap / (active || u.forced ? 1100 : 170) + (active ? a.at - a.t : 0),
          key: v,
        });
    }
  }
  for (const h of hs) {
    if (Math.hypot(h.x - f.x, (h.y - f.y) * 1.38) > blast.evaporateRange + 46) continue;
    const casting =
      (hs.length === 1 && active) || (hs.length === 2 && h === hs[0] && a?.k === 'seed' && !a.done);
    notices.push({
      x: h.x,
      y: h.y,
      eta: casting ? Math.max(0, a.at - a.t) : h.m * horizon.life,
      key: casting ? a : h,
    });
  }
  const risk = notices.sort((a, b) => a.eta - b.eta)[0];
  if (!risk || risk.eta > 0.38 + 0.3 * g.level.lead) return false;
  if (f.warning?.key !== risk.key) {
    f.warning = {
      key: risk.key,
      time: g.t + g.level.delay * (0.5 + Math.random() * 0.35),
      react: abilityRoll(g.level.defend),
    };
  }
  const w = f.warning;
  if (!w.react || g.t < w.time) return false;
  const dx = f.x - risk.x,
    dy = f.y - risk.y;
  const side = f.y < field.top + 70 ? 1 : f.y > field.bottom - 70 ? -1 : Math.sign(dy) || 1;
  const horizontal =
    !risk.beam &&
    Math.abs(dx) > 55 &&
    f.x + Math.sign(dx) * 110 > field.left &&
    f.x + Math.sign(dx) * 110 < field.right;
  f.dx = horizontal ? Math.sign(dx) : 0;
  f.dy = horizontal ? 0 : side;
  if (!f.cd[2] && risk.eta < 0.155 && !w.evaded) {
    w.evaded = true;
    g.botAction(f, 'dodge');
  }
  return true;
}
module.exports = avoid;
