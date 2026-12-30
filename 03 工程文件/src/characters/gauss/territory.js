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
// A short baseline can leave no room for the third point in the 220-unit lane.
function progress(nodes, p) {
  const [a, b] = nodes;
  if (!a) return 1;
  return b ? Math.abs(cross(a, b, p)) / (2 * s.minArea) : Math.hypot(p.x - a.x, p.y - a.y) / s.minBase;
}
function triangle(f) {
  return f.fieldLife > 0 && f.nodes.length === 3 && progress(f.nodes, f.nodes[2]) >= 1;
}
const sheltered = (f) => triangle(f) && covered(f.nodes, f);
const outside = (f, target) => sheltered(f) && !covered(f.nodes, target);
module.exports = { progress, cross, covered, triangle, sheltered, outside };
