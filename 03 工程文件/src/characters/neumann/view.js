'use strict';
const { draw, machine } = require('./motion.js');
const { props, ground } = require('./effects.js');
const { lanes, windowTime } = require('./program.js');
function icon(f, i, r) {
  ring(0, 0, r, r, '#ffda87', 2, '#082224');
  if (i === 3) c.drawImage(images.vnCloud, 365, 0, 940, 940, -r, -r, r * 2, r * 2);
  else if (i === 4) {
    for (let j = -1; j <= 1; j++)
      path(
        [
          [-r * 0.58 + j * 9, r * 0.5],
          [j * 9, -r * 0.58],
          [r * 0.53 + j * 9, -r * 0.58],
        ],
        null,
        j ? '#249e86' : '#d7ffdd',
        5,
      );
  } else machine([0, 3, 5][i], 0, 0, r * 1.86);
}
function training(k, enemy = false) {
  start(true, true);
  game.bot = false;
  const f = game.f[enemy ? 1 : 0],
    o = game.f[1 - f.id];
  f.x = enemy ? 1010 : 650;
  f.y = o.y = 540;
  o.x = f.x + f.d * (k === 'two' ? 380 : 158);
  if (k === 'ult') {
    f.mp = 4;
    o.hp = 2100;
    game.refillOpponent = false;
  }
  if (k === 'two') {
    f.memory = [1, 3, 2];
    f.mp = 0;
  }
  game.start(f, k);
}
module.exports = {
  draw,
  props,
  ground,
  icon,
  opaqueCutscene: true,
  cutscene: require('./cutscene.js'),
  names: (f) => ['指令', f.memory.length === 3 ? '已满' : '存储', f.repeat ? '再执行' : '执行', '极小极大'],
  skillCD(f, i) {
    if ((i === 1 && f.memory.length === 3) || (i === 2 && f.repeat)) return 0;
  },
  badge(f, r, i) {
    if (i === 2 && f.repeat)
      ring(0, 0, r + 3, r + 3, '#ffd676', 4, null, -pi / 2, (tau * f.repeat) / windowTime);
    if (i === 1)
      for (let j = 0; j < 3; j++)
        ring((j - 1) * 16, r - 7, 5, 5, '#301411', 2, j < 3 - f.clocks.length ? '#ffcc52' : '#5f6165');
  },
  resource(f) {
    for (let i = 0; i < 3; i++) {
      const x = f.id ? 920 - 46 * i : 360 + 46 * i,
        y = 106,
        has = i < f.memory.length;
      rect(x - 22, y - 14, 44, 28, has ? '#48280e' : '#081727b0');
      rect(x - 21, y + 12, 42, 2, has ? '#ffc966' : '#75c9c9');
      txt(
        has ? (f.id === localSide() ? lanes[f.memory[i]] : '●') : '–',
        x,
        y,
        17,
        has ? '#ffe5a1' : '#bbe1dc',
      );
    }
  },
  fullName: '约翰 · 冯·诺依曼',
  latin: 'J O H N   V O N   N E U M A N N',
  discipline: '计 算 机 与 博 弈 论',
  portraits: [{ key: 'vnPortrait', x: 0.5, y: 0.17, scene: true, background: 1 }],
  duel: [0.5, 0.19, 1],
  gallery: [0.457, 0.19, 1],
  tile: ['#1e544e', 7],
  tabs: ['存储程序'],
  preview: () => ({ memory: [], clocks: [], programs: [] }),
  guide: [
    [
      '提前存入三条指令，按写入顺序执行。只有自己能看见内容和金色真路线。',
      [
        '指令周期',
        '五段 · 第三段拨人',
        '第二击命中后拨杆。后拨换边，上下拨人，前拨推远，松杆挑飞。接按两次追击落点。',
      ],
      [
        '存储程序',
        '三格 · 每格 4 秒',
        '前后或松杆存中路，上下存横排，斜向存斜上或斜下。只记路线，不记位置。',
      ],
      [
        '执行指令',
        '5 秒 · 追发共 9 秒',
        '五路固定，双斜线在场地中心交叉。0.8 秒后打金线，回一豆，3 秒内可追发。',
      ],
      ['极小极大', '四豆 · 硬体抓取', '向前锁定对手，逐个排除逃生路线。所有选择最终收束于一次核爆。'],
    ],
  ],
  pauseGuide: [
    ['存储', '上下分路，前后或松杆存中路，斜线随执行时的朝向。'],
    ['执行', '不打断普攻。每发回一豆，3 秒内再发会延长 4 秒冷却。'],
    ['指令', '第二击后拨杆，第三击拨人。继续普攻自动追打落点。'],
  ],
  training: [
    ['普攻起手', () => training('atk')],
    ['五路预判', () => training('two')],
    ['奥义终结', () => training('ult')],
  ],
  avoid: ['五路闪避', () => training('two', true)],
  event(k, f, v) {
    if (k === 'registerN' || k === 'runN') {
      tone(k === 'runN' ? 760 : 490, 0.12, 0.08);
      noiseBurst(0.06, 1240, 0.09);
    }
    if (k === 'pressN' || k === 'eraseN') {
      tone(94 + v * 27, 0.13, 0.1);
      noiseBurst(0.1, 1080 + v * 160, 0.15);
    }
    if (k === 'burstN') {
      tone([77, 540, 120, 855, 160][v], 0.32, 0.17);
      noiseBurst(0.29, 1520, 0.22);
    }
    if (k === 'minimax' || k === 'blastN') {
      tone(55, 0.97, 0.27);
      noiseBurst(k === 'blastN' ? 1.32 : 0.25, 560, 0.34);
    }
  },
  finish(id, t) {
    illustratedFinish(
      images.vnVictory,
      t,
      '极 小 极 大',
      '你已经做出了最好的选择。遗憾的是，我也是。',
      '#ffce69',
      'You made your best move. Unfortunately, so did I.',
    );
  },
};
