'use strict';
const { draw, machine } = require('./motion.js');
const { props, ground } = require('./effects.js');
const ui = require('./icons.js');
function registerIcon(f, r) {
  const swap = !!(f.held || f.stun);
  c.save();
  c.scale(r / 50, r / 50);
  c.translate(0, -7);
  const lit = swap ? '#ffb758' : '#6dffdc',
    light = '#ffedbd';
  rect(-50, -47, 100, 104, grad(-45, 45, swap ? '#653626' : '#135049', '#0a1522'));
  for (let j = -2; j <= 2; j++) {
    const y = 12 * j;
    path(
      [
        [-46, y],
        [-21, y],
        [-9, y - 7],
        [34, y - 7],
      ],
      null,
      '#79ddc455',
      1.2,
    );
    ring(34, y - 7, 2, 2, lit, 1);
  }
  function chip(x, y, tint) {
    c.save();
    c.translate(x, y);
    c.rotate(-0.15);
    for (let i = -1; i <= 1; i++) {
      rect(-15, 6 * i - 1.5, 30, 3, tint);
      rect(6 * i - 1.5, -15, 3, 30, tint);
    }
    rect(-11, -11, 22, 22, '#0d2430');
    rect(-9, -9, 18, 18, tint);
    rect(-6, -6, 12, 12, '#183532');
    rect(-3, -3, 6, 6, light);
    c.restore();
  }
  if (swap) {
    chip(-18, 7, '#8fffe2');
    chip(18, -7, light);
    for (let d of [-1, 1]) {
      c.save();
      c.scale(d, d);
      path(
        [
          [-28, -12],
          [-19, -25],
          [-1, -25],
          [-1, -31],
          [9, -22],
          [-4, -14],
          [-3, -20],
          [-16, -20],
          [-23, -10],
        ],
        lit,
      );
      c.restore();
    }
  } else {
    chip(-11, 0, lit);
    for (let j = 0; j < 2; j++) {
      let x = 4 + 14 * j;
      path(
        [
          [x, -24],
          [x + 9, -24],
          [x + 22, 0],
          [x + 3, 24],
          [x - 7, 24],
          [x + 12, 0],
        ],
        j ? light : lit,
      );
    }
    for (let j = -1; j <= 1; j++) rect(-40, j * 7 - 1, 14, 2, light);
  }
  c.restore();
}
function icon(f, i, r) {
  if (i === 4) return registerIcon(f, r);
  const kind = ui.choice(f, i);
  if (kind != null) return ui.glyph(kind, r);
  ring(0, 0, r, r, '#ffda87', 2, '#082224');
  if (i === 3) c.drawImage(images.vnCloud, 365, 0, 940, 940, -r, -r, r * 2, r * 2);
  else machine([0, 3, 5][i], 0, 0, r * 1.86);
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
