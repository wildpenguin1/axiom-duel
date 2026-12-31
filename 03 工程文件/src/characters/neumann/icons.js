'use strict';
const { names, choices, decode } = require('./program.js');
const palette = ['#50ffe9', '#ffbc54', '#6dd6ff', '#ff7a3d'];
const accent = [
  '#55ffea',
  '#ffc05f',
  '#78dcff',
  '#ff8e4a',
  '#62ffee',
  '#ffce65',
  '#98eaff',
  '#ff8b45',
  '#78ffc7',
  '#69cbff',
  '#ff9274',
  '#c1a7ff',
  '#ffa561',
  '#d1afff',
];
function glyph(k, r) {
  const hue = accent[k],
    glow = '#fff5ce';
  c.save();
  c.scale(r / 54, r / 54);
  const glowFill = c.createRadialGradient(0, -9, 2, 0, 0, 55);
  glowFill.addColorStop(0, hue + '65');
  glowFill.addColorStop(1, '#061528');
  ring(0, 0, 54, 54, hue, 3, glowFill);
  for (let j = 0; j < 8; j++) ring(0, 0, 46, 46, hue, 1.5, null, (j * pi) / 4, 0.48);
  c.translate(0, -7);
  c.lineJoin = c.lineCap = 'round';
  const line = (pts, col = hue, w = 4) => {
    path(pts, null, '#051828', w + 3);
    path(pts, null, col, w);
  };
  const dot = (x, y, n = 4) => ring(x, y, n, n, '#182332', 2, glow);
  const arrow = (x, y, d, s = 1) =>
    path(
      [
        [x, y],
        [x - 15 * d * s, y - 10 * s],
        [x - 11 * d * s, y],
        [x - 15 * d * s, y + 10 * s],
      ],
      glow,
    );
  switch (k) {
    case 0:
      line(
        [
          [-33, 4],
          [-17, 4],
          [-9, -25],
          [1, 21],
          [10, -6],
          [15, 4],
          [32, 4],
        ],
        hue,
        6,
      );
      dot(32, 4);
      break;
    case 1:
      for (const d of [-1, 1]) {
        line([
          [d * 14, -22],
          [d * 27, 0],
          [d * 14, 22],
        ]);
        line(
          [
            [d * 6, -14],
            [d * 6, 14],
          ],
          glow,
          6,
        );
      }
      break;
    case 2:
      for (const d of [-1, 1]) {
        line([
          [32 * d, 0],
          [9 * d, 0],
        ]);
        arrow(7 * d, 0, -d);
        line([
          [25 * d, -22],
          [15 * d, -22],
          [15 * d, -13],
        ]);
      }
      line(
        [
          [-5, -21],
          [-5, 21],
          [5, 21],
          [5, -21],
        ],
        hue,
        3,
      );
      break;
    case 3:
    case 7:
      for (const j of k === 7 ? [-1, 0, 1] : [0]) {
        c.save();
        c.translate(j * 21, -j * 8);
        if (k === 7) c.scale(0.59, 0.59);
        ring(0, 0, 19, 22, hue, 3, '#5a2816');
        line(
          [
            [4, -25],
            [-10, 3],
            [6, 1],
            [-4, 25],
          ],
          glow,
          6,
        );
        c.restore();
      }
      break;
    case 4:
      for (const j of [-1, 0, 1]) {
        line([
          [-29, j * 5],
          [24, j * 21],
        ]);
        dot(24, j * 21);
      }
      break;
    case 5:
      line([
        [-25, -19],
        [0, -27],
        [25, -19],
        [21, 8],
        [0, 28],
        [-21, 8],
        [-25, -19],
      ]);
      line(
        [
          [1, -24],
          [-7, -1],
          [7, -2],
          [-2, 22],
        ],
        glow,
      );
      break;
    case 6:
      ring(0, -9, 15, 16, hue, 6);
      rect(-22, -5, 44, 28, hue);
      ring(0, 7, 5, 5, null, 1, '#101e34');
      rect(-2, 7, 4, 9, '#101e34');
      break;
    case 8:
      line([
        [-23, 21],
        [-23, -23],
        [23, -23],
        [23, 21],
      ]);
      for (let j = -1; j <= 1; j++)
        line(
          [
            [j * 12, -13],
            [j * 12, 19],
          ],
          glow,
          3,
        );
      break;
    case 9:
      for (const d of [-1, 1]) ring(22 * d, 0, 9, 23, hue, 4, '#10334c');
      line(
        [
          [-23, 1],
          [18, 1],
        ],
        glow,
        3,
      );
      arrow(26, 1, 1);
      break;
    case 10:
      ring(0, 1, 23, 23, hue, 4);
      line(
        [
          [0, -14],
          [0, 2],
          [11, 10],
        ],
        glow,
      );
      line(
        [
          [-6, -29],
          [6, -29],
        ],
        glow,
      );
      break;
    case 11:
      for (const d of [-1, 1]) {
        line([
          [-28 * d, -11 * d],
          [24 * d, -11 * d],
        ]);
        arrow(31 * d, -11 * d, d);
      }
      break;
    case 12:
      for (const j of [-1, 0, 1]) {
        line(
          [
            [j * 14 - 10, 19],
            [j * 14 - 10, -12],
            [j * 14, -21],
            [j * 14 + 10, -12],
            [j * 14 + 10, 19],
          ],
          j === 1 ? glow : hue,
          3,
        );
      }
      break;
    case 13:
      ring(0, 0, 17, 17, hue, 3, '#080a1c');
      ring(0, 0, 34, 9, glow, 3, null, -0.45);
      ring(0, 0, 24, 24, hue, 3, null, pi, 2.3);
      break;
  }
  c.restore();
}
function choice(f, i) {
  if (i >= 4) return;
  if (f.guidePage === 2) return [4, 5, 6, 7][i];
  if (f.coding) return choices(f)[i];
  if (i === 2 && f.memory.length) return decode(f.memory);
}
function labels(f) {
  if (f.coding) return choices(f).map((k) => names[k]);
  return ['指令', f.memory.length === 2 ? '已满' : '编程', names[decode(f.memory)] || '执行', '极小极大'];
}
function resource(f, center) {
  const own = f.id === localSide(),
    y = game.train ? 162 : 108;
  for (let j = 0; j < 2; j++) {
    const x = center + (f.id ? -1 : 1) * (j * 78 - 39),
      k = f.memory[j];
    const col = k == null ? '#517681' : own ? palette[k] : '#ffd278';
    path(
      [
        [x - 36, y - 15],
        [x + 36, y - 15],
        [x + 36, y + 9],
        [x + 30, y + 15],
        [x - 36, y + 15],
      ],
      '#051b2bf5',
      col,
      1.5,
    );
    for (let n = -1; n < 2; n++) rect(x - 32, y + n * 6 - 1, 4, 2, col);
    txt(k == null ? '―' : own ? names[k] : '●', x + 3, y + 1, 18, col);
  }
  if (own && f.coding) {
    const x = f.id ? 1054 : 226,
      y = game.train ? 202 : game.relay ? 171 : 146;
    path(
      [
        [x - 128, y - 19],
        [x + 135, y - 19],
        [x + 121, y + 19],
        [x - 142, y + 19],
      ],
      '#05182df2',
      '#7fffe5',
      2,
    );
    txt(f.memory.length ? '第二槽  ·  选择组合技' : '第一槽  ·  选择指令', x, y + 1, 19, '#ffedb2');
  }
}
module.exports = { glyph, choice, labels, resource, accent };
