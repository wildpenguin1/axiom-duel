'use strict';
// Tight boxes and hip/ground anchors. Airborne frames use the implied floor.
const frames = {
  Stride: [
    [56, 8, 291, 350, 195],
    [419, 7, 654, 350, 557],
    [783, 7, 1016, 349, 921],
    [1148, 8, 1378, 350, 1283],
    [24, 385, 297, 699, 166],
    [396, 389, 658, 698, 523],
    [750, 373, 1037, 698, 883],
    [1109, 373, 1440, 642, 1241, 689],
    [26, 749, 295, 1071, 164],
    [392, 749, 663, 1063, 526],
    [748, 743, 1036, 1062, 882],
    [1093, 743, 1440, 999, 1236, 1052],
  ],
  Rush: [
    [39, 9, 288, 351, 162],
    [371, 25, 710, 350, 531],
    [767, 13, 1052, 350, 906],
    [1120, 27, 1423, 349, 1271],
    [24, 467, 319, 667, 157],
    [349, 420, 699, 664, 520],
    [740, 426, 1044, 666, 869],
    [1128, 400, 1390, 672, 1264],
    [51, 733, 322, 1074, 177],
    [384, 693, 629, 1074, 513],
    [683, 787, 989, 1073, 823],
    [1019, 798, 1436, 1073, 1232],
  ],
  Stage: [
    [90, 5, 287, 352, 185],
    [424, 5, 700, 352, 541],
    [770, 4, 1044, 352, 920],
    [1159, 7, 1349, 352, 1265],
    [68, 357, 248, 704, 186],
    [438, 384, 646, 713, 534],
    [792, 377, 973, 711, 904],
    [1159, 370, 1339, 713, 1272],
    [53, 789, 281, 1066, 166],
    [373, 741, 701, 998, 508],
    [720, 987, 1085, 1062, 889],
    [1117, 829, 1379, 1064, 1240],
  ],
};
const tints = new Map();
function pose(sheet, i, x, y, d = 1, size = 1, color) {
  const [l, t, r, b, p, foot = b] = frames[sheet][i],
    w = r - l + 5,
    h = b - t + 5,
    s = size * 0.605;
  const img = images['te' + sheet];
  c.save();
  c.translate(x, y);
  c.scale(d * s, s);
  if (color) {
    const key = sheet + i + color;
    if (!tints.has(key)) {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, l - 2, t - 2, w, h, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      tints.set(key, canvas);
    }
    c.drawImage(tints.get(key), l - p - 2, t - foot - 2);
  } else c.drawImage(img, l - 2, t - 2, w, h, l - p - 2, t - foot - 2, w, h);
  c.restore();
}
function draw(f) {
  const { x, y, z, d, a } = f,
    t = a?.t || 0;
  const stage = (i, h = 0) => pose('Stage', i, x, y - z - h, d);
  const hand = (i, h = 0) => pose('Rush', i, x, y - z - h, d);
  ring(x, y, 58, 11, f.id ? red : blue, 2, '#09153163');
  c.save();
  if (f.wake || f.rising || f.escapeSafe) c.globalAlpha *= 0.58;
  if (f.down) stage(10);
  else if (f.rising) stage(11);
  else if (f.stun || f.juggled || f.held) stage(z > 15 || f.juggled ? 9 : 8);
  else if (f.victory != null) stage(f.victory < 0.32 ? 6 : 7);
  else if (f.volts.some((v) => v.kind === 'bolt' && v.color !== '#ffde89' && v.t < 0.09 && !a)) stage(3);
  else if (a?.k === 'leader') stage(t < 0.076 ? 0 : 1);
  else if (a?.k === 'impulse') stage(t < 0.16 ? 2 : 5);
  else if (a?.k === 'atk') {
    const j = t - a.at;
    const list = [
      [0, 1, 1, 0],
      [2, 3, 3, 0],
      [4, 5, 6, 7],
      [7, 8, 9, 0],
      [10, 11, 11, 6],
    ][a.n - 1];
    hand(
      list[j < -0.016 ? 0 : j < a.span * 0.68 ? 1 : j < a.span + 0.052 ? 2 : 3],
      a.n === 3 && !a.done ? 6 : 0,
    );
  } else if (a) hand(t < a.at * 0.62 ? 4 : a.done ? 6 : 5);
  else if (f.moving) pose('Stride', 4 + (Math.floor(f.walk * 12) % 8), x, y - z, d);
  else
    pose(
      'Stride',
      [0, 1, 2, 3, 2, 1][Math.floor(game.t * 4) % 6],
      x,
      y - z - 1.7 * Math.sin(game.t * 4),
      d,
    );
  c.restore();
}
module.exports = { pose, draw };
