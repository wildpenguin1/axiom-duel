'use strict';
const { clamp, protectedNow } = require('../../core/rules.js');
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
function plant(g, f) {
  if (!ready(f)) return false;
  if (!g.free) {
    if (f.stock === s.capacity) f.cd[0] = s.cd;
    f.stock--;
  }
  f.nodes.push({ x: f.x, y: f.y });
  f.fieldPulse = 1 / (f.nodes.length === 3 ? s.areaRate : s.lineRate);
  if (f.nodes.length === 3) f.fieldLife = s.life;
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
  if (f.nodes.length >= 2) {
    const inside = o.z < 100 && covered(f.nodes, o);
    f.fieldPulse -= dt;
    if (f.fieldPulse <= 1e-8) {
      f.fieldPulse += 1 / (area ? s.areaRate : s.lineRate);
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
    if (!protectedNow(o)) o.strideFactor *= 1 - s.slow;
    if (!refreshing) o.surveySlow = o.surveySlow > dt + 1e-8 ? o.surveySlow - dt : 0;
  }
  if (o.seriesTicks && (o.seriesDelay -= dt) <= 1e-8) {
    o.seriesDelay += series.period;
    o.seriesTicks--;
    g.hurt(f, o, series.damage, { ...pulse, high: true }, null);
  }
}
module.exports = { covered, ready, plant, recharge, tick };
