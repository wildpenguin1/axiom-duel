'use strict';
const { comboFX, impact, paint, petals } = require('./bloom.js');
const { beats } = require('./experiment.js');
const { seedHp, patchRadius, depthScale } = require('./garden.js');
const crops = [
  [62, 2, 554, 744],
  [646, 0, 545, 757],
  [7, 758, 608, 491],
  [618, 760, 634, 493],
];
const unit = (v) => Math.max(0, Math.min(1, v));
const goldLeaf = '#ffe98a',
  lilac = '#f1a6ff';
function botanical(k, x, y, h) {
  const [l, t, w, b] = crops[k],
    width = (h * w) / b;
  c.drawImage(images.mePlants, l, t, w, b, x - width / 2, y - h, width, h);
}
function orb(x, y, r, crease) {
  const stroke = crease ? '#562053' : '#365015';
  ring(x, y, r, r, stroke, 2, crease ? '#893585' : '#589526');
  ring(x - r * 0.14, y - r * 0.17, r * 0.84, r * 0.8, null, 1, crease ? '#d871df' : '#b6e037');
  if (crease)
    for (let j = -1; j <= 1; j++)
      path(
        [
          [x - r * 0.54, y + r * (j * 0.46 - 0.16)],
          [x, y + r * (j * 0.46 + 0.08)],
          [x + r * 0.62, y + r * (j * 0.46 - 0.04)],
        ],
        null,
        stroke,
        r * 0.12,
      );
  ring(x - r * 0.29, y - r * 0.43, r * 0.32, r * 0.17, null, 1, '#fffed6', -0.55);
}
function vine(x, y, X, Y, bend, q = 1, root = false) {
  const dx = X - x,
    dy = Y - y,
    pts = [];
  for (let i = 0; i <= 16; i++) {
    const u = (q * i) / 16,
      curve = Math.sin(u * pi);
    pts.push([
      x + dx * u + curve * 12 * Math.sin(11 * u),
      y + dy * u + curve * (bend + 12 * Math.cos(9 * u)),
    ]);
  }
  for (const [color, w] of [
    ['#152519', 11],
    [root ? '#8c438c' : '#4d931d', 7],
    [root ? lilac : '#d4ed78', 2],
  ])
    path(pts, null, color, w);
  for (let i = 4; i < 16; i += 6) {
    const [a, b] = pts[i];
    ring(a, b - 4, 9 * q, 4 * q, '#243408', 1, root ? '#cd6ed1' : '#aada33', -0.55);
  }
}
function burst(x, y, r, w, amount = 14) {
  if (w < 0 || w > 1) return;
  c.save();
  c.globalAlpha *= 1 - w;
  ring(x, y, r * w, r * w * 0.49, goldLeaf, 4 * (1 - w) + 1);
  for (let i = 0; i < amount; i++) {
    const a = i * 2.4,
      d = r * (0.54 + 0.44 * Math.sin(i * 3.72));
    const u = Math.sqrt(w) * d,
      dx = Math.cos(a),
      dy = Math.sin(a);
    path(
      [
        [x + u * dx * 0.45, y + u * dy * 0.45],
        [x + dx * u + dy * 4, y + dy * u - dx * 4],
        [x + dx * u * 1.36, y + dy * u * 1.36],
      ],
      i % 3 ? '#ffde6a' : '#fbffd2',
    );
    if (i % 3 === 1) orb(x + dx * u, y + dy * u, 4 + (i % 4), false);
  }
  c.restore();
}
function castOf(f) {
  return f.a?.k === 'cross' ? f.a : null;
}
function background() {
  const a = game.f.map(castOf).find(Boolean);
  if (!a || game.frozenBy) return;
  c.save();
  c.globalAlpha *= unit(Math.min(a.t * 2.6, (5 - a.t) * 2.7));
  c.drawImage(images.meGarden, -205, -337, 2210, 1244);
  rect(-360, -360, 2520, 1280, '#051e2680');
  for (let j = 0; j < 85; j++) {
    const u = (j * 0.618 + a.t * (0.09 + (j % 5) * 0.017)) % 1;
    ring(
      ((j * 237) % 1940) + 28 * Math.sin(6 * u),
      675 - 560 * u,
      2 + (j % 3),
      1 + (j % 2),
      null,
      1,
      j % 2 ? '#fff8a8ce' : '#d8f15095',
      j + 6 * u,
    );
  }
  c.restore();
}
const letters = ['TR', 'Tr', 'tR', 'tr'];
function ground() {
  for (const f of game.f) {
    if (!f.plants) continue;
    const a = castOf(f);
    for (const p of f.plants) {
      if (p.kind >= 2 && p.t >= p.grow - 0.38)
        ring(
          p.x,
          p.y,
          patchRadius,
          patchRadius / depthScale,
          p.kind === 2 ? goldLeaf : lilac,
          2,
          p.kind === 2 ? '#ffda401e' : '#cc47ed28',
        );
      ring(p.x, p.y, 42, 10, f.id ? red : blue, 3, '#131e2099');
    }
    if (!a) continue;
    c.save();
    c.globalAlpha *= unit(Math.min(a.t * 3, (5 - a.t) * 3));
    const left = a.x - 488;
    for (const p of a.all) {
      if (p.extra) {
        ring(p.x, p.y, 46, 17, goldLeaf, 3);
        continue;
      }
      const active = [1, 3, 2, 2, 2, 0][a.stage] === p.kind;
      rect(left + p.col * 244 + 1, p.y - 32, 242, 64, active ? '#ecb3394f' : '#0318158c');
    }
    for (let j = 0; j < 5; j++) {
      rect(left + j * 244, 410, 2, 260, goldLeaf);
      rect(left, 410 + j * 65, 976, 2, goldLeaf);
      if (j < 4) {
        txt(letters[j], left + 122 + j * 244, 395, 22, goldLeaf, 'center', true);
        txt(letters[j], left - 25, 443 + 65 * j, 20, goldLeaf, 'center', true);
      }
    }
    c.restore();
  }
}
function sprout(p, h, q) {
  const x = p.x,
    y = p.y;
  if (q < 0.55) {
    const top = y - Math.max(0.01, (h * 0.5 * q) / 0.55);
    path(
      [
        [x, y],
        [x - 4, (top + y) * 0.5],
        [x, top],
      ],
      null,
      '#60752b',
      6,
    );
    for (const d of [-1, 1]) ring(x + 14 * d, top + 4 * d, 18, 8, '#263818', 2, '#a1d84a', -0.48 * d);
    orb(x, y - 5, 9, !!(p.kind & 1));
  }
  if (q > 0.34) {
    c.save();
    c.globalAlpha *= unit((q - 0.34) / 0.19);
    botanical(p.kind, x, y, h * (0.43 + 0.57 * unit((q - 0.34) / 0.66)));
    c.restore();
  }
}
function props(f, add) {
  const a = castOf(f);
  for (const p of a?.all || f.plants) {
    const k = p.kind,
      h = (k < 2 ? 208 : 94) * (a ? (p.extra ? 0.66 : 0.84 - 0.095 * p.row) : 1);
    add(p.y, () => {
      const q = a
        ? p.extra
          ? 1
          : unit((a.t - 0.08 - p.row * 0.065 - p.col * 0.035) / 0.62)
        : unit(p.t / p.grow);
      c.save();
      if (a) {
        const spent = a.t > [4.18, 1.85, 3.45, 2.55][k];
        c.globalAlpha *=
          unit((5 - a.t) * 2.8) * (spent ? 0.34 : [1, 3, 2, 2, 2, 0][a.stage] === k ? 0.98 : 0.72);
      }
      if (p.flash) c.globalAlpha *= 0.6;
      if (game.f.some((o) => o.y < p.y && Math.abs(o.x - p.x) < 90)) c.globalAlpha *= 0.52;
      sprout(p, h, q);
      c.restore();
      if (!a && q < 1) {
        const y = p.y - 29 - h * (0.48 + 0.52 * q);
        rect(p.x - 34, y - 4, 68, 12, '#091a20');
        rect(p.x - 32, y - 2, (64 * p.hp) / seedHp(p.kind), 4, f.id ? red : blue);
        rect(p.x - 32, y + 3, 64 * q, 3, goldLeaf);
      }
    });
  }
}
function volley(p, tgt, w) {
  if (w < 0 || w > 1) return;
  const x = p.x,
    y = p.y - (p.extra ? 125 : 157 - p.row * 18);
  const ex = tgt.x,
    ey = tgt.y - 95 - tgt.z;
  const d = Math.hypot(ex - x, ey - y);
  const u = unit(1 - ((1 - w) * 980) / (d + 230));
  const X = x + (ex - x) * u,
    Y = y + (ey - y) * u - 140 * Math.sin(u * pi);
  const b = unit(u - 0.18);
  path(
    [
      [x + (ex - x) * b, y + (ey - y) * b - 140 * Math.sin(b * pi)],
      [X, Y - 11],
      [X + 7, Y],
      [X, Y + 11],
    ],
    '#ffe25ad4',
  );
  ring(X, Y, 22, 22, '#fffac8', 3, '#ffb60480');
  orb(X, Y, 17, false);
}
function experiment(f, a, o) {
  const t = a.t;
  const Y = o.y - o.z - 90;
  c.save();
  c.globalAlpha *= unit(Math.min(t * 4, (5 - t) * 3));
  for (const p of a.all) {
    if (p.kind === 1 && t > 0.72 && t < 1.9) {
      const to = f.bind || !a.impact ? o : a.impact;
      vine(p.x, p.y - 146, to.x, to.y - to.z - 96, -110, unit((t - 0.72) / 0.33) * unit((1.9 - t) / 0.32));
    }
    if (p.kind === 3 && t > 1.53 && t < 2.45)
      vine(p.x, p.y - 5, o.x, o.y - 4, 18, unit((t - 1.53) * 3.4), true);
    if (p.kind === 2 && t > 2.22 && t < 3.39) {
      const u = ((t - 2.22) / 0.31) % 1,
        dx = (p.x - o.x) * 0.2;
      vine(p.x, p.y, o.x + dx, o.y - 9, 20, unit((t - 2.22) / 0.29));
      orb(o.x + dx * (1 - u), o.y - 13 - 100 * Math.sin((pi * u) / 2), 10, false);
    }
    if (p.kind === 0 && a.target) volley(p, a.target, (t - 3.52) / 0.66);
  }
  for (const b of beats.slice(2, 5)) burst(o.x, Y, 146, (t - b) / 0.31);
  if (a.target && t >= 4.18) {
    const x = a.target.x, y = a.target.y - a.target.z - 94, age = (t - 4.18) / 0.69;
    const size = 180 + 290 * (1 - (1 - unit(age)) ** 4);
    paint(5, x, y, size, size, 0.18 * age, 1 - age * age);
    petals(x, y, age, 26, 346);
  }
  if (t >= 0.54 && t < 4.14) {
    const u = ((t - 0.54) * 1.8) % 1;
    const x = f.x + f.d * (94 + u * 90),
      y = f.y - 185 - 30 * Math.sin(u * pi);
    path(
      [
        [f.x + f.d * 91, f.y - 177],
        [x, y],
      ],
      null,
      '#ffdf7b',
      2,
    );
    txt(letters[Math.floor((t - 0.54) * 1.8) % 4], x, y, 26, '#fff4af', 'center', true);
  }
  const full = t > 4.15;
  const q = full ? 1 + 0.14 * Math.sin(unit((t - 4.15) / 0.38) * pi) : 1;
  const y = full ? 231 : 228;
  c.save();
  c.translate(a.x, y);
  c.scale(q, q);
  const color = [1, 3, 2, 2, 2, 0][a.stage];
  const w = full ? 88 : 62;
  path(
    [
      [-w * 2 - 14, 0],
      [-w * 2, -33],
      [w * 2, -33],
      [w * 2 + 14, 0],
      [w * 2, 33],
      [-w * 2, 33],
    ],
    '#081912df',
    goldLeaf,
    1.5,
  );
  for (let i = 0; i < 4; i++) {
    const active = full || (a.traits ^ i) === color;
    txt(
      [9, 3, 3, 1][i],
      (i - 1.5) * w,
      0,
      full ? 54 : active ? 43 : 32,
      active ? goldLeaf : '#f0ead6b8',
      'center',
      true,
    );
    if (i < 3) txt('∶', (i - 1) * w, 0, 28, goldLeaf);
  }
  c.restore();
  c.restore();
}
function foreground() {
  for (const f of game.f) {
    if (!f.plants) continue;
    const o = game.f[1 - f.id],
      a = castOf(f);
    if (a) experiment(f, a, o);
    for (const p of f.plants) {
      const b = p.ball;
      if (p.kind === 1 && b) {
        const tip = f.bind?.p === p ? o : b;
        vine(p.x, p.y - 163, tip.x, tip.y - tip.z - 90, -65);
      }
      if (p.kind === 0 && b) {
        if (!p.shots) {
          const angle = Math.atan2(b.y - b.z - p.y + 78, b.x - p.x);
          paint(0, b.x, b.y - b.z - 89, 178, 161, angle, 1, 0.835, 0.58);
        } else impact(b.x, b.y - b.z - 89, p.t - p.grow - p.shotAt - p.flight, false);
      }
      if (p.kind === 2 && p.shots) {
        const w = unit((p.t - p.grow - p.next + 0.25) / 0.25);
        paint(1, p.x, p.y - 37, patchRadius * (1.45 + 0.5 * w), 82, 0, 0.95 - w);
        petals(p.x, p.y - 25, w, 7, patchRadius * 0.76);
      }
    }
    if (f.bind && o.held === 'vine') {
      for (let j = 0; j < 3; j++) {
        const y = o.y - o.z - 30 - 35 * j;
        vine(o.x - 51, y, o.x + 51, y - 18, 24, 1, true);
      }
    }
    if (f.a?.k === 'atk') comboFX(f, f.a);
  }
}
module.exports = { background, props, foreground, ground, orb, botanical };
