'use strict';
const { draw, machine } = require('./motion.js');
const { props, ground } = require('./effects.js');
const ui = require('./icons.js');
function icon(f, i, r) {
  const kind = ui.choice(f, i);
  if (kind != null) return ui.glyph(kind, r);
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
    f.memory = [0, 2];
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
  names: ui.labels,
  skillCD(f, i) {
    if ((f.coding && i < 4) || (i === 1 && f.memory.length === 2)) return 0;
  },
  badge(f, r, i) {
    if (f.coding) return;
    if (i === 1)
      for (let j = 0; j < 2; j++)
        ring((j - 0.5) * 17, r - 6, 5, 5, '#07111c', 2, j < f.memory.length ? '#ffd769' : '#5b7582');
  },
  resource: ui.resource,
  fullName: '约翰 · 冯·诺依曼',
  latin: 'J O H N   V O N   N E U M A N N',
  discipline: '计 算 机 与 博 弈 论',
  portraits: [{ key: 'vnPortrait', x: 0.5, y: 0.17, scene: true, background: 1 }],
  duel: [0.5, 0.19, 1],
  gallery: [0.457, 0.19, 1],
  tile: ['#1e544e', 7],
  tabs: ['存储程序', '基础指令', '组合指令'],
  preview: (page) => ({ memory: [], programs: [], guidePage: page, coding: page === 1 }),
  guide: [
    [
      '一技能进入编程，再按一个键写入。可边走边选，闪避退出。仅自己能看到内容。',
      [
        '指令周期',
        '五段 · 第三段拨人',
        '第二击命中后拨杆。后拨换边，上下拨人，前拨推远，松杆挑飞。接按两次追击落点。',
      ],
      [
        '编程',
        '两槽 · 写入后冷却 4 秒',
        '普攻存脉冲，一技能存中断，二技能存牵引，奥义存过载。可重复，写入不耗豆。',
      ],
      [
        '执行',
        '固定 6 秒 · 命中回豆',
        '一次清空，组合顺序不限。单招命中回一豆，组合命中回两豆。多段只算一次，空放不回豆。',
      ],
      ['极小极大', '四豆 · 硬体抓取', '向前锁定对手，逐个排除逃生路线。所有选择最终收束于一次核爆。'],
    ],
    [
      '按一技能后，四个按键会临时切换。写入完成即可用二技能执行，也可以等下一次编程。',
      ['脉冲', '普攻键 · 起手', '高速脉冲直射前方，命中后留下追击时间。'],
      ['中断', '一技能键 · 解围', '震退周身对手，身后也能打到。'],
      ['牵引', '二技能键 · 拉近', '用矩阵扣住前方对手，拉至身前继续普攻。'],
      ['过载', '奥义键 · 压制', '在前方部署电子管，短暂充能后引爆，可扫地。'],
    ],
    [
      '第二次编程时，按钮直接显示组合结果。下方各行按第一条指令列出，互换顺序效果相同。',
      [
        '脉冲',
        '再存脉冲 → 并行计算 · 三束扇射',
        '＋中断  逻辑门挡弹击飞　＋牵引  地址跳转绕背　＋过载  延时炸弹附着',
      ],
      [
        '中断',
        '再存中断 → 系统崩溃 · 受击反制',
        '＋牵引  栈交换与目标换位　＋过载  异常终止后撤并留下爆炸残像',
      ],
      [
        '牵引',
        '再存牵引 → 死锁 · 吸附后弹飞',
        '＋过载  奇点运算在远处聚拢引爆。死锁适合近处，奇点适合压远处。',
      ],
      ['过载', '再存过载 → 链式反应 · 三次爆破', '爆炸从近到远依次推进，前两次把人推入下一处，末次击飞。'],
    ],
  ],
  pauseGuide: [
    ['编程', '先按一技能，再按普攻、一技能、二技能或奥义，存入一条指令。'],
    ['执行', '二技能一次打出。单招命中回一豆，组合命中回两豆，空放不回豆。'],
    ['指令', '第二击后拨杆，第三击拨人。继续普攻自动追打落点。'],
  ],
  training: [
    ['普攻起手', () => training('atk')],
    ['脉冲绕背', () => training('two')],
    ['奥义终结', () => training('ult')],
  ],
  avoid: ['闪避脉冲', () => training('two', true)],
  event(k, f, v) {
    if (k === 'selectN') tone(360, 0.07, 0.06);
    if (k === 'registerN' || k === 'runN') {
      tone(k === 'runN' ? 760 : 490, 0.12, 0.08);
      noiseBurst(0.06, 1240, 0.09);
    }
    if (k === 'pressN' || k === 'eraseN') {
      tone(94 + v * 27, 0.13, 0.1);
      noiseBurst(0.1, 1080 + v * 160, 0.15);
    }
    if (k === 'burstN') {
      tone([176, 91, 330, 72, 224, 65, 108, 86, 145, 470, 105, 590, 80, 54][v], 0.32, 0.17);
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
