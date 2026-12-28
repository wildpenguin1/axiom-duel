'use strict';
const { survey, series, bell, sum } = require('./config.js');
const { compass, protractor } = require('./instruments.js');
const { bellHeight } = require('./wave.js');
function practice(mode) {
  start(true, true);
  game.bot = false;
  const [p, o] = game.f;
  p.x = 546;
  o.x = 781;
  if (mode === 'triangle') {
    p.nodes = [
      { x: 435, y: 460 },
      { x: 1000, y: 470 },
    ];
    p.y = 640;
    p.stock = 1;
    p.cd[0] = survey.cd;
  } else if (mode === 'defend') {
    o.count = 63;
    game.start(o, 'ult');
  } else {
    p.count = mode === 'finish' ? 100 : 75;
    if (mode === 'finish') {
      o.hp = 5000;
      game.refillOpponent = false;
    }
  }
}
function icon(f, i, r) {
  rect(-r, -r, 2 * r, 2 * r, grad(-r, r, '#225451', '#101426'));
  ring(0, 0, r * 0.81, r * 0.81, '#fdddd475', 1);
  c.save();
  c.scale(r / 50, r / 50);
  if (i === 0) {
    c.translate(-2, -18);
    protractor(26);
    compass(48, 0.48);
  }
  if (i === 1) {
    const tri = [
      [-29, 18],
      [0, -30],
      [31, 18],
    ];
    path(tri, '#15be9273', gold, 3);
    for (const [x, y] of tri) ring(x, y, 5, 5, paper, 2, gold);
  }
  if (i === 2) {
    const pts = Array.from({ length: 51 }, (_, j) => [j * 1.8 - 45, 16 - 47 * bellHeight(j / 50)]);
    path(pts, '#22bfbf6e');
    path(pts, null, white, 3.6);
    rect(-44, 16, 88, 2, gold);
  }
  if (i === 3) txt('Σ', 0, -6, 60, gold, 'center', true);
  if (i === 4)
    for (let j = 0; j < 3; j++)
      path(
        [
          [-28 + j * 18, -22],
          [-12 + j * 18, -3],
          [-28 + j * 18, 17],
        ],
        null,
        paper,
        4,
      );
  c.restore();
}
function meter(f) {
  const x = f.id ? 1102 : 32,
    color = f.count === 100 ? gold : '#7ffff0';
  rect(x, 78, 146, 32, '#071329f5');
  for (let j = 0; j < 4; j++) {
    rect(x + j * 37, 77, 35, 4, '#496379');
    rect(x + j * 37, 77, 35 * clamp(f.count / 25 - j, 0, 1), 4, color);
  }
  txt('n ' + f.count, x + 8, 95, 18, color, 'left', true);
  txt('Σ ' + sum(f.count), x + 138, 95, 18, paper, 'right', true);
}
function badge(f, r, i) {
  if (i !== 1) return;
  for (let j = 0; j < 2; j++) ring(r * 0.65 + j * 13, -r * 0.7, 6, 6, gold, 1.4, j < f.stock ? gold : ink);
  if (f.stock === 1 && f.cd[0])
    ring(0, 0, r + 3, r + 3, '#88ffee', 2, null, -pi / 2, tau * (1 - f.cd[0] / survey.cd));
}
module.exports = {
  ...require('./motion.js'),
  ...require('./effects.js'),
  icon,
  meter,
  badge,
  fullName: '卡尔 · 弗里德里希 · 高斯',
  latin: 'C A R L    F.    G A U S S',
  discipline: '数 论 与 测 量',
  portraits: [{ key: 'gaPortrait', x: 0.5, y: 0.303, scene: true, background: 1 }],
  duel: [0.5, 0.33, 1],
  gallery: [0.49, 0.33, 1],
  tile: ['#176358', 3],
  tabs: ['数列 · 尺规作图'],
  guide: [
    [
      '每击叠 1 层，上限 100。25 层加速，50 层末击持续扣血，75 层远程普攻。',
      ['尺规作图', '五段六击', '作基线、画双弧、扫半圆，沿中垂线上挑，以正十七边形收招。'],
      [
        '大地测量',
        '原地放置 / ' + survey.cd + ' 秒一发',
        '存两发。两点连线，三点围成领域，持续 ' + survey.life + ' 秒后清空。领域内不可再放。',
      ],
      [
        '正态分布',
        '硬体 / ' + bell.cd + ' 秒',
        '点按发波，仅接触时波减速，不击飞。长按霸体乘浪，可放点，末段击飞击退。',
      ],
      [
        '等差数列求和',
        '金刚体 / ' + series.cd + ' 秒',
        '消耗全部层数，落空损失一半向上取整。满层释放冷却 10 秒，命中禁替身。',
      ],
    ],
  ],
  pauseGuide: [
    ['替身', '受击时按 I 免费替身，冷却 15 秒。普通闪避冷却 10 秒。'],
    ['破招', '普攻打断技能前摇，补满测量点并刷新正态分布。'],
    ['完美闪避', '命中前一瞬闪避，两项普通技能剩余冷却减半，闪避立即可用。'],
  ],
  escapeGuide: '替身不耗数列，冷却 ' + series.escape + ' 秒。普通闪避仍为 10 秒。',
  preview: () => ({ count: 100 }),
  names: (f) => ['尺规', f.nodes.length === 3 ? '领域' : '测量', '钟形波', '求和'],
  skillCD: (f, i) => (i === 3 ? f.sumCD : i === 1 && f.fieldLife ? f.fieldLife : undefined),
  duration: (f, i) =>
    i === 3 ? f.sumSpan : i === 1 && f.fieldLife ? survey.life : i === 4 && f.cd[2] > 10 ? series.escape : 0,
  costLabel: (f) => f.count,
  refill: (p) => ['补满数列', () => (p.count = 100)],
  training: [
    ['三角测量', () => practice('triangle')],
    ['远程普攻', () => practice('ranged')],
    ['满层终结', () => practice('finish')],
  ],
  avoid: ['求和替身', () => practice('defend')],
  event(k, f, v) {
    if (k === 'vertex') tone(550 + f.nodes.length * 110, 0.17, 0.12);
    if (k === 'milestone') {
      tone(523, 0.24, 0.1);
      tone(v === 100 ? 1046 : 784, 0.38, 0.13);
    }
    if (k === 'chime') tone(380 + v * 6, 0.11, 0.073);
    if (k === 'bellWave' || k === 'sum') tone(k === 'sum' ? 220 : 392, 0.42, 0.15);
    if (k === 'proof') {
      tone(130, 0.36, 0.22);
      noiseBurst(0.32, 1850, 0.22);
      shake = 9;
    }
  },
  finish(_id, t) {
    illustratedFinish(images.gaSum, t, '等 差 数 列 求 和', '误差已修正', gold);
  },
};
