'use strict';
const { sheltered } = require('./territory.js');
const { survey, series, bell } = require('./config.js');
const { bellHeight } = require('./wave.js');
const { background } = require('./proof-stage.js');
const { render } = require('./proof.js');
const { protractor, star } = require('./instruments.js');
const brass = '#ffc459',
  mint = '#66ffdc';
function edge(a, b, color) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x),
    span = Math.hypot(a.x - b.x, a.y - b.y);
  c.save();
  c.translate(a.x, a.y);
  c.rotate(angle);
  const g = grad(-survey.width, survey.width, color + '00', color + '00');
  g.addColorStop(0.5, color + 'aa');
  rect(0, -survey.width, span, 2 * survey.width, g);
  rect(0, -3, span, 6, '#172f5477');
  rect(0, -1.5, span, 3, paper);
  for (let i = 0; i < span; i += 12) rect(i, -4, 1, i % 60 ? 8 : 16, color);
  star(span * ((game.t * 0.67) % 1), 0, 10, white);
  c.restore();
}
function ground() {
  for (const f of game.f) {
    if (f.surveySlow > 0) {
      c.save();
      c.translate(f.x, f.y);
      c.globalAlpha *= Math.min(1, f.surveySlow * 6);
      for (let i = 0; i < 3; i++) {
        const p = (game.t * 1.8 + i / 3) % 1;
        ring(0, -p * 32, 45 + 12 * p, 10, mint, 2 * (1 - p), null, 0, tau);
      }
      c.restore();
    }
    if (f.seriesTicks) {
      c.save();
      c.translate(f.x, f.y);
      c.scale(1, 0.33);
      c.rotate(game.t * 2);
      ring(0, 0, 59, 59, brass, 2);
      for (let i = 0; i < 3; i++) {
        c.rotate(tau / 3);
        path(
          [
            [0, -59],
            [51, 29],
            [-51, 29],
            [0, -59],
          ],
          null,
          brass,
          1.3,
        );
      }
      c.restore();
    }
    if (f.wave) footprint(f.wave);
    if (!f.nodes?.length) continue;
    const pts = f.nodes,
      color = f.id ? '#ff8764' : mint,
      area = pts.length === 3;
    c.save();
    if (area) {
      const xy = pts.map((p) => [p.x, p.y]);
      const age = (survey.life - f.fieldLife) / survey.closure;
      if (age < 1) {
        c.save();
        c.globalAlpha *= 1 - age;
        path(xy, '#b0ffed90', white, 4);
        const cx = (pts[0].x + pts[1].x + pts[2].x) / 3;
        const cy = (pts[0].y + pts[1].y + pts[2].y) / 3;
        for (const [x, y] of xy) star(x + (cx - x) * age, y + (cy - y) * age, 10, brass);
        c.restore();
      }
      path(xy, f.id ? '#d6573a66' : '#007e8266');
      c.save();
      c.clip();
      for (let i = -200; i < field.width; i += 27) {
        const l = i + ((game.t * 37) % 27);
        path(
          [
            [l, 410],
            [l + 125, 680],
          ],
          null,
          color + '55',
          1,
        );
        path(
          [
            [l + 125, 410],
            [l, 680],
          ],
          null,
          color + '55',
          1,
        );
      }
      c.restore();
    }
    if (pts.length >= 2) edge(pts[0], pts[1], color);
    if (!area && pts.length === 2 && f.surveyFlash) {
      const q = 1 - f.surveyFlash / survey.closure;
      c.save();
      c.globalAlpha *= 1 - q;
      path(
        pts.map((p) => [p.x, p.y]),
        null,
        white,
        5,
      );
      for (const u of [q / 2, 1 - q / 2])
        star(pts[0].x + (pts[1].x - pts[0].x) * u, pts[0].y + (pts[1].y - pts[0].y) * u, 12, brass);
      c.restore();
    }
    if (area) {
      edge(pts[1], pts[2], color);
      edge(pts[2], pts[0], color);
    }
    for (const [i, p] of pts.entries()) {
      c.save();
      c.translate(p.x, p.y);
      ring(0, 0, 38, 12, color, 1.6, '#071a29b0');
      ring(0, 0, 29, 8, brass, 2);
      rect(-1, -62, 2, 62, paper);
      star(0, -6, 9, color);
      const y = -55 + 4 * Math.sin(game.t * 4 + i);
      path(
        [
          [0, y - 19],
          [14, y],
          [0, y + 19],
          [-14, y],
        ],
        '#133236',
        brass,
        2,
      );
      txt('ABC'[i], 0, y, 18, paper, 'center', true);
      if (area) {
        c.save();
        c.globalAlpha *= 0.78;
        c.scale(1, 0.46);
        protractor(49);
        c.restore();
      }
      if (area) ring(0, 0, 43, 14, white, 2, null, 0, (tau * f.fieldLife) / survey.life);
      c.restore();
    }
    c.restore();
  }
}
// The bright shoulders mark the active span. The faint tails are decorative.
function footprint(w) {
  const tint = w.tracking ? brass : mint;
  c.save();
  c.translate(w.x, w.y);
  c.scale(w.back ? -w.d : w.d, 1);
  const r = bell.radius;
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.5);
  shadow.addColorStop(0, '#05233fd9');
  shadow.addColorStop(0.64, '#063f56a8');
  shadow.addColorStop(1, '#063f5600');
  c.save();
  c.scale(1, 0.24);
  rect(-r * 1.5, -r * 1.5, 3 * r, 3 * r, shadow);
  c.restore();
  ring(0, 0, r, 16, tint, 2);
  for (const side of [-1, 1]) {
    rect(side * r - 1, -7, 2, 14, paper);
    for (let i = 1; i < 5; i++) rect(side * r * i / 5, -2, 1.5, 5, paper);
  }
  for (let i = 0; i < 2; i++) {
    const x = r - 23 + i * 11;
    path([[x,-7],[x+9,0],[x,7]], null, tint, 3);
  }
  star(0, 0, 10, paper);
  c.restore();
}
function ward(f) {
  if (!sheltered(f)) return;
  const flash = (f.wardFlash || 0) / 0.2, side = f.wardSide || 1;
  c.save();
  c.translate(f.x, f.y);
  const radius = 60 + 3 * Math.sin(game.t * 4);
  ring(0, 0, radius, 15, brass, 2, '#00293180');
  for (let j = 0; j < 3; j++) {
    const a = game.t + j * tau / 3;
    star(Math.cos(a) * radius, Math.sin(a) * 15, 7, mint);
  }
  if (flash) {
    c.scale(side, 1);
    c.globalAlpha *= flash;
    const x = 69 + (1 - flash) * 17;
    for (let j = -1; j <= 1; j++) {
      const y = -103 + j * 52;
      const pts = Array.from({ length: 7 }, (_, i) => [
        x - Math.abs(j) * 10 + 18 * Math.cos(i * tau / 6), y + 30 * Math.sin(i * tau / 6),
      ]);
      path(pts, '#5dfad357', paper, 2.5);
    }
    star(x, -103, 24, brass);
  }
  c.restore();
}
function curve(w) {
  const remaining = 2 * w.leg - w.flight;
  if (remaining <= 0) return;
  c.save();
  c.translate(w.x, w.y);
  c.scale(w.d, 1);
  c.globalAlpha *= Math.min(1, w.age / 0.1, remaining / 0.1);
  const accent = w.tracking ? brass : mint;
  const tint = grad(-Math.max(1, w.crest + 25), 0, '#fffaacdb', '#0d948f13');
  tint.addColorStop(0.3, '#49fffbc9');
  for (let j = 3; j >= 0; j--) {
    const pts = [];
    for (let x = -264; x <= 264; x += 6) {
      const y = -w.crest * (1 - j * 0.108) * bellHeight(0.5 + (x + j * 20 * w.front) / 430);
      pts.push([x, y]);
      if (j === 0 && x % 18 === 0) {
        rect(x, y, 1, -y, '#dfffffaa');
        star(x, y, 3, white);
      }
    }
    if (!j) path(pts, tint);
    path(pts, null, j ? mint + '99' : paper, j ? 1.8 : 4);
  }
  // Keep a plumb line to the true ground point even during the turn.
  c.save();
  c.setLineDash([4, 5]);
  path([[0, -w.crest], [0, 0]], null, paper, 2);
  c.restore();
  const arc = [];
  for (let i = -20; i <= 20; i++) {
    const x = bell.radius * i / 20;
    arc.push([x, -w.crest * bellHeight(0.5 + x / 430)]);
  }
  path(arc, null, '#113050b0', 7);
  path(arc, null, accent, 4);
  for (const [x, y] of [arc[0], arc[20], arc[40]]) star(x, y, x ? 6 : 11, white);
  for (let i = 0; i < 18; i++) {
    const p = (i / 18 + Math.min(w.flight, remaining) * 0.85) % 1;
    star((p - 0.5) * 430, -w.crest * bellHeight(p) - (i % 5) * 8, 3 + (i % 4), brass);
  }
  c.restore();
}
function wheel(f) {
  const n = f.count;
  if (n < 25) return;
  c.save();
  c.translate(f.x - f.d * 23, f.y - f.z - 135);
  c.globalAlpha *= 0.82;
  const full = n >= series.max,
    color = full ? brass : mint;
  if (n >= 75) {
    c.rotate(game.t * 0.56);
    ring(0, 0, 111, 111, color, 2, '#031f343a');
    ring(0, 0, 103, 103, paper, 1.2);
    const pts = [];
    for (let i = 0; i < 18; i++)
      pts.push([103 * Math.cos((tau * 5 * i) / 17), 103 * Math.sin((tau * 5 * i) / 17)]);
    path(pts, null, color + 'af', 1.25);
    for (let i = 0; i < 100; i++) {
      c.rotate(tau / 100);
      rect(-0.7, -110, 1.4, i % 5 ? 4 : 10, paper);
    }
  }
  for (let i = 0; i < Math.floor(n / 10); i++) {
    const t = (game.t * 0.44 + i * 0.39) % 1;
    txt(n - i, Math.sin(i * 4.7) * 82, 126 - t * 240, 16 + 6 * t, color, 'center', true);
  }
  if (full)
    for (let i = 0; i < 17; i++) {
      c.rotate(tau / 17);
      star(0, -112, 8, brass);
    }
  c.restore();
}
const swipe = require('./projection.js');
function props(f, add) {
  const w = f.wave;
  if (w) add(w.y, () => curve(w));
  if (sheltered(f)) add(f.y, () => ward(f));
}
function foreground() {
  for (const f of game.f) {
    if (!f.nodes) continue;
    if (f.a?.k === 'atk') swipe(f, f.a);
    else if (f.sketch && f.chain && !f.moving && !f.stun) swipe(f, f.sketch, (0.48 * f.chain) / 0.55);
    if (f.a?.k === 'sum') render(f, f.a);
  }
}
module.exports = { background, ground, behind: wheel, props, foreground };
