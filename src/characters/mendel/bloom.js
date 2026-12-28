'use strict';
const { stroke } = require('./combo.js');
const unit = (v) => Math.min(1, Math.max(v, 0));
const cuts = [
  [0, 0, 501, 445], [515, 0, 496, 445], [1020, 0, 516, 445],
  [0, 456, 501, 558], [515, 455, 496, 558], [1016, 455, 520, 558],
];
function paint(i, x, y, w, h, angle, alpha, ax = 0.5, ay = 0.5) {
  if (alpha <= 0 || w <= 0 || h <= 0) return;
  c.save();
  c.globalAlpha *= unit(alpha);
  c.translate(x, y);
  c.rotate(angle);
  c.drawImage(images.meBloom, ...cuts[i], -ax * w, -ay * h, w, h);
  c.restore();
}
function leaf(x, y, theta, size, i) {
  c.save();
  c.translate(x, y);
  c.rotate(theta);
  c.scale(size, size * (0.45 + 0.28 * Math.cos(theta * 2)));
  c.beginPath();
  c.moveTo(-1, 0);
  c.quadraticCurveTo(-0.15, -1.18, 1, 0);
  c.quadraticCurveTo(-0.18, 1.22, -1, 0);
  c.fillStyle = ['#b4ed57', '#f2f596', '#6dda68', '#ffbcdb'][i % 4];
  c.fill();
  path([[-1, 0], [0, -0.12], [0.88, 0]], '#fffddd');
  c.restore();
}
function petals(x, y, age, n, size) {
  if (age < 0 || age > 1) return;
  c.save();
  c.globalAlpha *= 1 - age ** 2;
  for (let i = 0; i < n; i++) {
    const angle = i * 2.4 + 0.7;
    const d = size * (0.24 + (i % 5) * 0.17) * (1 - (1 - age) ** 3);
    const X = x + d * Math.cos(angle) + age * 27;
    const Y = y + d * Math.sin(angle) * 0.83 + age * (age - 0.6) * 79;
    leaf(X, Y, angle + age * (i % 2 ? -7 : 5), 4 + i % 7, i);
  }
  c.restore();
}
function impact(x, y, elapsed, heavy) {
  const age = elapsed / (heavy ? 0.29 : 0.19);
  if (age < 0 || age >= 1) return;
  const r = (heavy ? 215 : 142) * (0.48 + 0.63 * (1 - (1 - age) ** 4));
  paint(heavy ? 5 : 2, x, y, r, r, age * 0.17, 1 - age ** 2);
  petals(x, y, age, heavy ? 15 : 8, heavy ? 147 : 95);
}
// Local coordinates face right. The stroke ends on actual contact. A whiff
// dissipates without the blossom, sparks or hit sound at maximum range.
function comboFX(f, a) {
  if (a.t < a.at - 0.045) return;
  const { tip, q } = stroke(a);
  const hit = a.contact;
  const u = unit((a.t - a.at + 0.045) / 0.055);
  const age = a.t - (hit ? hit.t : a.at + a.travel);
  const alpha = u * (1 - unit(age / 0.12));
  const x = hit ? (hit.x - f.x) * f.d : tip;
  const y = hit ? hit.y - f.y : -109;
  c.save();
  c.translate(f.x, f.y);
  c.scale(f.d, 1);
  const end = Math.max(84, x);
  if (a.n === 1) {
    const h = -151 + (y + 151) * (hit ? 1 : q);
    const w = Math.min(158, 50 + (end - 80) * 0.78);
    paint(0, end, h, w, 80, 0.13, alpha, 0.835, 0.58);
  } else if (a.n === 2) {
    paint(1, end, y, end - 18, 135, -0.19 + q * 0.38, alpha, 0.93);
  } else if (a.n === 3) {
    const rise = Math.max(52, (-y + 54) * (hit ? 1 : u * (0.48 + 0.52 * q)));
    paint(3, end, -9, 142, rise, 0, alpha, 0.78, 0.92);
  } else {
    // The palm sweeps down from high guard. Mirror the diagonal brush
    // vertically to keep the hot edge on the same path as the seed.
    c.save();
    c.scale(1, -1);
    paint(4, end, -y, end, 166, -0.26, alpha, 0.91, 0.83);
    c.restore();
  }
  if (hit) impact(x, y, age, a.n === 4);
  c.restore();
}
module.exports = { comboFX, impact, paint, petals };

