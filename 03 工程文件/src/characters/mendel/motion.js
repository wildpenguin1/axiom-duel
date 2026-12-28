'use strict';
// Anchor consecutive keyframes at the weight-bearing foot, including the
// horizontal hurt pose which spans more than one regular atlas cell.
const pivots = {
  Walk: [
    [267, 499],
    [751, 499],
    [1276, 499],
    [263, 1012],
    [739, 1012],
    [1276, 1012],
  ],
  Fight: [
    [235, 501, 0, 0, 480, 511],
    [704, 501, 490, 0, 530, 510],
    [1247, 501],
    [249, 1008, 0, 512, 480, 512],
    [715, 1008, 485, 513, 530, 510],
    [1257, 1009],
  ],
  Hurt: [
    [260, 507],
    [752, 507],
    [1274, 409],
    [249, 912, 0, 517, 484, 440],
    [773, 1003, 484, 815, 585, 207],
    [1274, 1000, 1070, 514, 465, 509],
  ],
  Cast: [
    [231, 503],
    [739, 503],
    [1253, 503],
    [230, 1015],
    [737, 1015],
    [1257, 1015],
  ],
};
// Each frame is an independent drawing. Keep the planted boots level even
// when the hand passes overhead or the torso sinks into the finishing strike.
const flick = {
  x: [0, 318, 626, 940, 1254],
  y: [0, 421, 843, 1254],
  feet: [407, 824, 1242],
  pivots: [169, 480, 782, 1096, 165, 475, 789, 1100, 163, 472, 781, 1100],
  scale: 0.542,
};
const sweep = {
  x: [0, 364, 710, 1086],
  y: [0, 360, 720, 1082, 1448],
  feet: [348, 709, 1072, 1433],
  pivots: [183, 540, 896, 183, 539, 896, 184, 534, 886, 174, 535, 898],
  scale: 0.618,
};
// Hold the release drawing through the leading edge of the hit. The
// recovery follows the hand back down, ready for the next motion.
const poses = [
  [[0, 0], [.026, 1], [.057, 2], [.087, 3], [.11, 4], [.181, 5], [.243, 6]],
  [[0, 6], [.036, 7], [.073, 8], [.105, 9], [.137, 10], [.245, 11]],
  [[0, 0], [.048, 1], [.099, 2], [.134, 3], [.185, 4], [.292, 5]],
  [[0, 5], [.062, 6], [.142, 7], [.176, 8], [.255, 9], [.336, 10], [.423, 11]],
];
function drawCombo(f, a) {
  const atlas = a.n < 3 ? flick : sweep;
  const img = a.n < 3 ? images.meFlick : images.meSweep;
  let i = 0;
  for (const [time, frame] of poses[a.n - 1]) {
    if (a.t < time) break;
    i = frame;
  }
  const n = atlas.x.length - 1, row = Math.floor(i / n), col = i % n;
  const x = atlas.x[col], y = atlas.y[row], w = atlas.x[col + 1] - x, h = atlas.y[row + 1] - y;
  c.save();
  c.translate(f.x, f.y - f.z);
  c.scale(f.d * atlas.scale, atlas.scale);
  c.drawImage(img, x, y, w, h, x - atlas.pivots[i], y - atlas.feet[row], w, h);
  c.restore();
}
function draw(f) {
  const a = f.a,
    u = a ? a.t / a.len : 0,
    phase = f.walk % 1;
  ring(f.x, f.y, 59, 11, f.id ? red : blue, 2, '#090f236b');
  function show(name, i, y = 0) {
    const [ox, oy, x = (i % 3) * 512, top = i < 3 ? 0 : 512, w = 512, h = 512] = pivots[name][i];
    const img = images['me' + name];
    c.save();
    c.translate(f.x, f.y - f.z - y);
    c.scale(f.d * 0.435, 0.435);
    if (f.escapeSafe || f.wake || f.rising) c.globalAlpha *= 0.56;
    c.drawImage(img, x, top, w, h, x - ox, top - oy, w, h);
    c.restore();
  }
  if (f.down) return show('Hurt', 4);
  if (f.rising) return f.rising > 0.13 ? show('Hurt', 5) : show('Walk', 1);
  if (f.stun || f.held || f.z > 0)
    return show('Hurt', f.z > 22 ? (f.vz >= 0 ? 2 : 3) : f.held || f.combo % 2 ? 1 : 0);
  if (f.victory != null) return show('Walk', f.victory < 0.25 ? 1 : 2);
  if (a?.k === 'cross') {
    const t = a.t;
    return show(
      'Cast',
      t < 0.15
        ? 0
        : t < 0.36
          ? 1
          : t < 0.6
            ? 2
            : t < 0.93
              ? 3
              : t < 1.55
                ? 4
                : t < 1.73
                  ? 1
                  : t < 2.32
                    ? 3
                    : t < 3.32
                      ? 4
                      : t < 3.63
                        ? 2
                        : t < 4.13
                          ? 3
                          : 5,
    );
  }
  if (a?.k === 'sow') return show('Fight', u < 0.18 ? 0 : u < 0.82 ? 5 : 4);
  if (a?.k === 'atk') return drawCombo(f, a);
  if (a?.k === 'escape' || a?.k === 'dodge')
    return show('Walk', u < 0.4 ? 3 : u < 0.67 ? 4 : 5, Math.sin(u * pi) * 12);
  if (f.moving) {
    const i = Math.floor(phase * 8) % 8, col = i % 4;
    const edges = [0, 449, 783, 1142, 1536];
    const pivot = [222, 598, 967, 1330, 222, 598, 968, 1335][i];
    const x = edges[col], y = i < 4 ? 0 : 512, w = edges[col + 1] - x;
    c.save();
    if (f.escapeSafe || f.wake) c.globalAlpha *= 0.56;
    c.translate(f.x, f.y - f.z - 2.5 * (1 - Math.cos(phase * tau * 2)));
    c.scale(0.435 * f.d, 0.435);
    c.drawImage(images.meStride, x, y, w, 512, x - pivot, i < 4 ? -498 : -494, w, 512);
    c.restore();
    return;
  }
  const idle = (game.t + f.id) % 5.7;
  show('Walk', idle > 5.08 && idle < 5.46 ? 1 : 0);
}
module.exports = { draw };
