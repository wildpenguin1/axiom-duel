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
// Foot pivots stay under the hips even when the front arm extends.
const calm = [
  [92, 0, 128, 310, 151],
  [396, 0, 139, 310, 460],
  [706, 0, 181, 310, 770],
  [1004, 0, 209, 310, 1068],
  [75, 317, 207, 305, 140],
  [389, 313, 176, 309, 455],
  [705, 318, 138, 305, 769],
  [1000, 318, 231, 305, 1064],
  [61, 625, 220, 310, 155],
  [405, 625, 135, 310, 460],
  [681, 625, 242, 310, 779],
  [1036, 625, 129, 310, 1101],
  [61, 978, 216, 273, 152],
  [356, 941, 201, 310, 454],
  [626, 967, 299, 252, 777],
  [979, 939, 239, 312, 1080],
];
function scholar(n, x, y, d, alpha = 1, scale = 1) {
  const [sx, sy, w, h, pivot] = calm[n];
  c.save();
  c.translate(x, y);
  c.scale(d * 0.73 * scale, 0.73 * scale);
  c.globalAlpha *= alpha;
  c.drawImage(images.relCalm, sx, sy, w, h, sx - pivot, -h, w, h);
  c.restore();
}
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
// The hand opens on the actual hit frame, including accelerated time-domain attacks.
const strikes = [
  [2, 3, 6],
  [6, 4, 2],
  [2, 5, 6],
  [6, 3, 2],
  [1, 7, 6],
];
// Keep the pelvis centered while the supporting foot changes sides.
const stride = [
  [0, 0, 217, 433],
  [1, 0, 670, 433],
  [2, 0, 1115, 432],
  [1, 1, 681, 875],
  [0, 1, 230, 875],
  [1, 1, 681, 875],
  [2, 1, 1122, 875],
  [3, 0, 1565, 432],
];
function walk(f, alpha) {
  const [col, row, hip, sole] = stride[Math.floor(f.walk * 10) % stride.length];
  const x = col * 444,
    y = row * 444;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(f.x, f.y - f.z);
  c.scale(f.d * 0.52, 0.52);
  c.drawImage(images.relWalk, x, y, 442, 442, x - hip, y - sole, 442, 442);
  c.restore();
}
function pose(f) {
  if (f.victory != null) return f.victory < 0.16 ? 2 : 1;
  const a = f.a;
  if (f.down || f.rising > 0.27) return -1;
  if (f.rising) return 12;
  if (f.stun || f.held) return f.z > 12 ? 14 : 13;
  if (a?.k === 'atk') {
    const [ready, hit, recover] = strikes[a.n - 1];
    return !a.done ? ready : a.t < a.len * 0.76 ? hit : recover;
  }
  if (a?.k === 'metric') return a.done ? 4 : 2;
  if (a?.k === 'bridge') return 7;
  if (a?.k === 'twins') return 2;
  if (a?.k === 'travel') return a.struck ? 3 : 6;
  if (a?.k === 'dodge' || a?.k === 'escape') return 0;
  if (f.moving) return -2;
  if (f.chain) return 6;
  if (f.domain) return 15;
  return game.t % 8 > 6.7 ? 1 : 0;
}
function draw(f) {
  const d = f.domain;
  if (f.phased) return;
  ring(f.x, f.y, 66, 12, f.id ? red : blue, 1.8, '#0b0d275c');
  const n = d?.space ? 15 : pose(f);
  const x = f.x,
    y = f.y - f.z;
  const opacity = f.wake || f.escapeSafe || f.rising ? 0.56 : 1;
  if (f.a?.k === 'dodge' || f.a?.k === 'escape')
    for (let i = 1; i <= 3; i++) scholar(0, x - i * (x - f.a.ox) * 0.21, y, f.d, 0.25 / i);
  if (n === -2) walk(f, opacity);
  else if (n < 0) figure(14, x, y, f.d, opacity);
  else scholar(n, x, y, f.d, opacity);
}
// Register each drawing to the front shoe, including the pivot off the rear heel.
const punches = [
  [0, 0, 371, 494],
  [464, 0, 843, 494],
  [1024, 0, 1361, 494],
  [0, 0, 572, 715],
  [724, 0, 1233, 715],
  [1448, 0, 1924, 715],
];
function drawCombo(kid) {
  const t = kid.punch;
  const i =
    t == null
      ? 0
      : t < 0.105
        ? 1
        : t < 0.17
          ? 0
          : t < 0.255
            ? 2
            : t < 0.33
              ? 3
              : t < 0.4
                ? 4
                : t < 0.55
                  ? 5
                  : t < 0.59
                    ? 4
                    : 0;
  const [x, y, pivot, sole] = punches[i];
  const r = i < 3 ? 0.431 : 0.3;
  c.save();
  c.translate(kid.x + kid.d * 51, kid.y);
  c.scale(kid.d * r, r);
  c.drawImage(
    i < 3 ? images.relJab : images.relUpper,
    x,
    y,
    i === 0 ? 446 : i < 3 ? 506 : 724,
    sole,
    x - pivot,
    -sole,
    i === 0 ? 446 : i < 3 ? 506 : 724,
    sole,
  );
  c.restore();
}
function companions(f, add) {
  if (f.phased) return;
  const d = f.domain,
    clock = d?.age ?? game.t;
  if (d?.space) {
    const p = d.avatar;
    if (f.id === localSide() || d.shown > 0)
      add(p.y, () => {
        const z = p.y - 32 + Math.sin(clock * 4) * 6;
        c.save();
        c.shadowColor = '#63eaff';
        c.shadowBlur = 18;
        ring(p.x, z - 140, 66, 92, '#beffffad', 2);
        scholar(f.a?.k === 'atk' ? pose(f) : d.shown ? 7 : 2, p.x, z, p.d, 0.69);
        c.restore();
      });
  }
  const kid = d?.runner || f.young;
  if (kid)
    add(kid.y, () => {
      if (kid.guard || kid.punch != null) return drawCombo(kid);
      const frame = 16 + (Math.floor((kid.age ?? clock) * 13) % 4);
      for (let i = 3; i >= 0; i--)
        figure(frame, kid.x - i * kid.d * (d ? 41 : 15), kid.y, kid.d, i ? 0.42 / i : 1);
    });
  const e = d?.old || f.elder;
  if (e)
    add(e.y, () => {
      const ey = e.y - (d ? 143 : 90) + Math.sin(clock * 3) * 6;
      const fire = d ? e.next : e.fire;
      figure(fire > 0.15 ? 23 : fire > 0.07 ? 22 : fire > 0 ? 21 : 20, e.x, ey, e.d);
    });
}
module.exports = { draw, companions, figure, scholar };
