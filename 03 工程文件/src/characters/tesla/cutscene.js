'use strict';
const { pose } = require('./motion.js');
const { bolt, glow, corona } = require('./effects.js');
const earth = require('./earth.js');
const sat = (x) => Math.max(0, Math.min(1, x)),
  ease = (u) => 1 - (1 - sat(u)) ** 3;
function tower(t) {
  const raise = ease((t - 0.1) / 0.95),
    h = 595 * raise;
  c.drawImage(images.teSky, -20, -10, 1320, 744);
  const y = 640 - h * 0.91;
  if (h > 0) {
    c.drawImage(images.teTower, 640 - h / 3, 640 - h, (h * 2) / 3, h);
    for (let i = 0; i < 14; i++) {
      const q = sat((t - 0.33 - 0.034 * i) * 7);
      if (!q) continue;
      ring(640, 640 - h * (0.49 + i * 0.017), h * 0.068, h * 0.012, '#ffc263a0', 2 + q * 2);
    }
  }
  if (t > 0.38) {
    const z = ease((t - 0.38) * 1.5);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + 0.18 * Math.sin(t * 8 + i);
      bolt(
        640,
        y,
        640 + z * 870 * Math.cos(a),
        y + z * 430 * Math.sin(a),
        i % 2 ? '#558eff' : '#78ecff',
        1 + z * 1.5,
        t + i,
        true,
      );
    }
    glow(640, y, 125 * z, '#73ecff');
  }
  for (let i = 0; i < 3; i++) ring(640, 592, 175 + i * 122, 20 + i * 17, '#69dfff77', 1.7);
}
function beam(t) {
  const u = sat((t - 4.58) / 0.67),
    w = 335 * Math.sin(Math.sqrt(u) * pi) ** 0.52;
  c.save();
  c.globalCompositeOperation = 'source-over';
  for (let j = -1; j <= 1; j += 2) {
    for (let i = 0; i < 14; i++) {
      const x = i / 6.5 - 1;
      bolt(
        640 + x * w * 0.16,
        372,
        640 + x * w * 1.55,
        372 + j * 489,
        i % 3 ? '#225aff' : '#87eaff',
        2 + 5 * (1 - Math.abs(x)),
        t + i,
        true,
      );
    }
    for (let i = -3; i <= 3; i++)
      bolt(640 + i * w * 0.034, 371, 640 + i * w * 0.28, 371 + j * 455, '#8ddfff', 11, t + i * 10, true);
    path(
      [
        [640 - w * 0.21, 380],
        [640 - w, 380 + j * 440],
        [640 + w, 380 + j * 440],
        [640 + w * 0.21, 380],
      ],
      '#aafaff6b',
    );
  }
  glow(640, 365, 295, '#a6ffff');
  ring(640, 610, 1060 * ease(u), 181 * ease(u), '#ddffff', 28 * (1 - u));
  c.restore();
  for (let i = 0; i < 53; i++) {
    const k = i % 2 ? 1 : -1,
      x = 640 + k * (80 + u * (400 + i * 8)),
      y = 618 - u * (520 + (i % 7) * 169) + u * u * 600;
    c.save();
    c.translate(x, y);
    c.rotate(i + u * 17);
    c.scale(1 + (i % 5), 1 + (i % 4));
    path(
      [
        [-5, -1],
        [1, 3],
        [7, 0],
        [3, -5],
      ],
      '#07132b',
      '#95eeff',
      0.52,
    );
    c.restore();
  }
}
function cutscene(t) {
  const f = game.f.find((q) => q.a?.k === 'grid'),
    o = game.f[1 - f.id];
  c.save();
  if (t >= 1.38 && t < 3.02) earth(t);
  else {
    const shake = t < 1.2 ? 6 * (1 - t / 1.2) : t > 4.58 ? 14 * (1 - sat((t - 4.58) / 0.55)) : 0;
    c.translate(Math.sin(t * 154) * shake, Math.cos(t * 242) * shake);
    const pull = t < 1.38 ? 0.56 * (1 - ease(t / 0.98)) + 1.5 * sat((t - 1.12) / 0.26) ** 2 : 0;
    c.translate(640, 355);
    c.scale(1 + pull, 1 + pull);
    c.translate(-640, -355 + 200 * sat((t - 1.12) / 0.26) * (t < 1.38 ? 1 : 0));
    tower(t);
    const y = 552 - 64 * ease(t * 2) + Math.sin(9 * t) * 7;
    if (t < 4.64) {
      viewFor(o).draw({ ...o, x: 640, y, z: 0, d: -1, a: null, stun: 0.2, held: 'grid', victory: null });
      for (let i = 0; i < 3; i++) bolt(590 + 45 * i, y - 190, 665 - i * 30, y, '#72eaff', 1.45, t + i);
    }
    if (t < 1.38) {
      pose('Stage', t < 0.24 ? 6 : t < 0.65 ? 2 : 4, 355, 629, 1, 1.14);
      if (t > 1.06) bolt(640, 110, 640, y, '#ffc568', 7, t, true);
    } else if (t < 4.28) {
      const s = t - 3.02,
        angle = 2.5 * s + 6 * s * s;
      let last;
      for (let i = 0; i <= 3; i++) {
        const a = angle + (i * tau) / 3,
          k = (s * 3 + s * s * 2 + i / 3) % 1,
          d = 1 - 2 * ease(k);
        const x = 640 + 423 * Math.cos(a) * d,
          h = 351 + 206 * Math.sin(a) * d;
        const col = ['#77efff', '#af8aff', '#ffbf58'][i % 3];
        if (i < 3) {
          bolt(1280 - x, 702 - h, x, h, col, 3, t + i, true);
          pose('Rush', 11, x, h + 75, x < 640 ? 1 : -1, 0.98, i === 0 ? null : col);
        }
        if (last) bolt(last.x, last.h, x, h, col, 1.7, t + i);
        last = { x, h };
      }
      corona(640, 364, 85 + 36 * s, '#69afff', t);
    } else if (t < 4.58) {
      rect(0, 0, 1280, 720, '#01071ae6');
      pose('Stage', t < 4.48 ? 4 : 5, 540, 590, 1, 1.47);
      glow(642, 367, 117 - 300 * (t - 4.28), '#beeeff');
    } else {
      beam(t);
      if (t > 4.85) pose('Stage', 6, 320, 667, 1, 1.42);
    }
  }
  c.restore();
  for (const at of [0, 1.38, 3.02, 4.58]) {
    const fade = 1 - Math.abs(t - at) * 8;
    if (fade > 0) {
      c.save();
      c.globalAlpha = fade;
      rect(0, 0, 1280, 720, '#defbff');
      c.restore();
    }
  }
  rect(0, 0, 1280, 47, '#020512');
  rect(0, 673, 1280, 47, '#020512');
}
module.exports = cutscene;
