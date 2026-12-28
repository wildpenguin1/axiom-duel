'use strict';
const { survey, series } = require('./config.js');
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
function curve(w) {
  const remaining = 2 * w.leg - w.flight;
  if (remaining <= 0) return;
  c.save();
  c.translate(w.x, w.y);
  c.scale(w.d, 1);
  c.globalAlpha *= Math.min(1, w.age / 0.1, remaining / 0.1);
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
function behind(f) {
  wheel(f);
  if (f.wave) curve(f.wave);
}
function foreground() {
  for (const f of game.f) {
    if (!f.nodes) continue;
    if (f.a?.k === 'atk') swipe(f, f.a);
    else if (f.sketch && f.chain && !f.moving && !f.stun) swipe(f, f.sketch, (0.48 * f.chain) / 0.55);
    if (f.a?.k === 'sum') render(f, f.a);
  }
}
module.exports = { background, ground, behind, foreground };
