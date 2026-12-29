'use strict';
// The atlas uses variable-width silhouettes. Keep the ground and pelvis pinned
// even when a wing, a spear or an open jaw extends outside the column.
const frames = {
  Fang: [
    [14, 40, 411, 391, 152],
    [443, 34, 804, 398, 578],
    [795, 49, 1225, 390, 981],
    [9, 421, 367, 798, 154],
    [342, 474, 804, 782, 519],
    [807, 449, 1243, 798, 945],
    [10, 872, 368, 1211, 149],
    [371, 841, 800, 1206, 510],
    [734, 877, 1244, 1209, 927],
  ],
  Bloom: [
    [18, 88, 438, 391, 155],
    [447, 25, 775, 395, 610],
    [798, 31, 1242, 384, 968],
    [23, 424, 367, 788, 159],
    [420, 422, 752, 794, 597],
    [751, 433, 1232, 783, 960],
    [14, 839, 391, 1223, 167],
    [392, 867, 784, 1222, 568],
    [818, 784, 1236, 1224, 989],
  ],
  Meadow: [
    [38, 35, 477, 493, 193],
    [572, 10, 945, 500, 733],
    [1058, 25, 1521, 499, 1218],
    [17, 632, 492, 981, 183],
    [534, 525, 1004, 1009, 737],
    [1106, 529, 1435, 1011, 1254],
  ],
  // Each new set has its own pixels-per-world-unit ratio. Pin the feet to the floor.
  Plume: [
    [73, 65, 427, 494, 236],
    [574, 26, 953, 493, 750],
    [1082, 16, 1470, 493, 1270],
    [58, 520, 461, 1006, 236],
    [542, 545, 985, 1006, 738],
    [1081, 557, 1471, 1006, 1272],
  ],
  Talon: [
    [63, 115, 334, 403, 207],
    [447, 2, 753, 396, 595],
    [811, 60, 1251, 385, 1028],
    [22, 416, 341, 762, 185],
    [370, 455, 819, 750, 581],
    [829, 447, 1245, 817, 1048],
    [36, 805, 373, 1224, 201],
    [377, 876, 841, 1225, 615],
    [923, 806, 1138, 1240, 1010],
  ],
  Stride: [
    [29, 30, 282, 408, 153],
    [352, 24, 595, 408, 472],
    [668, 17, 909, 408, 782],
    [972, 31, 1222, 408, 1092],
    [20, 448, 282, 815, 143],
    [327, 445, 562, 818, 445],
    [620, 437, 928, 790, 773],
    [952, 447, 1202, 819, 1078],
    [16, 857, 268, 1238, 140],
    [320, 850, 593, 1237, 450],
    [614, 845, 944, 1179, 770],
    [956, 855, 1224, 1238, 1082],
  ],
  Strike: [
    [24, 27, 274, 401, 144],
    [318, 30, 583, 400, 435],
    [620, 43, 974, 400, 761],
    [965, 25, 1227, 401, 1093],
    [16, 475, 275, 804, 144],
    [329, 445, 598, 804, 458],
    [628, 442, 919, 804, 766],
    [958, 441, 1225, 804, 1083],
    [18, 957, 277, 1228, 141],
    [321, 844, 592, 1228, 458],
    [622, 823, 916, 1229, 760],
    [932, 941, 1230, 1227, 1078],
  ],
  Beast: [
    [6, 57, 309, 402, 127],
    [306, 54, 623, 399, 423],
    [644, 19, 915, 369, 772],
    [966, 18, 1211, 410, 1070],
    [6, 468, 302, 812, 122],
    [317, 468, 609, 812, 434],
    [610, 554, 932, 811, 741],
    [978, 417, 1228, 812, 1091],
    [2, 981, 299, 1231, 140],
    [282, 832, 590, 1239, 443],
    [598, 884, 945, 1197, 766],
    [948, 844, 1249, 1214, 1097],
  ],
  Grove: [
    [11, 89, 280, 370, 143],
    [298, 90, 554, 383, 434],
    [587, 56, 936, 371, 715],
    [912, 42, 1247, 371, 1047],
    [17, 466, 310, 792, 129],
    [310, 447, 642, 792, 432],
    [642, 403, 863, 792, 750],
    [888, 478, 1246, 790, 1021],
    [12, 887, 291, 1224, 145],
    [308, 865, 682, 1222, 459],
    [657, 858, 944, 1193, 810],
    [973, 817, 1205, 1228, 1082],
  ],
  Tools: [
    [12, 43, 319, 406, 139],
    [325, 14, 620, 406, 448],
    [635, 69, 927, 406, 760],
    [977, 59, 1235, 406, 1097],
    [15, 501, 310, 821, 145],
    [339, 425, 605, 821, 464],
    [634, 523, 912, 821, 760],
    [944, 491, 1240, 821, 1056],
    [16, 915, 240, 1227, 133],
    [315, 893, 603, 1175, 439],
    [603, 1121, 957, 1228, 771],
    [966, 953, 1239, 1225, 1088],
  ],
};
// Clip adjacent pieces in the few overlapping bounding boxes.
const cutouts = {
  Fang1: [[792, 352, 18, 41]],
  Fang2: [[790, 82, 18, 54]],
  Fang3: [[339, 622, 34, 158]],
  Fang4: [[337, 469, 7, 7]],
  Fang7: [[731, 1053, 75, 152]],
  Fang8: [[729, 872, 75, 92]],
  Bloom4: [[748, 759, 10, 26]],
  Bloom5: [
    [746, 493, 10, 25],
    [1109, 781, 28, 8],
  ],
  Bloom6: [[389, 1100, 8, 18]],
  Bloom7: [[387, 878, 8, 8]],
  Talon5: [[908, 794, 172, 32]],
  Talon8: [[1098, 798, 52, 28]],
  Strike2: [[960, 330, 30, 92]],
  Strike3: [[951, 79, 26, 53]],
  Beast0: [[300, 245, 20, 90]],
  Beast1: [[300, 116, 14, 65]],
  Beast5: [[605, 664, 20, 48]],
  Beast6: [[600, 562, 18, 31]],
  Beast8: [[290, 965, 20, 34]],
  Beast9: [[270, 1164, 34, 62]],
  Grove2: [[900, 244, 44, 135]],
  Grove3: [[903, 60, 39, 139]],
  Grove4: [[305, 696, 14, 45]],
  Grove5: [
    [302, 490, 14, 90],
    [637, 535, 14, 210],
  ],
  Grove6: [[630, 544, 16, 48]],
  Grove9: [[652, 978, 36, 190]],
  Grove10: [[646, 850, 48, 94]],
  Tools9: [[597, 1159, 14, 27]],
};
const scale = {
  Fang: 0.54,
  Bloom: 0.54,
  Meadow: 0.419,
  Plume: 0.431,
  Talon: 0.544,
  Grove: 0.577,
  Beast: 0.577,
};
function pose(name, i, x, y, d = 1, size = 1, angle = 0) {
  const [l, t, r, b, p] = frames[name][i],
    w = r - l + 5,
    h = b - t + 5;
  const s = (scale[name] ?? 0.526) * size;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(d * s, s);
  const trim = cutouts[name + i];
  if (trim) {
    c.beginPath();
    c.rect(-1400, -1400, 2800, 2800);
    for (const [x, y, w, h] of trim) c.rect(x - p, y - b, w, h);
    c.clip('evenodd');
  }
  c.drawImage(images['da' + name], l - 2, t - 2, w, h, l - p - 2, t - b - 2, w, h);
  c.restore();
}
// Use the form captured on key-down. On 3A the buttons change before recovery ends.
const strikes = [
  [
    ['Fang', 0],
    ['Fang', 1],
    ['Fang', 2],
  ],
  [
    ['Fang', 3],
    ['Fang', 4],
    ['Fang', 5],
  ],
  [
    ['Fang', 6],
    ['Fang', 7],
    ['Fang', 8],
  ],
  [
    ['Meadow', 0],
    ['Meadow', 2],
    ['Plume', 3],
  ],
  [
    ['Tools', 4],
    ['Tools', 6],
    ['Tools', 2],
  ],
  [
    ['Bloom', 0],
    ['Bloom', 1],
    ['Bloom', 2],
  ],
  [
    ['Bloom', 3],
    ['Bloom', 4],
    ['Bloom', 5],
  ],
  [
    ['Bloom', 6],
    ['Bloom', 7],
    ['Bloom', 8],
  ],
  [
    ['Meadow', 3],
    ['Meadow', 4],
    ['Grove', 9],
  ],
];
function punch(f, a) {
  const j = a.t - a.at,
    step = a.n - 1,
    [sheet, i] = strikes[a.form][step];
  const draw = (name, k, x = 0, y = 0, tilt = 0) =>
    pose(name, k, f.x + f.d * x, f.y - f.z + y, f.d, 1, tilt * f.d);
  const eagle = a.form === 3,
    human = a.form === 4,
    lawn = a.form === 8;
  if (j < -0.024) {
    if (eagle && step === 1) return draw('Meadow', 1);
    if (eagle && step === 2) return draw('Plume', j < -0.104 ? 0 : j < -0.065 ? 1 : 2);
    if (human && step === 1) return draw('Tools', 5);
    if (lawn && step === 2) return draw('Meadow', 5);
    if (j < -0.073) return draw('Strike', step === 2 ? 0 : 3);
    return draw('Strike', [1, 4, 7][step], -3);
  }
  if (j > 0.118) return draw(eagle ? 'Plume' : 'Strike', eagle ? 5 : 3);
  if (j > 0.075) {
    if (human && step === 2) return draw('Tools', 3);
    if (eagle && step === 1) return draw('Meadow', 1);
    if (eagle && step === 2) return draw('Plume', 2);
  }
  const drive = Math.sin((Math.PI * (j + 0.024)) / 0.142);
  draw(sheet, i, drive * (step === 2 ? 11 : 7), -drive * 2, drive * (step === 1 ? -0.021 : 0.025));
}
function hovering(f) {
  const a = f.a,
    t = a.t;
  const beat = (t - 0.065) * 2.25;
  const i = t < 0.065 || a.len - t < 0.085 ? 0 : [1, 3, 2, 2, 3, 1][Math.floor(beat * 6) % 6];
  pose('Talon', i, f.x, f.y - f.z - (i ? 5 * Math.sin(beat * tau) : 0), f.d);
}
function gripping(f) {
  return f.a?.k === 'swoop' && f.a.caught != null && f.grasp?.kind === 'talon';
}
// Keep the talons in front of both shoulders independent of P1/P2 paint order.
// The anchor is visual only. Never move a hitbox to match an atlas pivot.
// Rearward lean and shoulder height of the held poses, in arena units.
const contacts = {
  newton: [46, 122],
  hawking: [55, 126],
  mendel: [34, 118],
  darwin: [25, 99],
  einstein: [49, 119],
  gauss: [20, 151],
};
function companions(f, add) {
  if (!gripping(f)) return;
  const o = game.f[1 - f.id],
    elapsed = f.a.t - f.a.caught;
  add(Math.max(f.y, o.y) + 0.1, () => {
    const lock = Math.min(1, elapsed / 0.085);
    const [lean, shoulder] = contacts[o.character.id] || [24, 128];
    const base = o.y - o.z - shoulder;
    const x = o.x - o.d * lean * lock;
    const y = (f.y - f.z) * (1 - lock) + base * lock;
    if (elapsed < 0.046) pose('Talon', 5, x - 70 * f.d, y, f.d);
    else pose('Talon', elapsed < 0.135 ? 6 : elapsed < 0.315 ? 7 : elapsed < 0.59 ? 6 : 8, x, y, f.d);
  });
}
function swoop(f) {
  const a = f.a,
    t = a.t;
  if (gripping(f)) return;
  if (a.done) {
    const left = a.len - t;
    return left > 0.083 ? pose('Talon', 0, f.x, f.y, f.d) : pose('Plume', 0, f.x, f.y, f.d);
  }
  pose('Talon', t < 0.052 ? 3 : t < 0.145 ? 4 : 5, f.x, f.y - f.z, f.d);
}
function draw(f) {
  const a = f.a,
    t = a?.t || 0,
    u = a ? t / a.len : 0,
    k = a?.k;
  const sub = k === 'burrow' && t >= 0.13;
  if (sub) return;
  const show = (n, i, z = 0, angle = 0) => pose(n, i, f.x, f.y - f.z - z, f.d, 1, angle);
  const beast = (i, z = 0, angle = 0) => show('Beast', i, z, angle),
    leaf = (i) => show('Grove', i),
    hand = (i) => show('Strike', i),
    tool = (i) => show('Tools', i);
  if (f.down) return tool(10);
  if (f.rising) return tool(11);
  if (f.stun || f.held || f.juggled) return tool(f.z > 22 || f.juggled ? 9 : 8);
  if (f.victory != null) return leaf(f.victory < 0.28 ? 10 : 11);
  const run = () =>
    show(
      'Stride',
      4 + Math.floor(((f.moving ? f.walk : t * 2) % 1) * 8),
      4 * Math.sin((t + f.walk) * tau) ** 2,
    );
  if (!k)
    return f.moving
      ? run()
      : show('Stride', [0, 1, 2, 3, 2, 1][Math.floor(game.t * 3) % 6], 1.6 * Math.sin(game.t * 3));
  if (k === 'atk') {
    if (t < a.approach) return f.flora ? leaf(2) : run();
    return punch(f, a);
  }
  switch (k) {
    case 'mesh':
    case 'timber':
    case 'burrow':
      return leaf(t < 0.09 ? 0 : 1);
    case 'kelp':
    case 'emerge':
      return leaf(t < 0.085 ? 8 : 9);
    case 'rest':
      return leaf(10);
    case 'fruit':
      return leaf(t < a.at ? 6 : 7);
    case 'fall':
      return leaf(4);
    case 'bloom':
      return leaf(a.done ? 4 : 5);
    case 'fern':
      return leaf(a.back ? 3 : 2);
    case 'mantis':
      return t < a.at ? hand(1) : beast(0);
    case 'leap':
      return t < 0.05 ? hand(8) : beast(2);
    case 'perch':
      return beast(a.wall === 'top' ? 2 : 3, 3 * Math.sin(t * 6));
    case 'drop':
    case 'dive':
      return t < a.at ? beast(2) : hand(11);
    case 'roll':
      return beast(a.caught ? 5 : 4);
    case 'fin':
      return beast(1);
    case 'rhino':
      return beast(a.done ? 7 : 6);
    case 'eagle':
      return hovering(f);
    case 'swoop':
      return swoop(f);
    case 'fire':
      return tool(a.i === 0 ? 4 : a.i === 1 ? (t < a.at ? 5 : 6) : 7);
    case 'throw':
      return tool(a.i === 2 && t > a.at + 0.06 ? 3 : a.i);
    case 'virus':
      return hand(t < a.at ? 5 : 6);
    case 'select':
      return f.flora ? leaf(1) : a.retry ? show('Talon', 4) : beast(6);
    case 'origin':
      return leaf(11);
    default:
      return run();
  }
}
module.exports = {
  draw(f) {
    ring(f.x, f.y, 59, 11, f.id ? red : blue, 2, '#090f236b');
    c.save();
    if (f.escapeSafe || f.wake || f.rising) c.globalAlpha *= 0.54;
    draw(f);
    c.restore();
  },
  pose,
  companions,
};
