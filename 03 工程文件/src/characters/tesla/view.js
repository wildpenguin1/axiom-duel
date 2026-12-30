'use strict';
const { draw } = require('./motion.js');
const { props, behind, attackBadge } = require('./effects.js');
const cutscene = require('./cutscene.js');
function icon(f, i, r) {
  const img = images.teIcons,
    s = img.width / 2;
  if (i === 4) {
    ring(0, 0, r, r, '#56caff', 2, '#08224a');
    for (let a = -1; a <= 1; a++)
      path(
        [
          [-r * 0.64 + a * 5, r * 0.5],
          [a * 5, -r * 0.5],
          [r * 0.55 + a * 5, -r * 0.5],
          [r * 0.03 + a * 5, r * 0.5],
        ],
        null,
        a ? '#2c83d4' : '#dfffff',
        4,
      );
    return;
  }
  c.drawImage(img, (i % 2) * s + 14, Math.floor(i / 2) * s + 14, s - 28, s - 28, -r, -r, r * 2, r * 2);
}
function training(k) {
  start(true, true);
  game.bot = false;
  const [f, o] = game.f;
  f.x = 650;
  f.y = o.y = 525;
  o.x = k === 'two' ? 1060 : 910;
  if (k === 'ult') {
    f.mp = 4;
    o.hp = 2100;
    game.refillOpponent = false;
  }
  game.start(f, k);
}
module.exports = {
  draw,
  props,
  behind,
  attackBadge,
  badge(f, r, i) {
    const q = f.reverse;
    const left = i === 1 && q ? q.left / q.duration : i === 2 && f.a?.orb ? 1 - f.a.t / f.a.len : 0;
    if (left > 0) ring(0, 0, r + 2, r + 2, '#8cfaff', 4, null, -pi / 2, tau * left);
  },
  icon,
  cutscene,
  camera: (f) => (f.a?.orb ? { wide: true } : undefined),
  cameraSubject: (f) => (f.a?.orb ? { ...f.a.orb, z: 0, d: f.d } : null),
  names: (f) => ['雷霆', f.reverse ? '折返' : '驰跃', f.a?.orb ? '回击' : '先导', '输电'],
  fullName: '尼古拉 · 特斯拉',
  latin: 'N I K O L A    T E S L A',
  discipline: '交 流 电 与 谐 振',
  portraits: [{ key: 'teCover', x: 0.51, y: 0.175, scene: true, background: 1 }],
  duel: [0.49, 0.2, 1],
  gallery: [0.49, 0.21, 1],
  tile: ['#193875', 6],
  tabs: ['三相交流电'],
  preview: () => ({}),
  guide: [
    [
      '位移命中才生成两道分身，依次沿原轨迹出击。新分身出现时旧分身逸散。',
      ['雷霆脉冲', '五段 · 相位交换', '第五拳携敌冲刺。分身在场时，每拳前 0.15 秒可防反，成功后冷却 3 秒。'],
      [
        '电光驰跃',
        '霸体 · 6 秒',
        '横向长冲、纵向短移，收招后 2 秒内再按折返。来回共回一点奥义，分身和反击不回点。',
      ],
      ['先导放电', '霸体 · 8 秒', '摇杆操纵电弧，再按或到时瞬移至电弧处放电。命中后分身重走轨迹。'],
      ['全球无线输电', '四豆 · 突进抓取', '突进命中架设高塔，全球电流反向汇聚，三相交替突击后释放雷暴。'],
    ],
  ],
  pauseGuide: [
    ['三相', '驰跃、回击和第五拳命中后留下分身，返回时不攻击。'],
    ['防反', '连按或长按普攻，蓝环亮起时可换位电击。抓取与持续伤害无法反制。'],
    ['先导', '再次按二技能或等 2.25 秒，瞬移至电弧处放电。'],
  ],
  training: [
    ['驰跃折返', () => training('one')],
    ['电弧引导', () => training('two')],
    ['奥义终结', () => training('ult')],
  ],
  avoid: [
    '驰跃闪避',
    () => {
      start(true, true);
      game.bot = false;
      const [p, b] = game.f;
      if (p.selecting) game.input(p, 'one');
      p.x = 600;
      b.x = 970;
      p.y = b.y = 530;
      game.start(b, 'one');
    },
  ],
  event(k, f, v) {
    if (k === 'stepT') {
      noiseBurst(0.085, 1870, 0.115);
      tone(170 + v * 32, 0.085, 0.045);
    }
    if (k === 'phaseT' || k === 'dashT' || k === 'impactT') {
      noiseBurst(0.22, 2020, 0.19);
      tone(k === 'phaseT' ? 728 : 120, 0.27, 0.15);
    }
    if (k === 'chargeT' || k === 'pulseT') {
      tone(345, 0.35, 0.13);
      tone(694, 0.42, 0.05);
    }
    if (k === 'planetT' || k === 'openT' || k === 'towerT') {
      tone(58, 0.85, 0.26);
      noiseBurst(k === 'planetT' ? 1 : 0.42, 640, 0.35);
    }
  },
  finish(id, t) {
    illustratedFinish(
      images.teVictory,
      t,
      '全 球 无 线 输 电',
      '你听见了吗？这是整个世界的脉搏。',
      '#86ebff',
      'Do you hear it? The pulse of the entire world.',
    );
  },
};
