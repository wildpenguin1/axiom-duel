'use strict';
const { clamp } = require('../../core/rules.js');
const { compass, star } = require('./instruments.js');
function formula(m) {
  if (m <= 2) return m === 1 ? '1' : '1 + 2';
  return '(1 + ' + m + ') × ' + Math.floor(m / 2) + (m % 2 ? ' + ' + (m + 1) / 2 : '');
}
function render(f, a) {
  if (a.missed) return;
  const t = a.t - a.at,
    x = a.x ?? f.x + f.d * 160,
    y = a.y ?? f.y;
  c.save();
  c.translate(x, y - 118);
  const grow = clamp(a.t / 0.24, 0, 1);
  c.globalAlpha *= grow;
  c.scale(grow, grow);
  const color = a.full ? '#ffbb50' : '#54edcf';
  c.save();
  c.rotate(a.t * 0.67);
  ring(0, 0, 148, 148, color, 2, '#08162a6b');
  ring(0, 0, 142, 142, paper, 1);
  for (let i = 0; i < 100; i++) {
    c.rotate(tau / 100);
    rect(-1, -148, 2, i % 5 ? 6 : 13, i < a.landed ? gold : '#c4dfe790');
  }
  for (let i = 0; i < 5; i++) {
    c.rotate(tau / 5);
    path(
      [
        [0, -141],
        [83, 114],
        [-134, -44],
        [134, -44],
        [-83, 114],
        [0, -141],
      ],
      null,
      color + '74',
      1.4,
    );
    star(0, -141, 8, paper);
  }
  c.restore();
  if (!a.result) {
    c.save();
    c.translate(0, -135);
    compass(208, 0.7 - 0.28 * clamp(t / a.pairAt, 0, 1));
    c.restore();
  }
  c.shadowBlur = 6;
  c.shadowColor = '#021022';
  // Display every accepted term at its own event time, even if multiple terms share one frame.
  for (let j = a.landed; j > 0; j--) {
    const age = t - (j - 1) * a.interval;
    if (age > 0.52) break;
    const p = age / 0.52,
      angle = j * 2.4,
      r = 56 + p * 136;
    c.save();
    c.globalAlpha *= 1 - p * p;
    txt(
      j,
      Math.cos(angle) * r,
      Math.sin(angle) * r - 34 * p,
      36 - 15 * p,
      j % 2 ? paper : color,
      'center',
      true,
    );
    c.restore();
  }
  if (a.t >= a.pairAt) {
    const m = a.landed,
      p = clamp((a.t - a.pairAt) / 0.52, 0, 1);
    for (let i = 1; i <= Math.min(5, Math.floor(m / 2)); i++) {
      const d = (1 - p) * (170 - i * 13);
      c.globalAlpha = 1 - p;
      txt(i, -d, -132 + i * 34, 22, paper);
      txt(m - i + 1, d, -132 + i * 34, 22, gold);
    }
    c.globalAlpha = 1;

    if (a.result) {
      const q = clamp((a.t - a.pairAt - 0.55) / 0.5, 0, 1);
      ring(0, 0, 146 + q * 136, 146 + q * 136, '#ffe9a3', 3 * (1 - q));
      c.shadowBlur = 14;
      c.shadowColor = '#753600';
      rect(-131, -60, 262, 92, '#0c172aca');
      txt(a.total, 0, -16, 74 + 15 * Math.sin(pi * q), gold, 'center', true);
    }
    rect(-152, -133, 304, 42, '#07172be3');
    txt(formula(m), 0, -112, 27, paper, 'center', true);
  }
  c.restore();
}
module.exports = { render, formula };
