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
function gate(m, i, count, col) {
  const t = game.t;
  c.save();
  c.translate(m.x, m.y - 96);
  c.scale(m.d * 0.42, 1);
  const grad = c.createRadialGradient(0, 0, 3, 0, 0, 98);
  grad.addColorStop(0, '#080929');
  grad.addColorStop(0.74, '#192759');
  grad.addColorStop(1, col);
  ring(0, 0, 96, 96, white, 2, grad);
  for (let j = 0; j < 8; j++) {
    c.rotate(1.64);
    ring(0, 0, 103 - j * 6, 103 - j * 6, col, 3, null, t * 2 + j, 1.55);
  }
  if (i) ring(0, 0, 113, 113, col, 4);
  c.restore();
  if (count === 2) {
    const x = m.x + m.d * (50 + 7 * Math.sin(t * 5));
    path(
      [
        [x, m.y - 107],
        [x + 14 * m.d, m.y - 96],
        [x, m.y - 85],
      ],
      white,
      col,
      2,
    );
  }
}
function background() {
  const f = game.f.find((f) => f.domain);
  if (!f) return;
  const d = f.domain;
  if (!d.space) {
    rect(-400, -400, 2600, 1600, '#1112289e');
    dial(f.x, f.y - 153, 244, 0.04, gold, '#4b260b50');
  } else {
    rect(-400, -400, 2600, 1600, '#02134099');
    const x = f.x,
      y = f.y - 112,
      t = d.age;
    for (let i = -14; i <= 14; i++) {
      c.beginPath();
      for (let j = -21; j <= 21; j++) {
        const a = j * 61,
          b = i * 54,
          r = Math.hypot(a, b),
          v = 1 + 1.6 * Math.exp(-r / 150);
        c.lineTo(x + a * v, y + b * v + 18 * Math.sin(r / 75 - t * 3));
      }
      c.lineWidth = 1.2;
      c.strokeStyle = '#56ceff64';
      c.stroke();
    }
    for (let j = 0; j < 24; j++) {
      const a = (j * tau) / 24 + t * 0.05;
      segment(
        [x + 120 * Math.cos(a), y + 120 * Math.sin(a)],
        [x + 1100 * Math.cos(a), y + 1100 * Math.sin(a)],
        '#85dbff35',
        1,
      );
    }
    ring(x, y, 120, 120, '#99edff', 2, '#266dba42');
    for (let j = 0; j < 4; j++) ring(x, y, 130 + j * 5, 130 + j * 5, '#9edfff', 2, null, t * 2 + j * 1.6, 1);
  }
}
function ground() {
  for (const f of game.f) {
    if (!f.gates) continue;
    f.gates.forEach((m, i) => gate(m, i, f.gates.length, f.id ? '#ff7566' : '#60ddff'));
    if (f.watch && !f.id) {
      dial(f.watch.x, f.watch.y - 51, 34, (-f.watch.left * tau) / 5, gold, '#161326d0');
      txt(f.watch.left.toFixed(1), f.watch.x, f.watch.y + 6, 16, white);
    }
    const d = f.domain;
    if (d?.space && !f.id && !d.used[0]) segment([f.x, f.y], [d.avatar.x, d.avatar.y], '#90eeff9e', 2);
    const e = f.elder || d?.old;
    if (e) dial(e.x, e.y - (d ? 270 : 209), d ? 97 : 64, game.t * 1.3, gold, '#4c321d59');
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
      const t = v.left / v.life,
        s = ['pull', 'edge', 'line', 'slash', 'rift', 'portal'].includes(v.type),
        col = s ? '#57daff' : '#ffbf54';
      const x = v.x,
        y = v.y - (v.type === 'starfall' ? 290 : v.type === 'ray' ? 210 : 120);
      const X = v.to.x,
        Y = v.to.y - 120;
      c.save();
      c.globalAlpha = t ** 0.42;
      if (v.type === 'portal') gate(v, 0, 1, col);
      else if (v.type === 'arc' || v.type === 'edge') {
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
// Sample the original arena in narrow strips so refraction follows the stationary source.
function scenery(width) {
  const f = game.f.find((p) => p.domain);
  if (!f) return false;
  const b = images.arena,
    top = 405 - width * 0.337,
    height = (width * 9) / 16;
  if (!f.space) {
    if (!scenery.mono) {
      const buf = document.createElement('canvas');
      buf.width = b.width;
      buf.height = b.height;
      const ctx = buf.getContext('2d');
      ctx.filter = 'grayscale(1)';
      ctx.drawImage(b, 0, 0);
      scenery.mono = buf;
    }
    c.drawImage(scenery.mono, -205, top, width, height);
  } else {
    const strength = Math.min(1, f.domain.age * 4, f.domain.left * 5);
    const warp = (x) => x + strength * 80 * Math.tanh((x - f.x) / 94);
    for (let j = 0; j < 156; j++) {
      const x = (j * width) / 156 - 205,
        r = x - f.x;
      const shift = strength * 68 * Math.exp((-r * r) / 58000);
      c.drawImage(
        b,
        (j * b.width) / 156,
        0,
        b.width / 156,
        b.height,
        warp(x),
        top + shift,
        warp(x + width / 156) - warp(x) + 1,
        height,
      );
    }
  }
  return true;
}
module.exports = { scenery, ground, background, foreground, dial, segment };
