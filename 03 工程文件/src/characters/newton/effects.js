'use strict';
const {
  classic,
  gravity: { airShot, spin, meteor: impactZone },
} = require('./config.js');
const meteor = require('./meteor.js');
function inertia(a, front) {
  const t = a.t,
    stop = a.hit ? a.confirm : 0.36,
    travel = clamp(t - a.at, 0, stop - a.at);
  const brake = progress(t, stop, 0.19);
  if (brake >= 1) return;
  const build = out(progress(t, 0, a.at)),
    drive = out(progress(travel, 0, 0.075));
  const push = build * (1 - brake),
    span = 80 + drive * 295;
  c.save();
  c.globalAlpha *= push;
  if (!front) {
    // Linear streaks follow the moving fighter, curving around his silhouette.
    for (let i = 0; i < 19; i++) {
      const j = hash(i + 71),
        b = (i % 2 ? 1 : -1) * (16 + 78 * j);
      const p = (t * 4.2 + hash(3 * i + 7)) % 1;
      const flow = (s) => [
        68 - span * s - 120 * brake,
        -102 + b * (1 + 0.31 * Math.sin(pi * s)) - (12 + 13 * j) * s,
      ];
      const lo = 0.13 + p * 0.69;
      pressureStroke(
        flow,
        lo,
        lo + 0.21 + 0.47 * j,
        1.4 + (i % 4 === 1 ? 6 : 1.2) * drive,
        Math.sin(p * pi) * 0.91,
      );
    }
    // Wake hoops are left at the distance traveled, rather than attached to the shoulder.
    for (let i = 0; i < 3; i++) {
      const age = t - a.at - 0.082 * i;
      if (age <= 0 || age > 0.24 || travel < i * 0.082) continue;
      const q = age / 0.24,
        h = 49 + 103 * out(q),
        x = 30 - (travel - 0.082 * i) * 1460;
      for (const sign of [-1, 1]) {
        const arc = (s) => [
          x + Math.cos(s) * h * 0.31 + 12 * Math.sin(s),
          -93 + sign * Math.sin(s) * h * 0.83,
        ];
        pressureStroke(arc, 0.15, 2.52, 6 * (1 - q), 1 - q);
      }
    }
  } else {
    const nose = 64 + drive * 37 + brake * 68;
    const bow = (s) => [nose - (78 + 46 * drive) * s * s, -95 + (54 + 60 * drive + 25 * brake) * s];
    pressureStroke(bow, -1.05, 1.01, 8 + drive * 4);
    for (const sign of [-1, 1]) {
      const lip = (s) => [nose + 10 - 146 * s * s, -95 + sign * (77 + 54 * drive) * s];
      pressureStroke(lip, 0.13, 0.96, 3.4);
      const edge = (s) => [84 - 285 * s, -96 + sign * (85 * Math.sin(s * 2.2) + 16 * s)];
      pressureStroke(edge, 0.16, 0.88, 4 * drive, 0.85);
    }
  }
  c.restore();
}
function transferImpulse(u) {
  const p = out(progress(u, 0, 0.73));
  c.save();
  c.globalAlpha *= (1 - u) ** 1.5;
  for (let j = 0; j < 2; j++) {
    const radius = 27 + (125 - 36 * j) * p;
    const arc = (s) => [p * (124 - j * 95) + Math.cos(s) * radius * 0.32, Math.sin(s) * radius];
    pressureStroke(arc, -2.25, 2.25, (j ? 6 : 12) * (1 - u));
  }
  for (let i = 0; i < 10; i++) {
    const j = hash(41 + i),
      y = (i % 2 ? 1 : -1) * (0.18 + 0.72 * j);
    const beam = (s) => [s * 259 * (1.1 - j * 0.34), y * 151 * s];
    pressureStroke(beam, u, p, 2 + j * 6);
  }
  c.restore();
}
function stream(f, front) {
  const { x, y, z, d, a, air } = f,
    k = a?.k,
    t = a?.t || 0,
    u = a ? t / a.len : 0;
  if (air) {
    const p = Math.min(1, z / 120);
    orbit(0, -13, 95 * p, 17 * p, -0.09, game.t * 5, front, ice, 4);
    if (!front) glow(0, -103, 141, '#267ffe', 0.37 * p);
  }
  if (k === 'dash') inertia(a, front);
  if (k === 'charge' || k === 'shift' || k === 'grab') {
    const g = f.g || k === 'shift',
      p = k === 'grab' ? Math.sin(u * pi) : Math.min(1, 0.32 + u);
    const cx = k === 'grab' ? 88 : g ? 59 : 0,
      cy = k === 'grab' ? -132 : g ? -143 : -204;
    if (!front) {
      if (k === 'charge' && !g)
        for (let j = 0; j < 20; j++) {
          const q = (hash(j) + t * 1.3) % 1;
          const dx = (j % 2 ? 1 : -1) * (54 + (1 - q) * 136);
          const dy = -q * q * 115;
          ring(dx, dy, q * 4 + 1, 3, null, 0, j % 2 ? '#804a35' : '#ffe9ad', q * 4);
        }
      glow(cx, cy, 68 + 122 * p, g ? '#3982ff' : steel, p * 0.88);
      c.save();
      c.translate(cx, cy);
      converge(110 + p * 120, t, p, g);
      c.restore();
    }
    if (k === 'grab') {
      for (let sign of [-1, 1])
        current(
          (v) => [119 + Math.cos(v) * 112, -123 + sign * Math.sin(v) * 96],
          pi * (1 - p),
          pi,
          8 * p,
          steel,
        );
    } else {
      for (let j = 0; j < 2; j++)
        orbit(
          cx,
          cy,
          (78 + 46 * p) * (1 - j * 0.2),
          27,
          j ? 0.57 : -0.57,
          t * 9 + j,
          front,
          g ? ice : steel,
          5,
        );
      if (front && k === 'charge') ring(0, -5, 104, 24, g ? gold : white, 5, null, -pi * 0.5, u * tau);
    }
  }
  if (k === 'smash' || k === 'drop') {
    const p = progress(t, 0, a.at);
    if (!front && k === 'drop') {
      for (let j = -3; j <= 3; j++)
        current((v) => [j * 28 + Math.sin(v * 4 + j) * 13, -33 - 520 * v], 0, (1 - u) * p, 12, ice);
    }
    if (front && k === 'smash' && t < a.at + 0.13) {
      const fn = (v) => [120 * Math.sin(v * pi * 0.81), -217 + 218 * v * v];
      current(fn, Math.max(0, (t - a.at) * 7), p, 24, steel);
    }
  }
  if (k === 'press' || k === 'lift' || k === 'rise') {
    const down = k === 'press',
      p = out(progress(t, 0, a.at || 0.18)),
      r = down ? 226 : 488;
    c.globalAlpha *= 1 - u ** 3;
    for (let j = 0; j < 3; j++)
      orbit(
        down ? 217 : 0,
        down ? -290 + 265 * p + j * 16 : -25 - j * 86 * p,
        r * (1 - j * 0.14) * p,
        44 * p,
        0,
        t * 8 + j * 2,
        front,
        j === 1 ? gold : ice,
        6,
      );
    if (!front) {
      for (let i = 0; i < 21; i++) {
        const tx = (down ? 218 : 0) + r * (hash(i) * 2 - 1),
          v = (u * 2 + hash(i + 2)) % 1;
        const fn = (s) => [tx + Math.sin(i + s * 5) * 17, down ? -382 + 394 * s : 10 - 340 * s];
        ribbon(fn, Math.max(0, v - 0.45), v, 8, i % 2 ? '#ddfeff' : '#5555fc');
      }
    }
  }
  if (k === 'spin') {
    const o = game.f[1 - f.id],
      theta = ((t - a.at) * tau) / 0.81;
    for (let j = 0; j < 3; j++)
      orbit(
        0,
        -100,
        182 + j * 23,
        75 + j * 14,
        0.12 * (j - 1),
        theta + j * 2,
        front,
        j === 1 ? ice : gold,
        7,
      );
    if (a.hit && o.held === 'spin' && front) {
      const tx = d * (o.x - x),
        ty = o.y - o.z - y + z - 94;
      current((s) => [tx * s, -115 + (ty + 115) * s + Math.sin(pi * s) * 32], 0, 1, 7, violet);
      glow(tx, ty, 88, '#544cff', 0.59);
    }
  }
  if (k === 'rush') {
    const wind = progress(t, 2.4, 0.72);
    if (!front) {
      for (let i = 0; i < 52; i++) {
        const h = -420 + hash(i) * 560,
          v = (t * 3 + i * 0.216) % 1;
        const dx = 660 * v;
        path(
          [
            [-dx, h],
            [-dx - 320, h + hash(i) * 13],
            [-dx + 212, h - 3],
          ],
          i % 2 ? '#8ab2d677' : '#fafcff99',
        );
      }
      if (t > 2.4 && t < 3.12) {
        c.save();
        c.translate(39, -160);
        converge(400, t, 1, false);
        glow(0, 0, 170 * wind, steel);
        c.restore();
      }
    } else if (t > 0.17 && t < 2.42) {
      for (let i = 0; i < 6; i++) {
        let v = (t * 7 + i * 0.36) % 1,
          ty = -189 + i * 21;
        current(
          (s) => [-116 + 272 * s, ty + Math.sin(pi * s) * (i % 2 ? 36 : -36)],
          v * 0.6,
          0.55 + v * 0.45,
          7,
          steel,
        );
      }
    } else if (t > 3.09) {
      const p = out(progress(t, 3.09, 0.44));
      current((s) => [92 + 590 * s, -169 - 160 * s], 0, p, 68 * (1 - p), steel);
    }
  }
}
// Render the same front and simulation clock used for damage, including during hit stop.
function groundWave(w, front) {
  const { p, t, range, depth } = w,
    head = w.front;
  const travel = (range - 150) / 1330;
  const fade = 1 - progress(t, travel + 0.23, 0.45);
  if (fade <= 0) return;
  c.save();
  c.translate(w.x, w.y);
  c.scale(w.d, 1);
  c.globalAlpha *= fade;
  if (!front) {
    rupture(57, 0, 124 + 22 * p, progress(t, 0, 0.76), false);
    // A branching seam opens along the floor; each branch grows after the crest passes.
    for (let i = 0; i < 3; i++) {
      const line = [],
        y = (i - 1) * depth * 0.32;
      for (let n = 0; n <= 32; n++) {
        const x = Math.min(54 + 22 * n, head);
        const z = y + (hash(n + 13 * i) - 0.5) * 29;
        line.push([x, z]);
        if (n % 3 === 0 && i !== 1) {
          const q = clamp((head - x) / 70, 0, 1),
            h = (i - 1) * q * depth * (0.26 + 0.29 * hash(n * 7 + i));
          path(
            [
              [x, z],
              [x - 23 * q, z + h * 0.55],
              [x - 14 * q, z + h],
            ],
            null,
            '#313341',
            3,
          );
        }
        if (x === head) break;
      }
      path(line, null, '#25283a', i === 1 ? 12 : 5);
      path(line, null, '#939cb0', i === 1 ? 5 : 2);
    }
  } else {
    if (t < 0.34) shock(60, 0, 152, t / 0.34, false);
    // Staggered plates buckle upward, then break and fall back in the order they rose.
    for (let row = -1; row <= 1; row++) {
      for (let i = 0; i < 15; i++) {
        const n = 31 * (row + 1) + i,
          x = 78 + i * 39 + hash(n + 53) * 23;
        if (x > head - 4) break;
        const age = t - Math.max(0, (x - 150) / 1330);
        const v = progress(age, 0.015 * hash(n + 5), 0.27 + 0.16 * hash(n + 14));
        if (v <= 0 || v >= 1) continue;
        const lift = out(progress(v, 0, 0.24)) * (1 - progress(v, 0.22, 0.78) ** 1.45);
        const h = (15 + 66 * hash(n + 7)) * (1 + 0.36 * p) * (row === 0 ? 1 : 0.54) * lift;
        const b = 9 + hash(n) * 18;
        c.save();
        c.translate(x - 12 * v, row * depth * 0.33 + 19 * (hash(n + 9) - 0.5));
        c.globalAlpha *= 1 - progress(v, 0.58, 0.42);
        const tilt = (hash(n + 22) - 0.62) * 0.94;
        const top = h * tilt,
          edge = (hash(3 * n + 17) - 0.5) * h * 0.54;
        const left = [top - b * 0.87, -h + edge],
          peak = [top + b * 0.19, -h - 9 * lift],
          right = [top + b, -h - edge];
        const lip = [top + b * 0.55, -0.67 * h],
          notch = [top - b * 0.38, -0.76 * h];
        path([[-b, 2], left, peak, right, [b * 0.83, -h * 0.25], [b * 0.56, 4]], '#554e51', '#37313d', 1.8);
        path([[-b, 2], left, notch, lip, [b * 0.12, -h * 0.15]], n % 2 ? '#b49f86' : '#8e817b');
        path([left, peak, right, lip, notch], n % 2 ? '#f6e1bc' : '#ecd2b5', '#655954', 1.3);
        path([right, [b * 0.83, -h * 0.25], lip], '#827571');
        path([left, peak, right], null, '#fff2db', 2);
        if (v < 0.74) {
          const s = 4 + hash(4 * n + 15) * 6;
          c.translate(
            top + (hash(n + 33) - 0.5) * v * 112,
            -h - (12 + hash(n + 21) * 48) * Math.sin(v * 4.2),
          );
          c.rotate(tilt + v * 4);
          path(
            [
              [-s, 0],
              [-0.31 * s, -s],
              [s, -0.42 * s],
              [0.53 * s, 0.74 * s],
              [-0.29 * s, s],
            ],
            '#877970',
            '#50434a',
            1,
          );
          path(
            [
              [-s, 0],
              [-0.31 * s, -s],
              [s, -0.42 * s],
              [0, 0.27 * s],
            ],
            '#e4c7a5',
          );
        }
        c.restore();
      }
    }
    const q = 1 - progress(t, travel, 0.21);
    if (q > 0) {
      const crest = (s) => [head - 82 * s * s, -10 + (82 + p * 34) * s];
      pressureStroke(crest, -1.24, 0.46, 10 * q, q);
      for (let i = 0; i < 7; i++) {
        const v = (t * 5 + hash(i + 6)) % 1;
        const line = (s) => [
          head - 9 - (75 + 105 * hash(i + 7)) * s,
          6 - (32 + 86 * hash(i + 36)) * Math.sin(s * 2.25),
        ];
        pressureStroke(line, v * 0.64, 0.5 + 0.5 * v, 4 * q, Math.sin(v * pi) * q);
      }
    }
  }
  c.restore();
}
function flightBolt(shot, front) {
  const { x, y, z, d, travel, action } = shot;
  const n = action.n - 3,
    ratio = travel / airShot.range;
  c.save();
  c.translate(x, y);
  c.scale(d, 1);
  if (!front) {
    const half = airShot.depth;
    const span = Math.min(78, travel);
    path(
      [
        [travel - span, 0],
        [travel, -half],
        [travel + 15, 0],
        [travel, half],
      ],
      '#1868ef42',
    );
    glow(travel, 0, 57, ice, 0.53, 0.21);
  } else {
    // The tail samples the launch path. No opponent position is used here.
    const arc = (p) => -125 - (z + 15) * (1 - progress(p, 0, 215)) ** 2;
    for (let j = 0; j < n; j++) {
      const line = (v) => [v, arc(v) + (j - (n - 1) / 2) * 17 * Math.sin((v - travel) / 44)];
      current(line, Math.max(0, travel - 133), travel, 10 + 2 * n, '#284bfb');
    }
    const h = arc(travel);
    glow(travel, h, 47 + 6 * n, '#157fff', 0.78);
    star(travel, h, 14 + 3 * n);
    ring(travel, h, 12, 24, ice, 2, null, ratio * 4);
  }
  c.restore();
}
function projectiles(front) {
  for (const shot of game.shots) flightBolt(shot, front);
  for (const f of game.f)
    if (f.sling) {
      const s = f.sling,
        phase = s.t / spin.returnTime;
      c.save();
      c.translate(s.x, f.y);
      c.scale(s.d, 1);
      const head = (f.x - s.x) * s.d,
        back = phase < 0.4 ? Math.max(0, head - 194) : s.peak;
      c.globalAlpha = Math.sin(phase * pi) ** 0.5;
      if (!front) {
        for (let j = -2; j <= 2; j++) {
          const arc = (u) => [back + (head - back) * u, -f.z - 115 + j * 21 + Math.sin(pi * u) * j * 24];
          current(arc, 0, 1, 7, j % 2 ? ice : violet);
        }
      } else {
        const turn = progress(s.t, s.turn - 0.065, 0.22);
        if (turn > 0 && turn < 1) {
          const bow = (u) => [s.peak + Math.cos(u) * 53 * turn, -f.z - 105 + Math.sin(u) * 143 * turn];
          current(bow, -1.65, 1.65, 15 * (1 - turn), s.wall ? steel : ice);
        }
      }
      c.restore();
    }
  for (const w of game.waves) groundWave(w, front);
}
// Slabs hinge up at the fault, lift, then crumble as the wave passes.
function upheaval(x, y, r, u, g) {
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1,
      dist = 0.23 + 0.74 * hash(i * 3);
    const v = progress(u, 0.07 * dist, 0.59 + 0.2 * hash(i + 93));
    if (v <= 0 || v >= 1) continue;
    const arc = 4 * v * (1 - v),
      l = (r * 0.49 + 55) * (1 - dist * 0.53) * (0.43 + hash(i + 21) * 0.56);
    c.save();
    c.scale(side, 1);
    c.translate(dist * r * (0.59 + 0.44 * v), hash(i + 44) * 36 - 11);
    c.globalAlpha *= 1 - progress(v, 0.6, 0.4);
    c.rotate(0.18 + 0.75 * dist + 0.39 * v);
    const h = arc * l,
      w = (0.19 + hash(i + 14) * 0.13) * h;
    const p = [
      [-w, 0],
      [-0.8 * w, -h * 0.68],
      [0.22 * w, -h],
      [w, -h * 0.91],
      [w * 1.34, -h * 0.32],
      [w, 0],
    ];
    path(p, g ? '#1b2952' : '#424659', '#281323', 2);
    path([p[1], p[2], p[3], [w * 0.19, -h * 0.62]], g ? '#dffaff' : '#e8ddd0');
    path([p[0], p[1], [w * 0.19, -h * 0.62], [w * 0.49, -h * 0.13]], g ? '#4778ad' : '#9a9186');
    path([[0, 0], [-w, 0], p[1], p[2], [-w * 0.58, -h * 0.62]], g ? ice : '#a4c7d7');
    if (v < 0.52) {
      const tip = 1.64 * h * (1 - v);
      path(
        [
          [0, -h * 0.6],
          [w, -h * 0.76],
          [w * 1.2, -tip * 1.6],
        ],
        g ? '#99f2ffac' : '#e0f4ffc9',
      );
    }
    c.restore();
  }
  c.restore();
}
function gravityWell(x, y, u) {
  c.save();
  c.translate(x, y);
  c.globalAlpha *= Math.sin(pi * u) ** 0.6;
  for (let i = -5; i <= 5; i++)
    for (let side of [-1, 1]) {
      const fn = (s) => {
        const dx = s * 0.8 + side * i * 0.11,
          dz = i * 0.16 - side * s * 0.57;
        const fall = Math.exp(-4.7 * (dx * dx + dz * dz));
        return [dx * 187, dz * 60 + fall * 136 * Math.sin(pi * u) - 126 * (1 - u) ** 2];
      };
      ribbon(fn, -1, 1, 3, i % 2 ? '#2186ff' : '#17dafa');
    }
  glow(0, 0, 112, '#086cff', 0.68, 0.63);
  c.restore();
}

// Notices use screen coordinates so the player can read them near a stage edge.
function combat(k, f, v) {
  const { x, y, z, d } = f;
  if (k === 'quake') {
    breakGround(x + 62 * d, y, 0.92 + v * 0.3);
    shake = Math.max(shake, 9 + v * 4);
    tone(87, 0.41, 0.24);
    noiseBurst(0.51, 435, 0.51);
  } else if (k === 'fracture') {
    breakGround(x + d * (f.front - 22), y, 0.36 + 0.1 * f.p, d);
    shake = Math.max(shake, 3 + f.p * 2);
    noiseBurst(0.19, 510 - v * 37, 0.21);
  } else if (k === 'swing') {
    noiseBurst(0.21, 1270, 0.16, 0.025);
  } else if (k === 'skid' || k === 'dash') {
    breakGround(x - 32 * d, y, k === 'dash' ? 0.62 : 0.38, -d);
    if (k === 'dash') noiseBurst(0.42, 1020, 0.43, 0.086);
  } else if (k === 'wave' && f.a?.k === 'lift') {
    for (let i = 0; i < 29; i++)
      particle(
        'float',
        x + (Math.random() - 0.5) * 850,
        y + Math.random() * 80 - 40,
        0,
        0,
        0,
        5 + Math.random() * 8,
        0.59 + Math.random() * 0.38,
        true,
      );
  } else if (k === 'pressWave') {
    breakGround(x + 210 * d, y, 0.94);
    noiseBurst(0.35, 670, 0.46);
  } else return false;
  return true;
}
function sound(k) {
  if (k === 'shift' || k === 'meteor')
    noiseBurst(k === 'meteor' ? 1.82 : 1.38, k === 'meteor' ? 680 : 2380, 0.48, 0.54);
  if (k === 'star' || k === 'takeoff' || k === 'lift' || k === 'spin' || k === 'drop' || k === 'press')
    noiseBurst(0.49, k === 'takeoff' ? 960 : 2090, 0.24, 0.096);
  if (k === 'grab') noiseBurst(0.26, 1140, 0.32, 0.063);
}
function swing(e, u, col) {
  const { k, g, v } = e;
  if (k === 'swing') {
    const fn = (s) => {
      const bend = Math.sin(pi * s);
      if (!g) {
        // Track the knuckles of the classic guard, cross and bent-arm hook.
        if (v === 1) return [32 + s * 132, -168 - 19 * s + bend * 5];
        if (v === 2) return [2 + s * 150, -151 - 17 * s - bend * 22];
        if (v === 3) return [24 + 115 * Math.sin(1.84 * s), -187 + s * 38 - bend * 9];
      }
      if (v === 4) return [24 + 84 * Math.sin(s * 2.24), -62 - s * 192];
      if (v === 5) return [99 * Math.sin(s * pi * 0.78), -240 + 219 * s];
      return [s * 229, -(v === 3 ? 102 : 162) + bend * (v === 2 ? -20 : 15)];
    };
    current(fn, Math.max(0, u * 1.44 - 0.44), 0.74 + 0.26 * out(u), 13 * (1 - u), col);
  }
}
function wave(e, front, u) {
  const { k, x, y, d, g, v } = e;
  const press = k === 'pressWave',
    cx = x + (press ? 215 * d : 0),
    r = v > 5 ? v : press ? 229 : k === 'impact' ? 365 : 132;
  if (!front && press) gravityWell(cx, y, u);
  if (!front && e.skill !== 'lift') {
    c.save();
    c.globalAlpha = 1 - u;
    rupture(cx, y, r, u, g);
    c.restore();
  }
  if (front) {
    if (((k === 'wave' && e.skill !== 'lift') || press) && u < 0.54) upheaval(cx, y, r, u * 1.45, g);
    shock(cx, y, r, u, g);
  }
}
module.exports = {
  stream,
  projectiles,
  combat,
  sound,
  swing,
  wave,
  hit(e, u) {
    if (e.skill === 'dash') transferImpulse(u);
  },
  skipDebris: (k) => ['smash', 'drop', 'meteor'].includes(k),
  accent: (k) => k === 'meteor',
  heavyImpact: (k) => k === 'meteor',
  hideDamage: (e) => e.skill === 'rush' && e.v === classic.rush.damage && e.serial % 4 !== 0,
  miss: () => '擒抱落空 · 已消耗 ' + classic.grab.cost + ' 豆',
  camera(f) {
    return { close: f.a?.k === 'rush', wide: f.a?.k === 'meteor' };
  },
  background() {
    const met = game.f.find((f) => f.a?.k === 'meteor');
    if (met) {
      c.save();
      const radius = impactZone.radius;
      c.beginPath();
      c.rect(met.x - radius, -1600, 2 * radius, 3400);
      c.clip();
      c.setTransform(1, 0, 0, 1, 0, 0);
      meteor(met.a);
      c.restore();
      for (const x of [met.x - radius, met.x + radius]) {
        if (x > field.left && x < field.right) {
          rect(x - 7, field.top, 14, field.bottom - field.top, '#ff883455');
          rect(x - 2, field.top, 4, field.bottom - field.top, '#ffda87');
        }
      }
    }
    if (game.f.some((f) => f.a?.k === 'rush')) rect(-300, -300, field.width + 600, 1400, '#0509229a');
  },
};
