'use strict';
const { shot } = require('./config.js');
const { draw, armPass } = require('./motion.js');
const guide = [
  [
    '质量每秒增加 2，越重移速越慢。普攻命中加 1，完美闪避加 8。',
    ['脉冲', '四段', '移动中可攻击，后两击对空。满质量第三段抓取，第四段轰飞。'],
    ['引力坍缩', '硬体 / ' + shot.cd + ' 秒', '直线投射，触边或到达终点爆炸，可再按提前引爆。命中吸附减速，质量加 8。'],
    ['吸积盘', '硬体 / 最长 10 秒冷却', '按下即吸，长按持续牵引。吞噬飞行物加 3 质量，抓到身前加 5。'],
    ['黑洞蒸发', '金刚体 / 四豆', '消耗全部质量，吞噬前方敌人。质量越高范围越大，伤害 2000 至 3700。'],
  ],
  [
    '质量越高，黑洞飞行越慢，爆炸范围越大。按吸附进度结算冷却。',
    ['远程捕获', '一技能飞行中按二技能', '黑洞停在原处向四周吸附。敌人进内圈，爆炸与抓取同时命中，加两豆。'],
    ['独立操控', '移动 / 普攻', '远程吸附时可移动和普攻。松开或吸满后原地引爆。'],
    ['引力场', '质量 50', '黑洞在身旁时持续牵引附近敌人。受击、倒地时暂停。'],
    ['引力偏折', '质量 75', '受到的飞行物伤害减半。主动吞噬可完全抵消，每次吸附最多吞得 15 质量。'],
  ],
];
function drill(m) {
  start(true, true);
  game.bot = false;
  const [f, o] = game.f;
  f.mp = 4;
  f.mass = m;
  f.x = 455;
  o.x = m === 100 ? 630 : 1175;
  if (m === 90) {
    game.refillOpponent = false;
    o.hp = 2800;
  }
}
module.exports = {
  ...require('./effects.js'),
  ...require('./ultimate.js'),
  draw, behind: armPass,
  fullName: '史蒂芬 · 霍金',
  latin: 'S T E P H E N    H A W K I N G',
  discipline: '黑 洞 物 理',
  portraits: [{ key: 'scholar', x: 0.458, y: 0.258, scene: true, background: 1 }],
  duel: [0.5, 0.28, 1.11], gallery: [0.48, 0.29, 1.02], tile: ['#196bb2', 3.2],
  tabs: ['黑洞物理', '质量与捕获'], guide,
  cooldownText: (cd, i) => i === 2 ? String(Math.ceil(cd)) : cd.toFixed(1),
  preview: () => ({ mass: 0 }),
  names: (f) => ['脉冲', f.orb && !f.disk ? '引爆' : '坍缩', f.orb ? '捕获' : '吸积', '蒸发'],
  training: [
    ['远程捕获', () => drill(30)], ['满质量', () => drill(100)], ['蒸发终结', () => drill(90)],
  ],
  avoid: ['闪避黑洞蒸发', () => {
    start(true, true);
    game.bot = false;
    const [f, o] = game.f;
    o.x = f.x + 450;
    o.mp = 4;
    o.mass = 80;
    game.start(o, 'ult');
  }],
  camera: (f, p) => ({ ascending: f.a?.k === 'horizon' && abs(f.x - p.x) < 580 }),
  background() {
    if (game.f.some((f) => f.a?.k === 'horizon' && !f.a.missed))
      rect(-300, -300, field.width + 600, 1400, '#0408316b');
  },
};
