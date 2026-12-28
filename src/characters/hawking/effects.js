'use strict';
const { core, influence, fieldsOverlap } = require('./blackhole.js');
const { horizon, fieldForce } = require('./config.js');
const { voidBolt, pulseRange, pulseArt, phantomSprite } = require('./motion.js');
const shadowDisk = require('./disk.js');
// Slot colour survives low mass, overlapping fields, fusion and detonation.
const teams = [
  { glow: '#20e0ff', shade: '#0069dc', bright: '#b6faff', sign: 1 },
  { glow: '#ff543d', shade: '#c01952', bright: '#ffcc87', sign: -1 },
];
function drawField() {
  for (const f of game.f)
    for (const h of f.wells || []) {
      const { glow: color, sign, shade } = teams[h.id ^ localSide()];
      const t = game.t,
        r = influence(h.m),
        theta = sign * t;
      const nearEnd = h.m < 0.17 || h.forced;
      c.save();
      c.translate(h.x, h.y);
      ring(0, 0, r, r * fieldForce.depthScale, '#08152a99', 3, shade + '24');
      c.setLineDash(h.id !== localSide() ? [14, 7] : []);
      ring(0, 0, r, r * fieldForce.depthScale, color, nearEnd ? 3.2 : 2);
      c.setLineDash([]);
      for (let j = 0; j < 16; j++) {
        const q = (t * (nearEnd ? 1.9 : 0.67) + hash(j + 120)) % 1;
        const v = (j * tau) / 16 + theta + sign * q * 2.8,
          d = (1 - q) * r;
        const xy = (s) => [
          Math.cos(v + sign * s * 0.15) * d,
          Math.sin(v + sign * s * 0.15) * d * fieldForce.depthScale - q * 79 - 4 * s,
        ];
        path([xy(0), xy(1)], null, color, 2);
      }
      c.restore();
    }
  for (const e of fx) if (e.k === 'merger' || e.k === 'evaporation') blastFX(e, false);
}
// Two short streams travelling along opposing arcs distinguish drift from a stationary pair.
function drawConvergence(a, b) {
  if (!a.forced && !fieldsOverlap(a, b)) return;
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length < core(a.m) + core(b.m)) return;
  const team = teams[a.id ^ localSide()],
    bow = Math.min(0.19, 46 / length);
  c.save();
  c.globalAlpha *= Math.min(1, a.age * 4, b.age * 4);
  for (const dir of [-1, 1]) {
    const arc = (s) => {
      const u = dir > 0 ? s : 1 - s;
      const offset = Math.sin(pi * s) * bow * dir;
      return [a.x + u * dx - offset * dy, a.y - 82 + u * dy + offset * dx];
    };
    const tip = (game.t * (a.forced ? 3 : 1.15)) % 1;
    ribbon(arc, 0, 1, 1.8, team.glow + '65', 16);
    ribbon(arc, Math.max(0, tip - 0.32), tip, 2.6, team.glow, 10);
    ribbon(arc, Math.max(0, tip - 0.17), tip, 1.3, team.bright, 8);
  }
  c.restore();
}
function drawCores() {
  for (const f of game.f) if (f.wells?.length === 2) drawConvergence(...f.wells);
  const t = game.t;
  for (const f of game.f)
    for (const h of f.wells || []) {
      const { glow: color, sign, bright } = teams[h.id ^ localSide()],
        r = core(h.m);
      const hurry = h.m < 0.17 || h.forced;
      const tilt = sign * (-0.28 + 0.06 * Math.sin(t * 2));
      // Separate the two cores visually when opponents place wells on top of each other.
      // Pull and detonation continue to use the unmodified ground positions.
      const other = game.f[1 - h.id].wells || [];
      let lift = 0;
      for (const w of other) {
        const gap = core(w.m) + r + 23,
          dx = h.x - w.x,
          dy = h.y - w.y;
        if (Math.hypot(dx, dy) >= gap) continue;
        const offset = (Math.sqrt(gap * gap - dx * dx) - Math.abs(dy)) * 0.5;
        if (offset > Math.abs(lift)) lift = offset * (Math.sign(dy) || -sign);
      }
      const x = h.x,
        y = h.y - 82 + lift;
      shadowDisk(x, y, r * out(progress(h.age, 0, 0.24)), t * sign, tilt, color);
      ring(x, y, r + 7, r + 7, '#02091b', 5);
      ring(x, y, r + 7, r + 7, color, 3, null, -pi / 2, tau * h.m);
      if (hurry) {
        const q = (t * 3.7) % 1;
        ring(x, y, r + 9 + q * 20, r + 9 + q * 20, bright, 2 * (1 - q));
        glow(x, y, 54, color, 0.12 + 0.12 * Math.cos(23 * t));
      }
      // Keep the mass gauge readable. Shape and motion also identify each side without colour.
      c.save();
      c.translate(x, y);
      c.rotate(sign * t * 1.6);
      const orbit = r + 11;
      for (let i = 0; i < (h.id !== localSide() ? 3 : 2); i++) {
        c.rotate(tau / (h.id !== localSide() ? 3 : 2));
        if (h.id !== localSide()) {
          const blade = [
            [orbit - 2, -12],
            [orbit + 7, -6],
            [orbit - 1, 11],
            [orbit + 1, -4],
          ];
          path(blade, color, '#430a27', 1.4);
          path(
            [
              [orbit, -9],
              [orbit + 5, -6],
              [orbit, 6],
            ],
            bright,
          );
        } else {
          ring(orbit, 0, 4.6, 4.6, '#00265c', 1.5, color);
          ring(orbit, 0, 2.6, 2.6, null, 1, white);
        }
      }
      c.restore();
    }
}
// A contracting shadow breaks open into a ragged wave. Keep the centre clear
// after impact so the opponent's launch and the new well remain visible.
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
    ring(0, 82, radius, 0.4 * radius, color, 5 * (1 - burst) + 1, shade + '47');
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
    if (bus) bus.gain.value = 0;
    return;
  }
  if (k === 'shatter') {
    if (bus && sound) bus.gain.value = 0.88;
    noiseBurst(0.66, 4900, 0.5);
    noiseBurst(0.68, 433, 0.58);
    tone(80, 0.59, 0.27);
    return;
  }
  const life = { evaporation: 0.78, merger: 0.94, birth: 0.33, wellPull: 0.22, pulse: 0.27 }[k];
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
  if (k === 'birth' || k === 'radiate' || k === 'release') {
    tone(118, 0.38, 0.26);
    noiseBurst(0.38, 2160, 0.32, 0.11);
  }
}
function drawCosmicEffects() {
  for (const f of game.f) {
    if (f.a?.k === 'horizon') voidBolt(f);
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
    if (k === 'wellPull') {
      const color = teams[e.id ^ localSide()].glow;
      c.save();
      c.translate(x, y - 76);
      c.rotate(v);
      c.globalAlpha *= 1 - u * u;
      for (let i = -2; i <= 2; i++) {
        const trail = (s) => [145 * s - 76, i * (23 - 13 * s) + 6 * Math.sin(pi * s)];
        ribbon(trail, Math.max(0, u - 0.34), Math.min(1, u + 0.22), 4, color, 12);
        ribbon(trail, Math.max(0, u - 0.25), Math.min(1, u + 0.18), 1.6, white, 12);
      }
      c.restore();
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
    for (let d of [-1, 1]) shadowDisk(15 * d, -8 + 12 * d, 12, time);
  } else if (i === 2) {
    if (f.wells.length === 2) {
      for (let d of [-1, 1]) shadowDisk(25 * d, -6, 12, time);
      star(0, -5, 12);
    } else {
      for (let j = 0; j < 14; j++) {
        const a = j * 0.45;
        path(
          [
            [Math.cos(a) * 24, Math.sin(a) * 24 - 6],
            [Math.cos(a) * 46, Math.sin(a) * 46 - 6],
          ],
          null,
          f.wells.length ? '#ffac5f' : '#7ddfff',
          3,
        );
      }
      shadowDisk(0, -6, 16, time);
    }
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
function stockBadge(f, r, index) {
  const second = index === 2;
  const count = second ? f.radiation : f.stock;
  const capacity = second ? horizon.controlCapacity : horizon.capacity;
  const cd = f.cd[index - 1],
    interval = second ? horizon.control : horizon.stock;
  c.save();
  c.translate(0, -r + 2);
  for (let i = 0; i < capacity; i++) {
    const x = (i - (capacity - 1) / 2) * 22;
    ring(x, 0, 9, 9, white, 1.5, i < count ? gold : ink);
    if (i === count && cd) ring(x, 0, 8, 8, blue, 3, null, -pi / 2, (1 - cd / interval) * tau);
  }
  c.restore();
}
module.exports = {
  event: cosmicEvents,
  icon: horizonIcon,
  badge: stockBadge,
  ground: drawField,
  foreground() {
    drawCosmicEffects();
    drawCores();
  },
};
