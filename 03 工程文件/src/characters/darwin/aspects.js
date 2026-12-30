'use strict';
// Tight source rectangles exclude the adjacent effect's glow. Nose points right.
const crops = [
  [0, 110, 404, 207],
  [413, 98, 416, 231],
  [837, 111, 414, 195],
  [0, 475, 406, 298],
  [414, 492, 419, 253],
  [840, 470, 414, 288],
  [0, 922, 415, 217],
  [424, 884, 400, 288],
  [838, 911, 416, 240],
  [0, 36, 403, 335],
  [415, 70, 411, 306],
  [840, 41, 411, 344],
  [5, 419, 404, 397],
  [419, 457, 408, 270],
  [835, 438, 419, 357],
  [0, 882, 409, 313],
  [422, 835, 398, 388],
  [835, 840, 419, 365],
];
const unit = (x) => Math.max(0, Math.min(1, x));
function spirit(id, x, y, w, angle = 0, alpha = 1) {
  if (w < 1 || alpha <= 0) return;
  const [l, t, b, h] = crops[id],
    height = (w * h) / b;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.globalAlpha *= unit(alpha);
  c.drawImage(id < 9 ? images.daAspects : images.daAdapt, l, t, b, h, -w / 2, -height / 2, w, height);
  c.restore();
}
// Leave the transformed limbs visible. Wake, ripples and talon scratches
// radiate from the contact instead of painting a second animal on top.
function slash(x, y, angle, len, bend, width, color) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.53, bend, len, 0);
  c.quadraticCurveTo(len * 0.45, bend + width, 0, 0);
  c.fillStyle = color;
  c.fill();
  c.restore();
}
function rake(x, y, u, angle) {
  for (let i = 0; i < 3; i++) {
    const k = unit(u * 2 - i * 0.094),
      X = x + 17 * i + 36 * k,
      Y = y - i * 8 + 85 * k;
    slash(X, Y, angle + 0.09 * i, 149 - 61 * k, -61, 16, '#bc5617');
    slash(X + 2, Y, angle + 0.09 * i, 144 - 61 * k, -60, 10, '#fff5c0');
  }
}
function foam(x, y, u, angle) {
  for (let i = 0; i < 4; i++)
    slash(
      x + 11 * i + u * 26,
      y + 7 * i,
      angle - 0.25 * u,
      159 - i * 12,
      -76 + u * 84,
      19 - 3 * i,
      ['#178eceae', '#61e4ff', '#ffffff', '#dbffff'][i],
    );
  spray(x + 119, y, u);
}
function stomp(x, y, u) {
  for (let j = 0; j < 2; j++) ring(x, y, 27 + 66 * u - j * 16, 6 + 15 * u - j * 4, '#c5ff82', 3 * (1 - u));
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    slash(x + Math.cos(a) * u * 79, y - 29 * u * (i % 3), a + u * 4, 19, 6, 9, i % 2 ? '#e7ff85' : '#319f3f');
  }
}
function seeds(x, y, u, size) {
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      r = size * (0.4 + 0.1 * (i % 7)) * u;
    const dx = x + Math.cos(a) * r,
      dy = y + Math.sin(a) * r * 0.6 - 132 * u * (1 - u);
    ring(dx, dy, 6, 3, '#872039', 1, '#ff5442', a + u * 4);
    ring(dx - 1, dy - 1, 2, 1, null, 0, '#fff3b8', a);
  }
}
function feathers(x, y, u) {
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      r = 32 + 93 * u;
    c.save();
    c.translate(x + r * Math.cos(a), y + r * Math.sin(a) * 0.7 + 38 * u * u);
    c.rotate(a - u * 3);
    path(
      [
        [-23, 0],
        [3, -6],
        [20, -3],
        [11, 0],
        [16, 2],
        [1, 5],
      ],
      '#ffe7a7',
      '#985519',
      1,
    );
    rect(-25, -1, 41, 1, '#fff7dc');
    c.restore();
  }
}
function spray(x, y, u, amount = 10) {
  for (let i = 0; i < amount; i++) {
    const a = ((i + 0.5) * Math.PI) / amount,
      r = (48 + 11 * (i % 6)) * u;
    ring(x + Math.cos(a) * r, y - Math.sin(a) * r + 52 * u * u, 3, 7, '#a8faff', 1, '#1ac6e990', 1.57 - a);
  }
}
// Contact point and arc differ on every beat. Use the recorded form, never
// the next evolution, which is already live during the third hit.
function imprint(p, u, y) {
  const w = p.w,
    n = p.n,
    s = Math.sin(u * Math.PI),
    tip = w - 7 + 5 * s;
  const a = u * u,
    back = 1 - u;
  c.save();
  c.globalAlpha *= 0.98 - a * 0.62;
  switch (p.form) {
    case 0:
      if (n === 1) spirit(0, tip - 69, y, 138, -0.12);
      if (n === 2)
        for (let i = -1; i <= 1; i++)
          spirit(0, tip - 49 - 22 * Math.abs(i), y + i * (11 + 46 * u), 96, i * 0.36);
      if (n === 3)
        for (let i = 0; i < 6; i++) {
          const theta = (i * Math.PI) / 3 + u * 0.8;
          spirit(0, tip - 52 + 43 * s * Math.cos(theta), y + 52 * s * Math.sin(theta), 82, theta);
        }
      break;
    case 1:
      if (n === 1) foam(68, -95, u, -0.58);
      if (n === 2) {
        foam(59, -61, u, 0.21);
        ring(129, -6, 94 * s + 8, 16 * s + 2, '#93f3ff', 2);
      }
      if (n === 3) {
        for (let i = 0; i < 3; i++)
          ring(
            tip - 37 + i * 21 + 31 * u,
            y,
            9 + 13 * u,
            20 + s * 42 - i * 4,
            i === 1 ? '#fff8ca' : '#ff6e33',
            4,
          );
        spray(tip, y, u);
      }
      break;
    case 2:
      if (n === 1) stomp(tip - 39, -13, u);
      if (n === 2)
        for (let i = -2; i <= 2; i++)
          slash(105, -99, -0.22 + i * 0.14, 98 + 12 * s, i * 17, 11, i % 2 ? '#f6ffaf' : '#84cc3a');
      if (n === 3)
        for (const d of [-1, 1]) {
          slash(79, y + d * (29 - 21 * s), d * (0.35 - 0.42 * s), 144, d * 21, -d * 12, '#fff1bc');
          for (let i = 0; i < 6; i++)
            slash(113 + i * 16, y + d * (27 - 18 * s + i * 3), -d * 1.33, 17 + s * 5, 4, 6, '#ffd584');
        }
      break;
    case 3:
      if (n === 1) {
        slash(70, -187, 0.45, 141, 31 - 92 * u, 16, '#ffe8aa');
        feathers(134, y, u);
      }
      if (n === 2) rake(98, -196, u, 1.04);
      if (n === 3) {
        for (let i = 0; i < 5; i++)
          slash(
            67,
            -51 + i * 7,
            -0.9 + i * 0.067 - u * 0.44,
            213 - i * 11,
            106,
            20 - i * 3,
            i % 2 ? '#ffb937' : '#fffce8',
          );
        feathers(143, y, u);
      }
      break;
    case 4:
      spirit(n === 1 ? 15 : 16, tip - 78, n === 1 ? -102 : -64, 155, n === 1 ? -0.6 + u : -0.65 * back);
      break;
    case 5:
      if (n === 1) spirit(5, tip - 76, y, 152, -0.12);
      if (n === 2) for (let i = 0; i < 3; i++) spirit(12, 83 + i * 46, -41 - 28 * s - i * 19, 90 + i * 9);
      if (n === 3) {
        spirit(5, tip - 107, y + 16, 221, -0.16);
        spray(tip - 64, y, u);
      }
      break;
    case 6:
      if (n === 1) spirit(13, tip - 93, y, 186, -0.21);
      if (n === 2) spirit(6, tip - 76, y, 155, 0.47 * back);
      if (n === 3)
        for (let i = 0; i < 3; i++) spirit(6, 96 + i * 26, -45 - i * 25 - 45 * s, 164, -0.9 + i * 0.18);
      break;
    case 7:
      if (n === 1) spirit(7, tip - 72, y, 144, 0.17);
      if (n === 2) {
        spirit(14, tip - 55, y, 110);
        seeds(tip - 40, y, u, 84);
      }
      if (n === 3) spirit(7, tip - 74, y + 54 * back, 192 + 21 * s, -1.13 + u * 0.35);
      break;
    case 8:
      if (n === 1) spirit(8, tip - 93, -38, 194, -0.08);
      if (n === 2)
        for (let i = 0; i < 3; i++) spirit(8, tip - 86 - 15 * i, -54 - 42 * i, 147, -0.62 + 0.32 * i);
      break;
  }
  c.restore();
}
function skill(f, a) {
  const t = a.t,
    u = unit(t / a.len),
    beat = unit((t - a.at + 0.08) / 0.18);
  c.save();
  c.translate(f.x, f.y - f.z);
  c.scale(f.d, 1);
  c.globalAlpha *= unit((a.len - t) * 9);
  switch (a.k) {
    case 'drift':
      if (!a.back)
        for (let j = 0; j < 3; j++)
          spirit(0, 69 - 81 * j, -89 + 37 * Math.sin(19 * t + j * 2), 182, 0, 0.95 - j * 0.22);
      break;
    case 'mantis':
      if (!a.done) {
        const r = unit(t / 0.33);
        ring(115, -116, 64 - 42 * r, 57 - 34 * r, '#d4faff', 3);
        spray(103, -108, r, 7);
        if (r > 0.65) for (let i = 0; i < 3; i++) ring(141 + i * 27, -115, 8, 44 - i * 7, '#ffdc8a', 3);
      }
      break;
    case 'fin':
      foam(-36, -31, u, -0.09);
      slash(21, -48, -0.28, 156, 74, 26, '#a6f6ff');
      spray(-67, -10, u);
      break;
    case 'leap':
    case 'dive':
      if (!a.done)
        for (let j = -1; j <= 1; j++)
          slash(
            -19,
            -12 + j * 9,
            a.k === 'dive' ? -2.48 : 2.4 + 1.24 * unit(t / a.at),
            112 + 35 * j,
            29,
            10,
            '#bef551bc',
          );
      break;
    case 'perch':
      for (let i = 0; i < 4; i++)
        ring(21 + 12 * i, -146 + 5 * Math.cos(i * 2), 5, 8, '#459e37', 2, '#cdf451');
      break;
    case 'roll':
      if (a.caught != null) {
        c.translate(0, -80);
        c.rotate((t - a.caught) * 9.8);
        for (let i = 0; i < 3; i++) {
          c.rotate(2.094);
          slash(-86, -64, -0.21, 159, -84, 18, '#dfff7f');
        }
      } else if (!a.done)
        for (let d of [-1, 1])
          slash(111, -114 + d * 26, d * (0.42 - 0.55 * beat), 147, d * 31, 10, '#fff49b');
      break;
    case 'rhino':
      if (a.done)
        for (let i = 0; i < 4; i++)
          slash(
            89,
            -70 + i * 8,
            -1.26 - i * 0.062,
            146 + 41 * beat,
            75,
            15 - i * 2,
            i % 2 ? '#fff4ae' : '#d59746',
          );
      for (let i = 0; i < 9; i++) {
        const v = (i * 0.618 + t * 3) % 1;
        slash(
          -75 - v * 108,
          -(28 + i * 5) * 4 * v * (1 - v),
          i + t * 9,
          21 - 14 * v,
          14,
          15,
          i % 2 ? '#a47952' : '#e8c49a',
        );
      }
      break;
    case 'eagle':
      feathers(-62, -134, (t * 2) % 1);
      break;
    case 'swoop':
      if (!a.done && a.caught == null) rake(82, -137, u, 0.86);
      break;
    case 'mesh':
      spirit(12, 0, -48, 130 * unit(t * 6), 0, 0.84);
      break;
    case 'fern':
      spirit(13, a.r * 0.71, -69, Math.min(167, a.r * 0.63), -0.23 + 0.2 * Math.sin(a.r / 60));
      break;
    case 'timber':
      spirit(6, (a.x - f.x) * f.d, -95 * beat, 312 * beat, -Math.PI / 2);
      break;
    case 'bloom':
      if (!a.done) {
        const r = unit(t / 0.075),
          x = 234 * r;
        slash(21, -56, -0.22, x, 85, 32, '#58a849');
        spirit(7, x, -114, r * 335, 0.12 * Math.cos(t * 14));
      }
      break;
    case 'emerge':
      spirit(8, 58, -51, 243, -1.42 * beat);
      break;
    case 'rest':
      for (let i = 0; i < 4; i++) {
        const angle = t * 3 + i * 1.57;
        spirit(8, 95 * Math.cos(angle), -65 + 32 * Math.sin(angle), 76, -0.5 * Math.cos(angle), 0.8);
      }
      break;
  }
  c.restore();
}
module.exports = { spirit, imprint, skill, seeds, spray, feathers };
