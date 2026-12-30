'use strict';
const { moves, slot, state } = require('./forms.js');
const { draw, companions } = require('./motion.js');
const recasts = {
  perch: [1, '下砸'],
  eagle: [2, '扑击'],
  burrow: [1, '破土'],
  rest: [2, '返还'],
  fern: [1, '回卷'],
};
function names(f) {
  if (f.selecting) return ['演化', '动物', '植物', '天择'];
  const [, , x, y] = moves[slot(f)],
    n = ['演化', x, y, f.follow[2] ? '再择' : '天择'];
  for (const q of f.follow) {
    if (q?.k === 'throw') n[1] = q.i === 1 ? '弓箭' : '火枪';
    if (q?.k === 'fire') n[2] = q.i === 1 ? '铁锤' : '活塞';
    if (q?.k === 'fall') n[2] = '放倒';
  }
  const r = recasts[f.a?.k];
  if (r) n[r[0]] = r[1];
  return n;
}
function icon(f, i, r) {
  const m = moves[slot(f)],
    s = images.daIcons.width / 5;
  let j = [0, f.selecting ? 13 : m[4], f.selecting ? 14 : m[5], f.flora ? 23 : 3, 4][i];
  if (f.follow[0]?.k === 'throw' && i === 1) j = f.follow[0].i === 1 ? 24 : 11;
  if (f.follow[1]?.k === 'fall' && i === 2) j = 18;
  if (f.follow[1]?.k === 'fire' && i === 2) j = 12;
  c.drawImage(images.daIcons, (j % 5) * s + 2, Math.floor(j / 5) * s + 2, s - 4, s - 4, -r, -r, r * 2, r * 2);
}
function badge(f, r, i) {
  if (f.selecting) return;
  const recast = recasts[f.a?.k]?.[0] === i;
  const q = f.follow[i - 1];
  const left = q
    ? q.left / q.duration
    : recast
      ? Math.max(0, 1 - f.a.t / (f.a.k === 'eagle' ? 2.09 : f.a.len))
      : i === 2 && f.kelp
        ? f.kelp / 2.5
        : 0;
  if (left > 0) ring(0, 0, r + 2, r + 2, '#acff96', 4, null, -pi / 2, left * tau);
  if (!recast && !f.follow[i - 1]) {
    c.save();
    c.translate(r * 0.78, -r * 0.77);
    ring(0, 0, 14, 14, gold, 2, ink);
    c.clip();
    icon({ ...f, evo: (f.evo % 5) + 1 }, i, 14);
    c.restore();
  }
}
function practice(flora, evo, end = false) {
  start(true, true);
  game.bot = false;
  const [p, o] = game.f;
  game.start(p, flora ? 'two' : 'one');
  p.mp = 4;
  p.evo = evo;
  p.x = 735;
  o.x = 862;
  p.y = o.y = 540;
  if (end) {
    o.hp = 2200;
    game.refillOpponent = false;
    game.start(p, 'ult');
  }
}
const guide = [
  [
    '每回合开场选路线。从第三拳起每拳进化，挥空也算。松手满 0.25 秒重回第一拳。',
    ['生生不息', '五阶循环', '第五阶远射可接回近战。同一连段第二次远射命中后击倒。'],
    ['趋化', '一技能共用 6 秒', '向前冲撞，向后退步留菌群。开场按此键选动物。'],
    ['寄生', '二技能共用 8 秒', '掌击留印。下一拳拉近对手，或抵消对方半拳伤害与硬直。开场选植物。'],
    ['自然选择', '四豆 · 抓取', '捕获后推演演化路径，落空可再按一次。换战保留阶数，重选路线。'],
  ],
  [
    'Ⅴ 阶每段收招后有 2 秒续接。犀角挑飞后接鹰击，扑抓升空，再借坠击接回普攻。',
    ['火枪追步', '第五阶 · 3A', '远程命中后继续普攻，追到拳距再出手。'],
    [
      '趋化 → 投石',
      '硬体 · 犀角霸体',
      'Ⅱ 摆尾斜切。Ⅲ 朝上左右板边跳跃，挂墙再按下砸。Ⅳ 犀角。Ⅴ 矛、箭、枪。',
    ],
    ['寄生 → 执火', '硬体', 'Ⅱ 蓄拳破霸体。Ⅲ 鳄颚翻滚换边。Ⅳ 飞行再按扑抓。Ⅴ 石刃、锤、活塞。'],
    ['自然选择', '奔猎', '沿摇杆飞扑，抓空后可在 2 秒内再次飞扑，松杆折返。'],
  ],
  [
    '植物擅长防守。菌丝减速覆盖空中，藻浪反击后不能追击。',
    ['草叶回卷', '第五阶 · 3A', '叶片命中后继续普攻，把目标带回拳距，可替身。'],
    ['趋化 → 伏草', '硬体', 'Ⅱ 长按扩展菌丝。Ⅲ 蕨叶回拉。Ⅳ 花抓人或吞弹回血。Ⅴ 潜地再按突进缠绕。'],
    ['寄生 → 回春', '打坐霸体', 'Ⅱ 暗藏藻浪自动替身。Ⅲ 树挡弹，2 秒内再按放倒。Ⅳ 腐果炸弹。Ⅴ 打坐回血返伤。'],
    ['自然选择', '回春', '扎根捕获，落空后可移动。2 秒内再按，沿根脉向自身收拢。'],
  ],
];
module.exports = {
  // Draw the striking limb in front at equal ground depth, whichever side is P1.
  frontOnTie: (f) =>
    !f.stun && !f.held && f.a && ['atk', 'fin', 'mantis', 'roll', 'rhino', 'fire', 'throw'].includes(f.a.k),
  hitScale: 0.54,
  opaqueCutscene: true,
  status: require('./cycle.js'),
  draw,
  companions,
  camera: (f) => (f.a?.k === 'swoop' ? { wide: true, topY: f.y - f.z - 384 } : undefined),
  ...require('./effects.js'),
  ...require('./cutscene.js'),
  icon,
  badge,
  ultimateBadge(f, r) {
    const q = f.follow[2];
    if (q) ring(0, 0, r + 2, r + 2, '#acff96', 4, null, -pi / 2, (tau * q.left) / q.duration);
  },
  names,
  fullName: '查尔斯 · 达尔文',
  latin: 'C H A R L E S    D A R W I N',
  discipline: '演 化 生 物 学',
  portraits: [{ key: 'daHero', x: 0.49, y: 0.21, scene: true, background: 1 }],
  duel: [0.49, 0.2, 1],
  gallery: [0.49, 0.205, 1],
  tile: ['#386142', 5],
  tabs: ['演化 · 原初', '动物 · 追猎', '植物 · 守势'],
  guide,
  preview: (i) => ({ ...state(), flora: i === 2, evo: i ? 5 : 1 }),
  pauseGuide: [
    ['选路', '一技能选动物，二技能选植物。选路前可走位、闪避和替身。'],
    ['演化', '第三拳起每拳切阶。停手满 0.25 秒重置拳序，保留当前阶。'],
    ['天择', '落空后可补抓一次。动物再次扑击，植物沿根脉回收。'],
  ],
  training: [
    ['树蛙攀壁', () => practice(false, 3)],
    ['潜草回春', () => practice(true, 5)],
    ['奥义终结', () => practice(game.f[0].flora, 5, true)],
  ],
  avoid: [
    '犀角闪避',
    () => {
      start(true, true);
      game.bot = false;
      const [p, o] = game.f;
      if (p.selecting) game.start(p, 'one');
      p.x = 520;
      o.x = 890;
      o.evo = 4;
      game.start(o, 'one');
    },
  ],
  event(k, f) {
    if (k === 'adapt') {
      tone([0, 196, 247, 294, 392, 494][f.evo], 0.1, 0.068);
      noiseBurst(0.095, 1040, 0.062);
    }
    if (k === 'dartD' || k === 'fruitD') {
      noiseBurst(0.29, 1250, 0.24);
      tone(85, 0.3, 0.18);
    }
    if (k === 'greenD' || k === 'waveD') {
      noiseBurst(0.36, 1850, 0.11);
      tone(330, 0.2, 0.063);
    }
    if (k === 'branchD') noiseBurst(0.35, 600, 0.21);
    if (k === 'treeD') {
      tone(62, 1.18, 0.22);
      noiseBurst(0.88, 420, 0.17);
      tone(124, 1.9, 0.1);
    }
    if (k === 'splitD') {
      tone(246, 0.63, 0.12);
      tone(369, 0.75, 0.08);
      noiseBurst(0.31, 1810, 0.19);
    }
    if (k === 'choiceD') {
      shake = 12;
      noiseBurst(0.4, 1700, 0.29);
      tone(73, 0.49, 0.29);
    }
  },
  finish(id, t) {
    illustratedFinish(
      id === 8 ? images.daPrairie : images.daHunt,
      t,
      id === 8 ? '适 者 生 存' : '物 竞 天 择',
      '物竞天择，而你被淘汰了',
      gold,
      'Natural selection. You’ve been eliminated.',
    );
  },
};
