'use strict';
const { pose } = require('./motion.js');
const { ribbon, grass, burst } = require('./effects.js');
const unit = (t) => Math.min(1, Math.max(0, t));
function possibilities(t, flora) {
  const col = flora ? '#acff79' : '#ffbd58';
  const progress = unit((t - 0.62) / 1.84),
    fade = unit((t - 2.46) / 0.54);
  c.save();
  c.translate(640, 660);
  const scale = 1.14 - 0.31 * unit(t - 1.6);
  c.scale(scale, scale);
  c.globalCompositeOperation = 'lighter';
  // A binary tree grown in nine waves. Only one path survives the extinction.
  function fork(x, y, angle, r, n, seed, alive) {
    const u = unit(progress * 10 - n);
    if (!u) return;
    const dx = Math.sin(angle) * r * u,
      dy = -Math.cos(angle) * r * u;
    c.globalAlpha = alive ? 0.94 : (1 - fade) * (0.43 + 0.29 * Math.sin(seed * 363 + 4 * t));
    const color = alive ? col : n % 2 ? '#65cdda' : '#ead6ae';
    path(
      [
        [x, y],
        [x + dx * 0.38 + 4, y + dy * 0.47],
        [x + dx, y + dy],
      ],
      null,
      color,
      (alive ? 11 : 7) / (1 + n * 0.7),
    );
    if (n === 9 || u < 1) {
      ring(x + dx, y + dy, 3, 3, null, 0, color);
      return;
    }
    for (let j of [-1, 1]) {
      const a = angle * 0.72 + j * (0.46 + 0.25 * Math.sin(seed * 72 + n));
      fork(
        x + dx,
        y + dy,
        a,
        r * 0.837,
        n + 1,
        seed * 2 + j,
        alive && j === (n % 2 ? -1 : 1) * (flora ? -1 : 1),
      );
    }
  }
  fork(0, 0, 0, 119, 0, 1, true);
  c.restore();
}
function cutscene(t) {
  const f = game.f.find((v) => v.a?.k === 'origin'),
    o = game.f[1 - f.id];
  const flora = f.flora,
    col = flora ? '#ddff85' : '#ffc15b';
  c.save();
  c.globalAlpha = unit(t / 0.26);
  const zoom = 1 + 0.36 * (1 - unit(t / 0.92)) + 0.1 * unit(t - 2.2);
  c.drawImage(images.daOcean, 640 * (1 - zoom), 360 * (1 - zoom), 1280 * zoom, 720 * zoom);
  if (t < 1.22) {
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) {
      let x = 640,
        y = 345;
      for (let n = 0; n < 3; n++) {
        const r = unit((t - 0.31 - n * 0.15) / 0.18) * (103 - n * 21) * (i & (1 << n) ? -1 : 1);
        x += Math.cos(n * 2.25) * r;
        y += Math.sin(n * 2.25) * r;
      }
      c.globalAlpha = unit((1.22 - t) * 3) * 0.62;
      ring(x, y, 25, 25, col, 2, '#56352471');
      ring(x, y, 10, 10, null, 0, col);
    }
    c.globalCompositeOperation = 'source-over';
  }
  if (t > 0.62) possibilities(t, flora);
  if (t > 0.9 && t < 2.92) {
    const pool = flora ? [2, 4, 5, 9] : [1, 4, 7, 4];
    for (let i = 0; i < 4; i++) {
      const u = unit((t - 0.9 - 0.345 * i) / 0.18),
        x = 167 + i * 312;
      if (!u) break;
      c.save();
      c.globalAlpha = u * unit((2.92 - t) * 3);
      const active = t < 1.32 + i * 0.345;
      if (!active) c.globalAlpha *= 0.33;
      const r = 130 * u;
      ring(x, 303, r, r, active ? col : '#91b6bc', 2, '#062125cf');
      c.clip();
      if (!flora && i === 3) pose('Talon', pool[i], x - 26, 404, 1, 1.08);
      else pose(flora ? 'Grove' : 'Beast', pool[i], x - 18, 404, 1, 1.18);
      c.restore();
    }
  }
  if (t > 2.66) {
    const u = unit((t - 2.66) / 0.46),
      hit = unit((t - 3.7) / 0.49);
    c.globalAlpha = u;
    rect(0, 0, 1280, 720, '#061115a1');
    c.translate(640, 399);
    c.scale(f.d, 1);
    const z = 1 + 0.14 * u + 0.2 * hit;
    c.scale(z, z);
    c.translate(-640, -399);
    const x = 861 + hit * 94;
    ring(876, 538, 143, 22, col, 2, '#112421bb');
    viewFor(o).draw({ ...o, x, y: 532, z: 18 + 115 * hit, d: -1, held: 'nature', a: null, stun: 0.1 });
    if (flora) {
      for (let i = 0; i < 9; i++)
        grass(110 + 150 * i, 550 + (i % 3) * 18, 105, 60 + unit((t - 3 - i * 0.07) * 5) * 140, t + i);
      pose('Grove', hit ? 11 : 10, 359, 540, 1, 1.65);
      for (let i = 0; i < 14; i++)
        ribbon(
          x - 206 + i * 26,
          556,
          x + i * 9 - 67,
          543 - 488 * hit,
          76 * hit,
          22,
          i % 2 ? '#9bbc31' : col,
        );
    } else {
      pose('Tools', t < 3.12 ? 0 : t < 3.38 ? 1 : hit > 0.34 ? 3 : 2, 355, 540, 1, 1.72);
      if (hit) {
        ribbon(459, 392, 1250, 328, 14, 20, col);
        burst(492, 389, hit, col);
      }
    }
    if (hit) burst(x, 386, hit, col);
  }
  c.restore();
  if (t > 3.7 && t < 3.8) rect(0, 0, 1280, 720, '#fff7d999');
  rect(0, 0, 1280, 62, '#030c13');
  rect(0, 658, 1280, 62, '#030c13');
}
module.exports = { cutscene };
