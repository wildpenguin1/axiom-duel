'use strict';
const { core, influence } = require('./blackhole.js');
const { horizon } = require('./config.js');
const { voidBolt, pulseRange, pulseArt, phantomSprite } = require('./motion.js');
const shadowDisk = require('./disk.js');
function drawField() {
  for (const f of game.f)
    for (const h of f.wells || []) {
      const r = influence(h.m),
        t = game.t;
      const color = h.m < 0.17 ? '#ff965c' : f.id ? '#ffc09c' : '#a9edff';
      ring(h.x, h.y, r, r * 0.39, '#08152a8c', 2, '#07102f3a');
      c.beginPath();
      c.ellipse(h.x, h.y, r, r * 0.39, 0, t, t + pi * 1.74);
      c.strokeStyle = color;
      c.lineWidth = 1.5;
      c.stroke();
      for (let j = 0; j < 21; j++) {
        const q = (t * (h.forced ? 1.7 : 0.69) + hash(j + 120)) % 1,
          v = j * 2.4 + q * 2.8;
        const d = (1 - q) * r;
        path(
          [
            [h.x + Math.cos(v) * d, h.y + Math.sin(v) * d * 0.39 - q * 79],
            [h.x + Math.cos(v + 0.12) * d * 0.93, h.y + Math.sin(v + 0.12) * d * 0.39 - q * 79 - 3],
          ],
          null,
          color,
          1.75,
        );
      }
    }
}
function drawCores() {
  const t = game.t;
  for (const f of game.f)
    for (const h of f.wells || []) {
      const color = h.m < 0.17 ? '#ff965c' : f.id ? '#ffc09c' : '#a9edff';
      shadowDisk(h.x, h.y - 82, core(h.m) * out(progress(h.age, 0, 0.24)), t, -0.23 + 0.07 * Math.sin(t));
      ring(h.x, h.y - 82, core(h.m) + 8, core(h.m) + 8, color, 2, null, -pi / 2, tau * h.m);
    }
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
  const life = { evaporation: 0.53, merger: 0.72, birth: 0.33, vanish: 0.28, pulse: 0.27, blocked: 0.85 }[k];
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
    shake = Math.max(shake, 12);
    noiseBurst(0.5, 1200, 0.52, 0.018);
    tone(88, 0.48, 0.28);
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
    if (k === 'blocked') {
      txt('距离不足 · 已返还', clamp(x, cam - 365, cam + 365), y - 220 - u * 28, 19, ink);
      continue;
    }
    if (!['merger', 'evaporation', 'pulse', 'birth', 'vanish'].includes(k)) continue;
    c.save();
    c.globalAlpha = 1 - progress(u, 0.42, 0.58);
    if (k === 'pulse') {
      pulseArt(x, y, d, e.n, v, 1, u);
    } else if (k === 'birth' || k === 'vanish') {
      ring(x, y - 82, (1 - u) * 97, (1 - u) * 94, '#d5fcff', 2 + u * 4);
    } else {
      const p = out(u),
        color = k === 'merger' ? '#7db1ff' : '#fc9d60';
      glow(x, y - 72, v * p * 1.6, color, 1);
      ring(x, y, v * p, v * p * 0.44, white, 6 * (1 - u), color + '33');
      for (let j = 0; j < 22; j++) {
        const a = j * 2.4,
          z = v * p * (0.54 + hash(j) * 0.62);
        path(
          [
            [x + Math.cos(a) * z, y - 71 + Math.sin(a) * z * 0.77],
            [x + Math.cos(a) * z * 0.56, y - 71 + Math.sin(a) * z * 0.39],
          ],
          null,
          j % 3 ? white : color,
          3,
        );
      }
      shadowDisk(x, y - 82, (1 - u) * 45, game.t * 4);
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
function stockBadge(f, r) {
  c.save();
  c.translate(0, -r + 2);
  for (let i = 0; i < 2; i++) {
    const x = i * 22 - 11;
    ring(x, 0, 9, 9, white, 1.5, i < f.stock ? gold : ink);
    if (i === f.stock && f.cd[0])
      ring(x, 0, 8, 8, blue, 3, null, -pi / 2, (1 - f.cd[0] / horizon.stock) * tau);
  }
  c.restore();
}
module.exports = {
  event: cosmicEvents,
  icon: horizonIcon,
  badge: stockBadge,
  ground: drawField,
  foreground() {
    drawCores();
    drawCosmicEffects();
  },
};
