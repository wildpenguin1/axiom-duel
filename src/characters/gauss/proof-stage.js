'use strict';
// The construction lives in world space. Both clients derive every orbit from the move clock.
const { clamp } = require('../../core/rules.js');
const { star } = require('./instruments.js');
const teal = '#49ffe2',
  amber = '#ffbd4a',
  frost = '#d2fff9';
const unit = (x) => clamp(x, 0, 1);
const phase = (x, a, b) => unit((x - a) / (b - a));
function state(f, a) {
  const t = a.t - a.at,
    pair = a.t - a.pairAt,
    blast = pair - 0.55;
  const fold = phase(pair, 0.05, 0.55);
  const intensity = 0.58 + 0.42 * Math.sqrt(a.landed / a.n);
  return {
    x: a.x ?? f.x + f.d * 160,
    y: (a.y ?? f.y) - 135,
    t,
    pair,
    blast,
    fold,
    power: intensity * (a.detached ? 0.36 : 1),
    hue: a.full ? amber : teal,
    build: phase(t, 0, 0.27),
    fade: 1 - phase(blast, 0.3, 0.54),
  };
}
const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
function polygon(n, step, r, rot, color, width) {
  const points = [];
  for (let i = 0; i <= n; i++) points.push(at(r, rot + (tau * i * step) / n));
  path(points, null, color, width);
}
// A single engraved brass scale is reused for both moving planes. No per-frame text in the scale.
let plate;
function scale() {
  if (plate) return plate;
  plate = document.createElement('canvas');
  plate.width = plate.height = 880;
  const pen = plate.getContext('2d');
  pen.translate(440, 440);
  for (const [r, w, color] of [
    [425, 2, '#bcfff9'],
    [418, 7, '#099588'],
    [413, 1.4, teal],
    [383, 3, amber],
    [376, 1.6, '#ffeabe'],
    [332, 2, '#4af6e6'],
  ]) {
    pen.beginPath();
    pen.arc(0, 0, r, 0, tau);
    pen.lineWidth = w;
    pen.strokeStyle = color;
    pen.stroke();
  }
  for (let i = 0; i < 340; i++) {
    pen.fillStyle = i % 5 === 0 ? '#fffde9' : '#ffcb67';
    pen.fillRect(-1, -413, i % 5 === 0 ? 3 : 1.5, i % 20 === 0 ? 28 : i % 5 === 0 ? 20 : 9);
    if (i % 20 === 0) {
      pen.save();
      pen.translate(0, -355);
      pen.rotate(Math.PI / 4);
      pen.fillStyle = '#00bad0';
      pen.fillRect(-9, -9, 18, 18);
      pen.fillStyle = '#fff6ac';
      pen.fillRect(-5, -5, 10, 10);
      pen.restore();
    }
    pen.rotate(tau / 340);
  }
  return plate;
}
function disc(r, w, rot, alpha) {
  c.save();
  c.globalAlpha *= alpha;
  c.scale(1, w);
  c.rotate(rot);
  c.drawImage(scale(), -r, -r, r * 2, r * 2);
  c.restore();
}
function sky(s) {
  const { t, x, y, power, fold, fade, hue, blast, build } = s;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= build * fade * power;
  const night = grad(-440, 290, '#05061cfa', '#052535f2');
  night.addColorStop(0.56, '#032339fa');
  night.addColorStop(0.81, '#096b77e9');
  rect(-1900, -920, 3800, 1840, night);
  // Converging rays, pinpoints and a perspective floor retain the original ground plane.
  const gleam = grad(-500, 180, '#52ffff00', '#5affee3a');
  for (let i = -9; i <= 9; i++) {
    const p = (i + 0.28 * Math.sin(t + i)) * 114;
    path(
      [
        [p, -645],
        [p + 8 + ((i * i) % 7) * 7, -645],
        [p * 0.25, 145],
      ],
      gleam,
    );
  }
  for (let i = 1; i <= 88; i++) {
    const u = (i * 0.61803 + t * 0.014) % 1;
    const px = 1800 * (u - 0.5),
      py = ((i * 257) % 740) - 575 + 12 * Math.sin(i + t);
    if (i % 11 === 0) star(px, py, 3, amber);
    else rect(px, py, 1 + (i % 3), 1 + (i % 3), i % 2 ? '#97fffcb4' : '#ffdc9682');
  }
  c.save();
  c.translate(0, 135);
  const grid = grad(-95, 250, '#66fffe00', '#5efff697');
  for (let j = -16; j <= 16; j++)
    path(
      [
        [j * 15, -95],
        [j * 145, 385],
      ],
      null,
      grid,
      1.4,
    );
  for (let i = 0; i < 16; i++) {
    const yy = -90 + 460 * ((i + ((t * 0.7) % 1)) / 16) ** 2;
    rect(-1300, yy, 2600, 1, grid);
  }
  disc(495 * build, 0.235, -t * 0.16, 0.8);
  ring(0, 0, 370 * build, 87 * build, teal, 2);
  glow(0, 0, 395, hue, 0.56, 0.14);
  c.restore();
  c.globalCompositeOperation = 'lighter';
  glow(0, 0, 430, hue, 0.23 + 0.13 * fold);
  const size = 1 - (blast < 0 ? 0.6 * fold ** 4 : 0);
  c.scale(size, size);
  const rot = 0.12 * t + 0.9 * fold;
  disc(336, 1, rot, 0.66);
  disc(264, 1, -rot * 1.4, 0.65);
  polygon(17, 1, 257, rot, amber, 2.3);
  polygon(17, 5, 257, rot, '#f6c66e8c', 1.3);
  polygon(17, 7, 257, -rot, '#31f8e579', 1.35);
  // Each compass vertex casts a pair of measured rays out through the horizon.
  for (let j = 0; j < 17; j++) {
    c.save();
    c.rotate((tau * j) / 17 + rot);
    path(
      [
        [236, 0],
        [429, -7],
        [805, 0],
        [429, 7],
      ],
      j % 2 ? '#44ffe231' : '#ffd07533',
    );
    rect(260, 0, 540, 1.1, '#c6fff949');
    star(257, 0, 9 + 2 * Math.sin(t * 4 + j), j % 2 ? amber : frost);
    c.restore();
  }
  // Precessing ellipses give the open instrument a visible back and front.
  for (let j = 0; j < 3; j++) {
    const tilt = (j * pi) / 3 + 0.28 * t;
    const phase = t * 2.1 + (j * tau) / 3;
    c.save();
    c.rotate(tilt);
    ring(0, 0, 409, 97, j === 1 ? '#ffce697f' : '#81fff985', 2);
    const px = 409 * Math.cos(phase),
      py = 97 * Math.sin(phase);
    glow(px, py, 26, hue, 0.9);
    star(px, py, 10, frost);
    c.restore();
  }
  c.restore();
}
function background() {
  for (const f of game.f) {
    const a = f.a;
    if (a?.k !== 'sum' || !a.landed || a.missed) continue;
    sky(state(f, a));
  }
}
module.exports = { background, state, polygon, unit, phase, amber, teal, frost };
