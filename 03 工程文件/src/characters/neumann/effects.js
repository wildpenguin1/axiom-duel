'use strict';
const { clamp } = require('../../core/rules.js');
const { confirmed, canFollow } = require('./combo.js');
const { machine, pose } = require('./motion.js');
const warm = '#ffd268',
  cold = '#5dfff9',
  lit = '#fffbdc';
const unit = (x) => clamp(x, 0, 1);
function sparks(x, y, u, count = 20) {
  c.save();
  c.globalAlpha *= 1 - u;
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      r = (30 + u * 114) * (1 + (i % 4) * 0.22),
      dx = Math.cos(a),
      dy = Math.sin(a) * 0.67;
    path(
      [
        [x + dx * r, y + dy * r],
        [x + dx * (r - 24), y + dy * (r - 24) + 6 * u],
      ],
      null,
      i % 2 ? warm : lit,
      1 + (i % 4),
    );
  }
  c.restore();
}
const { gateX, chains, nextBlast, limit, slope, fan } = require('./program.js');
const { accent } = require('./icons.js');
function circuit(points, tint, width = 4) {
  path(points, null, '#021827c0', width + 5);
  path(points, null, tint + '65', width + 10);
  path(points, null, tint, width);
  path(points, null, lit, Math.max(1, width * 0.27));
}
function dial(x, y, w, h, u, col) {
  ring(x, y, w, h, col, 2, col + '22');
  ring(x, y, w * 0.84, h * 0.84, col + '77', 1.5);
  for (let j = 0; j < 28; j++) {
    const a = (j * tau) / 28,
      dx = w * Math.cos(a),
      dy = h * Math.sin(a),
      r = j % 4 ? 0.93 : 0.87;
    path(
      [
        [x + r * dx, y + r * dy],
        [x + dx, y + dy],
      ],
      null,
      j < 28 * u ? lit : col + '55',
      j % 4 ? 2 : 4,
    );
  }
}
function ground() {
  for (const f of game.f)
    for (const p of f.programs || []) {
      const { k, x, y, d, t } = p,
        col = accent[k];
      c.save();
      c.globalAlpha *= unit((p.end - t) * 6);
      if (k === 3) dial(limit(x + d * 325), y, 187, 88, unit(t / 0.46), col);
      if (k === 6 || k === 13) {
        const far = k === 13,
          cx = limit(x + d * (far ? 505 : 270));
        dial(cx, y, far ? 248 : 178, far ? 110 : 89, unit(t / (far ? 0.83 : 0.76)), col);
      }
      if (k === 7)
        chains.forEach((z, i) => {
          const u = t - nextBlast(i);
          if (u < 0.21) dial(limit(x + d * z), y, 146, 79, unit(1 + u / 0.36), col);
        });
      if (k === 11 || k === 2) {
        const w = k === 11 ? 470 : 480,
          h = k === 11 ? 81 : 71;
        c.globalAlpha *= 1 - unit((t - 0.14) * 4);
        for (const s of [-1, 1])
          path(
            [
              [x, y + s * h],
              [limit(x + d * w), y + s * h],
            ],
            null,
            col,
            2,
          );
        for (let j = 0; j < 6; j++) {
          const a = x + d * w * ((j / 6 + 1 - t * 2) % 1);
          path(
            [
              [a + 42 * d, y - h * 0.68],
              [a, y],
              [a + 42 * d, y + h * 0.68],
            ],
            null,
            col + '96',
            5,
          );
        }
      }
      c.restore();
    }
}
function detonate(x, y, u, r, col) {
  if (u < 0 || u >= 1) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= 1 - u * u;
  const spread = Math.sqrt(u),
    w = r * (0.19 + 0.92 * spread);
  const light = c.createRadialGradient(0, -59, 0, 0, -59, r);
  light.addColorStop(0, lit);
  light.addColorStop(0.25, col + 'ca');
  light.addColorStop(1, col + '00');
  rect(-r, -59 - r, 2 * r, 2 * r, light);
  for (let j = 0; j < 16; j++) {
    const a = 2.4 * j,
      dx = Math.cos(a) * w,
      dy = Math.sin(a) * w * 0.47;
    const height = r * (1.2 + 0.47 * Math.sin(j * 41)) * (1 - u * 0.72);
    path(
      [
        [dx * 0.35, dy],
        [dx * 0.94, dy - height],
        [dx * 0.65 + 14, dy],
      ],
      j % 2 ? col + 'b0' : '#fff8cd9c',
    );
  }
  ring(0, -8, w, w * 0.39, col, 9 * (1 - u) + 1);
  ring(0, -10, w * 0.83, w * 0.32, lit, 4 * (1 - u));
  sparks(0, -68, u, 32);
  c.restore();
}
function emitters(p) {
  const { x, y, d, t, k } = p,
    col = accent[k],
    wide = k === 4;
  const pre = { 0: 0.09, 4: 0.105, 9: 0.1, 10: 0.12 }[k];
  const u = unit((t - pre) / 0.285),
    dist = { 0: 565, 4: 710, 9: 637, 10: 604 }[k];
  if (u >= 1) return;
  c.save();
  c.globalAlpha *= 1 - u * u;
  for (const j of wide ? fan : [0]) {
    const z = y - 103 + j * 43,
      sx = x + 64 * d;
    const ex = x + d * dist,
      ey = y - 103 + j * slope * dist;
    if (p.rays?.includes(j)) {
      const a = [
        [sx, z],
        [ex, ey],
      ];
      path(a, null, col + '45', wide ? 32 : 55);
      circuit(a, col, (wide ? 10 : 16) * (1 - u) + 1);
      for (const s of [-1, 1])
        path(
          [
            [sx, z + s * 16 * u],
            [ex, ey + s * 32 * u],
          ],
          null,
          col,
          1.5,
        );
      sparks(ex, ey, u, 12);
    }
    machine(wide ? 6 : 5, sx - 17 * d * Math.sin(u * pi), z, wide ? 94 : 133, d, j * 0.21 * d);
    ring(sx + d * 24, z, 8, 21 + 6 * Math.sin(23 * t), col, 3, lit + '61');
  }
  c.restore();
}
function render(p) {
  const { k, x, y, d, t } = p,
    col = accent[k],
    h = y - 103;
  c.save();
  c.globalAlpha *= unit((p.end - t) * 6);
  if (k === 0 || k === 4 || k === 9 || k === 10) emitters(p);
  if (k === 1) {
    const u = unit((t - 0.045) / 0.38);
    for (let j = 0; j < 3; j++) {
      const w = 245 * unit(Math.sqrt(u * 1.6) - 0.16 * j);
      ring(x, h + j * 28, w, w * 0.36, j === 1 ? lit : col, 7 - j * 2, col + '11');
    }
    for (const a of [-1, 1]) machine(1, x + a * 214 * Math.sqrt(u), h, 125, a);
    sparks(x, h, u);
  }
  if (k === 2) {
    const u = unit((t - 0.16) / 0.17),
      cx = p.tx ?? limit(x + 480 * d),
      cy = p.ty ?? y;
    const tx = x + (cx - x) * unit(t / 0.13) * (1 - u) + u * 104 * d,
      ty = h + (cy - y) * (1 - u);
    for (const s of [-1, 1]) {
      const a = ty + s * (78 - 37 * unit(t / 0.16));
      circuit(
        [
          [x + d * 32, h],
          [x + d * 89, h + s * 43],
          [tx + 22 * d, a],
        ],
        col,
        4,
      );
      machine(2, tx, a, 94, d, -s * pi * 0.5);
    }
  }
  if (k === 3 || k === 7) {
    (k === 3 ? [325] : chains).forEach((z, j) => {
      const cx = limit(x + d * z),
        u = t - (k === 3 ? 0.46 : nextBlast(j));
      if (u < 0) {
        if (k === 3) for (const s of [-1, 1]) machine(3, cx + s * 88, h + 22, 106, s);
        machine(k === 3 ? 8 : 7, cx, h - 13 + Math.cos(30 * t) * 5, 128, d);
        ring(cx, h, 57, 57, col, 5, null, -pi / 2, tau * unit(1 + u / 0.42));
      } else detonate(cx, y, u / 0.39, k === 7 ? 152 : 207, col);
    });
  }
  if (k === 5) {
    if (!p.step) {
      for (let j = 0; j < 6; j++) {
        const a = t * 3.8 + (j * pi) / 3;
        ring(x, h, 101, 101, col, 5, null, a, 0.84);
        machine(1, x + 100 * Math.cos(a), h + 100 * Math.sin(a), 55, 1, a);
      }
      ring(x, h, 91, 91, col, 2, col + '14');
    } else {
      const u = (t - p.trigger) / 0.43;
      circuit(
        [
          [x, h],
          [p.tx, p.ty - 83],
        ],
        col,
        5,
      );
      for (const s of [-1, 1]) machine(0, p.tx, p.ty - 95 + s * 144 * Math.sqrt(u), 143, 1, (s * pi) / 2);
      sparks(p.tx, p.ty - 85, u);
    }
  }
  if (k === 6 || k === 13) {
    const far = k === 13,
      cx = limit(x + d * (far ? 505 : 270)),
      e = t - (far ? 0.83 : 0.76);
    if (e >= 0) detonate(cx, y, e / 0.39, far ? 245 : 158, col);
    else if (far) {
      const r = 32 + 36 * unit(t * 1.45);
      ring(cx, h, r + 8, r + 8, col, 4, '#291140de');
      ring(cx, h, r, r, lit, 2, '#09081a');
      for (let j = 0; j < 3; j++)
        ring(cx, h, 154 - 17 * j, 26 + 10 * j, j === 1 ? lit : col, 3, null, t * 4.4 + j * 0.42);
      for (let j = 0; j < 38; j++) {
        const a = 2.4 * j + t * 5,
          w = r + 161 * ((j * 0.13 + 2 - t * 1.87) % 1);
        rect(cx + w * Math.cos(a), h + w * 0.57 * Math.sin(a), 6, 3, j % 3 ? col : lit);
      }
    } else {
      for (const s of [-1, 1]) {
        const bx = cx + s * (69 + 54 * (1 - unit(t * 5)));
        machine(2, bx, h, 129, -s);
        for (let j = 0; j < 4; j++)
          path(
            [
              [bx, h - 55 + 34 * j],
              [2 * cx - bx, h - 55 + 34 * j],
            ],
            null,
            col,
            2,
          );
      }
      machine(4, cx, h, 91, 1, -t * 5);
      ring(cx, h, 55, 55, lit, 3, null, t * 6, tau * unit(t / 0.76));
    }
  }
  if (k === 8) {
    const a = gateX(p);
    path(
      [
        [a - 42, y + 13],
        [a - 42, h - 94],
        [a, h - 138],
        [a + 42, h - 94],
        [a + 42, y + 13],
      ],
      col + '55',
      col,
      4,
    );
    for (let j = -2; j <= 2; j++) rect(a + 15 * j - 2, h - 90, 4, 198, j % 2 ? col : lit);
    for (const s of [-1, 1]) machine(1, a, h + s * 103, 106, d, (s * pi) / 2);
    if (p.shield != null) sparks(a, h, unit((t - p.shield) * 3));
  }
  if (k === 9 && p.tx != null) {
    const u = unit((t - 0.1) / 0.25);
    for (const z of [x, p.bx ?? p.tx + d * 95]) ring(z, h, 24, 105, col, 5, col + '4a');
    if (p.jump) sparks(p.tx, p.ty - 100, u);
  }
  if (k === 10 && p.tx != null) {
    if (p.attached) {
      const cy = p.ty - 152;
      machine(4, p.tx, cy, 97, 1, t * 3);
      ring(p.tx, cy, 38, 38, col, 5, '#351527df', -pi / 2, tau * unit((0.96 - t) / 0.84));
      txt(String(Math.ceil((0.96 - t) * 10)).padStart(2, '0'), p.tx, cy, 26, lit);
    } else detonate(p.tx, p.ty, (t - 0.96) / 0.4, 193, col);
  }
  if (k === 11) {
    const tx = p.tx ?? limit(x + 470 * d),
      ty = (p.ty ?? y) - 103;
    for (const s of [-1, 1]) {
      const r = (1 + s * Math.cos(t * 10)) * 0.5;
      const points = [
        [x, h + 64 * s],
        [(x + tx) * 0.5, (h + ty) * 0.5],
        [tx, ty - 64 * s],
      ];
      circuit(points, col, 4);
      machine(6, x + (tx - x) * r, h + (ty - h) * r + 64 * s * (1 - 2 * r), 112, -s * d);
      ring(s > 0 ? x : tx, s > 0 ? h : ty, 65, 115, col, 3, col + '18');
    }
  }
  if (k === 12) {
    if (!p.step) {
      c.globalAlpha *= 0.69;
      pose(images.vnCommand, 3, x, y, d, 1);
      for (let j = 0; j < 19; j++) rect(x - 57, y - 203 + ((j * 11 + t * 67) % 206), 114, 1.8, col);
      ring(x, y, 73, 14, col, 3, null, pi, tau * unit(t / 1.15));
      machine(4, x, h, 68, 1, t * 6);
    } else detonate(x, y, (t - p.trigger) / 0.43, 231, col);
  }
  c.restore();
}
// The two brass brackets stay at the throw destination between punches.
function landing(f, add) {
  const a = f.a;
  if (a && a.k !== 'atk') return;
  const o = game.f[1 - f.id];
  const marker =
    a?.target && a.n >= 4 && !a.done
      ? a.target
      : f.seq >= 3 && f.seq <= 4 && (a ? confirmed(f, o) : canFollow(f, o)) && f.bus;
  if (!marker || !o.stun || o.held || o.down) return;
  const { x, y } = marker;
  add(y + 0.3, () => {
    const span = 62 + 4 * Math.cos(game.t * 19);
    for (const d of [-1, 1]) {
      const arc = [
        [x + d * (span - 14), y - 11],
        [x + d * span, y],
        [x + d * (span - 14), y + 11],
      ];
      path(arc, null, '#15262f', 8);
      path(arc, null, warm, 4);
    }
    ring(x, y, span - 9, 12, cold, 2, '#1d938837');
  });
}
function props(f, add) {
  landing(f, add);
  for (const p of f.programs) add(p.y + 0.4, () => render(p));
  const a = f.a;
  if (!a || !['solve', 'atk'].includes(a.k)) return;
  const j = a.t - a.at,
    reach = a.reach || 330,
    d = a.d;
  const dest =
    a.drag || (a.n === 3 && a.done && f.bus)
      ? game.f[1 - f.id]
      : a.tip || a.target || { x: f.x + reach * d, y: f.y };
  const sx = f.x + d * 64,
    sy = f.y - 169;
  add(dest.y + 0.2, () => {
    const n = a.n || 5,
      u = unit(a.t / a.at),
      e = 1 - (1 - u) ** 3,
      fade = unit(j / (a.len - a.at));
    c.save();
    c.globalAlpha *= unit(u * 4) * (1 - fade ** 3);
    const tx = dest.x,
      ty = dest.y - (n === 1 ? 143 : 96) - (dest.z || 0);
    const lock = n === 4 && a.target;
    const x = lock ? tx : sx + (tx - sx) * e,
      y = lock ? ty : sy + (ty - sy) * e;
    if (n === 1) {
      path(
        [
          [sx, sy],
          [x, y],
        ],
        null,
        '#42261b',
        26,
      );
      path(
        [
          [sx, sy],
          [x, y],
        ],
        null,
        warm,
        9,
      );
      machine(0, x - 41 * d, y, 126, d);
    } else if (n === 2) {
      for (const dir of [-1, 1]) machine(1, x + dir * (77 - 26 * unit(j * 16)), y, 103, -dir);
    } else if (n === 3) {
      path(
        [
          [sx, sy],
          [x, y],
        ],
        null,
        cold,
        4,
      );
      machine(4, x, y, 105, d, a.t * 15);
      ring(x, y, 63, 63, warm, 3);
    } else if (n === 4) {
      for (const v of [-1, 1]) machine(2, x, y + v * (144 - 100 * e), 109, 1, (-v * pi) / 2);
    } else {
      for (let i = 0; i < 3; i++) ring(tx, ty + 77, 62 + i * 21, 16 + i * 6, i === 1 ? lit : warm, 3);
      machine(0, tx, ty - 265 * (1 - u * u) - 38, 171, 1, pi / 2);
    }
    if (j >= 0) sparks(tx, ty, fade, 12 + n * 3);
    c.restore();
  });
}
module.exports = { props, ground, sparks };
