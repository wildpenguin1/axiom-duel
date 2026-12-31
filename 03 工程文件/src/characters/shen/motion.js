'use strict';
const { reflect, pages } = require('./book.js');
const { bronze, colors } = require('./ink.js');
const { sin, cos, abs, floor, min, max } = Math;
const mint = '#87ffde',
  dusk = '#0a1e2a',
  amber = '#ffd474';
const feet = {
  skWalk: [356, 356, 355, 356, 337, 340, 338, 305, 346, 346, 346, 346],
  skBrush: [358, 359, 358, 358, 353, 346, 337, 325, 344, 356, 358, 357],
  skCast: [356, 356, 357, 357, 355, 354, 354, 354, 357, 357, 300, 345],
};
// Non-rectangular boundaries in the last row isolate the hat wings and the long brush.
function pose(f, key, i, dx = 0, lift = 0, angle = 0) {
  const ox = 362 * (i % 4),
    oy = 362 * floor(i / 4),
    foot = feet[key][i];
  const scale = key === 'skWalk' ? 0.579 : key === 'skCast' ? 0.578 : 0.589;
  c.save();
  c.translate(f.x + dx * f.d, f.y - f.z - lift);
  c.scale(scale * f.d, scale);
  c.rotate(angle);
  let x = 0,
    y = 0,
    w = 362,
    h = 362;
  if (key === 'skCast' && i === 10) {
    x = -25;
    y = 7;
    w = 369;
    h = 309;
  }
  if (key === 'skCast' && i === 11) {
    x = -33;
    y = 169;
    w = 395;
    h = 193;
  }
  if (key === 'skBrush' && i === 11) {
    x = 25;
    w = 337;
  }
  if (key === 'skBrush' && i === 10) {
    w = 385;
    x = 0;
  }
  if (key === 'skBrush' && i === 9) {
    w = 367;
  }
  if (key === 'skBrush' && i === 6) {
    y = 4;
    h = 352;
  }
  if (key === 'skBrush' && i === 7) {
    y = 5;
    h = 354;
  }
  // Rotating the whole cell around the supporting foot keeps the wrist and brush together.
  c.drawImage(images[key], ox + x, oy + y, w, h, x - 181, y - foot, w, h);
  c.restore();
}
function fighter(f) {
  const a = f.a,
    k = a?.k,
    t = a?.t || 0,
    u = a ? t / a.len : 0;
  let key = 'skWalk',
    i = 0,
    dx = 0,
    lift = 0,
    angle = 0;
  if (f.held || f.stun || f.down || f.rising || f.juggled) {
    key = 'skCast';
    i = f.down ? 11 : f.rising ? 9 : f.juggled || f.held ? 10 : 8 + (f.combo % 2);
  } else if (f.victory != null) {
    i = f.victory < 0.25 ? 1 : 2;
    angle = -0.021 * sin(min(1, f.victory) * pi);
  } else if (k === 'dodge' || k === 'escape') {
    const swap = k === 'escape';
    i = swap ? (u < 0.44 ? 2 : 1) : [5, 6, 7, 8, 9, 10, 11][min(6, floor(7 * u))];
    lift = (swap ? 13 : 9) * sin(pi * u);
    if (swap) {
      c.save();
      c.globalAlpha *= 1 - u;
      pose({ ...f, x: a.ox, y: a.oy }, 'skWalk', 0);
      c.translate(a.ox, a.oy - 103);
      for (let n = 0; n < 21; n++) {
        const h = (u + n / 21) % 1;
        ring(
          65 * cos(n * 17) * h,
          -169 * h + 70,
          10 * (1 - h),
          3,
          null,
          0,
          n % 2 ? mint : amber,
          n * 1.28 + u * 5,
        );
      }
      c.restore();
    }
  } else if (k === 'atk') {
    key = 'skBrush';
    const sequence = [
      [0, 1, 11],
      [4, 5, 0],
      [2, 3, 4],
      [8, 10, 11],
      [4, 5, 11],
    ][a.n - 1];
    i = sequence[t < a.at * 0.74 ? 0 : u < 0.75 ? 1 : 2];
    dx = 13 * sin(pi * u);
    angle = 0.055 * sin(tau * (u - 0.24));
  } else if (k === 'travelS') {
    key = 'skWalk';
    i = 6 + floor(u * 4);
    lift = 12 * sin(pi * u);
  } else if (k === 'formS' || k === 'lawS') {
    i = k === 'formS' ? 2 : 1;
    angle = -0.031 * sin(6 * t);
  } else if (k === 'scroll' || k === 'sea') {
    key = 'skCast';
    i = k === 'scroll' ? 7 : 3;
  } else if (a && ['bronze', 'oil', 'sun', 'strings'].includes(k)) {
    key = 'skCast';
    const q = (t - a.at) / (a.len - a.at);
    i = { bronze: [0, 1, 3], oil: [5, 4, 1], sun: [5, 2, 2], strings: [4, 5, 6] }[k][
      q < 0.18 ? 0 : q < 0.64 ? 1 : 2
    ];
    dx = 7 * sin(q * pi);
  } else if (f.moving) {
    i = 4 + (floor(f.walk * 13) % 8);
    lift = 5 * abs(sin(f.walk * 3.25 * pi));
  } else {
    i = f.chain ? 1 : f.idle % 10 > 8.4 ? 2 : 0;
    angle = 0.009 * sin(game.t * 3.3);
  }
  if (k === 'travelS' || k === 'dodge')
    for (let j = 3; j >= 1; j--) {
      c.save();
      c.globalAlpha *= 0.27 / j;
      pose(f, key, i, -j * 42, lift, angle);
      c.restore();
    }
  pose(f, key, i, dx, lift, angle);
}
function draw(f) {
  ring(f.x, f.y, 54, 10, f.id ? red : blue, 2, '#06152b87');
  c.save();
  if (f.wake || f.rising || f.escapeSafe) c.globalAlpha *= 0.6;
  fighter(f);
  c.restore();
}
function coal(x, y, s, t) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  for (let j = -1; j <= 1; j++) {
    const h = 59 + 28 * sin(t * 9 + 2 * j),
      w = 26 - 7 * abs(j);
    const shift = 19 * cos(t * 6 + j);
    c.save();
    c.translate(j * 18, 0);
    c.beginPath();
    c.moveTo(-w, 0);
    c.bezierCurveTo(-w * 1.4, -h * 0.5, shift, -h * 0.42, shift - 6, -h);
    c.bezierCurveTo(shift + 4, -h * 0.62, w * 1.3, -h * 0.56, w, 0);
    c.fillStyle = grad(-h, 1, '#ff5016a7', '#ffdf73');
    c.fill();
    path(
      [
        [-11, 0],
        [shift * 0.42, -h * 0.63],
        [13, 0],
      ],
      '#fff5a1',
    );
    c.restore();
  }
  c.restore();
}
function ground() {
  for (const f of game.f) {
    if (!f.oil) continue;
    for (const p of f.oil) {
      c.save();
      c.globalAlpha *= min(1, p.life * 3);
      ring(p.x, p.y, 53, 22, p.burn ? '#ff8949' : '#ae8959', 1.2, '#191829ef');
      for (let j = 0; j < 5; j++) {
        const a = j * 11.21 + p.x;
        ring(p.x + 44 * cos(a), p.y + 17 * sin(a), 8 + j * 1.7, 3 + j, null, 0, dusk);
      }
      c.restore();
    }
    for (const p of f.oil) {
      if (p.burn) coal(p.x, p.y, 0.9 * min(1, p.life * 2), game.t + p.x);
      else ring(p.x - 12, p.y - 5, 22, 7, '#90fff474', 1.5, null, pi + 0.25, 1.9);
    }
  }
}
// Wedge of ink with dry-brush filaments and a gilded edge.
function sweep(x, y, rx, ry, start, span, w, tint, stroke) {
  const edge = (q, r) => [x + (rx + r) * cos(start + q * span), y + (ry + r) * sin(start + q * span)];
  const outer = [],
    inner = [];
  for (let j = 0; j <= 32; j++) {
    const v = j / 32,
      h = w * sin(v * pi) ** 0.72;
    outer.push(edge(v, h * (0.72 + 0.09 * sin(j * 41))));
    inner.unshift(edge(v, -h * 0.55));
  }
  path(outer.concat(inner), tint);
  path(outer, null, stroke, 2.6);
  for (let j = 0; j < 4; j++) {
    const a = outer.slice(6 + j * 2, 27 + j).map(([x, y]) => [x + sin(j * 6 + 1) * j * 3, y + j * 4]);
    path(a, null, stroke, j === 1 ? 1.8 : 0.8);
  }
}
function paint(p) {
  const { k, n, d } = p,
    u = p.t / p.len,
    h = 1 - (1 - u) ** 3;
  c.save();
  c.translate(p.x, p.y);
  c.globalAlpha *= min(1, (1 - u) * 2.6);
  if (k === 'sign') {
    const y = -220 - 36 * h;
    rect(-73, y - 16, 146, 33, '#0a1823dc');
    rect(-71, y + 17, 142, 1, colors[n]);
    txt(pages[n], 0, y, 23, colors[n], 'center', true);
    c.restore();
    return;
  }
  c.scale(d, 1);
  if (k === 'stroke') {
    const r = [164, 183, 194, 210, 238][n - 1],
      up = n % 2 === 0 || n === 5;
    if (p.ghost) c.globalAlpha *= 0.66;
    c.translate(0, -90);
    c.rotate([0.15, -0.4, 0.76, -0.04, -0.68][n - 1]);
    sweep(
      43,
      0,
      r - 50 + 15 * u,
      50 + n * 6,
      up ? 1.53 : -1.6,
      (up ? -1 : 1) * (1.5 + h * 1.96),
      18 + n * 3,
      p.ghost ? '#1b636bdb' : '#101827dd',
      p.ghost ? mint : amber,
    );
    for (let j = 1; j <= 14; j++) {
      const x = r * 0.66 + u * (45 + 76 * sin(j * 4)),
        y = sin(j * 7) * 70 * h;
      ring(x, y, 3 + (j % 4), 2, null, 0, j % 2 ? dusk : amber, j * 1.22);
    }
    if (n === 5) {
      c.rotate(0.68);
      c.scale(d, 1);
      txt('破', 150 * d, -71, 47, amber, 'center', true);
    }
  } else if (k === 'toss' || k === 'fold') {
    const x = ((p.tx ?? p.to) - p.x) * d,
      y = p.ty - p.y;
    if (k === 'toss') bronze(x * h, y * h - 109 - 95 * sin(pi * u), 11 + 19 * u, tau * u);
    else
      for (let j = 0; j < 5; j++)
        path(
          [
            [0, j * 13 - 98],
            [x * h, y * h - 126 + 25 * j],
          ],
          null,
          j % 2 ? mint : paper,
          2,
        );
  } else if (k === 'splash') {
    for (let j = 0; j < 52; j++) {
      const x = (15 + ((j * 71) % 463)) * h,
        y = -105 * (1 - h) - sin(u * pi) * (14 + ((j * 31) % 130)) + sin(j) * 23;
      ring(x, y, 4 + (j % 13), 3 + (j % 5), '#ad976e', 0.7, dusk, 1.24 * u - 0.44);
    }
  } else if (k === 'ray') {
    c.translate(0, -117);
    const w = 18 * (1 - u);
    path(
      [
        [0, 0],
        [835, -w * 2],
        [835, w * 2],
      ],
      '#ffc03a69',
    );
    rect(1, -w, 834, 2 * w, '#ffb323bf');
    rect(1, -w * 0.38, 834, 0.76 * w, '#fffbd4');
    for (let j = 0; j < 7; j++) ring(52 + 102 * j + 74 * u, 0, 11 + u * 16, 34 + u * 22, '#fff6afca', 2);
    for (let j = 0; j < 12; j++) rect((83 * j + 300 * u) % 780, 64 * sin(j) * u, 45, 2, amber);
  } else if (k === 'sound') {
    for (let j = -2; j <= 2; j++) {
      const pts = [];
      for (let i = 0; i <= 36; i++)
        pts.push([62 + i * 13, -117 + j * (8 + 1.48 * i) + 10 * sin(i * 0.73 - 14 * u) * sin((pi * i) / 36)]);
      path(pts, null, j % 2 ? paper : mint, 2);
    }
    for (let j = 0; j < 4; j++)
      sweep(12, -115, 67 + 116 * j + 68 * h, 85 + 25 * j, -1.2, 2.4, 12, '#96ffe644', mint);
  } else if (k === 'wind' || k === 'wave') {
    const air = k === 'wind';
    const count = air ? 10 : 4;
    for (let j = 0; j < count; j++) {
      const x = air ? sin(j * 0.73 + 14 * u) * 27 : 75 * u;
      sweep(
        x,
        -(air ? j * 28 : 18 + j * 27),
        33 + j * 13,
        air ? 17 : 45,
        air ? u * 22 + j : pi,
        air ? 5.3 : 3.9,
        air ? 16 : 25,
        '#102d40de',
        j % 3 ? mint : paper,
      );
    }
  } else if (k === 'echo') {
    for (let j = 0; j < 4; j++) ring(0, -106, 16 + j * 25 + 98 * u, 31 + j * 19 + 66 * u, mint, 2.5);
  } else if (k === 'coil') {
    for (let j = -1; j <= 1; j += 2) {
      const pts = [];
      for (let i = 0; i <= 15; i++)
        pts.push([j * (i * 11 + 8 * cos(i * 8 + u * 55)), -128 + 28 * sin(50 * i + 35 * u)]);
      path(pts, null, '#88deff84', 11);
      path(pts, null, paper, 2);
    }
  } else if (k === 'spark' || k === 'burst') {
    if (k === 'burst') coal(0, 0, 3.7 * sin(pi * u), game.t);
    const s = k === 'spark' ? 0.36 : 1;
    for (let j = 0; j < 25; j++) {
      const a = j * 5.21,
        x = s * (76 + 157 * h) * cos(a),
        y = s * (185 * h * sin(a) - 84 + 61 * u * u);
      path(
        [
          [x * 0.78, y * 0.76],
          [x, y],
        ],
        null,
        j % 2 ? amber : '#ff6136',
        2 + (j % 4),
      );
    }
  }
  c.restore();
}
function props(f, add) {
  for (const p of f.paint) add(p.y + (p.k === 'sign' ? 152 : 2), () => paint(p));
  const m = f.mirror;
  if (!m) return;
  const t = game.t;
  add(m.y - 0.1, () => {
    c.save();
    c.translate(m.x, m.y);
    c.globalAlpha *= min(1, m.life * 3);
    ring(0, 0, 38, 12, amber, 1.4, '#151d28b2');
    const r = 66 + 3 * sin(t * 4);
    path(
      [
        [-29, 0],
        [-10, -106],
        [10, -106],
        [29, 0],
      ],
      grad(-94, 0, '#98ffee99', '#52eeff00'),
    );
    bronze(0, -114 + 5 * sin(t * 3.2), r, t * 0.47, m.flash);
    ring(0, -114, r + 10, r + 10, m.lit ? '#7ecaff' : mint, 3, null, -pi / 2, (tau * m.life) / 8);
    if (m.flash || f.resonate) ring(0, -114, r + 19, r + 19, '#fffab6', 2);
    c.restore();
  });
  for (const target of [f, game.f[1 - f.id]]) {
    const p = reflect(m, target),
      own = target === f;
    if (p.x < -145 || p.x > field.width + 145) continue;
    add(p.y - 0.2, () => {
      c.save();
      c.globalAlpha *= min(1, m.life * 3) * (own ? 0.59 : 0.34);
      c.filter = own
        ? 'sepia(1) hue-rotate(114deg) saturate(2.2) brightness(1.4)'
        : 'grayscale(1) brightness(1.65)';
      const ghost = { ...target, ...p };
      if (own) fighter(ghost);
      else viewFor(target).draw(ghost);
      c.restore();
      const tint = own ? mint : '#fff8d6';
      ring(p.x, p.y, 55, 10, tint, 2);
      if (!own)
        for (const j of [-1, 1])
          path(
            [
              [p.x + 70 * j, p.y - 98],
              [p.x + 55 * j, p.y - 85],
              [p.x + 70 * j, p.y - 72],
            ],
            null,
            tint,
            3,
          );
    });
  }
}
module.exports = { draw, ground, props, pose, sweep, coal };
