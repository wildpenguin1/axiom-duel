'use strict';
const { classic, gravity } = require('./config.js');
const guide = [
  [
    '生命低于一半时，奥义变为「苹果落下之时」。消耗 ' + classic.shiftCost + ' 豆变身，技能剩余冷却减半。',
    ['近身连击', '五段', '前几拳平推，第四击挑飞，最后一击向下猛砸。'],
    ['惯性冲撞', '霸体   /   ' + classic.dash.cd + ' 秒', '锁定出手方向直线冲撞，命中击飞。途中无法转向。'],
    ['动量爆发', '硬体   /   ' + classic.smash.cd + ' 秒', '按住蓄力，松开砸地，向前震出一道中距离冲击波。'],
    [
      '绝对作用力',
      '金刚体   /   ' + classic.grab.cost + ' 豆',
      '近身擒抱后连打，以重拳收尾。抓住后无法脱身，抓空也扣豆。',
    ],
  ],
  [
    '第三击或长按二技能升空。空中可以边移动边攻击，地空技能共用冷却。',
    ['引力连击', '六段', '第三击升空，接三次直线远攻。打完第六击自动落地。'],
    ['重力压制', '硬体   /   ' + gravity.oneCD + ' 秒', '抓取前方区域内的对手，强行压向地面，可破霸体。'],
    ['失重', '硬体   /   ' + gravity.twoCD + ' 秒', '点按大范围浮空。长按升空，身边有对手时直接接引力弹弓。'],
    [
      '天体坠落',
      '金刚体   /   ' + gravity.meteor.cost + ' 豆',
      '自身左右各半场，覆盖全纵深。可替身，无敌结束后仍需躲避。',
    ],
  ],
  [
    '飞行时移速略降，可被对空攻击击落。地空技能共用冷却。',
    ['空中连击', '第四至六段', '沿朝向发射短程引力弹，不追踪目标。第六击后落地。'],
    ['重力坠落', '硬体   /   ' + gravity.oneCD + ' 秒', '让重力作用于自身，迅速砸向地面，冲击落点四周。'],
    [
      '引力弹弓',
      '硬体   /   ' + gravity.twoCD + ' 秒',
      '抓住对手绕身一周后甩飞，撞墙反弹。原地可接空中普攻。',
    ],
    [
      '天体坠落',
      '金刚体   /   ' + gravity.meteor.cost + ' 豆',
      '空中移动时范围随自身移动，覆盖全纵深，可替身。',
    ],
  ],
];
function preset(mode) {
  start(true, true);
  const [p, o] = game.f;
  p.mp = 4;
  p.x = 580;
  o.x = 700;
  if (mode === 'near') {
    p.mp = o.mp = 2;
    o.x = p.x + 197;
    o.g = true;
    game.drill = mode;
    return;
  }
  if (mode === 'counter' || mode === 'perfect') {
    p.mp = 2;
    p.cd = [8, 12, mode === 'counter' ? 12 : 0];
    o.mp = 2;
    o.hold = true;
    o.x = mode === 'counter' ? 712 : 952;
    game.drill = mode;
    game.start(o, 'two');
    return;
  }
  if (mode === 'classic' || mode === 'gravity') game.refillOpponent = false;
  if (mode === 'shift') p.hp = maxHp * 0.45;
  if (mode === 'gravity') {
    p.g = true;
    o.hp = maxHp * 0.1;
  }
  if (mode === 'classic') o.hp = maxHp * 0.1;
  if (mode === 'escape') {
    o.g = true;
    o.mp = 4;
    o.x = 1060;
    game.start(o, 'ult');
  }
}
function drill(p, b) {
  if (game.drill === 'near' && game.t < 1.34 && !p.a) {
    rect(398, 165, 484, 45, '#0a1930dc');
    txt('对方抬手下压时闪避，或挨打后脱身', 640, 188, 22, paper);
  }
  if (
    game.drill &&
    game.drill !== 'near' &&
    !fx.some((e) => e.k === 'counter' || e.k === 'perfect') &&
    (b.a?.k === 'charge' || (b.a?.k === 'smash' && !b.a.hit && b.a.t < 0.39))
  ) {
    const counter = game.drill === 'counter';
    const ready = counter || b.a.k === 'smash' || b.a.t >= 1.37;
    rect(400, 165, 480, 45, '#0a1930dc');
    txt(
      counter ? '现在普攻，打断蓄力' : ready ? '等地震波抵达脚下时闪避' : '观察对手蓄力，准备闪避',
      640,
      188,
      22,
      ready ? gold : white,
    );
  }
  if (game.drill && game.t > (game.drill === 'counter' ? 0.64 : 1.91) && !b.a) {
    btn('再练一次', 640, 188, 162, 45, () => preset(game.drill), false, 19);
  }
}
module.exports = {
  ...require('./motion.js'),
  ...require('./effects.js'),
  ...require('./ultimate.js'),
  fullName: '艾萨克 · 牛顿',
  latin: 'I S A A C    N E W T O N',
  discipline: '力   学',
  portraits: [
    { key: 'impact', x: 0.504, y: 0.164, scene: true, seatX: 0.62, background: 0 },
    { key: 'cosmos', x: 0.265, y: 0.105, scene: true, zoom: 1.13, galleryX: 0.43, background: 1 },
  ],
  duel: [0.5, 0.25, 1.14],
  gallery: [0.49, 0.29, 1],
  tile: ['#983d2e', 2.95],
  tabs: ['经典力学', '引力 · 地面', '引力 · 空中'],
  guide,
  preview: (page) => ({ g: page > 0, air: page === 2, hp: maxHp }),
  names: (f) => [
    '普攻',
    f.g ? (f.air ? '坠落' : '压制') : '突进',
    f.g ? (f.air ? '弹弓' : '失重') : '猛砸',
    change(f) ? '变身' : f.g ? '陨石' : '奥义',
  ],
  training: [
    ['经典终结练习', () => preset('classic')],
    ['变身练习', () => preset('shift')],
    ['陨石终结练习', () => preset('gravity')],
  ],
  avoid: ['练习躲陨石', () => preset('escape')],
  drill,
  runDrill() {
    if (game.drill === 'near' && game.t >= 1.12 && !game.sent) {
      game.sent = true;
      game.start(game.f[1], 'one');
    }
  },
  extras() {
    btn('破招练习', 333, 490, 150, 42, () => preset('counter'), false, 18);
    btn('近身绕背', 498, 490, 156, 42, () => preset('near'), false, 18);
    btn('完美闪避练习', 925, 490, 194, 42, () => preset('perfect'), false, 18);
  },
};
