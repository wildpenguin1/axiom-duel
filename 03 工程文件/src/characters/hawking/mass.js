'use strict';
const { clamp } = require('../../core/rules.js');
function add(f, n) {
  const value = clamp(f.mass + n, 0, 100);
  // Avoid delaying threshold unlocks by one tick at 60/120 Hz.
  f.mass = Math.abs(value - Math.round(value)) < 1e-9 ? Math.round(value) : value;
}
// No intermediate rounding. The HUD rounds down; damage rounds in Battle.hurt.
const speed = (m) => 1 - m * 0.0035;
const flight = (m) => 2000 - 8 * m;
const coreRadius = (m) => 18 + 0.19 * m;
const radius = (m) => 130 + m;
const blast = (m) => 450 + 4 * m;
const slow = (m) => 0.15 + 0.002 * m;
const linger = (m) => 1.5 + 0.01 * m;
const reach = (m) => 460 + 2 * m;
const force = (m) => 300 + 3.6 * m;
const duration = (m) => 1.2 + 0.02 * m;
const angle = (m) => (30 + 0.2 * m) * Math.PI / 180;
const capture = (m) => 0.6 + 0.004 * m;
const grip = (m) => 300 + 2 * m;
const passive = (m) => m < 50 ? 0 : 180 + (m - 50) * 3.2;
const range = (m) => 400 + 5 * m;
const release = (m) => Math.round(2000 + 18 * m - 0.01 * m * m);
module.exports = { add, speed, flight, coreRadius, radius, blast, slow, linger, reach, force, duration, angle,
  capture, grip, passive, range, release };
