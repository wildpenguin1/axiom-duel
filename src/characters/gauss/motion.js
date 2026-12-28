'use strict';
const { bell } = require('./config.js');
// Full body cels. Pivots are measured in atlas pixels and stay on the supporting foot.
const atlas = {
  trace: [
    0.54,
    [188, 628, 1070, 1510, 188, 628, 1065, 1510],
    [426, 426, 426, 426, 868, 868, 868, 868],
    [444, 440, 4],
  ],
  walk: [
    0.54,
    [220, 672, 1106, 1548, 220, 672, 1106, 1548],
    [431, 431, 431, 431, 877, 877, 877, 877],
    [444, 444, 4],
  ],
  stance: [
    0.55,
    [218, 630, 1026, 175, 617, 1010, 188, 612, 1044],
    [410, 410, 410, 819, 815, 819, 1248, 1248, 1248],
    [418, 417, 3],
  ],
  gesture: [
    0.56,
    [191, 592, 970, 179, 595, 986, 188, 607, 1015],
    [415, 415, 414, 817, 813, 812, 1249, 1250, 1250],
    [418, 418, 3],
  ],
  draft: [
    0.56,
    [173, 575, 967, 178, 562, 975, 149, 546, 989],
    [412, 412, 412, 831, 831, 831, 1248, 1248, 1248],
    [418, 418, 3],
  ],
  orbit: [0.49, [209, 728, 1265, 264, 775, 1253], [484, 493, 488, 1004, 1010, 1000], [512, 512, 3]],
  recover: [
    0.55,
    [189, 620, 1046, 187, 610, 1020, 183, 620, 1034],
    [413, 413, 413, 787, 747, 823, 1208, 1214, 1207],
    [418, 418, 3],
  ],
};
const crop = {
  recover: { 3: [0, 420, 386, 410], 4: [386, 420, 450, 282], 5: [811, 702, 443, 130] },
  gesture: { 6: [0, 818, 418, 436], 7: [418, 818, 415, 436], 8: [830, 844, 424, 410] },
  draft: { 1: [418, 0, 416, 414], 7: [418, 834, 416, 420] },
};
function paint(f, name, i, offset = 0) {
  const [scale, x, y, [w, h, cols]] = atlas[name];
  const [l, t, width, height] = crop[name]?.[i] || [(i % cols) * w, Math.floor(i / cols) * h, w - 1, h - 1];
  const img = images['ga' + name[0].toUpperCase() + name.slice(1)];
  c.save();
  c.translate(f.x, f.y - f.z - offset);
  c.scale(f.d * scale, scale);
  c.globalAlpha *= f.wake || f.rising || f.escapeSafe ? 0.58 : 1;
  c.drawImage(img, l, t, width, height, l - x[i], t - y[i], width, height);
  c.restore();
}
const strokes = [
  ['draft', 0, 1, 2, 2, 1, 0],
  ['trace', 0, 1, 2, 3, 4, 5, 1, 6],
  ['orbit', 0, 1, 2, 3, 4, 5, 5],
  ['trace', 7, 6, 1, 2, 3, 4, 4, 5],
  ['trace', 2, 3, 4, 3, 2, 1, 6, 7, 7, 6, 0],
];
const frame = (p, frames) => frames[Math.min(frames.length - 1, Math.floor(p * frames.length))];
function draw(f) {
  ring(f.x, f.y, 64, 12, f.id ? red : blue, 1.8, '#0b0d275c');
  const a = f.a,
    p = a ? a.t / a.len : 0;
  const show = (name, i, offset) => paint(f, name, i, offset);
  if (f.down) return show('recover', 5);
  if (f.rising) return show('recover', frame(1 - f.rising / 0.4, [6, 7, 8]));
  if (f.held || f.z > 0 || f.stun) {
    const airborne = f.z > 24 && f.juggled;
    return show(
      'recover',
      airborne ? (f.vz < 0 ? 4 : 3) : f.held ? 1 : f.recoil < 0.12 ? 0 : f.combo % 2 ? 2 : 1,
    );
  }
  if (f.victory != null) return show('stance', frame(Math.min(1, f.victory / 0.84), [2, 1, 1, 1, 0, 8]));
  if (a?.k === 'atk') {
    const [name, ...keys] = strokes[a.n - 1];
    return show(name, frame(p, keys));
  }
  if (a?.k === 'measure') return show('draft', frame(p, [3, 5, 8, 8, 5]));
  if (a?.k === 'curve') {
    if (a.ride && f.wave) {
      const t = f.wave.age / bell.travel;
      return show('gesture', frame(t, [3, 5, 2, 2, 4, 4, 4, 3]), 109 * Math.min(1, t * 9, (1 - t) * 9));
    }
    return show('gesture', frame(p, [0, 1, 2, 2, 5, 3]));
  }
  if (a?.k === 'sum') {
    if (a.missed) return show('stance', p < 0.66 ? 6 : 0);
    if (a.result) return show('gesture', frame((a.t - a.pairAt - 0.55) / 0.53, [7, 8, 8, 3, 0]));
    if (a.t >= a.pairAt) return show('gesture', frame((a.t - a.pairAt) / 0.55, [4, 6, 7, 7]));
    if (a.t < a.at) return show('draft', frame(a.t / a.at, [3, 4, 6, 7]));
    return show('trace', frame(((a.t - a.at) * 1.8) % 1, [5, 2, 3, 4, 5, 0, 6, 1]));
  }
  if (a?.k === 'dodge' || a?.k === 'escape') {
    return show('gesture', frame(p, [3, 5, 2, 4, 0]));
  }
  if (f.moving) return show('walk', Math.floor(f.walk * 9) % 8);
  return show('trace', 0);
}
module.exports = { draw };
