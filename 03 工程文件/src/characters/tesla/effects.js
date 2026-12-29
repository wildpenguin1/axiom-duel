'use strict';
const { pose } = require('./motion.js');
const { select } = require('./phase.js');
function glow(x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, '#efffff');
  g.addColorStop(0.16, col);
  g.addColorStop(0.49, col + '60');
  g.addColorStop(1, col + '00');
  rect(x - r, y - r, 2 * r, 2 * r, g);
}
// Subdivide the leader, then split off short tapered streamers. Time is
// quantized so the circuit is readable through hit stop on either display.
function bolt(x, y, X, Y, col = '#52cfff', width = 2, t = game.t, branch = false) {
  let seed = (Math.floor(t * 19) * 5741 + Math.floor(x) * 71 + Math.floor(Y) * 917) | 0;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return seed / 2147483648;
  };
  function segment(x, y, X, Y, n) {
    if (n === 0) {
      c.lineTo(X, Y);
      return;
    }
    const shift = noise() * 0.19;
    const mx = (x + X) / 2 - (Y - y) * shift,
      my = (y + Y) / 2 + (X - x) * shift;
    segment(x, y, mx, my, n - 1);
    segment(mx, my, X, Y, n - 1);
  }
  const d = Math.hypot(x - X, y - Y),
    depth = d > 310 ? 6 : d > 90 ? 4 : 3;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  function stroke(w) {
    for (const [m, ink] of [
      [9, col + '21'],
      [3.6, col + '68'],
      [1.85, col],
      [1, '#ffffff'],
    ]) {
      c.strokeStyle = ink;
      c.lineWidth = m * w;
      c.stroke();
    }
  }
  c.beginPath();
  c.moveTo(x, y);
  segment(x, y, X, Y, depth);
  stroke(width);
  if (branch && d > 90) {
    c.beginPath();
    for (let k = 0; k < 5; k++) {
      const u = (k + 0.5) * 0.17,
        dx = X - x,
        dy = Y - y;
      const px = x + u * dx,
        py = y + u * dy,
        side = noise() * 0.25;
      c.moveTo(px, py);
      segment(px, py, px + dx * 0.19 - dy * side, py + dy * 0.19 + dx * side, 4);
    }
    stroke(width * 0.38);
  }
  c.restore();
}
function corona(x, y, r, col, t, count = 7) {
  glow(x, y, r * 0.91, col);
  for (let i = 0; i < count; i++) {
    const a = t * 4 + (i * tau) / count,
      end = a + 0.32 * Math.sin(i + 8 * t);
    bolt(
      x + Math.cos(a) * r * 0.13,
      y + Math.sin(a) * r * 0.13,
      x + r * Math.cos(end),
      y + r * Math.sin(end),
      col,
      1.35,
      t + i,
    );
  }
}
function props(f, add) {
  const a = f.a;
  for (const e of f.phases)
    add(e.y - 0.1, () => {
      c.save();
      c.globalAlpha =
        (e.age < e.delay ? 0.35 : e.back ? 0.54 : 0.82) * Math.min(1, (e.span + 0.8 + e.delay - e.age) * 6);
      const flip = e.third ? 1 : -1;
      pose('Rush', e.age < e.delay ? 10 : e.back ? 5 : 11, e.x + flip * 6, e.y, e.d, 1, e.color);
      bolt(e.x - e.d * 62, e.y - 32, e.x + e.d * 64, e.y - 129, e.color, 1.6, e.age, true);
      ring(e.x, e.y, 45, 8, e.color, 1.6);
      c.restore();
    });
  if (a?.orb)
    add(a.orb.y + 1, () => {
      const p = a.orb,
        t = a.t;
      ring(p.x, p.y, 154, 68, '#bf9bff9b', 1.6, '#885fff15');
      ring(p.x, p.y, 37, 8, '#f1ccff', 1.5);
      bolt(f.x + 85 * a.d, f.y - 167, p.x, p.y - 83, '#b099ff', 1.55, t, true);
      corona(p.x, p.y - 83, 56, '#9574ff', t, 10);
      glow(p.x, p.y - 83, 29, '#bd7fff');
      ring(p.x, p.y - 83, 32, 32, '#d9f5ff', 3, null, t * 6, 4.8);
      ring(p.x, p.y - 83, 40, 40, '#ad96ff', 2, null, -t * 6, 5.2);
      ring(p.x, p.y - 83, 47, 47, '#fff', 4, null, -pi / 2, tau * (1 - t / a.len));
    });
  add(f.y + 0.3, () => {
    for (const v of f.volts) {
      const { p, q, color } = v,
        u = v.t / v.len;
      c.save();
      c.globalAlpha = 1 - u;
      if (v.kind === 'bolt') bolt(p.x, p.y - 97, q.x, q.y - 98, color, 4, v.t, true);
      if (v.kind === 'nova') {
        ring(p.x, p.y, 155 * Math.sqrt(u), 68 * Math.sqrt(u), color, 6 * (1 - u));
        corona(p.x, p.y - 71, 162 * Math.sqrt(u), color, v.t, 14);
      }
      if (v.kind === 'fade') {
        for (let j = 0; j < 10; j++) {
          const x = p.x + (27 + 70 * u) * Math.sin(j * 22),
            y = p.y - 27 - j * 14 - u * 35;
          bolt(x, y, x + 13 * Math.sin(j), y + 18, color, 1, v.t);
        }
      }
      c.restore();
    }
    if (a?.k === 'atk' && a.t < 0.15 && select(f)) {
      ring(f.x, f.y - 106, 73, 102, '#85ffff', 3, null, a.t * 22, 3.5);
    }
    if (a?.started && a.t - a.at < a.span + 0.1) {
      const u = Math.max(0, (a.t - a.at - a.span) / 0.1);
      c.save();
      c.globalAlpha = 1 - u;
      const y = f.y - 110 - (a.n === 4 ? 65 : 0),
        x = f.x + (a.n === 2 ? 83 : a.n === 3 ? 38 : 111) * a.d;
      const col = a.n === 5 ? '#ffce72' : '#5cfaff';
      for (let i = -1; i <= 1; i++)
        bolt(a.start.x - 40 * a.d, a.start.y - 78 + i * 21, x, y + i * 6, col, i ? 1.4 : 3.2, a.t + i, !i);
      glow(x, y, 43, col);
      if (!a.n) {
        c.globalAlpha *= 0.78;
        corona(f.x, f.y - 96, 93, col, a.t);
      }
      c.restore();
    }
  });
}
function behind(f) {
  const route = f.a?.route;
  if (!route) return;
  c.beginPath();
  for (const p of route) c.lineTo(p.x, p.y - 4);
  c.strokeStyle = '#8355f799';
  c.lineWidth = 8;
  c.stroke();
  c.strokeStyle = '#c3ddff';
  c.lineWidth = 1.7;
  c.stroke();
}
function attackBadge(f, r) {
  if (f.parryCD > 0) ring(0, 0, r + 5, r + 5, '#b09aff', 4, null, -pi / 2, tau * (1 - f.parryCD / 3));
  else if (select(f))
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10 + game.t * 2,
        b = a + tau / 10;
      bolt(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), Math.cos(b) * (r + 4), Math.sin(b) * (r + 4));
    }
}
module.exports = { glow, bolt, corona, props, behind, attackBadge };
