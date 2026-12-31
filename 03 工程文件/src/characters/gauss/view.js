'use strict';
const { survey, series, bell, sum } = require('./config.js');
const { progress } = require('./territory.js');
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
function meter(f, center) {
  const x = center - 73,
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
  for (let j = 0; j < survey.capacity; j++)
    ring(r * 0.47 + j * 14, -r * 0.78, 6, 6, gold, 1.4, j < f.stock ? gold : ink);
  if (f.nodes?.length === 1 || f.nodes?.length === 2) {
    const ratio = progress(f.nodes, f);
    const valid = ratio >= 1;
    rect(-108, -r - 49, 110, 25, '#031326e6');
    txt(
      (f.nodes.length === 1 ? '间距 ' : '面积 ') + (valid ? '达标' : Math.floor(ratio * 100) + '%'),
      -53,
      -r - 36,
      16,
      valid ? '#82ffcc' : '#ffbc75',
    );
  }
  if (f.stock > 0 && f.stock < survey.capacity && f.cd[0])
    ring(0, 0, r + 3, r + 3, '#88ffee', 2, null, -pi / 2, tau * (1 - f.cd[0] / survey.cd));
}
module.exports = {
  ...require('./motion.js'),
  ...require('./effects.js'),
  icon,
  meter,
  status() {
    const f = game.f[localSide()];
    if (!f.measureWarning || intro || game.end) return;
    c.save();
    c.globalAlpha *= Math.min(1, f.measureWarning / 0.21);
    rect(508, 167, 264, 45, '#061627ed');
    rect(508, 210, 264 * f.measureWarning / 1.35, 3, '#ffb760');
    txt('当前点位无法测量', 640, 190, 24, '#ffdb97');
    c.restore();
  },
  badge,
  fullName: '卡尔 · 弗里德里希 · 高斯',
  latin: 'C A R L    F.    G A U S S',
  discipline: '数 论 与 测 量',
  portraits: [{ key: 'gaPortrait', x: 0.5, y: 0.303, scene: true, background: 1 }],
  duel: [0.5, 0.33, 1],
  gallery: [0.49, 0.33, 1],
  tile: ['#176358', 3],
  tabs: ['数列与尺规', '三角领域'],
  guide: [
    [
      '每击叠 1 层，上限 100。25 层加速，50 层末击持续扣血，75 层远程普攻。',
      ['尺规作图', '五段六击', '近战第五段击飞，续按第一段回拉。远程普攻命中可在远处接求和。'],
      [
        '大地测量',
        '原地放置 / 3 秒半一发',
        '存三发。成线、成域时地面硬直，减速 30% 延续半秒。成域后可对空。',
      ],
      [
        '正态分布',
        '硬体 / ' + bell.cd + ' 秒',
        '波峰前行 ' + bell.reach + ' 后折返。短按打地面，长按硬体乘浪，可对空、放点。',
      ],
      [
        '等差数列求和',
        '金刚体 / ' + series.cd + ' 秒',
        '消耗全部层数，落空损失一半向上取整。满层释放冷却 10 秒，命中禁替身。',
      ],
    ],
    [
      '三点成域后持续 ' + survey.life + ' 秒。高斯在内、对手在外时，普攻与波浪获得强化。',
      ['尺规作图', '域外锁定', '自动命中域外对手，只扣血，无硬直、击退或击飞。'],
      ['大地测量', '成域条件', '前两点相距 300，三角面积至少 16000。未达标不耗点。域外攻击仍有效。'],
      ['正态分布', '追踪 / 纯伤害', '不限距离追踪，波尾命中时折返。高斯离开领域后恢复普通波。'],
      ['等差数列求和', '奥义规则不变', '对手进入领域后普攻和波浪恢复普通判定。求和仍需瞄准。'],
    ],
  ],
  pauseGuide: [
    ['替身', '按 I 免费替身，冷却 15 秒。落地后 0.2 秒无敌，只能移动。'],
    ['破招', '普攻打断技能前摇，补满测量点并刷新正态分布。'],
    ['完美闪避', '命中前一瞬闪避，两项普通技能剩余冷却减半，闪避立即可用。'],
  ],
  escapeGuide: '替身不耗数列，冷却 ' + series.escape + ' 秒。普通闪避仍为 10 秒。',
  preview: () => ({ count: 100 }),
  names: (f) => ['尺规', f.nodes.length === 3 ? '领域' : '测量', '钟形波', '求和'],
  cooldownText: (cd, i) => (i === 1 ? Math.ceil(cd - 1e-8) : undefined),
  skillCD: (f, i) => (i === 3 ? f.sumCD : i === 1 && f.fieldLife ? f.fieldLife : undefined),
  duration: (f, i) =>
    i === 3 ? f.sumSpan : i === 1 && f.fieldLife ? survey.life : i === 4 && f.cd[2] > 10 ? series.escape : 0,
  // Keep the distant proof clear of the attack buttons on the caster's screen.
  camera(f, player) {
    const w = f.wave;
    if (f.a?.aim) return { wide: true, focusX: (f.x + f.a.aim.x) / 2 };
    if (w && !w.lost && (f === player || w.carrying)) {
      if (w.ride && w.carrying) {
        const t = Math.abs(w.flight - w.leg);
        const apex = clamp((0.59 - t) / 0.43, 0, 1);
        return { wide: true, topY: w.y - 415 - 154 * apex };
      }
      if (!w.ride && f === player && Math.abs(f.x - w.start) < 120) {
        return { wide: true, focusX: (w.start + w.end) * 0.5 };
      }
    }
    const a = f.a;
    if (f !== player || a?.k !== 'sum' || a.missed || a.detached || a.range <= series.reach) return;
    if (Math.abs(a.x - f.x) > series.reach) return { wide: true, focusX: f.x + (a.x - f.x) * 0.78 };
  },
  comboColor: (f) => (f.a?.k === 'sum' && f.a.landed && !f.a.detached ? '#fff6cd' : ink),
  costLabel: (f) => f.count,
  refill: (p) => ['补满数列', () => (p.count = 100)],
  training: [
    ['三角测量', () => practice('triangle')],
    ['远程普攻', () => practice('ranged')],
    ['满层终结', () => practice('finish')],
  ],
  avoid: ['求和替身', () => practice('defend')],
  event(k, f, v) {
    if (k === 'surveyContact') {
      tone(160, 0.2, 0.16);
      tone(1320, 0.29, 0.16);
    }
    if (k === 'vertex') tone(550 + f.nodes.length * 110, 0.17, 0.12);
    if (k === 'milestone') {
      tone(523, 0.24, 0.1);
      tone(v === 100 ? 1046 : 784, 0.38, 0.13);
    }
    if (k === 'chime') tone(380 + v * 6, 0.11, 0.073);
    if (k === 'bellWave' || k === 'sum') tone(k === 'sum' ? 220 : 392, 0.42, 0.15);
    if (k === 'pairTerms') {
      tone(659, 0.48, 0.12);
      tone(988, 0.43, 0.1);
      noiseBurst(0.31, 1480, 0.12);
    }
    if (k === 'proof') {
      tone(65, 0.58, 0.29);
      tone(1318, 0.66, 0.19);
      tone(130, 0.36, 0.22);
      noiseBurst(0.32, 1850, 0.22);
      shake = 9;
    }
  },
  finish(_id, t) {
    illustratedFinish(images.gaSum, t, '等 差 数 列 求 和', '误差已修正', gold, 'Fehler korrigiert.');
  },
};
