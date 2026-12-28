'use strict';
const { compass, star } = require('./instruments.js');
const { state, unit, phase, polygon, amber, teal, frost } = require('./proof-stage.js');
function formula(m) {
  if (m <= 2) return m === 1 ? '1' : '1 + 2';
  return '(1 + ' + m + ') × ' + Math.floor(m / 2) + (m % 2 ? ' + ' + (m + 1) / 2 : '');
}
function glyph(value, x, y, size, fill) {
  c.font = 'bold ' + size + 'px Georgia,serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.strokeStyle = '#01142a';
  c.lineWidth = Math.max(3, size * 0.095);
  c.strokeText(value, x, y);
  c.fillStyle = fill;
  c.fillText(value, x, y);
}
function instrument(s) {
  const q = unit((s.t + 0.23) / 0.23);
  c.save();
  c.globalAlpha *= q;
  c.scale(0.45 + 0.55 * q, 0.45 + 0.55 * q);
  // Pivot on the target, leaving a circular stroke behind the moving pencil.
  const rot = 1.65 * s.t + 0.41;
  const arc = phase(s.t, -0.23, 0.36);
  c.rotate(rot);
  c.beginPath();
  c.arc(0, 0, 174, pi / 2 - arc * tau, pi / 2);
  c.strokeStyle = amber;
  c.lineWidth = 3;
  c.stroke();
  glow(0, 174, 28, amber, 0.95);
  star(0, 174, 12, frost);
  c.translate(0, 87);
  c.rotate(pi / 2);
  c.translate(0, -138);
  compass(Math.hypot(87, 138), Math.atan2(87, 138));
  c.restore();
}
// Trails use accepted terms only. The centre of each new numeral traces a rising double helix.
function terms(a, s) {
  const window = 0.51;
  for (let j = a.landed; j > 0; j--) {
    const age = s.t - (j - 1) * a.interval;
    if (age > window) break;
    const u = unit(age / window),
      side = j % 2 ? 1 : -1;
    const theta = j * 2.4 + s.t * 1.1;
    const r = 40 + u * 190;
    const x = side * (32 + r * (0.65 + 0.35 * Math.cos(theta))),
      y = 34 - 192 * u + Math.sin(theta) * r * 0.6;
    c.save();
    c.globalAlpha *= (1 - u * u) * unit(1 - s.fold * 4);
    const hue = side > 0 ? amber : teal;
    path(
      [
        [x * 0.55, y * 0.5],
        [x - 3, y + 2],
        [x + 3, y - 2],
      ],
      hue + '92',
    );
    glyph(j, x, y, Math.round(19 + 24 * (1 - u) ** 2), u < 0.17 ? '#ffffff' : hue);
    c.restore();
  }
}
function pairTerms(a, s) {
  const n = a.landed;
  const rows = Math.min(5, Math.floor(n / 2));
  const centre = n % 2;
  const q = phase(s.pair, 0, 0.13);
  c.save();
  c.globalAlpha *= q;
  for (let i = 0; i < rows; i++) {
    const u = phase(s.pair, 0.13 + 0.029 * i, 0.48 + 0.015 * i);
    const x = (152 + 15 * Math.sin(pi * u) + 18 * Math.abs(i - rows / 2)) * (1 - u ** 3);
    const y = (i - (rows - 1 + centre) / 2) * 43 * (1 - u ** 4);
    const h = i % 2 ? teal : amber;
    const l = i + 1,
      r = n - i;
    c.save();
    c.translate(0, y);
    path(
      [
        [-x, 0],
        [0, -2],
        [x, 0],
        [0, 2],
      ],
      h + 'b0',
    );
    glyph(l, -x, 0, 34, h);
    glyph(r, x, 0, 34, h);
    if (u > 0.8) glow(0, 0, 64, h, (u - 0.8) * 5, 0.25);
    else glyph('+', 0, 0, 22, frost);
    c.restore();
  }
  if (centre) glyph((n + 1) / 2, 0, rows * 21 * (1 - s.fold ** 3), 37, amber);
  c.restore();
}
function detonate(a, s) {
  const q = unit(s.blast / 0.53),
    surge = 1 - (1 - q) ** 4;
  c.save();
  c.globalAlpha *= s.fade;
  c.save();
  c.globalCompositeOperation = 'lighter';
  // Opposed expanding fronts split the drawing into seventeen fans of luminous glass.
  const radius = 12 + surge * 503;
  glow(0, 0, 650, s.hue, (1 - q) ** 3 * 0.85, 0.76);
  glow(0, 0, 890, amber, 0.92 * (1 - q), 0.062);
  for (let j = 0; j < 3; j++) {
    const r = radius * (1 - 0.16 * j);
    ring(0, 0, r, r * (j === 1 ? 0.32 : 1), j === 1 ? teal : amber, 1 + 9 * (1 - q) ** 4, null, -0.16);
  }
  c.rotate(0.18 - 0.18 * q);
  for (let j = 0; j < 17; j++) {
    c.rotate(tau / 17);
    const reach = radius * (0.75 + 0.53 * Math.sin(j * 4.18) ** 2);
    const hue = j % 2 === 0 ? amber : teal;
    path(
      [
        [18, 0],
        [reach * 0.54, -13 * (1 - q)],
        [reach * 1.75, 0],
        [reach * 0.53, 9 * (1 - q)],
      ],
      hue + 'aa',
    );
    path(
      [
        [48, 0],
        [reach * 0.49, -3],
        [reach * 1.4, 0],
        [reach * 0.49, 3],
      ],
      '#fffbe4',
    );
    for (let k = 0; k < 4; k++) {
      const d = ((j * 11 + k * 23) % 29) / 29;
      const x = (0.24 + d) * reach,
        y = (k - 1.5) * d * reach * 0.19;
      const len = 9 + 56 * d;
      path(
        [
          [x, y],
          [x + len, y + 8],
          [x + len * 0.37, y + 15],
        ],
        hue + 'bc',
        frost,
        1,
      );
      if (k === 1) star(x, y, 9 * (1 - q), frost);
    }
  }
  c.restore();
  const fontSize = 116 + 42 * (1 - unit(q * 4)) ** 2;
  const width = 160 + String(a.total).length * 20;
  // The result is a receipt for prior real-time hits. It never calls the damage system.
  c.save();
  c.scale(1, 0.53);
  const vignette = c.createRadialGradient(0, 0, 15, 0, 0, width * 1.46);
  vignette.addColorStop(0, '#04112bf7');
  vignette.addColorStop(0.42, '#04112bd6');
  vignette.addColorStop(1, '#04112b00');
  rect(-width * 1.5, -width * 1.5, width * 3, width * 3, vignette);
  c.restore();
  for (const y of [-59, 68]) {
    path(
      [
        [-width, y],
        [0, y - 2],
        [width, y],
        [0, y + 2],
      ],
      amber,
    );
    star(-width, y, 7, frost);
    star(width, y, 7, frost);
  }
  const metal = grad(-57, 60, '#ffe3a5', '#ffb43c');
  metal.addColorStop(0.28, '#ffffff');
  metal.addColorStop(0.56, '#fff4b0');
  metal.addColorStop(0.6, '#ffa539');
  c.shadowColor = '#001133';
  c.shadowBlur = 10;
  glyph(a.total, 0, 12, fontSize, metal);
  glyph(formula(a.landed), 0, -86, 30, frost);
  c.restore();
}
function render(f, a) {
  if (a.missed) return;
  const s = state(f, a);
  c.save();
  c.translate(s.x, s.y);
  if (a.detached) c.globalAlpha *= 0.55;
  if (s.blast < 0) {
    if (s.pair < 0) {
      instrument(s);
      terms(a, s);
    } else {
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha *= 0.55;
      const r = 218 * (1 - s.fold ** 3);
      polygon(17, 6, r, 0.5 + s.fold * 1.3, amber, 2);
      polygon(17, 4, r, -s.fold * 1.3, teal, 2);
      glow(0, 0, 20 + s.fold * 120, amber, s.fold ** 3);
      c.restore();
      pairTerms(a, s);
    }
  } else detonate(a, s);
  c.restore();
}
module.exports = { render, formula };
