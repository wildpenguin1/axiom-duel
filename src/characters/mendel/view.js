'use strict';
const { seed, cd } = require('./garden.js');
const fx = require('./effects.js');
function practice(mode) {
  start(true, true);
  game.bot = false;
  const [p, o] = game.f;
  p.x = 570;
  o.x = 904;
  p.mp = 4;
  if (mode === 1) {
    p.plants = [seed({ x: 870, y: 526 }, 2), seed({ x: 926, y: 563 }, 3)];
    p.plants[0].t = 1.81;
  }
  if (mode === 2) {
    p.plants = [0, 1, 2].map((k, i) => seed({ x: 512 + 325 * i, y: 600 }, k));
    game.start(p, 'ult');
  }
  if (mode === 3) {
    game.refillOpponent = false;
    o.hp = 3300;
    game.start(p, 'ult');
  }
}
function icon(f, i, r) {
  rect(-r, -r, 2 * r, 2 * r, grad(-r, r, '#205e49', '#0b1726'));
  c.save();
  c.scale(r / 50, r / 50);
  if (i === 0) {
    for (let j = 0; j < 3; j++) fx.orb(-21 + 20 * j, 11 - j * 13, 10, false);
  }
  if (i === 1) fx.botanical(f.traits & 2, 0, 27, 60);
  if (i === 2) fx.orb(0, -4, 24, !!(f.traits & 1));
  if (i === 3) {
    for (let j = -2; j <= 2; j++) {
      rect(j * 13 - 1, -30, 2, 53, gold);
      rect(-26, j * 13 - 4, 52, 2, gold);
    }
    fx.orb(0, -4, 13, false);
  }
  if (i === 4)
    for (let j = -1; j <= 1; j++)
      path(
        [
          [j * 20 - 8, -19],
          [j * 20 + 8, -4],
          [j * 20 - 8, 11],
        ],
        null,
        gold,
        5,
      );
  c.restore();
}
function badge(f, r, i) {
  for (let j = 0; j < 3; j++)
    ring(15 + j * 14, -r * 0.78, 5.6, 5.6, gold, 1.6, j < f.stock ? '#cbf970' : ink);
  if (f.cd[0]) ring(0, 0, r + 3, r + 3, '#adff8b', 3, null, -pi / 2, tau * (1 - f.cd[0] / cd));
  if (i === 2 && f.a?.k !== 'cross') {
    const msg =
      f.notice?.label ||
      '在场 ' + f.plants.length + '/3  ·  ' + (f.cd[0] ? Math.ceil(f.cd[0]) + '秒' : '满储');
    rect(-75, -101, 150, 28, '#0a251fdb');
    txt(msg, 0, -87, 16, paper);
  }
}
module.exports = {
  ...require('./motion.js'),
  ...fx,
  icon,
  badge,
  fullName: '格雷戈尔 · 孟德尔',
  latin: 'G R E G O R    M E N D E L',
  discipline: '遗 传 学',
  portraits: [{ key: 'mePortrait', x: 0.49, y: 0.21, scene: true, background: 1 }],
  duel: [0.485, 0.215, 1],
  gallery: [0.48, 0.22, 1],
  tile: ['#285b35', 4],
  tabs: ['豌豆 · 性状组合'],
  guide: [
    [
      '点按切换显性性状。两键互滑原地播种，各耗一发。场上限三株，幼苗可拆。',
      ['弹指飞豆', '四段普攻', '弹出豌豆，借藤蔓挑起对手，末击将其击飞。'],
      ['茎高', '高茎 / 矮茎', '高茎远攻一次，可对空。矮茎在周围持续攻击，只打地面。'],
      ['粒形', '圆粒 / 皱粒', '圆粒生长 3 秒，高伤。皱粒生长 1.2 秒，抓取。存三发，每 6 秒补一发。'],
      ['自由组合定律', '金刚体 / 四豆', '显性组合占九格。原有植株参战。结束补满储存，随机留下两颗种子。'],
    ],
  ],
  pauseGuide: [
    ['切换', '点按切换茎高或粒形。没有存量时也能切换。'],
    ['播种', '两技能互滑或同时按住。每株最多加一豆。'],
    ['杂交', '施法期间可受伤，被击杀即中止。对手可以替身。'],
  ],
  preview: () => ({ traits: 0 }),
  names: (f) => ['弹指', f.traits & 2 ? '矮茎' : '高茎', f.traits & 1 ? '皱粒' : '圆粒', '杂交'],
  avoid: [
    '卷须替身',
    () => {
      start(true, true);
      game.bot = false;
      const [f, o] = game.f;
      f.x = 550;
      o.x = 930;
      o.plants = [seed(o, 1)];
      o.plants[0].t = 0.9;
    },
  ],
  training: [
    ['根系爆裂', () => practice(1)],
    ['十九株齐攻', () => practice(2)],
    ['奥义终结', () => practice(3)],
  ],
  comboColor: (f) => (f.a?.k === 'cross' ? paper : ink),
  camera: (f) => (f.a?.k === 'cross' ? { wide: true, focusX: f.a.x, topY: 175 } : undefined),
  event(k, f) {
    if (k === 'sow' || k === 'uproot') {
      noiseBurst(0.17, 780, 0.13);
      tone(k === 'sow' ? 320 : 135, 0.22, 0.13);
    }
    if (k === 'trait') tone(550 + 75 * f.traits, 0.12, 0.07);
    if (k === 'pod') {
      noiseBurst(0.11, 1730, 0.09);
      tone(370, 0.15, 0.07);
    }
    if (k === 'cross') {
      tone(196, 0.95, 0.17);
      tone(294, 1.4, 0.11);
      tone(587, 1.3, 0.09);
    }
    if (k === 'harvest') {
      breakGround(f.a.x, f.a.y, 1.6);
      shake = 11;
      noiseBurst(0.55, 2140, 0.35);
      tone(58, 0.8, 0.29);
      tone(117, 0.5, 0.25);
    }
    if (k === 'inherit') {
      tone(587, 0.46, 0.09);
      tone(880, 0.68, 0.08);
    }
  },
  finish(_id, t) {
    illustratedFinish(
      images.meFinish,
      t,
      '自 由 组 合 定 律',
      '豌豆开花了……答案就在种子里',
      gold,
      'Die Erbsen blühen … Die Antwort liegt in den Samen.',
    );
  },
};
