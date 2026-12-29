'use strict';
const { bolt, glow } = require('./effects.js');
const sat = (v) => Math.min(1, Math.max(0, v));
const places = [
  [-72, 41],
  [-88, 41],
  [-102, 23],
  [-75, 6],
  [-48, -18],
  [-65, -34],
  [-4, 53],
  [10, 49],
  [32, 31],
  [37, 55],
  [2, 6],
  [28, -26],
  [45, 27],
  [70, 32],
  [91, 23],
  [105, 44],
  [123, 32],
  [141, 36],
  [118, -3],
  [148, -32],
];
const links = [
  [0, 1],
  [1, 2],
  [0, 6],
  [0, 3],
  [2, 3],
  [3, 4],
  [3, 5],
  [6, 7],
  [6, 8],
  [4, 5],
  [4, 10],
  [6, 10],
  [7, 8],
  [7, 9],
  [8, 10],
  [10, 11],
  [8, 11],
  [8, 12],
  [9, 12],
  [9, 13],
  [12, 13],
  [11, 14],
  [13, 14],
  [13, 15],
  [14, 15],
  [14, 16],
  [15, 16],
  [16, 17],
  [16, 18],
  [18, 19],
  [11, 19],
];
// Build a latitude-strip projection once. Animated UV offsets, projected cities
// and arc endpoints all use the same longitude and orthographic projection.
const R = 350;
let strips;
function surface(lon) {
  const img = images.teEarth;
  if (!strips) {
    strips = [];
    for (let y = -R; y < R; y += 4) {
      const lat = Math.asin((y + 2) / R),
        h = R * Math.cos(lat);
      for (let j = -8; j < 8; j++) {
        const t = (j * pi) / 16;
        strips.push([
          Math.max(3, (img.height * (Math.asin((y + 4) / R) - Math.asin(y / R))) / pi),
          y,
          h * Math.sin(t),
          h * (Math.sin(t + pi / 16) - Math.sin(t)),
          j / 32,
          lat / pi + 0.5,
        ]);
      }
    }
  }
  const offset = 0.5 + lon / tau;
  for (const [ht, y, x, w, u, v] of strips)
    c.drawImage(
      img,
      img.width * (offset + u),
      img.height * v - ht / 2,
      img.width / 32,
      ht,
      x,
      y,
      w + 0.8,
      4.6,
    );
}
function city([lng, lat], lon) {
  const angle = (lng * pi) / 180 - lon,
    h = (lat * pi) / 180;
  return [R * Math.sin(angle) * Math.cos(h), -R * Math.sin(h), Math.cos(angle) * Math.cos(h)];
}
function earth(t) {
  const u = sat((t - 1.38) / 1.64),
    flash = sat((t - 2.62) / 0.28),
    zoom = 1.12 + 5 * (1 - sat(u * 3.4)) ** 3 + 7 * sat((u - 0.81) / 0.19) ** 3;
  rect(0, 0, 1280, 720, grad(0, 720, '#000213', '#132352'));
  for (let j = 0; j < 260; j++) rect((j * 61.33) % 1280, (j * j * 2.56) % 720, 1 + (j % 2), 1, '#f6ffffbd');
  const lon = -0.92 + 1.86 * u - 0.55 * flash;
  const pos = places.map((p) => city(p, lon));
  c.save();
  c.translate(640, 422 + 60 * (zoom - 1));
  c.rotate(-0.22);
  c.scale(zoom, zoom);
  ring(0, 0, R + 5, R + 5, '#155aff57', 32);
  ring(0, 0, R + 2, R + 2, '#61bfffad', 10);
  c.save();
  ring(0, 0, R, R, null);
  c.clip();
  surface(lon);
  const shade = c.createRadialGradient(45, -78, 90, 0, 0, R);
  shade.addColorStop(0, '#07204711');
  shade.addColorStop(0.82, '#03073593');
  shade.addColorStop(0.98, '#129cff6b');
  shade.addColorStop(1, '#e5ffff');
  rect(-R, -R, 2 * R, 2 * R, shade);
  c.restore();
  ring(0, 0, R, R, '#a6eeff', 2);
  const flow = sat((u - 0.08) * 1.65);
  for (let i = 0; i < links.length; i++) {
    const [a, b] = links[i],
      A = pos[a],
      B = pos[b],
      p = sat(flow * links.length - i);
    if (!p || A[2] < -0.08 || B[2] < -0.08) continue;
    const [x, y] = A,
      [X, Y] = B;
    const height = Math.min(145, Math.hypot(X - x, Y - y) * 0.4);
    const cx = (x + X) / 2 + (x + X) * 0.055,
      cy = (y + Y) / 2 - height;
    const pathAt = (k) => [
      (1 - k) ** 2 * x + 2 * k * (1 - k) * cx + k * k * X,
      (1 - k) ** 2 * y + 2 * k * (1 - k) * cy + k * k * Y,
    ];
    const col = i % 4 === 1 ? '#ffbe54' : '#45ddff';
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + (cx - x) * p, y + (cy - y) * p, ...pathAt(p));
    for (const [w, ink] of [
      [5, col + '55'],
      [1.5, col],
      [0.65, '#ffffff'],
    ]) {
      c.lineWidth = w;
      c.strokeStyle = ink;
      c.stroke();
    }
    const progress = (t * 2 + i * 0.21) % 1;
    glow(...pathAt((flash ? 1 - progress : progress) * p), 10, col);
    glow(x, y, 16, col);
    if (p >= 1) glow(X, Y, 14, col);
    if (flash && a < 10) bolt(X, Y, ...pos[0].slice(0, 2), '#7df6ff', 1.6, t + i, true);
  }
  for (let i = 0; i < 3; i++) {
    const k = (u * 3 + i / 3) % 1;
    c.globalAlpha = (1 - k) * 0.6;
    ring(pos[0][0], pos[0][1], k * 365, k * 365, '#9fffff', 1.4);
  }
  c.restore();
}
module.exports = earth;
