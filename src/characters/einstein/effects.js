'use strict';
function segment(a, b, color, width = 2) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
}
function dial(x, y, r, t, col, fill) {
  c.save();
  c.translate(x, y);
  c.rotate(t);
  ring(0, 0, r, r, col, 2, fill);
  ring(0, 0, r * 0.92, r * 0.92, col, 1);
  for (let i = 0; i < 60; i++) {
    c.rotate(tau / 60);
    segment([0, -r * 0.92], [0, -r * (i % 5 ? 0.88 : 0.75)], col, i % 5 ? 1 : 2);
  }
  segment([0, r * 0.16], [0, -r * 0.79], col, 3);
  c.rotate(2 - t * 2);
  segment([0, 0], [0, -r * 0.54], col, 4);
  ring(0, 0, r * 0.07, r * 0.07, col, 2, col);
  c.restore();
}
// Bake tapered spiral filaments once. Two planes rotate independently around the throat.
const swirls = new Map();
function swirl(col, inner) {
  const key = col + inner;
  if (swirls.has(key)) return swirls.get(key);
  const layer = document.createElement('canvas');
  layer.width = layer.height = 384;
  const ctx = layer.getContext('2d');
  ctx.translate(192, 192);
  ctx.scale(1.5, 1.5);
  const warm = col === '#ff7566';
  if (!inner) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 126);
    for (const [stop, color] of [
      [0, '#020111'],
      [0.28, '#04031b'],
      [0.56, warm ? '#521537' : '#20167b'],
      [0.73, warm ? '#ae3952' : '#1555ab'],
      [0.78, col],
      [0.82, col + '86'],
      [1, col + '00'],
    ])
      g.addColorStop(stop, color);
    ctx.fillStyle = g;
    ctx.fillRect(-128, -128, 256, 256);
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let j = 0; j < 56; j++) {
    const a0 = ((j % 4) * tau) / 4 + 0.27 * Math.sin(j * 71);
    const start = 20 + 25 * (1 + Math.sin(j * 37));
    const end = 104 + 14 * Math.cos(j * 17);
    ctx.beginPath();
    for (let k = 0; k <= 80; k++) {
      const u = Math.min(k, 80 - k) / 40;
      const r = start + (end - start) * u + (k > 40 ? 1 : -1) * Math.sin(pi * u) * (j % 6 ? 0.65 : 3.5);
      const a = a0 - 2.2 * Math.log((start + (end - start) * u) / 100);
      ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    ctx.fillStyle = j % 6 ? col + '46' : warm ? '#ff634227' : '#7052ff32';
    ctx.fill();
  }
  swirls.set(key, layer);
  return layer;
}
function gate(m, i, count, col) {
  const t = game.t;
  c.save();
  c.translate(m.x, m.y - 98);
  c.scale(m.d * 0.53, 1);
  c.rotate(t * 1.55 + (i * pi) / 3);
  c.drawImage(swirl(col, false), -128, -128, 256, 256);
  c.rotate(t * 2.3);
  c.drawImage(swirl(col, true), -96, -96, 192, 192);
  for (let j = 0; j < 36; j++) {
    const u = (j * 0.618 + t * 0.72) % 1;
    const r = 125 - 102 * u;
    const a = j * 7 + u * 5;
    ring(r * Math.cos(a), r * Math.sin(a), 1.4, 2.7, null, 0, j % 3 ? col : white, a);
  }
  ring(0, 0, 24, 24, col, 1.5, '#04021c');
  ring(0, 0, 98, 98, '#e8ffff', 2, null, t, 2.4);
  if (i) ring(0, 0, 105, 105, col, 2, null, t + pi, 2.4);
  c.restore();
  if (count === 2) {
    const x = m.x + m.d * (61 + 4 * Math.sin(t * 5));
    path(
      [
        [x, m.y - 107],
        [x + 12 * m.d, m.y - 98],
        [x, m.y - 89],
      ],
      white,
      col,
      2,
    );
  }
}
function anchor(w) {
  const left = w.left / 5;
  c.save();
  c.translate(w.x, w.y);
  c.scale(1, 0.31);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 78);
  g.addColorStop(0, '#ffc25328');
  g.addColorStop(0.73, '#ffa73368');
  g.addColorStop(1, '#ac611000');
  ring(0, 0, 78, 78, null, 0, g);
  const angle = -pi / 2 - left * tau;
  ring(0, 0, 62, 62, '#814212ac', 6, null, angle, left * tau);
  ring(0, 0, 62, 62, '#fff1a1', 3, null, angle, left * tau);
  ring(0, 0, 47, 47, '#bf721eb0', 2);
  for (let j = 0; j < 30 * left; j++) {
    const a = -pi / 2 - (j * tau) / 30;
    const r = j % 5 ? 55 : 47;
    segment([r * Math.cos(a), r * Math.sin(a)], [60 * Math.cos(a), 60 * Math.sin(a)], '#fff9d8', 2);
  }
  c.restore();
  star(w.x + 62 * Math.cos(angle), w.y + 19 * Math.sin(angle), 6);
}
// Full-screen curved coordinates. Project the owner, never the invisible avatar.
function drawSpace() {
  const f = game.f.find((p) => p.domain?.space);
  if (!f) return;
  const t = f.domain.age;
  const matrix = c.getTransform();
  const cx = Math.max(180, Math.min(1100, ((matrix.a * f.x + matrix.e) * 1280) / c.canvas.width));
  const cy = Math.max(230, Math.min(490, ((matrix.d * (f.y - 124) + matrix.f) * 720) / c.canvas.height));
  c.save();
  c.setTransform(c.canvas.width / 1280, 0, 0, c.canvas.height / 720, 0, 0);
  const field = c.createRadialGradient(cx, cy, 0, cx, cy, 970);
  for (const [u, col] of [
    [0, '#020b38'],
    [0.22, '#004897'],
    [0.39, '#092b77'],
    [0.67, '#061b55'],
    [1, '#020e38'],
  ])
    field.addColorStop(u, col);
  rect(0, 0, 1280, 720, field);
  // Two depths of the same grid, with no flat horizon or unwarped edges.
  for (let k = 0; k < 2; k++) {
    c.beginPath();
    const spacing = k ? 56 : 38;
    for (let axis = 0; axis < 2; axis++) {
      for (let i = -6; i <= 30; i++) {
        const line = spacing * i;
        for (let j = -12; j < 80; j++) {
          const u = (axis ? line : j * 20) - cx,
            v = (axis ? j * 20 : line) - cy;
          const r = Math.hypot(u, v);
          const a = (k ? 1.85 : -1.12) / (1 + (r * r) / 98000) + 0.105 * Math.sin(r / 123 - t * 0.64 + k);
          const s = 1 - (k ? 0.74 : 0.4) / (1 + (r * r) / 85000);
          const co = Math.cos(a) * s,
            si = Math.sin(a) * s;
          const x = cx + u * co - v * si + 35 * Math.sin(v / 142 + t * 0.44 + k);
          const y = cy + v * co + u * si + 54 * Math.sin(u / 177 - t * 0.52 + k);
          if (j === -12) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
      }
    }
    c.strokeStyle = k ? '#68bcff35' : '#5f9fff38';
    c.lineWidth = k ? 4 : 1;
    c.stroke();
    if (k) {
      c.strokeStyle = '#8ddcffbb';
      c.lineWidth = 1.35;
      c.stroke();
    }
  }
  c.restore();
}
function props(f, add) {
  const col = f.id !== localSide() ? '#ff7566' : '#60ddff';
  f.gates.forEach((m, i) => add(m.y, () => gate(m, i, f.gates.length, col)));
  for (const v of f.traces) {
    if (v.type !== 'portal') continue;
    add(v.y, () => {
      c.save();
      c.globalAlpha *= (v.left / v.life) ** 0.42;
      gate(v, 0, 1, col);
      c.restore();
    });
  }
}
function ground() {
  for (const f of game.f) {
    if (!f.gates) continue;
    if (f.watch && f.id === localSide()) anchor(f.watch);
    const d = f.domain;
    if (d?.space && f.id === localSide() && !d.used[0]) segment([f.x, f.y], [d.avatar.x, d.avatar.y], '#90eeff9e', 2);
    const e = f.elder || d?.old;
    if (e && !d) dial(e.x, e.y - 209, 64, game.t * 1.3, gold, '#4c321d59');
  }
}
function foreground() {
  for (const f of game.f) {
    if (f.locked?.kind === 'shards') {
      c.save();
      c.translate(f.x, f.y - f.z - 102);
      for (let i = 0; i < 15; i++) {
        c.rotate(tau / 15);
        const r = 65 + Math.sin(i * 28 + game.t) * 29;
        path(
          [
            [r, 0],
            [r + 59, 8],
            [r + 24, 30],
            [r - 9, 17],
          ],
          i % 2 ? '#122054b0' : '#0866bcb0',
          '#99faff',
          1.6,
        );
      }
      c.restore();
    }
    if (!f.gates) continue;
    for (const r of f.rays)
      if (r.delay <= 0) {
        const y = r.y - 212;
        segment([r.x - r.d * 60, y], [r.x, y], gold, 5);
        star(r.x, y, 12);
      }
    for (const v of f.traces) {
      if (v.type === 'portal') continue;
      const t = v.left / v.life,
        s = ['pull', 'edge', 'line', 'slash', 'rift'].includes(v.type),
        col = s ? '#57daff' : '#ffbf54';
      const x = v.x,
        y = v.y - (v.type === 'starfall' ? 290 : v.type === 'ray' ? 210 : 120);
      const X = v.to.x,
        Y = v.to.y - 120;
      c.save();
      c.globalAlpha = t ** 0.42 * (game.frozenBy && v.type !== 'arc' ? 0.42 : 1);
      if (v.type === 'arc' || v.type === 'edge') {
        for (let j = 0; j < 4; j++)
          ring(
            x,
            y,
            150 - j * 9,
            67 - j * 4,
            j === 0 ? white : col,
            4,
            null,
            (v.d > 0 ? 0 : pi) - 1.1 + 0.6 * t,
            1.6,
          );
      } else {
        const a = v.type === 'slash' ? 92 : 0;
        segment([x, y + a], [X, Y - a], col, v.type === 'spark' ? 2 : 10 * t);
        segment([x, y + a], [X, Y - a], white, 2);
        if (s)
          for (let j = 0; j < 12; j++) {
            const k = j / 12,
              b = 70 * t * Math.sin(k * pi),
              q = x + (X - x) * k,
              r = y + (Y - y) * k + a * (1 - 2 * k);
            segment([q - b * 0.44, r + b], [q + b * 0.44, r - b], '#a9eeffaf', 1.5);
          }
        star(X, Y - a, 7 + 8 * t);
      }
      c.restore();
    }
  }
}
// Cache the actual stage before activation so the wave never swaps landmarks.
let still;
function frozenStage() {
  if (still) return still;
  const img = images.arena;
  const buffer = document.createElement('canvas');
  buffer.width = img.width;
  buffer.height = img.height;
  const ctx = buffer.getContext('2d');
  ctx.filter = 'grayscale(1) contrast(1.16) brightness(0.83)';
  ctx.drawImage(img, 0, 0);
  ctx.filter = 'none';
  ctx.fillStyle = '#0b213f4a';
  ctx.fillRect(0, 0, img.width, img.height);
  still = buffer;
  return buffer;
}
const origins = new WeakMap();
function wave(f) {
  const d = f.domain;
  if (!origins.has(d)) origins.set(d, { x: f.x, y: f.y - 130 });
  const u = Math.min(1, d.age / 0.22, d.left / 0.18);
  const { x, y } = d.left < 0.18 ? { x: f.x, y: f.y - 130 } : origins.get(d);
  const tr = c.getTransform();
  const dx = (tr.a * x + tr.e) / c.canvas.width;
  const dy = (tr.d * y + tr.f) / c.canvas.height;
  const reach =
    Math.hypot(Math.max(dx, 1 - dx) * c.canvas.width, Math.max(dy, 1 - dy) * c.canvas.height) / tr.a;
  return { x, y, r: (reach + 12) * u, full: u >= 1 };
}
function frozenTint(f) {
  if (!game.frozenBy || game.frozenBy === f) return 0;
  const { x, y, r, full } = wave(game.frozenBy);
  return full ? 1 : Math.max(0, Math.min(1, (r - Math.hypot(f.x - x, f.y - f.z - 118 - y) + 55) / 110));
}
function scenery(width) {
  const f = game.f.find((p) => p.domain);
  if (!f) {
    if (!still && game.f.some((p) => p.gates)) frozenStage();
    return false;
  }
  const { x, y, r, full } = wave(f);
  const top = 405 - width * 0.337,
    h = (width * 9) / 16;
  c.save();
  if (!full) {
    c.drawImage(images.arena, -205, top, width, h);
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.clip();
  }
  if (f.domain.space) drawSpace();
  else {
    c.drawImage(frozenStage(), -205, top, width, h);
    const shade = c.createRadialGradient(x, y, 30, x, y, 900);
    shade.addColorStop(0, '#152d4700');
    shade.addColorStop(1, '#031327a0');
    rect(-205, top, width, h, shade);
  }
  if (!full) {
    ring(x, y, r, r, '#9ce4ff50', 12);
    ring(x, y, r, r, '#d9faffcc', 2);
  }
  c.restore();
  return true;
}
module.exports = { scenery, props, ground, frozenTint, foreground, dial, segment };
