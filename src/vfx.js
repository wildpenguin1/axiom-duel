// Continuous trajectories rendered in world space. No VFX textures.
const steel = '#739dbc',
  ice = '#5eedff',
  violet = '#7953ff';
function glow(x, y, r, color, intensity = 1, aspect = 1) {
  if (r <= 0 || intensity <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(1, aspect);
  c.globalAlpha *= Math.min(1, intensity);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, '#fffbe2');
  g.addColorStop(0.24, color);
  g.addColorStop(1, color + '00');
  rect(-r, -r, 2 * r, 2 * r, g);
  c.restore();
}
// Variable width, tapered ribbon around a parametric curve, using the local normal.
function ribbon(fn, lo, hi, w, color, N = 18) {
  if (hi <= lo) return;
  const left = [],
    right = [];
  let prev = fn(lo - 0.005);
  for (let j = 0; j <= N; j++) {
    const q = j / N,
      [x, y] = fn(lo + (hi - lo) * q),
      dx = x - prev[0],
      dy = y - prev[1];
    const width = (w * Math.sin(q * pi) ** 0.72 * (0.38 + q)) / Math.max(0.001, Math.hypot(dx, dy));
    left.push([x - dy * width, y + dx * width]);
    right.push([x + dy * width, y - dx * width]);
    prev = [x, y];
  }
  path(left.concat(right.reverse()), color);
}
function current(fn, lo, hi, w, color) {
  if (color === steel) return pressureStroke(fn, lo, hi, w);
  ribbon(fn, lo, hi, w, color);
  ribbon(fn, lo, hi, w * 0.42, '#fff3ab');
  ribbon(fn, lo, hi, w * 0.15, white);
}
function orbit(x, y, r, h, tilt, phase, front, color, width) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  const curve = (a) => [Math.cos(a) * r, Math.sin(a) * h];
  const offset = front ? 0 : pi;
  ribbon(curve, offset, offset + pi, width * 0.45, color);
  for (let j = 0; j < 2; j++) {
    const theta = (((phase + j * pi) % tau) + tau) % tau;
    if (theta >= offset && theta <= offset + pi) {
      const [px, py] = curve(theta);
      current(curve, Math.max(offset, theta - 1.65), theta, width, color);
      glow(px, py, 13, color);
      star(px, py, 5);
    }
  }
  c.restore();
}
function rupture(x, y, r, u, g) {
  const color = g ? ice : steel;
  c.save();
  c.translate(x, y);
  c.scale(1, 0.32);
  const p = out(progress(u, 0, 0.58));
  for (let i = 0; i < 13; i++) {
    c.rotate(2.4);
    const a = r * (0.4 + 0.65 * hash(i + 5)),
      pts = [[0, 0]];
    for (let j = 1; j <= 7; j++) {
      const v = clamp(p * 7 - j + 1, 0, 1);
      if (!v) break;
      const z = (a * (j - 1 + v)) / 7,
        h = (hash(j * 25 + i) - 0.5) * a * 0.2;
      pts.push([z, h]);
      if (j === 4 && p > 0.65)
        path(
          [
            [z, h],
            [z + 25, h + 31],
            [z + 67, h + 27],
          ],
          null,
          '#291e2b',
          5,
        );
    }
    path(pts, null, '#211626', 11 * (1 - u) + 2);
    path(pts, null, color, 6 * (1 - u) + 1);
    if (u < 0.33) path(pts, null, white, 3);
  }
  c.restore();
  glow(x, y, r * 0.85, color, 0.76 * (1 - u), 0.25);
}
function shock(x, y, r, u, g) {
  const p = out(u),
    color = g ? ice : '#739dbc';
  if (u >= 1 || u <= 0) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= (1 - u) ** 0.65;
  for (let j = 0; j < 3; j++) {
    const q = clamp(p - j * 0.08, 0, 1);
    const fn = (a) => [Math.cos(a) * r * q, Math.sin(a) * r * 0.231 * q - 18 * j * p];
    for (let i = 0; i < 4; i++) {
      let th = i * pi * 0.5 + u * 1.6 + j;
      current(fn, th, th + 1.48, (12 * (1 - u)) / (j + 1), j === 1 ? paper : color);
    }
  }
  c.restore();
}
function converge(r, t, p, g) {
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      v = (t * 2.6 + hash(i)) % 1,
      l = r * (1 - v);
    c.save();
    c.rotate(a);
    c.translate(l, 0);
    c.rotate(0.43);
    path(
      [
        [0, 0],
        [r * 0.15, -2 * p],
        [r * 0.24, 0],
        [r * 0.15, 2 * p],
      ],
      i % 2 ? white : g ? ice : steel,
    );
    c.restore();
  }
}
// A shoulder drives an air front. The displaced air peels off and dissipates after braking.
function pressureStroke(fn, lo, hi, width, alpha = 1) {
  c.save();
  c.globalAlpha *= alpha;
  ribbon(fn, lo, hi, width * 1.32, '#163458b0');
  ribbon(fn, lo, hi, width, '#a9d9ed');
  ribbon(fn, lo, hi, width * 0.55, '#ffffff');
  c.restore();
}
function stream(f, front) {
  const { x, y, z, d, a, air } = f,
    k = a?.k,
    t = a?.t || 0,
    u = a ? t / a.len : 0;
  c.save();
  c.translate(x, y - z);
  c.scale(d, 1);
  viewFor(f).stream?.(f, front);
  if (k === 'dodge' && a.y && !a.crossed) {
    const dx = (a.ox - x) * d,
      dy = a.oy - y;
    const q = Math.sin(u * pi);
    if (!front) {
      for (let j = -5; j <= 5; j++) {
        const offset = j * 13;
        const curve = (s) => [
          offset + dx * s + Math.sin(s * pi) * j * 3,
          -95 + dy * s + Math.sign(dy) * 99 * (s - 0.5),
        ];
        pressureStroke(curve, 0, 1, 1.6 + 3.9 * q, q * (j % 2 ? 0.77 : 0.37));
      }
      shock(dx, dy, 82, u, f.g);
    } else {
      const crest = (s) => [Math.sin(s) * 92, -32 + Math.cos(s) * 26 * Math.sign(a.y)];
      pressureStroke(crest, -1.47, 1.47, 5 * q, q);
    }
  }
  if ((k === 'dodge' && !a.y && !a.crossed && (!a.awaitSwipe || t >= 0.1)) || (k === 'escape' && t < a.at)) {
    const q = Math.sin((k === 'escape' ? t / a.at : u) * pi),
      dir = k === 'dodge' && a.x * d < 0 ? -1 : 1;
    c.scale(dir, 1);
    if (!front) {
      for (let i = 0; i < 16; i++) {
        const h = -21 - hash(i) * 160,
          p = (u * 3 + hash(i + 31)) % 1,
          w = q * (260 + 180 * hash(i));
        const fn = (v) => [65 - w * v, h - (h + 103) * 0.45 * v + 12 * Math.sin(v * 6 + i + u * 15)];
        ribbon(
          fn,
          p * 0.8,
          p * 0.8 + 0.42,
          (i % 3 ? 5 : 17) * q,
          i % 3 === 0 ? (f.g ? violet : steel) : i % 2 ? white : '#d6eef6',
        );
      }
    }
  }
  c.restore();
}
function trail(e) {
  const { x, y, z, k, d, t, v, g } = e,
    u = t / e.life,
    col = g ? ice : steel;
  c.save();
  c.translate(x, y - z);
  c.scale(d, 1);
  if (k === 'dodge' || k === 'escape') {
    const escape = k === 'escape',
      color = escape ? '#ffb62a' : '#00dbff';
    const spread = out(progress(u, 0, 0.7));
    c.globalAlpha *= 1 - progress(u, 0.45, 0.55);
    glow(0, -107, 115, color, 0.66 * (1 - u), 1.6);
    for (let j = 0; j < 16; j++) {
      const theta = (j * tau) / 16 + 0.28 * spread,
        cs = Math.cos(theta),
        sn = Math.sin(theta);
      const length = 87 + hash(7 * j) * 89,
        r = length * spread;
      const beam = (s) => [cs * (r + s * 70), -105 + sn * (r + s * 70) * 0.84 + 24 * u * u];
      ribbon(beam, 0, 1, escape ? 9 : 5, color);
      ribbon(beam, 0.2, 0.87, 2, white);
    }
    if (escape) {
      for (let j = 0; j < 3; j++) {
        const arc = (s) => [Math.cos(s + u * 5 + j * 2) * (48 + 83 * spread), -228 + (242 * s) / 5 + 57 * u];
        current(arc, 0, 5, 8 * (1 - u), '#ff9b19');
      }
    } else {
      for (const sign of [-1, 1]) {
        const cut = (s) => [sign * (s * 180 - 93) * spread, -221 + 199 * s];
        current(cut, 0, 1, 9 * (1 - u), '#007be6');
      }
    }
  }
  if (k === 'blink') {
    const dist = (v - x) * d,
      dy = game.f[e.id].y - y + z;
    c.globalAlpha *= 1 - u;
    for (let i = 0; i < 7; i++) {
      const sign = i % 2 ? 1 : -1,
        offset = (i - 3) * 23;
      const arc = (s) => [dist * s, -114 + offset + dy * s + sign * 43 * Math.sin(pi * s)];
      pressureStroke(arc, u * 0.96, Math.min(1, 0.64 + u * 3), i % 2 ? 3 : 6, 0.8);
    }
    glow(0, -119, 95, ice, 0.53 * (1 - u), 1.4);
  }
  if (k === 'swing') viewFor(game.f[e.id]).swing?.(e, u, col);
  if (k === 'hit') {
    c.translate(0, -118);
    viewFor(game.f[1 - e.id]).hit?.(e, u);
    c.rotate(hash(x + v) * pi);
    const big = v >= 380,
      p = out(progress(u, 0, 0.48)),
      r = big ? 166 : 82;
    glow(0, 0, r * (1 - u), col, 1 - u);
    for (let i = 0; i < (big ? 25 : 14); i++) {
      c.rotate(2.4);
      const l = r * (0.3 + hash(i) * 1.05),
        w = (1 - u) ** 3 * (i % 2 ? 11 : 5);
      path(
        [
          [l * u, 0],
          [l * (p * 0.38 + u * 0.62), -w],
          [l * p, 0],
          [l * (p * 0.38 + u * 0.62), w],
        ],
        i % 3 ? (i % 2 ? white : g ? gold : '#ccedff') : col,
      );
    }
  }
  if (k === 'escape' || k === 'takeoff') {
    shock(0, 0, 261, u, g);
    for (let j = 0; j < 8; j++) {
      const fn = (s) => [Math.sin(j + s * 4 + u * 4) * (100 - 55 * s), -310 * s];
      current(fn, u, Math.min(1, 0.19 + 2 * u), 6 * (1 - u), j % 2 ? (g ? gold : steel) : g ? ice : white);
    }
  }
  if (k === 'wall') shock(0, -75, 192, u, g);
  c.restore();
  if (k === 'hit' && viewFor(game.f[1 - e.id]).hideDamage?.(e)) return;
  if (k === 'hit' || k === 'miss') {
    c.save();
    c.globalAlpha = 1 - u ** 3;
    const sx = x + d * (24 + (e.serial % 3) * 16),
      sy = Math.max(130, y - z - 192 - 58 * u);
    c.lineWidth = 4;
    c.strokeStyle = ink;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 24px Arial';
    if (k === 'hit') c.strokeText('−' + v, sx, sy);
    else rect(sx - 94, sy - 17, 188, 34, '#101c34da');
    txt(
      k === 'hit' ? '−' + v : viewFor(game.f[e.id]).miss?.() || '奥义落空',
      sx,
      sy,
      k === 'hit' ? 24 : 17,
      k === 'hit' ? white : gold,
    );
    c.restore();
  }
}
function sceneFX(front) {
  for (const view of views) view.projectiles?.(front);
  for (const f of game.f) if (f.a || f.air) stream(f, front);
  for (const e of fx) {
    const { k, x, y, d, t, g, v } = e,
      u = t / e.life;
    if (['wave', 'pressWave', 'impact'].includes(k)) {
      const source = game.f[k === 'impact' ? 1 - e.id : e.id];
      viewFor(source).wave?.(e, front, u);
    } else if (k === 'land' || k === 'slam') {
      const r = v > 5 ? v : 132;
      if (!front) {
        c.save();
        c.globalAlpha = 1 - u;
        rupture(x, y, r, u, g);
        c.restore();
      } else shock(x, y, r, u, g);
    } else if (front && e.z !== undefined) trail(e);
  }
}
function skillNotices() {
  for (const e of fx) {
    if (e.k === 'escape' || e.k === 'dodge') {
      if (e.k === 'dodge' && fx.some((v) => v.k === 'perfect' && v.id === e.id)) continue;
      const f = game.f[e.id],
        escape = e.k === 'escape',
        u = e.t / e.life;
      const x = clamp(640 + (f.x - cam) * zoom, 90, 1190);
      const y = clamp(445 + panY + (f.y - f.z - 254 - 445) * zoom, 183, 404) - 22 * out(u);
      c.save();
      c.translate(x, y);
      c.rotate(-0.075);
      c.globalAlpha = 1 - progress(u, 0.55, 0.45);
      const color = escape ? '#ffd15a' : '#74faff',
        scale = 1 + 0.16 * Math.sin(pi * progress(u, 0, 0.32));
      c.scale(scale, scale);
      brushBand(-66, -21, 132, 46, '#081934f2', 0);
      path(
        [
          [-72, 20],
          [0, 17],
          [73, 21],
          [0, 23],
        ],
        color,
      );
      txt(escape ? '替身' : '闪避', 0, -1, 34, color, 'center', true, 900);
      c.restore();
      continue;
    }
    const counter = e.k === 'counter';
    if (!counter && e.k !== 'perfect') continue;
    const t = e.t,
      u = t / e.life,
      p = out(progress(t, 0, 0.15));
    const subject = game.f[e.id];
    const x = clamp(640 + (subject.x - cam) * zoom, 157, 1123);
    const y = clamp(445 + panY + (subject.y - subject.z - 265 - 445) * zoom, 197, 381);
    c.save();
    c.globalAlpha = 1 - progress(u, 0.63, 0.37);
    if (!counter && t < 0.45) {
      c.save();
      c.translate(640 + (e.x - cam) * zoom, 445 + panY + (e.y - e.z - 118 - 445) * zoom);
      c.globalAlpha *= 1 - t / 0.45;
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12);
        const r = (46 + 83 * out(t / 0.45)) * (i % 2 ? 1 : 0.78);
        path(
          [
            [r - 13, 0],
            [r, -3],
            [r + 55, 0],
            [r, 3],
          ],
          '#cdffff',
          '#2986bc',
          1,
        );
      }
      c.restore();
    }
    c.translate(x, y - 24 * p - 11 * u);
    c.rotate(-0.07);
    const w = counter ? 71 : 115;
    const color = counter ? '#ffcd66' : '#99fbff';
    c.scale(0.72 + 0.28 * p + 0.16 * Math.sin(p * pi), 0.65 + 0.35 * p);
    brushBand(-w, -22, 2 * w, 46, '#091529ee', 0);
    path(
      [
        [-w - 13, 20],
        [w + 33, 15],
        [w - 8, 22],
        [-w, 24],
      ],
      counter ? '#ff562c' : '#4ee8ff',
    );
    txt(counter ? '破招' : '完美闪避', 0, -2, 39, color, 'center', true, 900);
    rect(-111, 26, 222, 25, '#08172de6');
    txt(counter ? '奥义 +1   冷却重置' : '奥义 +1  技能减半  瞬移就绪', 0, 39, 16, white);
    c.restore();
  }
}
