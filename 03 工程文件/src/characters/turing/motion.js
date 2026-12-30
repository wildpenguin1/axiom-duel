'use strict';
const machine = [
  [0, 71, 419, 258],
  [523, 0, 272, 389],
  [888, 0, 365, 388],
  [28, 399, 372, 394],
  [425, 400, 395, 399],
  [920, 387, 252, 413],
  [0, 803, 442, 451],
  [448, 798, 344, 456],
  [822, 805, 432, 449],
];
function part(i, x, y, size, angle = 0) {
  const r = machine[i],
    h = (size * r[3]) / r[2];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.drawImage(images.atKit, ...r, -size / 2, -h / 2, size, h);
  c.restore();
}
const atlas = [
  [
    [0, 319, 626, 938, 1254],
    [312, 622, 934, 1240],
    [155, 455, 768, 1098, 163, 471, 769, 1092, 145, 462, 771, 1090, 150, 428, 759, 1095],
  ],
  [
    [0, 309, 630, 938, 1254],
    [307, 622, 934, 1244],
    [152, 461, 779, 1106, 143, 475, 781, 1095, 151, 460, 774, 1100, 156, 465, 776, 1088],
  ],
  [
    [0, 314, 625, 934, 1254],
    [306, 616, 929, 1240],
    [175, 486, 798, 1108, 180, 483, 800, 1110, 174, 483, 796, 1100, 167, 478, 796, 1100],
  ],
  [
    [0, 314, 627, 936, 1254],
    [307, 619, 931, 1245],
    [165, 484, 797, 1107, 165, 481, 793, 1108, 165, 478, 788, 1091, 155, 484, 792, 1100],
  ],
  [
    [0, 317, 627, 942, 1254],
    [315, 622, 937, 1250],
    [188, 497, 815, 1123, 169, 472, 798, 1110, 166, 485, 790, 1100, 164, 481, 792, 1104],
  ],
];
function pose(f, move, i, x, y, d, angle = 0, size = 1) {
  const id = move === 2 ? 4 : 2 * Number(f.brain.skin) + Number(move);
  const src = [images.atStrike, images.atMove, images.atDuo, images.atRun, images.atBounce][id];
  const [edges, feet, pivot] = atlas[id],
    j = i >> 2;
  const sx = Math.round(313.5 * (i % 4)),
    sy = edges[j],
    w = Math.round(313.5 * ((i % 4) + 1)) - sx,
    h = edges[j + 1] - sy;
  const s = (id >= 2 ? 0.607 : 0.707) * size;
  c.save();
  c.translate(x, y);
  c.scale(d * s, s);
  c.rotate(angle);
  c.drawImage(src, sx, sy, w, h, sx - pivot[i], sy - feet[j], w, h);
  c.restore();
}
function tape(x, y, x2, y2, width, color, offset = 0) {
  const length = Math.hypot(x2 - x, y2 - y);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(y2 - y, x2 - x));
  rect(0, -width * 0.5 - 2, length, width + 4, '#3d281c');
  rect(0, -width * 0.5, length, width, '#ffe7a4');
  rect(0, -width * 0.5, length, 2, color);
  rect(0, width * 0.5 - 2, length, 2, color);
  for (let i = 0; i < length - 6; i += 7) {
    const bits = (i + offset) * 151;
    for (let j = 0; j < 5; j++)
      if (j === 1 || bits & (1 << j)) rect(i + 2, ((j - 2.45) * width) / 6, 3, width / 9, '#472319');
  }
  c.restore();
}
function arc(f, n, u) {
  const tint = f.brain.skin ? '#ff63df' : '#4bffb5';
  const y = [0, -133, -113, -117, -38, -157][n],
    x = [0, 143, 153, 137, 135, 117][n];
  c.save();
  c.translate(f.x, f.y - f.z);
  c.scale(f.d, f.brain.skin ? 0.89 : 1);
  if (n === 2) {
    const target = f.a.tip == null ? 163 : clamp((f.a.tip - f.x) * f.d, 50, 220);
    tape(15, -110, target * Math.min(1, u * 2.7), y, 17, tint, Math.floor(u * 12));
    part(4, 22, -115, 43, u * 4);
  } else if (n === 3) {
    for (let j = 0; j < 3; j++) {
      const v = (u * 3 + j / 3) % 1,
        yy = y + 34 * (j - 1);
      c.globalAlpha = 1 - v * 0.75;
      path(
        [
          [38, yy + 5],
          [71 + v * 98, yy - 4],
          [107 + v * 90, yy + 1],
          [62, yy + 6],
        ],
        j === 1 ? '#fffaca' : tint,
      );
      part(0, 68 + 85 * v, yy, 53 + v * 21, -0.1 * (j - 1));
    }
  } else if (n === 4 || n === 5) {
    const a = n === 4 ? -0.6 : -1.9,
      base = n === 4 ? 0 : -72;
    for (let k = 0; k < 4; k++)
      ring(
        10,
        base,
        148 - k * 9,
        126 - k * 8,
        k === 1 ? '#fffaba' : tint,
        8 - k * 2,
        null,
        a - 1.3 + u * 2.2 + k * 0.17,
        1.35 - k * 0.2,
      );
  } else {
    path(
      [
        [12, y + 11],
        [50, y - 4],
        [186, y - 8],
        [91, y + 6],
      ],
      tint,
    );
    path(
      [
        [44, y],
        [205, y - 9],
        [126, y + 2],
      ],
      '#fffddd',
    );
  }
  const v = (u * [0, 1, 1, 4, 1, 1][n]) % 1;
  if (v > 0.27 && v < 0.91) {
    c.translate(x, y);
    c.globalAlpha *= Math.sin(((v - 0.27) * pi) / 0.64);
    for (let j = 0; j < 9; j++) {
      c.rotate(tau / 9);
      path(
        [
          [14, -3],
          [28 + (j % 4) * 10 + v * 27, 0],
          [21, 4],
        ],
        j % 2 ? tint : '#fffccb',
      );
    }
  }
  c.restore();
}
function props(f, add) {
  const a = f.a;
  if (!a || a.k !== 'readTape') return;
  const o = game.f[1 - f.id],
    u = a.t / a.at;
  add(f.y + 0.03, () => {
    const tint = f.brain.skin ? '#ff7bdc' : '#64ffba';
    const hold = o.held === 'readTape',
      t = a.t;
    if (hold || a.choice < 0) {
      const reach = a.reach * clamp(u, 0, 1) * clamp((a.len - t) * 4, 0, 1);
      const x = hold ? o.x : f.x + reach * a.d,
        y = hold ? o.y - 92 : f.y - 104;
      const ox = f.x + 32 * a.d,
        oy = f.y - 101;
      tape(ox, oy, x, y, 26, tint, Math.floor(t * 35));
      part(4, ox, oy, 68, t * 26);
      if (hold) {
        for (let j = 0; j < 3; j++) ring(x, y + (j - 1) * 35, 69, 18, tint, 4);
        txt(['回卷', '追击', '绕后', '换位'][a.choice], x, y - 156, 21, tint, 'center', true);
      } else part(2, x, y, 94, a.d * 1.35);
    } else if (a.fired) {
      const p = clamp((t - a.strike) / 0.17, 0, 1);
      c.save();
      c.globalAlpha = 1 - p;
      for (let j = 0; j < 3; j++)
        ring(
          o.x,
          o.y - 103,
          48 + 96 * p + j * 18,
          48 + 96 * p + j * 18,
          j === 1 ? '#fff7c2' : tint,
          7 - j * 2,
        );
      c.restore();
    }
  });
}
function draw(f) {
  const { x, y, z, d, a, brain: b } = f,
    t = a?.t || 0,
    u = a ? t / a.len : 0;
  const tint = b.skin ? '#ff70ef' : '#6affa9';
  ring(x, y, 54, 10, f.id ? red : blue, 2, '#06152b87');
  c.save();
  if (f.wake || f.rising || f.escapeSafe) c.globalAlpha *= 0.6;
  let i = 0,
    move = false,
    r = 0,
    lift = 0;
  if (f.down || f.rising || f.stun || f.juggled || f.held) {
    move = true;
    i = f.down ? 12 : f.rising ? 13 : f.juggled ? (f.vz > 0 ? 10 : 11) : 8 + (f.combo % 2);
  } else if (f.victory != null) {
    move = true;
    i = f.victory < 0.32 ? 14 : 15;
  } else if (a?.k === 'dodge' || a?.k === 'escape') {
    move = true;
    i = 4;
    lift = Math.sin(u * pi) * 10;
  } else if (a?.k === 'atk') {
    const frames = [
      [1, 2, 3, 3, 3, 4],
      [4, 5, 6, 6, 6, 7],
      [8, 9, 10, 9, 8, 9, 10, 11, 11, 7],
      [12, 12, 13, 13, 13, 15],
      [15, 12, 14, 14, 14, 14, 15, 12],
    ][a.n - 1];
    i = frames[Math.min(frames.length - 1, Math.floor(u * frames.length))];
    arc(f, a.n, u);
    r = 0.035 * Math.sin(tau * u);
  } else if (a?.k === 'readTape') {
    move = !a.fired;
    i = a.fired
      ? [6, 11, 3, 9][a.choice]
      : t < 0.08
        ? 14
        : t < a.at
          ? 5
          : a.choice < 0
            ? 5
            : [7, 4, 4, 6][a.choice];
    if (a.choice === 2 && !a.fired)
      lift = 64 * Math.sin(pi * clamp((t - a.begin) / (a.strike - a.begin), 0, 1));
  } else if (a) {
    move = true;
    i = a.done ? 5 : 14;
  } else if (f.moving) {
    move = true;
    i = Math.floor(f.walk * 9) % 4;
  } else if (f.idle > 16 && f.idle < 20) {
    move = true;
    i = 15;
    txt('致 克里斯托弗', x, y - 235, 16, '#ffeeba', 'center', true);
  } else {
    i = f.chain ? 1 : 0;
    r = 0.012 * Math.sin(game.t * 3.5);
  }
  if (b.pulse || (move && i === 4)) {
    const opacity = c.globalAlpha;
    for (let n = 2; n > 0; n--) {
      c.globalAlpha = opacity * 0.13;
      pose(f, move, i, x - d * n * 33, y - z - lift, d, r);
    }
    c.globalAlpha = opacity;
  }
  if (b.skin) {
    if (f.victory != null) {
      move = 2;
      i = 8 + Math.min(3, Math.floor(f.victory * 6));
      lift = i === 9 ? 28 : 0;
    } else if (!a && !f.stun && !f.held && !f.down && !f.rising && !f.juggled && f.idle < 16) {
      move = 2;
      i = f.moving
        ? 4 + (Math.floor(f.walk * 9) % 4)
        : f.chain
          ? 12
          : [0, 0, 1, 2, 3, 3, 2, 1][Math.floor(game.t * 4) % 8];
      lift = f.moving ? 6 * Math.abs(Math.sin((f.walk * 9 * pi) / 2)) : 2 + 2 * Math.sin(game.t * 5);
    } else if (a?.k === 'atk' && a.n === 1) {
      move = 2;
      i = [12, 13, 14, 14, 15][Math.min(4, Math.floor(u * 5))];
    } else if (a?.k === 'atk' && a.n === 5 && u > 0.84) {
      move = 2;
      i = 8;
    }
  }
  pose(f, move, i, x, y - z - lift, d, r);
  if (b.pulse) txt('接管', x, y - z - 241, 19, tint, 'center', true);
  const v = (b.clock - f.changeAt) / 780;
  if (v >= 0 && v < 1) {
    c.globalAlpha = 1 - v;
    for (let j = 0; j < 15; j++) {
      const h = (v + j / 15) % 1;
      ring(x, y - 241 * h, 85 * Math.sin(pi * h), 16, j % 2 ? tint : '#72eaff', 3, null, j + v * 7, pi * 1.4);
    }
  }
  c.restore();
}
module.exports = { part, pose, tape, draw, props };
