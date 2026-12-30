'use strict';
const { field, clamp } = require('../../core/rules.js');
// Precompose one ground layer. Charging reveals more of it without scaling
// existing hyphae or allocating a full-screen surface on every frame.
let mat;
function tissue() {
  if (mat) return mat;
  const w = 1800,
    h = 252;
  const surface = document.createElement('canvas');
  surface.width = w;
  surface.height = h;
  const ctx = surface.getContext('2d');
  const grow = (x, y, width, height, d) => {
    ctx.save();
    ctx.translate(w / 2 + x, h / 2 + y);
    ctx.scale(d, 1);
    ctx.drawImage(images.daMyc, -width / 2, -height / 2, width, height);
    ctx.restore();
  };
  grow(0, 0, 692, 285, 1);
  grow(600, 35, 616, 263, -1);
  grow(-600, -35, 616, 263, -1);
  // Secondary cords join distant colonies across the stone.
  ctx.globalAlpha = 0.8;
  for (const [x, y, r] of [
    [-330, 71, 1],
    [321, -66, -1],
    [-754, 94, -1],
    [720, -101, 1],
  ]) {
    ctx.save();
    ctx.translate(w / 2 + x, h / 2 + y);
    ctx.rotate(0.28 * r);
    ctx.drawImage(images.daMyc, -163, -69, 326, 138);
    ctx.restore();
  }
  mat = surface;
  return mat;
}
const caps = [
  [39, 201, 433, 358],
  [625, 77, 573, 475],
  [149, 847, 250, 222],
  [637, 721, 586, 398],
];
const clusters = [
  [-96, 18, 0, 41],
  [83, -22, 2, 32],
  [177, 39, 3, 40],
  [-235, -37, 1, 60],
  [358, 5, 2, 29],
  [-413, 47, 0, 51],
  [504, -61, 1, 55],
  [-585, -32, 3, 45],
  [704, 59, 0, 45],
  [-785, 48, 2, 30],
  [791, -72, 2, 23],
  [256, -58, 2, 20],
  [-296, 57, 2, 24],
];
function mushrooms(m, add) {
  for (const [dx, dy, i, w] of clusters) {
    const x = m.x + dx,
      y = m.y + dy;
    if (
      x < field.left ||
      x > field.right ||
      y < field.top ||
      y > field.bottom ||
      m.w < Math.abs(dx) ||
      m.h < Math.abs(dy)
    )
      continue;
    const [u, v, sw, sh] = caps[i],
      growth = clamp((m.w - Math.abs(dx)) / 60 + (7 - m.left) * 4, 0, 1);
    const size = growth * (2 - growth) * clamp(m.left * 2, 0, 1);
    add(y, () => {
      const h = ((sh * w) / sw) * size;
      c.save();
      c.translate(x, y);
      ring(0, 0, w * 0.47 * size, 4 * size, null, 0, '#18362977');
      c.rotate(0.033 * Math.sin(3 * game.t + dx));
      c.drawImage(images.daCaps, u, v, sw, sh, -w * 0.5 * size, -h + 2, w * size, h);
      c.restore();
    });
  }
}
// A soft fringe follows the footprint. Build it only when the colony grows,
// and reuse the same surface once the player lets go.
const layers = new WeakMap();
function colony(m) {
  let a = layers.get(m);
  if (!a) {
    const tile = document.createElement('canvas');
    tile.width = 1704;
    tile.height = 248;
    a = { tile, ctx: tile.getContext('2d') };
    layers.set(m, a);
  }
  const { ctx, tile } = a;
  // During expansion reuse the fringe for several ticks. The visible clip
  // and the final resting tile always follow the actual footprint.
  const w = m.left === 7 ? Math.min(838, Math.ceil(m.w / 24) * 24) : Math.ceil(m.w),
    h = m.left === 7 ? Math.min(110, Math.ceil(m.h / 2) * 2) : Math.ceil(m.h);
  if (w === a.w && h === a.h) return tile;
  a.w = w;
  a.h = h;
  ctx.save();
  ctx.translate(852, 124);
  ctx.clearRect(-w - 14, -h - 14, 2 * w + 28, 2 * h + 28);
  const soil = ctx.createLinearGradient(0, -h, 0, h);
  soil.addColorStop(0, '#18625266');
  soil.addColorStop(0.32, '#0b625889');
  soil.addColorStop(0.68, '#134d429a');
  soil.addColorStop(1, '#11655355');
  ctx.fillStyle = soil;
  // Fade the floor tone independently from the roots, which fork into the bare stone.
  ctx.fillRect(-w, -h, 2 * w, 2 * h);
  const edge = (side, spread, fade) => {
    const mask = ctx.createLinearGradient(side ? -w : 0, side ? 0 : -h, side ? w : 0, side ? 0 : h);
    const cut = Math.min(0.47, spread / (side ? 2 * w : 2 * h));
    mask.addColorStop(0, fade);
    mask.addColorStop(cut, 'black');
    mask.addColorStop(1 - cut, 'black');
    mask.addColorStop(1, fade);
    ctx.fillStyle = mask;
    ctx.fillRect(-w, -h, 2 * w, 2 * h);
  };
  ctx.globalCompositeOperation = 'destination-in';
  edge(true, 47, '#0000');
  edge(false, 27, '#0000');
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(tissue(), 900 - w, 126 - h, w * 2, h * 2, -w, -h, w * 2, h * 2);
  ctx.globalCompositeOperation = 'destination-in';
  edge(true, 24, '#0002');
  edge(false, 14, '#0002');
  ctx.globalCompositeOperation = 'source-over';
  for (const d of [-1, 1]) {
    for (const side of [false, true]) {
      const length = side ? h : w,
        r = side ? w : h;
      ctx.save();
      if (side) ctx.rotate(pi / 2);
      // Anchor the tips to the arena. New tips appear at the front
      // instead of sliding the existing ones sideways during a charge.
      for (let n = -Math.ceil(length / 31); n <= Math.ceil(length / 31); n++) {
        const phase = n * 83 + d * 9 + (side ? 3 : 0);
        const i = n * 31 + Math.cos(phase) * 7,
          k = Math.sin(phase),
          direction = k > 0 ? 1 : -1;
        if (Math.abs(i) > length - 7) continue;
        const end = clamp(i + direction * (21 + 13 * Math.abs(k)), -length + 1, length - 1);
        const dy = d * (r - 1 - 4 * Math.abs(k)),
          mid = (end + i) * 0.5;
        ctx.beginPath();
        ctx.moveTo(i, d * (r - 18 - 9 * k));
        ctx.bezierCurveTo(i + 9 * direction, d * (r - 2), mid, d * (r - 10), end, dy);
        ctx.moveTo(mid, d * (r - 7));
        ctx.quadraticCurveTo(mid - 4 * direction, d * (r - 2), mid - 9 * direction, d * (r - 1));
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#0a553f9c';
        ctx.lineWidth = 2.5 + k;
        ctx.stroke();
        ctx.strokeStyle = n % 3 ? '#fffed5db' : '#ffd987';
        ctx.lineWidth = 1.2 + k * 0.66;
        ctx.stroke();
        if (n % 3 === 0) {
          ctx.fillStyle = '#ffc55a';
          ctx.beginPath();
          ctx.arc(mid, dy - 3 * d, 2, 0, tau);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
  ctx.restore();
  return tile;
}
function net(m) {
  const { w, h } = m;
  c.save();
  c.beginPath();
  c.rect(field.left, field.top, field.right - field.left, field.bottom - field.top);
  c.clip();
  c.translate(m.x, m.y);
  c.globalAlpha *= Math.min(1, m.left * 2);
  const alpha = c.globalAlpha,
    t = game.t;
  c.drawImage(
    colony(m),
    852 - w - 4,
    124 - h - 4,
    2 * w + 8,
    2 * h + 8,
    -w - 4,
    -h - 4,
    2 * w + 8,
    2 * h + 8,
  );
  const rays = Math.ceil(w / 16);
  for (let i = 0; i < rays; i++) {
    const x = (i % 2 ? 1 : -1) * (8 + Math.floor(i / 2) * 32),
      y = Math.sin(i * 67.51) * h * 0.92;
    const age = (t * 0.49 + i * 0.618) % 1;
    c.globalAlpha = alpha * Math.sin(age * pi);
    const r = 1.25 + (i % 4) * 0.52;
    ring(x + Math.sin(t + i) * 4, y - 40 * age, r, r, '#764812a1', 0.7, i % 3 ? '#fff5ae' : '#a9ffe5');
  }
  c.restore();
}
module.exports = { net, mushrooms };
