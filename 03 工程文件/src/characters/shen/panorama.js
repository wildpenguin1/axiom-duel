'use strict';
const { glyph } = require('./book.js');
const { bronze, colors } = require('./ink.js');
const { pose, sweep, coal } = require('./motion.js');
const { sin, cos, min, max, exp } = Math;
const ivory = '#ffefbc',
  brass = '#f8c260',
  jade = '#67e8ce';
const unit = (x) => min(1, max(0, x));
const ease = (x) => 1 - (1 - unit(x)) ** 3;
const frac = (i) => (((sin(i * 14.221) * 1628.777) % 1) + 1) % 1;

function stars(t) {
  for (let i = 0; i < 130; i++) {
    const x = 1280 * frac(i * 5.15),
      y = 310 * frac(i + 105);
    c.globalAlpha = 0.55 + 0.44 * cos(4 * t + i);
    rect(x, y, 1 + (i % 3), 1 + (i % 3), ivory);
  }
  c.globalAlpha = 1;
}
function tide(t, phase, amount) {
  const y = 590 + phase * 39 - amount * 138;
  const border = [];
  for (let x = -100; x <= 1390; x += 10) {
    const v = sin(x * 0.03 - t * 5 + phase) * 11 + sin(x * 0.006 - t * 3) * 29;
    border.push([x, y + v * (0.26 + amount) + 5 * sin(x * 0.055 + phase + t * 3)]);
  }
  path([...border, [1400, 850], [-110, 850]], grad(y, 745, phase ? '#10434ace' : '#258884b7', '#031628ed'));
  path(border, null, phase ? brass : '#c0ffe5', 2.4);
  for (let i = 0; i < 27; i++) {
    const x = 1480 * frac(i + 17) - 96 + 33 * sin(i + t * 3);
    const yy = y + 100 * frac(81 + i) + 24;
    ring(x, yy, 32 + 41 * frac(i * 1.33), 4, i % 4 ? '#d7ffea88' : brass, 1.3, null, 0.01, 2.55);
  }
}
function ridge(x, y, w, h, seed) {
  const crest = [];
  for (let j = -21; j <= 21; j++) {
    const v = j / 21,
      d = frac(seed + j * 2.7);
    crest.push([x + w * (v * 0.54 + 0.14 * (1 - v * v)), y - h * (1 - v * v) ** 1.7 * (0.83 + 0.17 * d)]);
  }
  path(crest, grad(y - h, y, '#194343', '#091a25'), brass, 1.8);
  for (let j = 3; j < 37; j++) {
    const [ax, ay] = crest[j];
    const dx = 20 + 44 * frac(seed + j);
    path(
      [
        [ax, ay + 2],
        [ax - dx * 0.55, ay + (y - ay) * 0.32],
        [ax - dx, ay + (y - ay) * 0.75],
      ],
      null,
      j % 4 ? '#6b9e8966' : '#ffd58685',
      1 + (j % 3),
    );
  }
}
module.exports = function panorama(t) {
  const hero = game.f.find((f) => f.a?.k === 'sea'),
    a = hero.a,
    foe = game.f[1 - hero.id];
  const [fire, flood, light, sound, burst, mirror, gale, echo] = a.counts;
  const times = [0.78, 1.46, 2.09, 2.76, 3.72];
  const hit = times.map((s) => (t < s ? 0 : exp(-(t - s) * 7)));
  const force = hit.reduce((n, x) => n + x, 0) + hit[4] * 0.75;
  const water = ease((t - 0.15) * 1.4) * (1 - ease((t - 2.58) * 1.65));
  const rise = ease((t - 2.51) * 1.18);
  const surge = sin(unit((t - 3.17) / 1.02) * pi);
  const x = 833 + 62 * sin(t * 3.2) * water + 40 * rise;
  const y = 568 - 135 * water - 158 * rise - 79 * surge - 27 * force;
  c.save();
  c.translate(640 + 8 * force * sin(t * 121), 360 + 10 * force * cos(t * 109));
  c.scale(1.05 + 0.053 * surge, 1.05 + 0.053 * surge);
  c.translate(-640, -360);
  c.drawImage(images.skCove, -18, -10, 1316, 740);
  stars(t);
  // The bronze graduations turn against a fixed sky.
  c.save();
  c.translate(855, 176);
  c.rotate(t * 0.26);
  for (let j = 0; j < 96; j++) {
    c.rotate(tau / 96);
    rect(-1, 196, 1.7, j % 8 ? 5 : 18, '#ffd782bd');
  }
  ring(0, 0, 194, 194, ivory, 1.2);
  ring(0, 0, 206, 206, '#fabf5aa8', 0.82);
  c.restore();
  if (mirror) bronze(1040, 351, 104, t * 0.5, hit[1] > 0.4);
  if (gale)
    for (let j = 0; j < 9; j++) sweep(x, 563 - j * 41, 89 + j * 18, 28, t * 9 + j, 5, 18, '#23846c80', jade);
  tide(t, 0, water);
  for (let i = 0; i < 7; i++) {
    const q = ease((t - 2.36 - 0.089 * i) * 1.9);
    if (q) ridge(661 + (-1) ** i * i * 94, 718, 462, q * (268 + frac(i) * 171), i + 1);
  }
  const heroX = 273;
  ring(heroX, 574, 161, 16, '#e2be77', 2, '#072431bd');
  for (let j = 0; j < 4; j++) ring(heroX, 577, 170 + j * 11, 19 + 3 * j, '#fddb9486', 1, null, 0, pi * 1.3);
  // A measured lift of the hand, a single stroke, and a return to stillness.
  const key = t < 0.52 || t > 4.14 ? 'skWalk' : t < 2.34 ? 'skCast' : t < 3.41 ? 'skWalk' : 'skBrush';
  const i =
    t < 0.52
      ? 2
      : t < 1.15
        ? 5
        : t < 1.82
          ? 2
          : t < 2.34
            ? 6
            : t < 3.41
              ? 2
              : t < 3.63
                ? 0
                : t < 3.94
                  ? 1
                  : t < 4.14
                    ? 11
                    : 0;
  c.save();
  c.translate(heroX, 574);
  c.scale(1.34, 1.34);
  pose({ x: 0, y: 0, z: 0, d: 1 }, key, i);
  c.restore();
  if (fire)
    for (let j = -2; j <= 2; j++)
      coal(x + 66 * j, 666 - 82 * water, (1.75 + 0.41 * fire) * (1 + 0.28 * sin(t * 7 + j)), t + j);
  c.save();
  c.translate(x, y);
  c.rotate(-0.16 - 0.38 * surge);
  c.scale(1.08, 1.08);
  viewFor(foe).draw({ ...foe, x: 0, y: 0, z: 0, d: -1 });
  c.restore();
  if (water > 0)
    for (let j = 0; j < 4 + flood; j++) {
      const p = unit((t - 0.2 - j * 0.16) * 1.38);
      const across = 244 + p * (660 + j * 65);
      const h = (155 + flood * 23 + j * 14) * water;
      sweep(across, 526, 187, h, pi * 0.85, 4.6, 41, '#095467d9', j % 2 ? ivory : jade);
      sweep(across - 6, 532, 184, h, pi * 0.84, 3.5, 13, '#168e94', ivory);
    }
  const ray = sin(pi * unit((t - 1.24) / 0.59));
  if (ray > 0)
    for (let j = -light; j <= light; j++) {
      const dx = j * 139,
        w = (ray * 27) / (1 + Math.abs(j) * 0.52);
      path(
        [
          [x + dx - w, -52],
          [x + dx + w, -52],
          [x + 2 * w, 588],
          [x - 2 * w, 588],
        ],
        '#ffc059a8',
      );
      path(
        [
          [x + dx, 0],
          [x, 588],
        ],
        null,
        ivory,
        w * 0.61,
      );
    }
  for (const [j, start] of times.entries()) {
    const q = unit((t - start) / (j === 4 ? 0.86 : 0.69));
    if (!q || q === 1) continue;
    const radius = 38 + ease(q) * (j === 4 ? 377 + burst * 38 : 135);
    c.save();
    c.globalAlpha = 1 - q;
    const count = 2 + (j === 2 ? sound * 2 : j === 4 ? echo * 2 : 0);
    for (let m = 0; m < count; m++)
      ring(x, y - 89, radius + m * 19, radius + m * 19, j === 2 ? jade : ivory, m ? 2 : 7);
    for (let n = 0; n < (j === 4 ? 103 : 37); n++) {
      const a = n * 14.5,
        r = radius * (0.52 + 0.93 * frac(n)),
        dx = r * cos(a),
        dy = r * sin(a);
      path(
        [
          [x + dx * 0.79, y - 89 + dy * 0.79],
          [x + dx, y - 89 + dy],
        ],
        null,
        n % 2 ? brass : ivory,
        1 + (n % 4),
      );
    }
    c.restore();
  }
  if (surge > 0) {
    sweep(656, 408, 581, 168, pi * 0.78, 4.02 * surge, 58, '#061722df', brass);
    sweep(662, 424, 585, 178, pi * 0.78, 4.01 * surge, 19, '#dca3439a', ivory);
  }
  tide(t, 1, water * 0.62);
  for (let n = 0; n < 119; n++) {
    const q = frac(n * 0.22 + t * 0.48);
    const ax = 378 + frac(n + 15) * 788,
      ay = 628 - q * (108 + 380 * water + 349 * surge);
    ring(ax + 56 * sin(n + q * 5), ay, 1 + 4 * (1 - q), 2, null, 0, n % 4 ? ivory : jade, n);
  }
  c.restore();
  for (let j = 0; j < a.pages.length; j++) {
    const n = a.pages[j],
      px = 640 + (j - (a.pages.length - 1) * 0.5) * 65;
    const r = 22 + 9 * hit[j];
    ring(px, 649, r, r, colors[n], 1.8, '#051722ec');
    txt(glyph[n], px, 649, r * 1.24, colors[n], 'center', true);
  }
  c.save();
  c.globalAlpha = unit(0.43 * force + 0.85 * unit(1 - t * 4) + ease((t - 4.32) * 3.3));
  rect(0, 0, 1280, 720, ivory);
  c.restore();
};
