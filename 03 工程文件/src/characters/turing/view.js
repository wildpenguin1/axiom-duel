'use strict';
const { draw, props, part } = require('./motion.js');
const letters = require('./letters.js');
const reclaim = (b) => b.pulse && b.clock - b.pulse.since >= 2000;
const modes = ['永不接管', '保守接管', '激进接管'];
const colors = ['#90b7cb', '#70ffc3', '#ffb168'];
const portraits = [
  { key: 'atSplash', x: 0.512, y: 0.262, scene: true, background: 1 },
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
    const z = -73 + i * 10;
    if (i)
      path(
        [
          [z - 10, -6],
          [z, 6],
          [z, -6],
          [z - 10, 6],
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
  txt(status, 49, 0, 14, col);
  rect(-82, 16, 1.64 * b.iq, 2, col);
  const p = b.pulse;
  const returned = b.returned != null && b.clock - b.returned < 470;
  if (p || returned) {
    const own = f.id === localSide();
    const ready = own && reclaim(b);
    const tint = ready ? gold : p ? '#60f9e4' : '#b3cada';
    const w = 164;
    c.translate(game.train ? (f.id ? -78 : 78) : 0, 39);
    if (!p) c.globalAlpha = Math.min(1, (470 - b.clock + b.returned) / 180);
    rect(-w / 2, -16, w, 32, '#041727f2');
    rect(-w / 2, -16, 3, 32, tint);
    for (let i = 0; i < 3; i++) {
      const h = p ? 7 + 9 * Math.abs(Math.sin(b.clock / 149 + 1.3 * i)) : 4;
      rect(-w / 2 + 12 + i * 5, -h / 2, 3, h, tint);
    }
    const text = ready ? '按一技能接回' : p ? 'AI 接管中' : own ? '已交还操作' : '接管结束';
    txt(text, 10, 0, ready ? 16 : 17, tint, 'center', true);
    if (p && own) rect(-w / 2, 14, w * Math.min(1, (b.clock - p.since) / 2000), 2, tint);
  }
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
    c.globalAlpha = clamp((m.span - age) / 165, 0, 1);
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
// The silhouettes are laid out on a terminal's 16-column raster.
function evadeIcon(f, r) {
  const swap = !!(f.stun || f.held);
  const tint = f.brain.skin ? '#ff9cde' : '#5cfbc8';
  c.save();
  c.scale(r / 50, r / 50);
  c.translate(0, -7);
  rect(-50, -46, 100, 108, grad(-48, 38, swap ? '#593458' : '#145060', '#040c21'));
  for (let y = -40; y < 39; y += 5) rect(-49, y, 98, 0.9, '#8dfce522');
  const run = [
    '           ###  ',
    '          ####  ',
    '          ###   ',
    '     ####       ',
    '    ## #####   #',
    '   ##  #########',
    '      ####   ## ',
    '     ####       ',
    '    ######      ',
    '    ##  ###     ',
    '#####    ##     ',
    '##       ##     ',
    '        ###     ',
  ];
  const stand = [
    '  ###  ',
    ' ##### ',
    ' ##### ',
    '  ###  ',
    '       ',
    ' ##### ',
    '#######',
    '#######',
    '#######',
    '# ### #',
    '# ### #',
    '  # #  ',
    ' ## ## ',
  ];
  const pixels = (data, x, y, color, echo) => {
    data.forEach((line, i) =>
      [...line].forEach((v, j) => {
        if (v !== '#') return;
        const dx = echo && j < 3 ? ((i * 7 + j * 11) % 4) * 2 : 0;
        rect(x + j * 4 - dx, y + i * 4, 4.15, 4.15, dx > 2 ? '#3e92a8' : color);
      }),
    );
  };
  if (swap) {
    pixels(stand, -28, -25, tint, true);
    pixels(stand, 5, -30, '#fff0be', false);
    path(
      [
        [-35, -7],
        [7, -7],
        [7, -14],
        [23, -3],
        [7, 7],
        [7, 1],
        [-35, 1],
      ],
      '#fff4ac',
      '#193547',
      1.4,
    );
    path(
      [
        [31, 14],
        [-2, 14],
        [-2, 9],
        [-15, 18],
        [-2, 27],
        [-2, 22],
        [31, 22],
      ],
      tint,
      '#193547',
      1.4,
    );
  } else {
    for (let i = 0; i < 4; i++) rect(-39 + (i % 2) * 5, i * 8 - 15, 19 + 5 * (i % 3), 3, tint);
    pixels(run, -34, -26, tint, true);
    pixels(run, -28, -27, '#e0fff5', false);
    for (const [x, y] of [
      [-29, -21],
      [27, -27],
      [31, 13],
    ])
      rect(x, y, 4, 4, tint);
  }
  c.restore();
}
module.exports = {
  draw,
  props,
  resource,
  status,
  opaqueCutscene: true,
  cutscene: require('./cutscene.js'),
  icon(f, i, r) {
    if (i === 4) return evadeIcon(f, r);
    ring(0, 0, r, r, gold, 2, '#082120');
    if (i < 4) part([0, 5, 4, 7][i], 0, 0, [2.23, 1.14, 1.71, 1.42][i] * r);
  },
  names: (f) => [
    '指令流',
    reclaim(f.brain) ? '手动接回' : f.brain.pulse ? 'AI接管' : modes[f.brain.mode],
    '读写头',
    '图灵测试',
  ],
  badge(f, r, i) {
    if (i !== 1) return;
    const b = f.brain;
    ring(0, 0, r - 1, r - 1, colors[b.mode], 3);
    if (b.pulse) {
      const ready = reclaim(b);
      ring(
        0,
        0,
        r - 3,
        r - 3,
        ready ? gold : '#60f9e4',
        5,
        null,
        -Math.PI / 2,
        Math.PI * Math.min(2, (b.clock - b.pulse.since) / 1000),
      );
      rect(-32, -20, 64, 29, '#051725ed');
      txt(ready ? '✓' : 'AI', 0, -6, 20, ready ? gold : '#60f9e4', 'center', true);
    } else if (b.lock > b.clock && b.mode)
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
      '上场才学习对手的招式和冷却。智慧 100 时可预判输入，间隔 12 秒。',
      ['指令流', '五段 · 八击', '向前踏步，出拳、回拉、连打，再用扫踢和下劈收尾。只沿面朝方向移动。'],
      [
        '神经网络',
        '观察 · 保守 · 激进',
        '接管期间由 AI 操作，满两秒可按一技能接回。有效起手或避险成功回一豆。',
      ],
      ['读写头', '9 秒 · 自动追击', '纸带抓取前方目标，智能选择回拉、膝击、绕后或换位。二段结束后可接普攻。'],
      ['图灵测试', '四豆 · 硬体抓取', '近身抓取后进入封闭测试室。比对双方回答，再提交最终判定。'],
    ],
  ],
  pauseGuide: [
    ['接管', 'AI 操作时输入锁定，连续满两秒按一技能接回。受控立刻交还。'],
    ['学习', '上场后独立学习，换场保留。扑空或被反打会降低该决策权重。'],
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
