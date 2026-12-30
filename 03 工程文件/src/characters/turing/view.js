'use strict';
const { draw, props, part } = require('./motion.js');
const letters = require('./letters.js');
const modes = ['永不接管', '保守接管', '激进接管'];
const colors = ['#90b7cb', '#70ffc3', '#ffb168'];
const portraits = [
  { key: 'atSplash', x: 0.518, y: 0.245, scene: true, background: 1 },
  { key: 'atCandy', x: 0.585, y: 0.315, scene: true, background: 1 },
];
// This switch is presentation-only. It is never copied into the battle or LAN inputs.
let alternate = false,
  taps = 0,
  previous = -Infinity,
  location = '';
let card = null;
function tapCard(x, y, w, h) {
  card = { x, y, w, h, fn: tapPortrait };
  tapPortrait();
}
function continueCard() {
  if (card && taps && location === scene && performance.now() - previous < 1250) hot.push(card);
  else card = null;
}
function tapPortrait() {
  const now = performance.now();
  if (now - previous > 1250 || scene !== location) taps = 0;
  previous = now;
  location = scene;
  if (++taps === 10) {
    alternate = !alternate;
    taps = 0;
    tone(alternate ? 965 : 544, 0.17, 0.09);
  }
}
function resource(f) {
  const b = f.brain,
    x = f.id ? 1033 : 247,
    y = game.train ? 156 : 105;
  const col = b.iq === 100 ? gold : colors[b.mode];
  c.save();
  c.translate(x, y);
  rect(-82, -18, 164, 36, '#06162eee');
  for (let i = 0; i < 6; i++) {
    const z = -73 + i * 11;
    if (i)
      path(
        [
          [z - 11, -6],
          [z, 6],
          [z, -6],
          [z - 11, 6],
        ],
        null,
        '#6293af',
        1,
      );
    for (const s of [-1, 1])
      ring(z, 6 * s, 3.5, 3.5, col, 1, b.iq >= ((i * 2 + (s === 1 ? 2 : 1)) * 100) / 12 ? col : ink);
  }
  txt(b.iq, 1, 0, 18, col);
  const status = b.iq === 100 ? '智慧涌现' : ['观察', '保守', '激进'][b.mode];
  const reading = f.readLabel && b.scan - b.clock > 10600;
  txt(reading ? '读·' + f.readLabel : status, 49, 0, 14, reading ? white : col);
  rect(-82, 16, 1.64 * b.iq, 2, col);
  c.restore();
}
function status() {
  if (intro) return;
  let n = 0;
  for (const f of game.f) {
    const b = f.brain;
    if (!b) continue;
    const m = f.logs[0];
    if (m?.at == null) continue;
    const age = b.clock - m.at;
    const scale = Math.min(0.66, 9 / m.text.length),
      y = (lan.playing ? 191 : 174) + n++ * 52;
    const color = m.special ? '#ff9beb' : b.iq === 100 ? gold : b.iq >= 50 ? '#94e4ff' : '#67ffbd';
    c.save();
    c.globalAlpha = clamp((m.span - age) / 260, 0, 1);
    letters(c, m.text, Math.min(6, f.level - 1), age, y, scale, color);
    if (game.f.every((p) => p.brain))
      txt(
        f.id ? 'P2' : 'P1',
        640 - (m.text.length + 1) * scale * 32 - 31,
        y,
        16,
        f.id ? red : blue,
        'center',
        true,
      );
    c.restore();
  }
}
function training(key, enemy = false) {
  start(true, true);
  game.bot = false;
  const f = game.f[enemy ? 1 : 0],
    o = game.f[1 - f.id];
  f.x = enemy ? 1120 : 670;
  f.y = o.y = 540;
  o.x = f.x + f.d * (key === 'two' ? 415 : 168);
  if (key === 'ult') {
    f.mp = 4;
    o.hp = 2100;
    game.refillOpponent = false;
  }
  game.start(f, key);
}
module.exports = {
  draw,
  props,
  resource,
  status,
  opaqueCutscene: true,
  cutscene: require('./cutscene.js'),
  icon(f, i, r) {
    ring(0, 0, r, r, gold, 2, '#082120');
    if (i < 4) part([0, 5, 4, 7][i], 0, 0, [2.23, 1.14, 1.71, 1.42][i] * r);
  },
  names: (f) => ['指令流', modes[f.brain.mode], '读写头', '图灵测试'],
  badge(f, r, i) {
    if (i !== 1) return;
    const b = f.brain;
    ring(0, 0, r - 1, r - 1, colors[b.mode], 3);
    if (b.lock > b.clock && b.mode)
      txt(((b.lock - b.clock) / 1000).toFixed(1), 0, -6, 21, white, 'center', true);
  },
  fullName: '艾伦 · 图灵',
  latin: 'A L A N   T U R I N G',
  discipline: '计 算 与 人 工 智 能',
  portraits: [portraits[0]],
  tapPortrait,
  tapCard,
  continueCard,
  displayPlate: () => portraits[Number(alternate)],
  duel: [0.5, 0.265, 1],
  gallery: [0.47, 0.265, 1],
  tile: ['#235762', 8],
  tabs: ['神经网络'],
  preview: () => ({ brain: { mode: 0, iq: 0 } }),
  guide: [
    [
      '观察双方招式，学习习惯与冷却。智慧达到 100 可短暂读指令，间隔 12 秒。',
      ['指令流', '五段 · 八击', '向前踏步，出拳、回拉、连打，再用扫踢和下劈收尾。只沿面朝方向移动。'],
      [
        '神经网络',
        '随时切换 · 三档',
        '永不、保守、激进依次切换。接管后 1.5 秒内未受控，回一豆并强化该决策。',
      ],
      ['读写头', '9 秒 · 自动追击', '纸带抓取前方目标，智能选择回拉、膝击、绕后或换位。二段结束后可接普攻。'],
      ['图灵测试', '四豆 · 硬体抓取', '近身抓取后进入封闭测试室。比对双方回答，再提交最终判定。'],
    ],
  ],
  pauseGuide: [
    ['接管', '两档都能在普攻收招时闪避。激进会追击，也更易误判。'],
    ['学习', '训练越多，误判越少。满智慧仍可能失误。接力换场保留学习进度。'],
    ['读写头', '纸带命中后自动接第二段，落点与目标同线。'],
  ],
  training: [
    ['普攻起手', () => training('atk')],
    ['自动追击', () => training('two')],
    ['奥义终结', () => training('ult')],
  ],
  avoid: ['纸带闪避', () => training('two', true)],
  event(k, f, v) {
    if (k === 'modeT' || k === 'rewardT' || k === 'autoT' || k === 'logT')
      tone(k === 'modeT' ? 482 + 148 * v : k === 'autoT' ? 318 : k === 'rewardT' ? 940 : 724, 0.13, 0.065);
    if (k === 'typeT' || k === 'keyT' || k === 'spoolT') {
      tone(116 + v * 27, 0.09, 0.08);
      noiseBurst(0.055, 970 + v * 284, 0.1);
    }
    if (k === 'imitation' || k === 'verdictT' || k === 'punchT') {
      tone(58, k === 'punchT' ? 0.2 : 0.95, 0.21);
      noiseBurst(k === 'verdictT' ? 0.94 : 0.22, 524, 0.22);
    }
  },
  finish(id, t, side) {
    const alt = game.f[side].brain.skin;
    illustratedFinish(
      alt ? images.atEnd : images.atVerdict,
      t,
      '图 灵 测 试',
      '',
      alt ? '#ffa1e4' : '#68ffc3',
      '',
    );
    if (t > 0.25)
      letters(
        c,
        alt ? '测试未通过喵。' : '测试未通过',
        7,
        (t - 0.25) * 1000,
        578,
        0.98,
        alt ? '#ffb3e5' : '#82ffd4',
      );
  },
};
