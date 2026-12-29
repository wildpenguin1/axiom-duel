'use strict';
const optics = require('./optics.js');
const { pulseRange, pulseArt, phantomSprite } = require('./motion.js');
const shadowDisk = require('./disk.js');
// Slot colour survives low mass, overlapping fields, fusion and detonation.
const teams = [
  { glow: '#20e0ff', shade: '#0069dc', bright: '#b6faff', sign: 1 },
  { glow: '#ff543d', shade: '#c01952', bright: '#ffcc87', sign: -1 },
];
function shockFront(e, u, R, merge) {
  const { glow: color, shade, bright, sign } = teams[e.id ^ localSide()];
  const wind = progress(e.t, 0, 0.066),
    p = progress(u, 0.07, 0.41);
  if (wind < 1) {
    const r = R * (0.51 - 0.4 * wind);
    ring(0, 0, r, r, bright, 3 + 6 * wind, '#04051afa');
    ring(0, 0, r + 6, r + 6, color, 2);
  }
  if (p <= 0 || p >= 1) return;
  const k = 1 - (1 - p) ** 2,
    rad = R * (0.09 + 1.03 * k);
  c.save();
  c.globalAlpha *= 1 - progress(p, 0.39, 0.61);
  c.rotate(sign * (merge ? 0.24 : -0.15));
  c.scale(1, merge ? 0.87 : 0.77);
  // Shattered dark rim, with a bright inner edge and a delayed secondary front.
  const ray = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  // Broken arcs and shards travel at different speeds instead of expanding as a single disk.
  const n = merge ? 29 : 22;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + sign * k * 0.26,
      seed = hash(i + 17);
    const b = a + 0.022 + 0.19 * hash(i + 85);
    const spin = sign * (merge ? 0.055 : 0.3) * (1 - p);
    const length = rad * (0.74 + (0.2 + 1.24 * seed) * (1 - p));
    const start = rad * (0.13 + 0.65 * k + 0.22 * hash(i)),
      tip = a + (b - a) * 0.34 + spin;
    if (length <= start) continue;
    const base = start + 0.24 * (length - start);
    path(
      [ray(a - 0.033, start), ray(a, base), ray(tip, length), ray(b, base), ray(b + 0.013, start)],
      i % 3 ? '#080c2be0' : shade,
    );
    path([ray(a, start), ray(tip, length * 0.94), ray(b, base)], i % 2 ? color : bright);
    if (i % 3) path([ray(a, base), ray(tip, length * 0.85), ray(b, base)], white);
  }
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.4 + sign * k * (merge ? 0.38 : 1.2);
    const arc = (s) => ray(angle + sign * s, rad * (0.67 + 0.36 * hash(i + 48) + s * 0.16));
    const end = 0.51 + 0.86 * hash(i + 35);
    ribbon(arc, 0, end, 10 * (1 - p) + 1, shade, 14);
    ribbon(arc, 0.04, end, 7 * (1 - p) + 1, color, 14);
    ribbon(arc, 0.09, end, 3.6 * (1 - p) + 0.6, white, 14);
  }
  const q = out(progress(p, 0.32, 0.68));
  if (q > 0) ring(0, 0, rad * q * 0.88, rad * q * 0.88, color, 9 * (1 - q) + 1);
  c.restore();
  glow(0, 0, R * 1.88, bright, (1 - p) ** 2, 0.065);
}
function blastFX(e, front) {
  const { glow: color, shade, bright, sign } = teams[e.id ^ localSide()],
    merge = e.k === 'merger';
  const u = e.t / e.life,
    R = e.v,
    burst = out(progress(u, 0.065, 0.32)),
    fade = 1 - progress(u, 0.37, 0.63);
  const collapse = progress(u, 0, 0.08);
  c.save();
  c.translate(e.x, e.y - 82);
  c.globalAlpha *= fade;
  if (!front) {
    // Infall and a shearing outer shock. The ground ellipse reaches the actual hit radius.
    const radius = R * (0.14 + 0.86 * burst);
    ring(0, 82, radius, radius / 1.38, color, 5 * (1 - burst) + 1, shade + '47');
    glow(0, 82, radius * 1.42, color, 0.66, 0.27);
    for (let i = 0; i < 3; i++) {
      const p = out(progress(u, 0.065 + i * 0.076, 0.6)),
        r = p * R * (1.22 - 0.12 * i);
      if (p > 0)
        ring(
          0,
          0,
          r,
          r * (merge ? 0.71 : 0.54),
          i === 1 ? bright : color,
          6 * (1 - p) + 0.7,
          null,
          sign * (i - 1) * 0.42,
        );
    }
    const coreRadius = R * (0.11 + 0.33 * Math.sin(collapse * pi) + 0.21 * (1 - burst));
    const shadow = R * (0.64 + burst * 0.84);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, shadow);
    g.addColorStop(0, '#030314');
    g.addColorStop(0.56, '#09072bf2');
    g.addColorStop(1, '#05042500');
    rect(-shadow, -shadow, shadow * 2, shadow * 2, g);
    glow(0, 0, R * 0.96, shade, 0.93);
    shadowDisk(0, 0, coreRadius, sign * (u * 7 + e.x), sign * -0.28, color);
    // Two opposite polar jets for a merger, spiralling radiation for evaporation.
    if (merge) {
      c.save();
      c.rotate(sign * 0.29);
      for (const dir of [-1, 1]) {
        const l = dir * R * burst * 1.54,
          w = 27 * (1 - progress(u, 0.15, 0.48));
        if (w > 0) {
          path(
            [
              [-w, 0],
              [0, l],
              [w, 0],
            ],
            color,
          );
          path(
            [
              [-w * 0.44, 0],
              [0, l * 0.9],
              [w * 0.44, 0],
            ],
            white,
          );
          glow(0, l * 0.35, 42, color, 0.85, 3.2);
        }
      }
      c.restore();
    }
    for (let j = 0; j < (merge ? 9 : 6); j++) {
      const a = j * 2.4 + sign * burst * 1.25;
      const curve = (s) => {
        const v = a + sign * s * (merge ? 1.06 : 2.36),
          r = R * (s * 0.96 + 0.08);
        return [r * Math.cos(v), r * 0.78 * Math.sin(v)];
      };
      ribbon(curve, Math.max(0, burst - 0.64 + u * 0.43), burst, 10 * fade, j % 2 ? color : bright, 14);
    }
  } else {
    // A contracting front follows the inward movement during hit stop and launch.
    if (e.t < 0.2) {
      const fall = e.t / 0.2;
      for (let j = 0; j < 10; j++) {
        const inward = (s) => {
          const theta = (j * tau) / 10 + sign * s * 0.68;
          const d = R * (1 - s) * (0.84 + 0.16 * hash(j + 61));
          return [d * Math.cos(theta), d * 0.7 * Math.sin(theta)];
        };
        ribbon(inward, Math.max(0, fall - 0.24), fall, 3.6 * (1 - fall), bright, 8);
      }
    }
    shockFront(e, u, R, merge);
    const peak = 1 - progress(u, 0.1, 0.32);
    glow(0, 0, R * 0.97, color, peak, 0.15);
    glow(0, 0, R * 0.57, bright, peak * 0.66);
    for (let j = 0; j < (merge ? 38 : 25); j++) {
      const p = progress(u, 0.09 + hash(j) * 0.13, 0.49 + 0.27 * hash(j + 4));
      if (p <= 0 || p >= 1) continue;
      const a = j * 2.4 + sign * p * 0.44,
        len = R * (0.71 + 0.85 * hash(j + 23));
      const dist = len * (1 - (1 - p) ** 2),
        dx = Math.cos(a),
        dy = Math.sin(a) * 0.73;
      const x = dist * dx,
        y = dist * dy + 84 * p * p - 56 * p;
      const w = (j % 3 ? 2 : 5) * (1 - p),
        tail = (1 - p) * (j % 3 ? 36 : 55);
      path(
        [
          [x, y],
          [x - tail * dx - w * dy, y - tail * dy + w * dx],
          [x - tail * dx + w * dy, y - tail * dy - w * dx],
        ],
        j % 2 ? bright : color,
      );
      if (j % 4 === 0) star(x, y, 4 * (1 - p));
    }
  }
  c.restore();
}
function cosmicEvents(k, f, v) {
  if (k === 'silenceStart') {
    tone(47, 1.45, 0.21);
    return;
  }
  if (k === 'shatter') {
    tone(1640, 0.13, 0.1);
    noiseBurst(0.66, 4900, 0.5);
    noiseBurst(0.68, 433, 0.58);
    tone(80, 0.59, 0.27);
    return;
  }
  const life = { evaporation: 0.78, merger: 0.94, birth: 0.33, pulse: 0.27 }[k];
  if (life)
    fx.push({
      k,
      x: f.x,
      y: f.y,
      v: k === 'pulse' ? pulseRange(f, f.seq) : v,
      n: f.seq,
      d: f.d,
      t: 0,
      life,
      id: f.id,
    });
  if (k === 'merger' || k === 'evaporation') {
    const merge = k === 'merger';
    shake = Math.max(shake, merge ? 21 : 17);
    tone(merge ? 146 : 199, 0.25, 0.17);
    noiseBurst(0.14, 4200, 0.27, 0.062);
    noiseBurst(0.56, 870, 0.59, 0.075);
    tone(merge ? 82 : 101, merge ? 0.73 : 0.49, 0.3);
    breakGround(f.x, f.y, 0.83);
  }
  if (k === 'pulse') {
    if (f.seq <= 2) {
      tone(210 + f.seq * 97, 0.2, 0.14);
      noiseBurst(0.16, 2050, 0.13);
    } else {
      tone(f.seq === 3 ? 144 : 92, 0.31, 0.22);
      noiseBurst(0.3, 920, 0.33, 0.014);
    }
  }
  if (k === 'absorb') tone(732, 0.16, 0.13);
  if (k === 'birth' || k === 'radiate' || k === 'release') {
    tone(118, 0.38, 0.26);
    noiseBurst(0.38, 2160, 0.32, 0.11);
  }
}
function drawCosmicEffects() {
  for (const f of game.f) {
    if (f.character.id === 'hawking' && f.a?.k === 'atk' && !f.a.done) {
      const n = f.a.n;
      pulseArt(f.x, f.y, f.d, n, pulseRange(f, n), clamp(f.a.t / f.a.at, 0, 1), 0);
    }
  }
  for (const e of fx) {
    const { k, x, y, d, v } = e,
      u = e.t / e.life;

    if (k === 'merger' || k === 'evaporation') {
      blastFX(e, true);
      continue;
    }
    if (!['pulse', 'birth'].includes(k)) continue;
    c.save();
    c.globalAlpha = 1 - progress(u, 0.42, 0.58);
    if (k === 'pulse') {
      const source = e.n > 2 ? game.f[e.id] : e;
      pulseArt(source.x, source.y, d, e.n, v, 1, u);
    } else if (k === 'birth') {
      ring(x, y - 82, (1 - u) * 97, (1 - u) * 94, teams[e.id ^ localSide()].glow, 2 + u * 4);
    }
    c.restore();
  }
}
function horizonIcon(f, i, r) {
  c.save();
  c.scale(r / 56, r / 56);
  rect(-56, -56, 112, 112, grad(-56, 56, '#223561', '#080d26'));
  for (let n = 0; n < 20; n++) ring(110 * hash(n) - 55, 110 * hash(45 + n) - 55, 1, 1, null, 1, white);
  if (i === 0) {
    phantomSprite(2, 0, -3, 108);
    shadowDisk(4, -23, 12, time);
  } else if (i === 1) {
    c.rotate(-0.49);
    for (let j = -2; j <= 2; j++) path([[-51, 10 * j], [16, 4 * j]], null, '#71efff', 4);
    shadowDisk(15, 0, 17, time, 0);
  } else if (i === 2) {
    for (let j = 0; j < 8; j++) {
      const spiral = (u) => {
        const a = j * pi / 4 + 2.4 * u;
        return [Math.cos(a) * (52 - 39 * u), Math.sin(a) * (52 - 39 * u)];
      };
      ribbon(spiral, 0, 1, 5, j % 2 ? '#839cff' : '#ffbe66');
    }
    shadowDisk(0, 0, 14, time);
  } else if (i === 3) {
    shadowDisk(0, -8, 26, time, -0.4);
    path(
      [
        [-26, -48],
        [-1, -24],
        [-6, -9],
        [14, -2],
        [8, 7],
        [22, 31],
      ],
      null,
      gold,
      2.5,
    );
  } else {
    for (let j = 0; j < 3; j++) ring(16 * j - 19, -5, 10, 24, j === 2 ? white : '#78b9ff', 3, null, 0.29);
  }
  c.restore();
}
module.exports = {
  event: cosmicEvents,
  icon: horizonIcon,
  resource: optics.resource,
  badge: optics.badge,
  props: optics.props,
  ground() {
    optics.ground();
    for (const e of fx) if (e.k === 'merger' || e.k === 'evaporation') blastFX(e, false);
  },
  foreground: drawCosmicEffects,
};
