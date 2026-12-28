'use strict';
const { clamp, protectedNow, resists } = require('../../core/rules.js');
const { grounded } = require('./wave.js');
const { survey: s, series } = require('./config.js');
function distance(p, a, b) {
  const x = b.x - a.x,
    y = b.y - a.y,
    t = clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1);
  return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y);
}
const pulse = { periodic: true, quiet: true, exact: true, sweep: true };
const cross = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
function covered(nodes, p) {
  const [a, b, c] = nodes;
  if (!b) return false;
  if (distance(p, a, b) <= s.width) return true;
  if (!c) return false;
  if (Math.min(distance(p, b, c), distance(p, c, a)) <= s.width) return true;
  // Coincident or collinear points never turn the infinite plane into a field.
  const d = cross(a, b, c);
  return d !== 0 && cross(a, b, p) * d >= 0 && cross(b, c, p) * d >= 0 && cross(c, a, p) * d >= 0;
}
const ready = (f) => f.stock > 0 && f.nodes.length < 3;
// Completing a line or triangle triggers one ground stagger. Keeping this
// separate from damage avoids an extra hit, stack, shove or combo reset.
function stagger(g, f) {
  const [a, b, c] = f.nodes;
  if (c ? !cross(a, b, c) : a.x === b.x && a.y === b.y) return;
  const o = g.f[1 - f.id];
  if (
    !grounded(o) ||
    o.held ||
    o.down ||
    !o.hp ||
    protectedNow(o) ||
    !covered(f.nodes, o) ||
    resists(o, { skill: true })
  )
    return;
  o.character.onInterrupt?.(o, f);
  o.a = null;
  o.q = '';
  o.queue = o.chain = o.recoil = o.vx = 0;
  o.moving = false;
  o.stun = Math.max(o.stun, s.closure);
  o.flash = Math.max(o.flash, 0.1);
  g.emit('surveyContact', f);
}
function plant(g, f) {
  if (!ready(f)) return false;
  if (!g.free) {
    if (f.stock === s.capacity) f.cd[0] = s.cd;
    f.stock--;
  }
  f.nodes.push({ x: f.x, y: f.y });
  f.fieldPulse = 1 / (f.nodes.length === 3 ? s.areaRate : s.lineRate);
  if (f.nodes.length === 3) f.fieldLife = s.life;
  if (f.nodes.length >= 2) {
    f.surveyFlash = s.closure;
    stagger(g, f);
  }
  g.emit('vertex', f);
  return true;
}
function recharge(g, f) {
  if (g.free) f.stock = s.capacity;
  if (f.cd[0] > 1e-8 || f.stock >= s.capacity) return;
  f.stock++;
  f.cd[0] = f.stock < s.capacity ? s.cd : 0;
}
function tick(g, f, o, dt) {
  const area = f.nodes.length === 3;
  let refreshing = false;
  if (f.surveyFlash) f.surveyFlash = Math.max(0, f.surveyFlash - dt);
  if (f.nodes.length >= 2) {
    const inside = grounded(o) && covered(f.nodes, o);
    f.fieldPulse -= dt;
    if (f.fieldPulse <= 1e-8) {
      f.fieldPulse += 1 / (area ? s.areaRate : s.lineRate);
      g.strikeProps(f, (p) => covered(f.nodes, p), area ? s.areaDamage : s.lineDamage);
      if (inside) g.hurt(f, o, area ? s.areaDamage : s.lineDamage, pulse, null);
    }
    refreshing = inside && !protectedNow(o);
    if (area && (f.fieldLife -= dt) <= 1e-8) {
      f.nodes = [];
      f.fieldLife = 0;
    }
  }
  if (refreshing) o.surveySlow = s.linger;
  if (o.surveySlow > 0) {
    if (grounded(o) && !protectedNow(o)) o.strideFactor *= 1 - s.slow;
    if (!refreshing) o.surveySlow = o.surveySlow > dt + 1e-8 ? o.surveySlow - dt : 0;
  }
  if (o.seriesTicks && (o.seriesDelay -= dt) <= 1e-8) {
    o.seriesDelay += series.period;
    o.seriesTicks--;
    g.hurt(f, o, series.damage, { ...pulse, high: true }, null);
  }
}
module.exports = { covered, ready, plant, recharge, tick };
