'use strict';
const { horizon, pulse } = require('./config.js');
const { forwardPoint } = require('./blackhole.js');
const shadowDisk = require('./disk.js');
// Source box and rear-axle pivot, measured per drawing. The head, arms and
// feet remain supported. Only the ultimate replaces the chair with a standing pose.
const reactionFrames = [
  [48, 16, 441, 478, 173, 403, -44],
  [523, 18, 472, 478, 669, 407, -38],
  [1004, 16, 520, 487, 1209, 408, -27],
  [4, 560, 503, 454, 235, 912, -14],
  [511, 591, 503, 404, 752, 899, -5],
  [1017, 630, 518, 365, 1278, 902, -2],
];
function reactionPose(f) {
  if (f.rising) {
    const t = 1 - f.rising / 0.4;
    const frame = [5, 4, 3, 2, 1, 0][Math.min(5, Math.floor(t * 6))];
    return [frame, 0.04 * Math.sin(t * pi * 2), 0];
  }
  if (f.down) {
    const t = 1.5 - f.down,
      rebound = progress(t, 0, 0.22);
    return [
      t < 0.048 ? 3 : t < 0.16 ? 4 : 5,
      -0.055 * Math.sin(t * 34) * Math.exp(-t * 10),
      -9 * Math.sin(pi * rebound),
    ];
  }
  if (f.juggled || f.z > 0 || f.sling || f.held === 'spin') {
    const frame = f.z < 30 && f.vz > 0 ? 0 : f.vz > 280 ? 1 : f.vz < -150 ? 3 : 2;
    return [frame, clamp(-f.vz / 6800, -0.09, 0.05) - 0.04 * Math.sin(f.recoil * 8), 0];
  }
  if (f.stun || f.held || (f.flash && !f.a)) {
    const kick = Math.sin(pi * progress(f.recoil, 0, 0.24));
    return [kick > 0.77 ? 1 : 0, -0.085 * kick, 0];
  }
  return null;
}
function seatedHawking(pose) {
  if (!pose) {
    c.drawImage(images.seat, -116, -212, 219.1, 219.1);
    return;
  }
  const [frame, angle, offset] = pose;
  const [sx, sy, w, h, ax, ay, pivot] = reactionFrames[frame];
  const scale = 0.443;
  c.save();
  c.translate(pivot, -36 + offset);
  c.rotate(angle);
  c.drawImage(images.reaction, sx, sy, w, h, (sx - ax) * scale, (sy - ay) * scale, w * scale, h * scale);
  c.restore();
}
function drawHawking(f) {
  const t = game.t,
    k = f.a?.k,
    side = f.id ? '#ff916c' : '#64ecff',
    x = f.x,
    y = f.y - f.z;
  ring(x, f.y, 78, 13, side, 1.8, '#080e2366');
  c.save();
  c.translate(x, y);
  c.scale(f.d, 1);
  if (k === 'horizon') {
    levitate(f);
    c.restore();
    return;
  }
  const fade = f.rising || f.wake || f.escapeSafe || (k === 'dodge' && f.safe);
  const pose = reactionPose(f);
  const moving = (!pose && f.moving) || k === 'dodge' || k === 'escape';
  const streak = k === 'dodge' || k === 'escape';
  const color = k === 'escape' ? '#ffca5a' : side;
  if (streak) {
    const a = f.a,
      tint = 1 - progress(a.t, 0.14, 0.25);
    for (let j = 1; j < 5; j++) {
      c.save();
      c.translate((a.ox - x) * f.d * j * 0.21, (a.oy - y) * j * 0.21);
      c.globalAlpha = tint * (0.31 - 0.053 * j);
      c.shadowColor = color;
      c.shadowBlur = 12;
      seatedHawking();
      c.restore();
    }
  }
  if (moving) {
    const ax = streak ? (f.a.ox - x) * f.d : -f.dx * f.d * 98,
      ay = streak ? f.a.oy - y : -f.dy * 62;
    for (let j = 0; j < 14; j++) {
      const q = (t * 2.2 + hash(j)) % 1,
        s = hash(j + 71) * 98 - 64;
      const trail = (p) => [s + ax * p, -3 - hash(50 + j) * 31 + ay * p - 12 * p * p];
      current(trail, q * 0.39, q + 0.21, 3.6, color);
    }
  }
  c.save();
  if (fade) c.globalAlpha = 0.45 + 0.09 * Math.sin(t * 17);
  if (f.flash || f.down) {
    c.shadowColor = f.down ? '#42507b' : '#ffdb8c';
    c.shadowBlur = 13;
  }
  if (f.victory != null) {
    const u = out(progress(f.victory, 0, 0.36));
    c.translate(0, -22 * u);
    const r = 30 * u;
    glow(74, -168, r + 4, side, 0.7);
    ring(74, -168, r, r, '#ffd890', 2, ink);
    ring(74, -168, r * 1.6, r * 0.35, '#b2faff', 2, null, -0.34);
  }
  seatedHawking(pose);
  if (moving) {
    // Reflections travel around the hub, including when backing up.
    c.save();
    c.translate(-44.6, -38.4);
    c.scale(0.81, 1);
    const rotation = (f.x * 0.03 + f.y * 0.016) * f.d;
    for (let i = 0; i < 3; i++) {
      const angle = rotation + (tau * i) / 3;
      ring(0, 0, 33, 33, color, 2.8, null, angle, 1.17);
      ring(0, 0, 30, 30, '#fff9', 1.6, null, angle + 0.07, 0.74);
    }
    c.restore();
  }
  c.restore();
  if (f.down || f.rising) {
    // The chair rights itself under power. No bracing or push-off by the rider.
    const lift = f.rising ? Math.sin((pi * f.rising) / 0.4) : 0;
    const lamp = f.rising ? side : '#ffb37a';
    const x = -74,
      y = -22;
    glow(x, y, 13 + lift * 26, lamp, 0.55 + 0.32 * Math.cos(11 * t));
    if (lift) ring(0, 0, 84 * lift, 17 * lift, side, 2);
  }
  const cast = k === 'seed' || k === 'radiate' || (k === 'atk' && f.a.n <= 2);
  if (cast) {
    const a = f.a,
      p = clamp(a.t / Math.max(0.01, k === 'seed' && !a.released ? horizon.hold : a.at), 0, 1);
    const power = 1 - progress(a.t, a.at, Math.max(0.01, a.len - a.at));
    c.save();
    c.translate(51, -151);
    c.globalAlpha *= 0.42 + 0.58 * power;
    glow(0, 0, 48, color, 0.72);
    for (let j = 0; j < 3; j++) {
      const r = 14 + 16 * ((t * 3 + j / 3) % 1);
      ring(0, 0, r * 0.46, r, white, 1.2, null, 0.12);
    }
    c.restore();
    if (k === 'seed' && !a.done) {
      const point = a.point || forwardPoint(f),
        aim = side;
      ring(-45, -39, 42, 42, aim, 4, null, -pi / 2, p * tau);
      if (a.t > 0.09 && (!a.released || a.x === point.x)) {
        const d = (clamp(point.x, field.left, field.right) - f.x) * f.d,
          dy = point.y - f.y;
        ring(d, dy, 60, 14, aim, 3);
        for (let j = 0; j < 14; j++) {
          const u = (j / 14 + t * 1.3) % 1;
          ring(52 + (d - 52) * u, -151 + (67 + dy) * u - 57 * Math.sin(u * pi), 2, 2, null, 1, aim);
        }
        shadowDisk(d, dy - 82, 16 * p, t, -0.22, side);
      }
    }
    if (k === 'radiate') {
      for (const h of f.wells) {
        const dx = (h.x - f.x) * f.d;
        const arc = (s) => [51 + (dx - 51) * s, -151 + (h.y - f.y + 69) * s - 44 * Math.sin(s * pi)];
        current(arc, 0, p, 5, '#b0a8ff');
      }
    }
  }
  if (!f.down && !f.rising) {
    path(
      [
        [-27, -225],
        [-6, -218],
        [-27, -211],
        [-22, -218],
      ],
      side,
      ink,
      2,
    );
  }
  c.restore();
}

// Anchors in the 1254 x 1254 atlas. Feet, index fingers and chair are registered
// separately so the wheelbase never lifts with the caster.
const voidFrames = [
  [151, 279, 172, 134, 219, 122],
  [465, 296, 472, 119, 534, 105],
  [780, 308, 779, 99, 845, 95],
  [1090, 308, 1091, 82, 1150, 84],
  [151, 617, 129, 416, 206, 414],
  [464, 612, 406, 379, 532, 375],
  [779, 611, 698, 363, 860, 361],
  [1094, 611, 1008, 336, 1193, 334],
  [153, 930, 87, 641, 225, 642],
  [467, 932, 443, 636, 491, 636],
  [779, 935, 777, 635, 790, 635],
  [1091, 936, 1094, 630, 1098, 630],
  [147, 1240, 190, 983, 219, 992],
  [461, 1239, 535, 1007, 553, 1019],
  [757, 1237, 848, 1016, 885, 1022],
  [1101, 1238],
];
function voidSprite(i, x, y, scale) {
  const [px, py] = voidFrames[i],
    sx = Math.round((i % 4) * 313.5),
    sy = Math.round(Math.floor(i / 4) * 313.5);
  c.drawImage(
    images.ascend,
    sx,
    sy,
    313,
    313,
    x + (sx - px) * scale,
    y + (sy - py) * scale,
    313 * scale,
    313 * scale,
  );
}
function levitate(f) {
  const a = f.a,
    t = a.t,
    p = t / a.at,
    drop = progress(t, a.len - 0.49, 0.42);
  if (t < 0.03 || drop >= 1) {
    seatedHawking();
    return;
  }
  const lift = out(progress(t, 0.03, Math.min(0.32, a.at * 0.55))) * (1 - drop * drop * (3 - 2 * drop));
  const i =
    drop > 0
      ? [13, 12, 7, 6, 5, 4, 3, 2, 1, 0][Math.min(9, Math.floor(drop * 10))]
      : p < 0.8
        ? Math.min(11, Math.floor((p - 0.045) * 16))
        : p < 0.88
          ? 12
          : p < 0.96
            ? 13
            : 14;
  const frame = Math.max(0, i);
  const cx = -15 + lift * 41,
    cy = -12 - 86 * lift,
    s = 0.75 + 0.057 * lift;
  voidSprite(15, -4, 0, 0.745);
  glow(cx, cy - 98, 177, '#9a90ff', 0.6 * lift, 1.38);
  for (let j = 0; j < 30; j++) {
    const z = (hash(j) + t * 1.23) % 1,
      theta = j * 2.4 + z;
    const x = cx + Math.cos(theta) * (55 + 79 * z),
      y = -z * 300 * lift;
    path(
      [
        [x, y],
        [x + 3, y + 8 + 15 * z],
      ],
      null,
      j % 3 ? '#c1eeff' : '#fff3bb',
      1.7,
    );
  }
  for (let j = 0; j < 2; j++)
    orbit(cx, cy + 5, 95 * lift, 13 * lift, -0.14 + j * 0.25, t * 8 + j * 2, false, '#69bcff', 5);
  voidSprite(frame, cx, cy, s);
  if (!a.done && frame >= 4) {
    const [px, py, lx, ly, rx, ry] = voidFrames[frame];
    const hand = (u, v) => [cx + (u - px) * s, cy + (v - py) * s];
    const [x1, y1] = hand(lx, ly),
      [x2, y2] = hand(rx, ry);
    if (frame < 10) {
      const r = 7 + 12 * out(progress(p, 0.29, 0.31));
      shadowDisk(x1, y1 - r, r, game.t * 3, 0.25);
      shadowDisk(x2, y2 - r, r, game.t * 3, -0.25);
      current(
        (u) => [x1 + (x2 - x1) * u, y1 - r + (y2 - y1) * u - 34 * Math.sin(pi * u)],
        0,
        1,
        3,
        '#aadfff',
      );
    } else {
      const x = (x1 + x2) / 2,
        y = (y1 + y2) / 2;
      shadowDisk(
        x + (frame > 11 ? 25 : 0),
        y - (frame > 11 ? 0 : 25),
        24 + 8 * progress(p, 0.69, 0.31),
        game.t * 3,
      );
    }
  }
}

function voidBolt(f) {
  const a = f.a;
  if (!a.done || a.missed) return;
  const q = clamp(a.travel / 216, 0, 1),
    x = a.x + a.d * (119 + a.travel - 119 * q),
    y = a.y - 125 - 142 * (1 - q) * (1 - q);
  c.save();
  c.translate(x, y);
  c.scale(a.d, 1);
  glow(0, 0, 148, '#6d65ff', 0.65, 0.37);
  for (let j = 0; j < 7; j++) {
    const tail = (s) => [-s * Math.min(191, a.travel), Math.sin(j * 1.89 + s * 3.7) * 19 - s * 57 * (1 - q)];
    current(tail, 0, 1, 6, j % 2 ? '#5eedff' : '#897eff');
  }
  shadowDisk(0, 0, 39, game.t * 3);
  c.restore();
}
function phantomSprite(frame, x, y, size) {
  const sx = (frame % 3) * 418,
    sy = Math.floor(frame / 3) * 418;
  c.drawImage(images.phantom, sx + 1, sy + 1, 416, 416, x - size * 0.5, y - size * 0.5, size, size);
}
// Only the normal's contact check deals damage. Its optical echoes never register
// as wells and cannot displace a planted well, pull enemies, merge or add meter.
function pulseArt(x, y, d, n, reach, wind, decay) {
  const q = wind * wind,
    u = decay,
    fade = 1 - progress(u, 0.3, 0.7);
  c.save();
  c.translate(x, y);
  c.scale(d, 1);
  c.globalAlpha *= fade;
  const lift = n === 3,
    hand = n >= 3;
  const size = hand ? (lift ? 172 : 203) * (0.46 + 0.54 * wind) : 0;
  const end = 45 + (reach - 45) * q;
  const tip = lift ? -59 - 85 * q - 62 * u : n === 4 ? -222 + 45 * q : -143 + (n === 1 ? 30 : -22) * q;
  const tx = hand ? end - size * 0.31 : end;
  // Filaments grow out of the communication screen and wrap the projectile.
  const start = progress(u, 0, 0.57);
  if (!hand)
    for (let j = 0; j < 7; j++) {
      const arc = (s) => [
        51 + (tx - 51) * s,
        -151 + (tip + 151) * s + Math.sin(s * pi) * Math.sin(s * 4 + game.t * 18 + j) * 19,
      ];
      current(arc, start, 1, j % 2 ? 6 : 3, j % 2 ? '#3f62dd' : '#77eaff');
    }
  if (hand) {
    const frame = (lift ? 0 : 3) + (wind < 0.46 ? 0 : wind < 0.84 ? 1 : 2);
    const mx = tx + (lift ? 0 : 32 * u),
      my = tip;
    glow(mx, my, size * 0.67, '#5653eb', 0.59);
    for (let j = 2; j > 0; j--) {
      c.save();
      c.globalAlpha *= 0.17 / j;
      phantomSprite(frame, mx - 18 * j, my + (lift ? 14 * j : 0), size);
      c.restore();
    }
    phantomSprite(frame, mx, my, size);
    if (lift) shadowDisk(mx + 22, my - size * 0.28, 12 * wind, game.t * 2);
    if (u > 0) {
      const r = 16 + 86 * out(u);
      ring(
        mx + (lift ? 0 : size * 0.31),
        my - (lift ? 40 : 0),
        lift ? r : r * 0.34,
        lift ? r * 0.32 : r,
        white,
        3 * (1 - u),
        '#92dcff2e',
        lift ? -0.14 : 0.08,
      );
    }
  } else {
    const radius = (n === 1 ? 16 : 22) * (0.46 + 0.54 * wind);
    shadowDisk(tx, tip, radius * (1 - u * 0.55), game.t * 3, n === 1 ? -0.32 : 0.31);
    if (n === 2) {
      const angle = game.t * 18;
      for (const sign of [-1, 1])
        shadowDisk(tx + sign * Math.cos(angle) * 32, tip + sign * Math.sin(angle) * 29, 6, game.t);
    }
  }
  if (u > 0)
    for (let j = 0; j < 14; j++) {
      const a = hash(153 + j) * tau,
        r = (44 + hash(j) * 60) * out(u);
      const px = tx + Math.cos(a) * r,
        py = tip + Math.sin(a) * r;
      path(
        [
          [px, py],
          [px - 11 * Math.cos(a), py - 11 * Math.sin(a)],
        ],
        null,
        j % 3 ? '#c4faff' : gold,
        2,
      );
    }
  c.restore();
}
// A curved, tapered forearm. Its root is behind the headrest; the distal
// end meets the wrist in the active hand frame. Draw this pass behind the chair.
function phantomArm(n, reach, wind, u) {
  const lift = n === 3,
    q = wind * wind;
  const size = (lift ? 172 : 203) * (0.46 + 0.54 * wind);
  const end = 45 + (reach - 45) * q;
  const mx = end - size * 0.31 + (lift ? 0 : 32 * u);
  const my = lift ? -59 - 85 * q - 62 * u : -222 + 45 * q;
  const wx = mx - size * 0.28,
    wy = my + size * (lift ? 0.13 : 0.19);
  const px = -90,
    py = -137,
    h = lift ? -27 : -267;
  const point = (s) => {
    const a = 1 - s;
    return [
      a * a * a * px + 3 * a * a * s * -193 + 3 * a * s * s * (wx - 88) + s * s * s * wx,
      a * a * a * py + 3 * a * a * s * h + 3 * a * s * s * (wy + (lift ? 96 : -100)) + s * s * s * wy,
    ];
  };
  const edge = (s, offset) => {
    const [x, y] = point(s),
      [xx, yy] = point(s + 0.001);
    const w =
      (offset * (8 + wind * (11 + 10 * Math.sin(pi * s) + 5 * Math.sin(3 * pi * s)))) /
      Math.max(0.001, Math.hypot(xx - x, yy - y));
    return [x - (yy - y) * w, y + (xx - x) * w];
  };
  c.save();
  c.globalAlpha *= 1 - progress(u, 0.3, 0.7);
  const profile = Array.from({ length: 34 }, (_, i) => i / 33);
  const color = c.createLinearGradient(-147, py, wx, wy);
  color.addColorStop(0, '#1b0f53d8');
  color.addColorStop(0.43, '#1058bfe3');
  color.addColorStop(0.84, '#23135ae3');
  color.addColorStop(1, '#4835a2c7');
  const outline = profile.map((s) => edge(s, 1)).concat(profile.map((s) => edge(s, -1)).reverse());
  path(outline, color, '#8befff', 2);
  for (let j = -3; j <= 3; j++) {
    const curve = (s) => edge(s, 0.275 * j + 0.19 * Math.sin(s * 8 + game.t * 13 + j));
    ribbon(curve, 0, 1, j % 2 ? 3 : 5, j % 2 ? '#6ecaf8a6' : '#302196');
    ribbon(curve, 0.14, 1, 1.4, j % 3 ? '#a0ebff' : '#f8e295');
  }
  for (let j = 0; j < 24; j++) {
    const s = (hash(j) + game.t * 1.3) % 1;
    const [x, y] = edge(s, hash(j + 26) * 1.8 - 0.9);
    if (j % 6 === 0) star(x, y, 4);
    else ring(x, y, 1, 1, null, 1, white);
  }
  for (const sign of [-1, 1]) {
    current((s) => edge(s, sign * (1.2 + 0.23 * Math.sin(s * 9 + game.t * 22))), 0.02, 1, 3, '#7084ff');
  }
  shadowDisk(px, py, 14 + wind * 5, game.t * 2, lift ? 0.38 : -0.38);
  c.restore();
}
function armPass(f) {
  const a = f.a;
  function paint(x, y, d, n, r, w, u) {
    c.save();
    c.translate(x, y);
    c.scale(d, 1);
    phantomArm(n, r, w, u);
    c.restore();
  }
  if (a?.k === 'atk' && !a.done && a.n > 2)
    paint(f.x, f.y, f.d, a.n, pulseRange(f, a.n), clamp(a.t / a.at, 0, 1), 0);
  for (const e of fx)
    if (e.k === 'pulse' && e.id === f.id && e.n > 2) paint(f.x, f.y, e.d, e.n, e.v, 1, e.t / e.life);
}
function pulseRange(f, n) {
  const o = game.f[1 - f.id],
    r = pulse.range[n - 1],
    dx = (o.x - f.x) * f.d;
  return dx >= -25 && abs(f.y - o.y) <= pulse.depth ? clamp(dx + (n > 2 ? 29 : 0), n > 2 ? 160 : 93, r) : r;
}

module.exports = { reactionPose, draw: drawHawking, armPass, voidBolt, pulseRange, pulseArt, phantomSprite };
