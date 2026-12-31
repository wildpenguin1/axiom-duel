'use strict';
const { part, pose, tape } = require('./motion.js');
const letters = require('./letters.js');
function playful(f, a, t, pulse) {
  const rise = clamp((t - 2.9) / 0.8, 0, 1),
    spin = clamp((t - 4.77) / 0.69, 0, 1);
  const rx = 907 + spin * 236,
    ry = 341 + Math.sin(t * 9) * 14 - spin * 144;
  c.save();
  c.translate(rx, ry);
  c.rotate(spin * 3.3 + 0.08 * Math.sin(t * 7));
  for (const d of [-1, 1]) {
    path(
      [
        [d * 82, -42],
        [d * 131, -96],
        [d * 100, 7],
      ],
      '#383457',
      gold,
      6,
    );
    ring(d * 99, 44, 16, 40, gold, 4, '#2d374b');
  }
  rect(-90, -68, 180, 138, '#ae7131');
  rect(-82, -60, 164, 122, '#081927');
  txt(t < 4.1 ? '^  ^' : '×  ×', 0, -5, 52, '#80ffd1', 'center', true);
  c.restore();
  const x = 328 + rise * 106;
  pose(f, 2, t < 3.5 ? 2 : t < 4.3 ? 3 : t < 4.7 ? 8 : t < 5.46 ? 14 : 11, x, 603, 1, -spin * 0.13, 2.02);
  part(6, 534 + rise * 161, 509, 221);
  if (t > 4.14) {
    c.save();
    c.translate(552 + 313 * spin, 352 - 105 * Math.sin(pi * spin));
    c.rotate(-0.28 + spin * tau);
    c.scale(0.25 + rise * 0.72 + spin * 0.65, 0.25 + rise * 0.72 + spin * 0.65);
    rect(-51, -74, 102, 148, '#ffecc8');
    for (let j = -3; j <= 3; j++) for (let k of [-1, 1]) rect(j * 12, k * 58, 6, 7, '#362715');
    for (let d of [-1, 1])
      path(
        [
          [-31 * d, -39],
          [31 * d, 39],
        ],
        null,
        '#c21947',
        13,
      );
    c.restore();
  }
  if (a.emerged) {
    part(2, 787, 190, 123, -0.5);
    txt('？', 821, 113, 51, gold, 'center', true);
  }
}
module.exports = function (t) {
  const f = game.f.find((p) => p.a?.k === 'imitation'),
    a = f.a;
  const alt = f.brain.skin,
    tint = alt ? '#ff83ef' : '#75ffcb';
  const phase = (from, length) => clamp((t - from) / length, 0, 1);
  const pulse = [1.54, 2.1, 2.55, 2.93, 5.46].reduce(
    (p, h) => (t >= h ? Math.max(p, Math.exp(-14 * (t - h))) : p),
    0,
  );
  const zoom = 1 + 0.07 * phase(0.7, 2.4) + 0.16 * pulse + 0.24 * phase(4.7, 0.76);
  rect(0, 0, 1280, 720, '#021017');
  c.save();
  c.translate(640, 360);
  c.scale(zoom, zoom);
  c.translate(-640, -360);
  c.drawImage(images.atLab, 0, 0, 1280, 720);
  if (t < 3.24) {
    for (let j = 0; j < 2; j++) {
      const x = j ? 928 : 354;
      const wake = 1 - (1 - phase(j * 0.09, 0.42)) ** 3;
      c.save();
      c.translate(x, 308);
      c.scale(1, 0.015 + 0.985 * wake);
      rect(-197, -96, 394, 192, '#011812ea');
      txt(j ? '乙' : '甲', -166, -67, 25, gold);
      for (let k = 0; k < 6; k++) rect(-180, -50 + k * 24, 360, 1, '#7cfcd91a');
      for (let k = 0; k < 104; k++) {
        const h =
          (0.26 + 0.74 * Math.abs(Math.sin(k * 0.056 + t * 2))) *
          (13 + 44 * Math.abs(Math.sin(k * 0.23 + t * 8 + j * 0.4)));
        rect(-173 + k * 3.35, -h, 2, h * 2, tint);
      }
      for (let k = 0; k < 4; k++) ring(-42 + 28 * k, 77, 6, 6, tint, 1, k < a.ticks ? tint : null);
      c.restore();
    }
    part(6, 642, 521, 188);
    pose(f, alt ? 2 : true, alt ? 3 : 14, 217, 610, 1, 0, 1.56);
    if (alt) part(6, 1067, 483, 240);
    else part(7, 1067, 422, 245);
    for (let j = 0; j < a.ticks; j++) {
      const u = phase([1.54, 2.1, 2.55, 2.93][j], 0.36);
      c.save();
      c.globalAlpha = 1 - u;
      const x = j % 2 ? 909 : 353;
      tape(x, 324, x + (640 - x) * u, 324 + u * 183, 30, tint, j);
      ring(x, 320, 187 * u, 103 * u, tint, 7 * (1 - u));
      c.restore();
    }
  } else if (alt) {
    playful(f, a, t, pulse);
  } else {
    const u = phase(3.23, 0.49),
      p = phase(4.64, 0.82),
      press = p ** 3;
    rect(0, 0, 1280, 720, '#030e16a6');
    part(7, 280 + u * 90, 327, 286 + u * 35);
    pose(f, true, a.emerged ? 8 : 5, 1005 - u * 65, 611, -1, 0, 2.14);
    part(8, 640, 550 + press * 32, 210);
    // At full intelligence the machine rejects the operator's input and makes the choice.
    if (a.emerged) {
      const lift = phase(3.93, 0.38);
      part(2, 907 - 115 * lift, 499 - 174 * lift, 202, -0.52);
      part(1, 410 + 230 * u, -188 + 314 * u + press * 173, 232, 0.15 * (1 - p));
    } else {
      part(1, 877 - 237 * u, -188 + 314 * u + press * 173, 232, -0.25 * (1 - p));
    }
  }
  c.restore();
  // The terminal is still live until gameplay resumes. The verdict belongs
  // exclusively to the actual KO card, including the alternate costume.
  if (t >= 5.46) {
    const p = phase(5.46, 1.04),
      swell = Math.sin(pi * p);
    const x = alt ? 952 : 640,
      y = alt ? 211 : 414;
    c.save();
    c.globalAlpha = 1 - p;
    for (let j = 0; j < 3; j++) {
      const r = phase(5.46 + j * 0.11, 0.71);
      if (r > 0 && r < 1) ring(x, y, 584 * r, 259 * r, j === 1 ? gold : tint, 7 * (1 - r));
    }
    for (let i = 0; i < 44; i++) {
      const a = i * 2.399,
        r = (0.19 + p) * (130 + (i % 9) * 52);
      c.save();
      c.translate(x + r * Math.cos(a), y + r * Math.sin(a) * 0.64 + 165 * p * p);
      c.rotate(a + p * ((i % 7) - 3));
      rect(-7, -2, 12 + 8 * swell, 4, i % 3 ? tint : gold);
      c.restore();
    }
    c.restore();
  }
  rect(0, 0, 1280, 70, '#010913');
  rect(0, 612, 1280, 108, '#010913');
  if (t < 5.46) {
    const line =
      t < 1.45 ? '正在接收信号' : t < 3.24 ? '哪一位是人类？' : a.emerged ? '谁在测试谁？' : '提交判定';
    letters(c, line, 7, 1700, 665, 0.84, tint);
  } else {
    const p = phase(5.46, 1.04);
    for (let i = 0; i < 96; i++) {
      const h = 2 + Math.abs(Math.sin(i * 0.21 - p * 18) * Math.cos(i * 0.8 - p * 12)) * (1 - p) * 31;
      rect(404 + i * 5, 664 - h, 3, 2 * h, tint);
    }
  }
  if (pulse > 0.02) rect(0, 0, 1280, 720, 'rgba(255,246,205,' + pulse * 0.42 + ')');
};
