'use strict';
const mass = require('./mass.js');
const { disk, ultimate } = require('./config.js');
const { center } = require('./accretion.js');
const tint = (f) => f.id ^ localSide() ? '#ff7257' : '#5cecff';
function resource(f) {
  const x = f.id ? 957 : 178;
  c.save();
  if (game.relay) c.translate(0, 48);
  const m = f.mass, color = m >= 100 ? gold : m >= 75 ? '#ffae76' : '#81eaff';
  rect(x, 74, 147, 24, '#07142bf5');
  rect(x + 5, 76, 137, 5, '#435471');
  rect(x + 5, 76, 1.37 * m, 5, color);
  for (const k of [0.5, 0.75]) rect(x + 4 + 137 * k, 75, 2, 7, paper);
  txt('质量 ' + Math.floor(m), x + 7, 89, 14, color, 'left');
  txt(m >= 100 ? '抓取' : m >= 75 ? '减伤' : m >= 50 ? '引力' : '积累', x + 139, 89, 14, paper, 'right');
  c.restore();
}
function ground() {
  for (const f of game.f) {
    if (f.mass == null) continue;
    const a = f.a, h = center(f), d = f.disk, color = tint(f);
    if (a?.k === 'horizon') {
      if (a.missed) continue;
      c.save();
      c.translate(f.x, f.y);
      c.scale(f.d, 1);
      rect(-25, -ultimate.depth, a.range + 25, 2 * ultimate.depth, '#23225766');
      for (const side of [-1, 1]) {
        const y = side * ultimate.depth;
        path([[-25, y], [a.range, y]], null, color, 2);
        for (let j = 0; j < 9; j++) {
          const x = ((j / 9 + game.t * 2) % 1) * a.range;
          path([[x - 14, y + 6], [x, y], [x - 14, y - 6]], null, white, 2);
        }
      }
      c.restore();
      continue;
    }
    if (f.orb) {
      const r = mass.radius(f.mass);
      ring(f.orb.x, f.orb.y, r, r / disk.depth, color, 2, '#100e3845');
    }
    const passive = !f.orb && !f.held && !f.stun && !f.down && !f.rising && !f.juggled && !f.grip && !f.implosion;
    const r = d ? mass.reach(f.mass) : passive ? mass.passive(f.mass) : 0;
    if (!r) continue;
    const arc = d && !d.remote ? mass.angle(f.mass) : pi;
    c.save();
    c.translate(h.x, h.y);
    c.scale(f.d, 1 / disk.depth);
    c.beginPath();
    if (arc < pi) c.moveTo(0, 0);
    c.arc(0, 0, r, -arc, arc);
    c.closePath();
    c.fillStyle = d ? '#13134452' : '#0d164318';
    c.fill();
    c.strokeStyle = color + (d ? 'df' : '80');
    c.lineWidth = d ? 3 : 1.6;
    c.stroke();
    if (d) {
      c.clip();
      for (let i = 0; i < 24; i++) {
        const t = (hash(i + 89) + game.t * (0.76 + 0.32 * hash(i))) % 1;
        const line = (p) => {
          const a = (hash(i + 54) - 0.5) * 2 * arc + (arc === pi ? 1.75 : 0.26) * p * p;
          return [r * (1 - p) * Math.cos(a), r * (1 - p) * Math.sin(a)];
        };
        ribbon(line, t * 0.74, t, i % 3 ? 2 : 4, i % 3 ? color + 'ad' : '#ffffffbd', 9);
      }
    }
    c.restore();
  }
}
// The back face of the disk bends up and around the event horizon. Draw
// the near arc last so it occludes the shadow instead of showing through it.
function lens(x, y, r, t, m, color) {
  if (r < 0.2) return;
  c.save();
  c.translate(x, y);
  c.rotate(-0.24 + Math.sin(t * 1.7) * 0.055);
  const hot = m >= 75 ? '#ffac54' : '#8684ff';
  const bright = m >= 75 ? '#fff6be' : '#b1f4ff';
  const big = r > 50;
  glow(0, 0, 3.5 * r, hot, 0.64);
  glow(0, 0, 4 * r, bright, 0.9, 0.21);
  // Render the lensed far side on the upper and lower critical curves.
  // Dense, smoothly sampled filaments prevent spikes when viewed edge-on.
  c.save();
  c.scale(r, r);
  c.lineCap = 'round';
  const band = (back, count) => {
    const steps = big ? 92 : 32;
    for (let i = 0; i < count; i++) {
      const u = i / count, a = 1.36 + u * 1.74, angle = t * (1.8 - u) + i * 12.23;
      const phase = hash(i + 140) * tau;
      const strength = (1 - u) ** 0.7 * (0.45 + 0.55 * hash(i + 5));
      c.beginPath();
      for (let j = 0; j <= steps; j++) {
        const p = pi * j / steps, x = a * Math.cos(p);
        const ripple = 0.01 * Math.sin(p * 16 + phase + angle) + 0.008 * Math.cos(p * 27 - angle);
        const h = Math.sin(p) * (0.28 + 0.31 * u + ripple);
        const bend = (0.84 + 0.38 * u) * Math.exp(-x * x * 0.85);
        const y = back ? -h * (1 + 0.44 * bend) - bend : h - 0.18 * bend;
        if (!j) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.lineWidth = (i % 5 ? 0.012 : 0.057) + (big ? 0 : 0.019);
      c.globalAlpha = strength * (i % 5 ? 0.95 : 0.36);
      c.strokeStyle = i % 5 ? (i % 3 ? hot : bright) : white;
      c.stroke();
    }
    c.globalAlpha = 1;
  };
  band(true, big ? 83 : 18);
  for (let i = 0; i < 14; i++) {
    const k = 1 + 0.011 * i;
    ring(0, 0, k, k, (i % 4 ? hot : bright) + '75', 0.014, null, t + i, pi * 1.6);
  }
  ring(0, 0, 1, 1, bright, 0.026, '#00000b');
  ring(0, 0, 0.957, 0.957, color + 'b9', 0.01);
  ring(0, 0, 1.08, 1.08, hot, 0.019, null, 0.48, pi - 0.96);
  band(false, big ? 76 : 17);
  for (let j = 0; j < (big ? 144 : 26); j++) {
    const u = hash(j + 33), a = (hash(j + 312) + t * (0.48 - u * 0.32)) % 1;
    const x = (1.38 + 1.63 * u) * Math.cos(a * pi);
    const y = Math.sin(a * pi) * (0.28 + 0.31 * u) - 0.18 * (0.84 + 0.38 * u) * Math.exp(-x * x * 0.85);
    ring(x, y, 0.012 + hash(j + 712) * 0.063, big ? 0.004 : 0.012, null, 1, j % 4 ? bright : white);
  }
  c.restore();
  glow(-r * 1.5, 0.25 * r, r, hot, 0.64, 0.26);
  glow(-r * 1.5, 0.25 * r, r * 0.6, bright, 0.64, 0.09);
  if (m >= 50) {
    for (let i = 0; i < 18; i++) {
      const a = hash(i + 50) * tau + t * (1 + hash(i)), q = 2.1 + hash(i + 27) * 1.6;
      const x = Math.cos(a) * q * r, y = Math.sin(a) * r * (0.52 + hash(i + 68));
      if (Math.hypot(x, y) > r * 1.16) ring(x, y, 1 + i % 2, 1.5, null, 1, i % 2 ? white : hot);
    }
  }
  c.restore();
}
function props(f, add) {
  if (f.a?.k === 'horizon' || f.a?.k === 'silence') return;
  const h = f.orb, d = f.disk, t = game.t, m = f.mass, color = tint(f);
  const x = h ? h.x : f.x + f.d * (d ? 70 : -95);
  const y = h ? h.y : f.y;
  const z = h || d ? 92 : 153 + f.z + Math.sin(t * 3.4) * 7;
  const r = 11 + m * 0.19 + (d ? 14 + d.flash * 64 : h ? 7 : 0);
  add(y - 0.2, () => {
    if (h && !d) {
      for (let i = 0; i < 6; i++) {
        const trail = (p) => [x - h.d * Math.min(171, h.travel) * p,
          y - z + (10 + 17 * p) * Math.sin(i * 1.4 + 4 * p + t * 13)];
        ribbon(trail, 0, 1, 4, i % 2 ? color : '#f3e9ff');
      }
    }
    lens(x, y - z, r, t, m, color);
    if (f.grip) {
      const o = game.f[1 - f.id];
      for (let i = 0; i < 3; i++)
        ring(o.x, o.y - o.z - 83, 76, 23, i % 2 ? white : color, 3, null, i * 1.1 + t * 6);
    }
  });
}
function badge(f, r, i) {
  if (i === 1 && f.orb && !f.disk) ring(0, 0, r + 2, r + 2, gold, 3);
  if (i === 2 && f.disk) ring(0, 0, r + 3, r + 3, '#95faff', 4, null, -pi / 2, (1 - f.disk.used) * tau);
}
module.exports = { ground, props, badge, resource, lens };
