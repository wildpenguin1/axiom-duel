'use strict';
const { field, clamp } = require('../../core/rules.js');
const { slope, center, depth, wait } = require('./program.js');
const { confirmed, canFollow } = require('./combo.js');
const { machine } = require('./motion.js');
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
function belt(p, k, real) {
  const mid = (field.left + field.right) / 2;
  const y = center(p, k, mid),
    l = field.left - mid,
    r = field.right - mid,
    h = depth / 2;
  const tint = real ? warm : cold,
    charge = unit(p.t / wait);
  c.save();
  c.translate(mid, y);
  c.transform(1, slope(p, k), 0, 1, 0, 0);
  rect(l, -h, r - l, depth, tint + (real ? '58' : k < 3 ? '23' : '19'));
  for (const dir of [-1, 1]) rect(l, dir * (h - 2) - 1, r - l, real ? 4 : 2, tint + (real ? 'ff' : 'bb'));
  c.globalAlpha *= real ? 1 : 0.8;
  for (const dir of [-1, 1]) {
    c.save();
    c.scale(dir, 1);
    for (let i = (charge * 260) % 104; i < (dir === 1 ? r : -l); i += 104) {
      path(
        [
          [i - 12, -12],
          [i + 4, 0],
          [i - 12, 12],
        ],
        null,
        tint,
        real ? 5 : 3,
      );
    }
    c.restore();
  }
  c.restore();
}
function ground() {
  const active = [];
  for (const f of game.f) for (const p of f.programs || []) active.push({ p, own: f.id === localSide() });
  if (!active.length) return;
  c.save();
  c.beginPath();
  c.rect(field.left, field.top, field.right - field.left, field.bottom - field.top);
  c.clip();
  if (active.some(({ p }) => !p.fired))
    rect(field.left, field.top, field.right - field.left, field.bottom - field.top, '#061c36a0');
  for (const { p, own } of active) {
    if (p.fired) continue;
    c.globalAlpha = 0.78 + 0.22 * unit(p.t / wait);
    for (let k = 0; k < 5; k++) if (!own || k !== p.k) belt(p, k, false);
  }
  for (const { p, own } of active) {
    if (!own && !p.fired) continue;
    c.globalAlpha = p.fired ? 1 - unit((p.t - wait) / 0.38) : 1;
    belt(p, p.k, true);
  }
  c.restore();
  for (const { p } of active) if (!p.fired) ring(p.x, p.y, 48, 19, '#0c1c2e', 4, '#0c1c2e99');
}
function launch(p) {
  const k = p.k,
    d = p.d,
    u = unit((p.t - wait) / 0.38),
    s = 1 - (1 - u) ** 3;
  const y = center(p, k, p.x);
  c.save();
  c.globalAlpha *= 1 - unit((u - 0.38) / 0.62);
  if (k === 0 || k === 2) {
    for (let x = field.left + 32; x < field.right; x += 125) {
      const t = unit((u - 0.000055 * Math.abs(x - p.x)) * 5);
      const a = k === 0 ? pi / 2 : -pi / 2;
      if (k === 0) {
        rect(x - 27, y - 290, 54, 267, grad(y - 290, y, '#ffb42c00', '#fff2adcc'));
        machine(2, x, y - 53 - 208 * (1 - t), 122, 1, a);
      } else {
        ring(x, y, 67, 17, warm, 3, '#341813ba');
        machine(7, x, y - 64 * t, 134 * t, 1, a);
      }
      if (t === 1) sparks(x, y - 20, u, 8);
    }
  } else {
    const left = d > 0 ? field.left : field.right;
    const tip = d > 0 ? field.right : field.left;
    const points = [
      [left, center(p, k, left) - 65],
      [tip, center(p, k, tip) - 65],
    ];
    const a = Math.atan(slope(p, k));
    if (k === 4) {
      for (let x = left + 40 * s * d; (tip - x) * d >= 0; x += d * 102)
        machine(7, x, center(p, k, x) - 45, 130, d, a + Math.sin(65 * u) * 0.06);
    } else {
      for (const [w, col] of [
        [78, '#00ffd844'],
        [39, '#00ffe1aa'],
        [14, lit],
      ])
        path(points, null, col, w * (1 - 0.6 * s));
      machine(k === 1 ? 5 : 6, p.x - 20 * s * d, y - 61, 149, d, a);
    }
    sparks(tip, center(p, k, tip) - 55, u);
  }
  c.restore();
}
// The two brass brackets stay at the throw destination between punches.
function landing(f, add) {
  const a = f.a;
  if (a && a.k !== 'atk') return;
  const o = game.f[1 - f.id];
  const marker = a?.target && a.n >= 4 && !a.done
    ? a.target
    : f.seq >= 3 && f.seq <= 4 && (a ? confirmed(f, o) : canFollow(f, o)) && f.bus;
  if (!marker || !o.stun || o.held || o.down) return;
  const { x, y } = marker;
  add(y + 0.3, () => {
    const span = 62 + 4 * Math.cos(game.t * 19);
    for (const d of [-1, 1]) {
      const arc = [[x + d * (span - 14), y - 11], [x + d * span, y], [x + d * (span - 14), y + 11]];
      path(arc, null, '#15262f', 8);
      path(arc, null, warm, 4);
    }
    ring(x, y, span - 9, 12, cold, 2, '#1d938837');
  });
}
function props(f, add) {
  landing(f, add);
  for (const [i, p] of f.programs.entries()) {
    if (p.fired) add(center(p, p.k, p.x) + 1, () => launch(p));
    else
      add(p.y - 0.1, () => {
        const y = p.y - 52;
        machine(4, p.x, y, 83, p.d, p.t * 6);
        ring(p.x, y, 48, 48, '#121b24', 5);
        ring(p.x, y, 48 + i * 6, 48 + i * 6, cold, 4, null, -pi / 2, (tau * p.t) / wait);
      });
  }
  const a = f.a;
  for (const [i, p] of f.programs.entries())
    if (!p.fired)
      add(p.y + 0.5, () => {
        const w = 55 + 10 * i,
          h = 22 + i * 5;
        ring(p.x, p.y, w, h, '#0a2237', 5, null, 0, tau * unit(p.t / wait));
        ring(p.x, p.y, w, h, i ? cold : lit, 3, null, 0, tau * unit(p.t / wait));
      });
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
