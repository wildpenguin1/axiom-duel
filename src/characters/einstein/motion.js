'use strict';
// Source rectangles and foot pivots. Actions have different silhouettes and extents.
const frames = [
  [68, 0, 171, 306, 151],
  [365, 59, 181, 245, 453],
  [650, 0, 243, 306, 766],
  [949, 10, 299, 297, 1076],
  [26, 325, 250, 294, 145],
  [365, 315, 193, 297, 460],
  [596, 341, 312, 273, 753],
  [920, 330, 315, 287, 1070],
  [24, 630, 250, 299, 155],
  [376, 616, 163, 314, 461],
  [635, 626, 287, 303, 775],
  [998, 627, 216, 303, 1100],
  [44, 944, 242, 303, 157],
  [302, 935, 303, 272, 450],
  [613, 1140, 326, 105, 772],
  [988, 937, 235, 310, 1083],
  [55, 0, 253, 312, 149],
  [404, 0, 282, 312, 529],
  [755, 0, 298, 309, 899],
  [1160, 0, 198, 312, 1240],
  [116, 319, 121, 350, 176],
  [469, 318, 151, 350, 529],
  [810, 319, 207, 350, 871],
  [1154, 319, 238, 350, 1224],
  [109, 675, 146, 400, 184],
  [452, 675, 183, 400, 517],
  [793, 675, 229, 400, 866],
  [1140, 675, 203, 400, 1215],
];
function figure(n, x, y, d, alpha = 1, scale = 1) {
  const [sx, sy, w, h, cx] = frames[n];
  const r = (n < 16 ? 0.73 : n < 20 ? 0.67 : n < 24 ? 0.59 : 0.56) * scale;
  c.save();
  c.translate(x, y);
  c.scale(d * r, r);
  c.globalAlpha *= alpha;
  c.drawImage(n < 16 ? images.relMoves : images.relTwins, sx, sy, w, h, sx - cx, -h, w, h);
  c.restore();
}
function pose(f, t) {
  const a = f.a;
  if (f.down) return 14;
  if (f.rising) return f.rising > 0.27 ? 14 : 1;
  if (f.stun || f.held) return f.z > 12 ? 13 : 12;
  if (a?.k === 'atk') {
    const u = a.t / a.len;
    return u < 0.17 ? 2 : u < 0.32 ? 1 : u < 0.73 ? [3, 4, 5, 6, 7][a.n - 1] : 2;
  }
  if (a?.k === 'metric') return a.done ? 26 : 25;
  if (a?.k === 'bridge' || a?.k === 'twins') return 27;
  if (a?.k === 'travel') return a.struck ? 7 : 2;
  if (f.moving || a?.k === 'dodge' || a?.k === 'escape') return 8 + (Math.floor(f.walk * 8 + t * 2) % 4);
  return f.chain ? 2 : 0;
}
function draw(f) {
  const t = game.t,
    d = f.domain,
    clock = d?.age ?? t;
  if (f.phased) return;
  ring(f.x, f.y, 66, 12, f.id ? red : blue, 1.8, '#0b0d275c');
  const n = d?.space ? 24 : pose(f, clock),
    x = f.x + (n === 3 || n === 6 || n === 7 ? f.d * 28 : 0);
  const y = f.y - f.z + (n === 0 ? Math.sin(t * 3) * 2 : 0);
  if (f.a?.k === 'dodge' || f.a?.k === 'escape')
    for (let i = 1; i <= 3; i++) figure(n, x - i * (x - f.a.ox) * 0.21, y, f.d, 0.25 / i);
  figure(n, x, y, f.d, f.wake || f.escapeSafe || f.rising ? 0.56 : 1);
  if (d?.space) {
    const p = d.avatar;
    if (!f.id || d.shown > 0) {
      const z = p.y - 32 + Math.sin(clock * 4) * 6;
      c.save();
      c.shadowColor = '#63eaff';
      c.shadowBlur = 18;
      ring(p.x, z - 140, 66, 92, '#beffffad', 2);
      figure(f.a?.k === 'atk' ? pose(f, clock) : d.shown ? 26 : 25, p.x, z, p.d, 0.69);
      c.restore();
    }
  }
  const kid = d?.runner || f.young;
  if (kid) {
    const frame = 16 + (Math.floor((kid.age ?? clock) * 13) % 4);
    for (let i = 3; i >= 0; i--)
      figure(frame, kid.x - i * kid.d * (d ? 41 : 15), kid.y, kid.d, i ? 0.42 / i : 1);
  }
  const e = d?.old || f.elder;
  if (e) {
    const ey = e.y - (d ? 143 : 90) + Math.sin(clock * 3) * 6;
    const fire = d ? e.next : e.fire;
    figure(fire > 0.15 ? 23 : fire > 0.07 ? 22 : fire > 0 ? 21 : 20, e.x, ey, e.d);
  }
}
module.exports = { draw, figure };
