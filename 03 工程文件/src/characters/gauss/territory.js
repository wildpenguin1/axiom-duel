'use strict';
const { clamp } = require('../../core/rules.js');
const { survey: s } = require('./config.js');
function distance(p, a, b) {
  const x = b.x - a.x,
    y = b.y - a.y,
    t = clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1);
  return Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y);
}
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
// Keep the painted edges playable. A line or three collinear points has no interior.
function triangle(f) {
  return f.fieldLife > 0 && f.nodes.length === 3 && cross(...f.nodes) !== 0;
}
const sheltered = (f) => triangle(f) && covered(f.nodes, f);
const outside = (f, target) => sheltered(f) && !covered(f.nodes, target);
module.exports = { cross, covered, triangle, sheltered, outside };
