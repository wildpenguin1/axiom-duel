'use strict';
// Original v0.2 cells. Pivot and boot baseline are in source pixels.
// Adjacent rows are offset: a regular 3 x 3 crop cuts into the raised arms.
const original = [
  [0, 0, 420, 403, 202],
  [420, 0, 812, 402, 600],
  [812, 0, 1254, 398, 1008],
  [0, 405, 433, 816, 187],
  [433, 405, 831, 817, 611],
  [831, 405, 1254, 818, 1033],
  [0, 819, 402, 1246, 207],
  [402, 819, 816, 1246, 617],
  [816, 819, 1254, 1245, 1080],
];
// Each cell ends at the soles, except suspended poses where a baseline below
// the feet supplies the slight vertical lift. The clip clock belongs to motion.js.
function atlas(sheet, scale, rows) {
  return rows.map(([left, top, right, foot, pivot, s = scale]) => ({
    sheet,
    rect: [left, top, right - left, foot - top],
    pivot: (pivot - left) / (right - left),
    scale: s,
  }));
}
const old = atlas('titan', 0.603, original);
const run = atlas('titanRun', 0.77, [
  [9, 30, 313, 310, 154],
  [354, 39, 610, 310, 481],
  [680, 24, 920, 310, 791],
  [977, 14, 1244, 310, 1103],
  [9, 328, 345, 622, 164],
  [349, 342, 623, 622, 480],
  [707, 332, 931, 622, 802],
  [986, 321, 1242, 622, 1106],
  [37, 638, 292, 932, 158],
  [327, 670, 612, 932, 457],
  [632, 700, 976, 932, 791],
  [989, 643, 1235, 932, 1107],
  [26, 971, 296, 1247, 151],
  [346, 956, 612, 1247, 465],
  [663, 944, 916, 1247, 785],
  [974, 966, 1230, 1247, 1095],
]);
const fist = atlas('titanFist', 0.8, [
  [34, 8, 279, 306, 156],
  [347, 7, 594, 306, 469],
  [656, 12, 907, 306, 779],
  [964, 23, 1245, 306, 1080],
  [32, 326, 281, 619, 155],
  [346, 327, 595, 619, 466],
  [657, 324, 925, 619, 777],
  [965, 329, 1241, 619, 1080],
  [17, 681, 293, 933, 150],
  [332, 658, 601, 933, 465],
  [645, 650, 916, 933, 774],
  [961, 628, 1235, 933, 1090],
  [33, 973, 284, 1246, 156],
  [344, 939, 598, 1246, 467],
  [656, 976, 916, 1246, 781],
  [965, 994, 1241, 1246, 1097],
]);
const hurt = atlas('titanHurt', 0.82, [
  [45, 29, 259, 313, 151],
  [359, 41, 596, 313, 460],
  [657, 32, 902, 313, 799],
  [950, 20, 1236, 294, 1103],
  [13, 360, 311, 614, 168],
  [313, 360, 596, 586, 456],
  [623, 392, 919, 589, 766],
  [921, 448, 1240, 612, 1075],
  [5, 712, 298, 918, 150],
  [314, 764, 613, 911, 461],
  [617, 796, 927, 915, 770],
  [936, 828, 1247, 915, 1082],
  [14, 1053, 310, 1239, 145],
  [349, 1006, 574, 1239, 462],
  [659, 979, 885, 1239, 770],
  [978, 946, 1210, 1239, 1092],
]);
// Keep the classic timing tracks (including hit stop and evasion ghosts).
// Use the archived guard, hook, straight, uppercut and slam at their contact keys.
const clips = {
  run: [...run],
  hooks: [
    old[0],
    fist[2],
    old[3],
    fist[0],
    fist[4],
    fist[5],
    old[4],
    fist[6],
    fist[12],
    fist[9],
    fist[10],
    old[5],
    fist[13],
    old[6],
    old[7],
    fist[15],
  ],
  // Near-arm cross. Recover through the same shoulder, never the far-arm hook.
  boxing: [fist[0], fist[4], fist[1], fist[10], fist[7], fist[7], fist[10], fist[1], old[0]],
  power: [
    fist[12],
    fist[13],
    old[6],
    old[6],
    fist[14],
    old[7],
    fist[15],
    run[11],
    old[1],
    old[2],
    fist[3],
    fist[2],
    run[9],
    old[4],
    fist[5],
    fist[1],
  ],
  crash: [
    hurt[0],
    hurt[1],
    old[8],
    hurt[3],
    hurt[4],
    hurt[5],
    hurt[6],
    hurt[7],
    hurt[8],
    hurt[9],
    hurt[10],
    hurt[11],
    hurt[11],
    hurt[12],
    hurt[13],
    hurt[15],
    hurt[2],
    hurt[14],
  ],
};
function frame(sheet, i) {
  return clips[sheet][i];
}
module.exports = { frame };
