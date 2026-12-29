'use strict';
const { A, B, C, D, diagrams, progress, altitude } = require('./construction.js');
const { normal } = require('./config.js');
const { protractor } = require('./instruments.js');
const honey = '#ffbd42',
  jade = '#49ffdf';
function glow(points, color, weight = 2) {
  const line = points.map((v) => [v.x, v.y]);
  path(line, null, '#0320398c', weight + 4);
  path(line, null, color, weight + 1);
  path(line, null, '#fffcdc', weight * 0.48);
}
function mark(p, color) {
  ring(p.x, p.y, 5, 5, color, 2, '#062e3d');
  path(
    [
      [p.x - 10, p.y],
      [p.x, p.y - 3],
      [p.x, p.y - 11],
      [p.x + 3, p.y - 2],
      [p.x + 10, p.y],
      [p.x, p.y + 3],
      [p.x, p.y + 11],
      [p.x - 3, p.y + 2],
    ],
    paper,
  );
}
function trace(pts, t, color) {
  const pos = t * (pts.length - 1),
    i = Math.min(pts.length - 2, Math.floor(pos)),
    a = pts[i],
    b = pts[i + 1];
  const tip = { x: a.x + (b.x - a.x) * (pos - i), y: a.y + (b.y - a.y) * (pos - i) };
  glow([...pts.slice(0, i + 1), tip], color, 3.6);
  mark(tip, color);
  return tip;
}
function compassLight(base, pen) {
  const hub = {
    x: (base.x + pen.x) / 2 + 0.48 * (pen.y - base.y),
    y: (base.y + pen.y) / 2 - 0.48 * (pen.x - base.x),
  };
  for (const p of [base, pen]) glow([hub, p], honey, 5);
  ring(hub.x, hub.y, 8, 8, honey, 2, '#3c2a23');
  ring(hub.x, hub.y, 3, 3, paper, 1.7);
  mark(base, honey);
}
function show(f, a, opacity = 1) {
  const n = a.n,
    col = a.range > 200 ? jade : honey;
  c.save();
  c.translate(f.x, f.y - f.z - 115);
  c.scale(f.d, 1);
  c.globalAlpha *= opacity;
  const x = a.aim ? (a.aim.x - f.x) * f.d : a.center;
  const yAim = a.aim ? a.aim.y - a.aim.z - (f.y - f.z) : -a.rise;
  if (a.aim) {
    c.save();
    const q = progress(a, 0);
    const u = x * q, v = yAim * q;
    path([[52, 0], [u, v]], null, '#102d44aa', 4);
    path([[52, 0], [u, v]], null, honey, 1.8);
    star(u, v, 9, white);
    const radius = 85 - 18 * q;
    for (let j = 0; j < 3; j++) {
      const angle = j * tau / 3 + q;
      ring(x, yAim, radius, radius, jade, 2, null, angle, angle + 1.3);
    }
    c.restore();
  }
  // A projected construction is tethered to the physical measuring instruments.
  if (n > 1 && !a.aim) {
    const q = progress(a, 0),
      reach = x - 24;
    c.save();
    c.globalAlpha *= 0.48;
    const height = n === 4 ? 80 - 170 * q : n === 5 ? -70 + 140 * q : 35 * Math.sin(q * tau);
    const ribbon = c.createLinearGradient(68, 0, reach, 0);
    ribbon.addColorStop(0, '#ffcf65');
    ribbon.addColorStop(0.5, '#fffce2');
    ribbon.addColorStop(1, '#25dab8');
    c.beginPath();
    c.moveTo(68, height);
    c.quadraticCurveTo(x * 0.67, height - 52, reach, 0);
    c.quadraticCurveTo(x * 0.67, height - 39, 68, height);
    c.fillStyle = ribbon;
    c.fill();
    c.globalAlpha *= 0.75;
    c.setLineDash([8, 6]);
    for (const y of [-40, 40])
      path(
        [
          [68, height],
          [reach, y],
        ],
        null,
        '#126071',
        1.8,
      );
    c.restore();
  }
  c.translate(x, yAim);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.save();
  c.globalAlpha *= 0.44;
  for (let j = 1; j < n; j++) for (const arc of diagrams[j - 1]) glow(arc, j % 2 ? col : jade, 1.7);
  c.restore();
  if (n >= 2) {
    mark(A, honey);
    mark(B, honey);
  }
  if (n >= 3) {
    mark(C, jade);
    mark(D, jade);
  }
  const t = progress(a, 0);
  c.shadowBlur = 4;
  c.shadowColor = '#086b6c';
  if (a.hit) {
    const age = (a.t - a.confirm) / 0.23;
    if (age >= 0 && age < 1) {
      c.save();
      c.globalAlpha *= 1 - age;
      c.translate(0, n === 5 ? -72 : 0);
      c.rotate(0.53 * n);
      for (let i = 0; i < 13; i++) {
        c.rotate(tau / 13);
        const r = 37 + age * (99 + 28 * Math.sin(i * 4));
        path(
          [
            [r, -3],
            [r + 42 * (1 - age), 0],
            [r, 3],
          ],
          i % 2 ? col : paper,
        );
      }
      c.restore();
    }
  }
  if (n === 1) {
    c.save();
    c.globalAlpha *= 0.7;
    c.translate(0, -4);
    protractor(normal.ruler);
    c.restore();
    if (a.returning && !a.aim) {
      // Draw the baseline from the outer endpoint back toward the compass.
      const tip = trace([B, A], t, jade);
      const span = Math.max(0, x - 100);
      const q = clamp((a.t - a.at) / 0.17, 0, 1);
      c.globalAlpha *= 1 - q;
      for (const side of [-1, 1]) {
        const arc = Array.from({ length: 21 }, (_, i) => {
          const u = i / 20;
          return { x: tip.x + (-span - tip.x) * u, y: a.rise * u + side * 32 * Math.sin(Math.PI * u) };
        });
        trace(arc, Math.min(1, t * 0.5 + q), side > 0 ? jade : honey);
      }
    } else trace(diagrams[0][0], t, col);
  }
  if (n === 2) {
    for (let j = 0; j < 2; j++) {
      const s = progress(a, j);
      if (!s) continue;
      const pen = trace(diagrams[1][j], s, j ? col : jade);
      if (s < 1) compassLight(j ? B : A, pen);
    }
  }
  if (n === 3) {
    c.save();
    c.globalAlpha *= 0.55;
    protractor(altitude);
    c.restore();
    const pen = trace(diagrams[2][0], t, jade);
    glow([{ x: 0, y: 0 }, pen], honey, 3);
  }
  if (n === 4) {
    const pen = trace(diagrams[3][0], t, col);
    const y = pen.y;
    path(
      [
        [-16, y + 57],
        [0, y],
        [16, y + 57],
        [0, y + 36],
      ],
      paper,
      col,
      2,
    );
    path(
      [
        [0, -18],
        [18, -18],
        [18, 0],
      ],
      null,
      paper,
      2,
    );
  }
  if (n === 5) {
    const shell = diagrams[4][0];
    c.save();
    c.translate(0, -72 * t);
    trace(shell, t, col);
    for (let j = 0; j < Math.floor(17 * t); j++) {
      const p = shell[j],
        q = shell[(j + 7) % 17];
      path(
        [
          [p.x, p.y],
          [q.x, q.y],
        ],
        null,
        j % 2 ? jade : col,
        1.65,
      );
      ring(p.x, p.y, 2, 2, paper, 1, paper);
    }
    if (t === 1) {
      const k = (a.t - a.at) / (a.len - a.at);
      ring(0, 0, altitude * (1 + k), altitude * (1 + k), paper, 3 * (1 - k));
      for (let j = 0; j < 17; j++) {
        c.rotate(tau / 17);
        rect(-1, 68 + k * 97, 2, 20 * (1 - k), paper);
      }
    }
    c.restore();
  }
  c.restore();
}
module.exports = show;
