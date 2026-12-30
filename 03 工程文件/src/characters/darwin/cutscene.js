'use strict';
const { pose } = require('./motion.js');
const { ribbon, burst } = require('./effects.js');
const { spirit, feathers, imprint } = require('./aspects.js');
const unit = (n) => Math.min(1, Math.max(0, n));
const ease = (n) => 1 - (1 - unit(n)) ** 3;
function backdrop(image, zoom, x, y) {
  c.drawImage(image, x * (1 - zoom), y * (1 - zoom), 1280 * zoom, 720 * zoom);
}
// The two strands rise from a cell and split into independent routes.
// Bounded work per frame, including when the camera passes through the helix.
function genesis(t, col) {
  const z = 1.52 - 0.53 * ease(t / 0.72);
  backdrop(images.daOcean, z, 640, 360);
  const grow = unit((t - 0.17) / 0.92),
    radius = 107 * grow;
  c.save();
  c.translate(640, 347);
  c.rotate(-0.64 + 0.56 * grow);
  c.globalCompositeOperation = 'lighter';
  for (let i = -24; i <= 24; i++) {
    const phase = i * 0.25 - t * 6,
      x = i * 25 * grow,
      r = radius * Math.sin(phase),
      d = Math.cos(phase);
    if (!grow || Math.abs(i) > grow * 25) continue;
    c.globalAlpha = unit((grow * 25 - Math.abs(i)) * 0.33) * 0.8;
    if (i % 2 === 0) rect(x - 1, -Math.abs(r), 2, 2 * Math.abs(r), '#8cd4cdac');
    ring(x, r, 6 + 3 * d, 6 + 3 * d, null, 0, col);
    ring(x, -r, 6 - 3 * d, 6 - 3 * d, null, 0, '#79ddfc');
  }
  c.restore();
  for (const d of [-1, 1]) {
    const a = t * 2.2;
    ring(
      640 + d * 103 * grow * Math.cos(a),
      347 + d * 103 * grow * Math.sin(a),
      42 + grow * 20,
      42 + grow * 20,
      col,
      2,
      '#81faff18',
    );
  }
  if (t > 0.64) burst(640, 347, unit((t - 0.64) / 0.54), col);
}
function dust(t, flora, col) {
  for (let j = 0; j < 48; j++) {
    const u = (t * (0.18 + 0.024 * (j % 5)) + j * 0.618) % 1;
    const x = ((j * 341 + 80 * Math.sin(j + t * 2) + 1400 + u * (flora ? 170 : 900)) % 1400) - 60;
    const y = 712 - 666 * u;
    const r = (2 + (j % 6)) * Math.sin(Math.PI * u);
    if (flora) {
      ribbon(x - r, y, x + r, y - r * Math.sin(t * 9 + j), -r, r * 0.62, j % 3 ? col : '#57da76');
    } else {
      ribbon(x - r * 3, y + r, x + r, y - r, r * 0.16, r * 0.33, j % 3 ? col : '#ff763e');
    }
  }
}
function evolution(t, flora, col) {
  const u = unit((t - 0.87) / 1.58);
  const gate = ease((t - 0.82) / 0.49);
  c.save();
  if (gate < 1) {
    c.beginPath();
    c.ellipse(640, 345, 800 * gate, 480 * gate, 0, 0, tau);
    c.clip();
  }
  backdrop(
    flora ? images.daCanopy : images.daExtinction,
    1.28 - 0.28 * ease(u) + 0.11 * unit(t - 2.5),
    flora ? 503 : 262,
    222,
  );
  dust(t, flora, col);
  c.restore();
  if (gate < 1) ring(640, 345, 800 * gate, 480 * gate, col, 9 * (1 - gate));
  if (t < 1.15 || t > 2.7) return;
  if (!flora) {
    // The same fighter crosses the frame. Feet share a continuous trajectory
    // through the tail sweep, forearm bite and wing uppercut.
    const phase = unit((t - 1.15) / 1.55) * 3,
      i = Math.min(2, Math.floor(phase)),
      p = phase - i;
    const flight = Math.sin((phase * Math.PI) / 3);
    const x = 56 + phase * 312 + 26 * Math.sin((p - 0.25) * tau);
    const y = 627 - 66 * flight - 67 * (i === 2 ? ease(p) : 0);
    const size = 1.52 + flight * 0.46;
    const open = p < 0.28,
      recover = p > 0.76;
    const [name, id] =
      i === 0
        ? open
          ? ['Transit', 1]
          : recover
            ? ['Beast', 1]
            : ['Fang', 4]
        : i === 1
          ? open
            ? ['Beast', 4]
            : recover
              ? ['Transit', 5]
              : ['Fang', 8]
          : open
            ? ['Transit', 8]
            : recover
              ? ['Plume', 4]
              : ['Plume', 3];
    c.save();
    c.globalAlpha = unit(phase * 3) * unit((3 - phase) * 3);
    for (let j = 0; j < 6; j++)
      ribbon(
        x - 520,
        y - 28 - j * 28,
        x,
        y - 70 - j * 9,
        75 * Math.sin(phase * 3),
        4,
        j % 2 ? col : '#ecfaff',
      );
    pose(name, id, x, y, 1, size, (i === 0 ? 0.16 : -0.11) * Math.sin(p * Math.PI));
    c.translate(x, y);
    c.scale(size, size);
    if (p > 0.21)
      imprint({ form: i + 1, n: i === 0 ? 2 : 3, w: 199 }, unit((p - 0.21) / 0.79), [-53, -106, -170][i]);
    c.restore();
    return;
  }
  for (let i = 0; i < 3; i++) {
    const q = (t - 1.15 - i * 0.32) / 0.87;
    if (q <= 0 || q >= 1) continue;
    const alpha = unit(q * 6) * unit((1 - q) * 5);
    {
      const x = 267 + i * 347;
      const h = ease(q * 1.5);
      c.save();
      c.globalAlpha = alpha;
      for (let j = -2; j < 3; j++)
        ribbon(
          x + 23 * j,
          708,
          x + 70 * j,
          660 - h * (330 - 41 * Math.abs(j)),
          60 * j,
          25,
          j % 2 ? '#427128' : col,
        );
      spirit([12, 13, 7][i], x, 733 - h * 366, 345 * h, i === 0 ? 0 : -1.23 + h * 0.6);
      c.restore();
    }
  }
}
function finale(t, f, o, col) {
  const enter = ease((t - 2.46) / 0.46),
    fire = unit((t - 3.64) / 0.54);
  c.save();
  c.globalAlpha = enter;
  rect(0, 0, 1280, 720, grad(102, 650, '#0308110d', '#040a16ce'));
  c.translate(640 + Math.sin(t * 95) * fire * 13, 422 + Math.cos(t * 81) * fire * 8);
  const zoom = 1 + 0.14 * (1 - enter) + 0.09 * fire;
  c.scale(f.d * zoom, zoom);
  c.translate(-640, -422);
  const x = 900 + 100 * fire,
    y = 565 - fire * 198;
  ring(x, 568, 112, 18, null, 0, '#05080bad');
  viewFor(o).draw({ ...o, x, y: 565, z: 565 - y, d: -1, held: 'nature', a: null, stun: 0.1 });
  const pull = ease((t - 2.66) / 0.98);
  const hand = 333 - 230 * (1 - enter);
  if (f.flora) {
    for (let i = 0; i < 6; i++) {
      const s = ease((t - 2.52 - 0.077 * i) / 0.4),
        w = 127 + 30 * i;
      const dx = i % 2 ? -1 : 1;
      spirit(6, x + dx * (120 - i * 14), 664 - s * (130 + 34 * i + 170 * fire), w * s, -1.57 - dx * 0.32);
    }
    pose('Grove', t < 2.77 ? 0 : t < 3.09 ? 1 : t < 3.64 ? 10 : 11, hand, 570, 1, 1.55);
    for (let j = 0; j < 4; j++) {
      const from = y - 12 - j * 54,
        w = 99 + 33 * (1 - pull),
        h = 25 * Math.sin(t * 5 + j);
      ribbon(x - w, from - h, x + w, from - 49 + h, -36, 22, '#234923');
      ribbon(x - w + 2, from - h, x + w - 4, from - 49 + h, -37, 11, '#96ba32');
      ribbon(x - w + 4, from - h - 2, x + w, from - 49 + h, -36, 4, '#faff96');
      for (let d of [-1, 1])
        ribbon(
          x + w * d,
          from - 25 + d * h,
          x + 147 * d,
          from - 65 + d * h + 17 * Math.cos(t * 9 + j),
          19,
          18,
          '#79a63d',
        );
    }
    if (fire) {
      for (let d of [-1, 1]) {
        c.save();
        c.translate(x, 520);
        c.scale(d, 1);
        spirit(7, 119 * (1 - fire), -207 * fire, 431 * ease(fire * 2), -1.6 + fire * 0.48);
        c.restore();
      }
      for (let j = -5; j <= 5; j++) {
        const s = unit(fire * 1.52 - Math.abs(j) * 0.083);
        if (!s) continue;
        const dx = j * 59 * s;
        spirit(8, x + dx, 630 - s * (590 - Math.abs(j) * 48), 175 + 38 * s, -1.6 + j * 0.12, 0.85);
        for (let n = 0; n < 3; n++)
          ribbon(
            x + j * 30,
            627,
            x + dx,
            630 - s * (590 - Math.abs(j) * 48),
            dx * 0.4,
            8 - n * 2,
            ['#354c1b', '#8ed531', '#fffbc5'][n],
          );
      }
    }
  } else {
    pose(
      'Tools',
      t < 2.79 ? 0 : t < 3.06 ? 1 : fire > 0.21 ? 3 : 2,
      hand - 36 * Math.sin(fire * Math.PI),
      574,
      1,
      1.61,
      -0.07 * fire,
    );
    const muzzle = hand + 191;
    for (let i = 0; i < 16; i++) {
      const angle = i * 2.4 + t * 4,
        r = (1 - pull) * 239 + 17;
      ribbon(muzzle + r * Math.cos(angle), 366 + r * Math.sin(angle), muzzle, 366, 21, 5, col);
    }
    if (fire) {
      const tip = muzzle + ease(fire * 2.6) * 936;
      const fade = unit((1 - fire) * 2.4);
      const front = tip - muzzle;
      for (let j = -3; j <= 3; j++) {
        const spread = j * (16 + 57 * fire),
          lead = front * (1 - 0.058 * Math.abs(j));
        ribbon(
          muzzle,
          366,
          muzzle + lead,
          346 + spread,
          j * 18 * fire,
          fade * (j === 0 ? 17 : 6),
          j % 2 ? col : '#fffde0',
        );
      }
      spirit(4, tip - 149, 346, 411, -0.02, fade);
      for (let j = 0; j < 24; j++) {
        const a = j * 2.4,
          r = (110 + 71 * (j % 5)) * fire;
        const X = x + r * Math.cos(a),
          Y = y - 136 + r * Math.sin(a);
        ribbon(X, Y, X + 65 * Math.cos(a), Y + 65 * Math.sin(a), 6, 6 * fade, j % 3 ? col : '#fffbe8');
      }
      burst(muzzle, 367, fire, col);
      feathers(x, 356, fire);
    }
  }
  if (fire) burst(x, y - 139, fire, col);
  c.restore();
}
function cutscene(t) {
  const f = game.f.find((v) => v.a?.k === 'origin'),
    o = game.f[1 - f.id];
  const col = f.flora ? '#ceff81' : '#ffbc48';
  c.save();
  rect(0, 0, 1280, 720, '#03090f');
  if (t < 1.32) genesis(t, col);
  if (t > 0.82) evolution(t, f.flora, col);
  if (t >= 2.46) finale(t, f, o, col);
  for (const at of [0.83, 2.45, 3.64]) {
    const p = (t - at) / 0.16;
    if (p >= 0 && p < 1) rect(0, 0, 1280, 720, 'rgba(255,246,206,' + 0.76 * (1 - p) ** 2 + ')');
  }
  const bar = 52 + 6 * Math.sin((Math.PI * t) / 4.2);
  rect(0, 0, 1280, bar, '#03090f');
  rect(0, 720 - bar, 1280, bar, '#03090f');
  c.restore();
}
module.exports = { cutscene };
