'use strict';
const { horizon, ultimate } = require('./config.js');
const { addWell } = require('./blackhole.js');
const { draw, armPass } = require('./motion.js');
const guide = [
  [
    '己方蓝环，敌方红环。满质量存续 ' + horizon.life + ' 秒。同方相吸，爆炸将对手吸向爆心。',
    ['脉冲', '四段', '普攻可减速移动。前两击发射微型黑洞，后两击用引力手上托、前推。'],
    [
      '黑洞生成',
      '硬体   /   ' + horizon.stock + ' 秒一发',
      '存三发。点按原地放，长按 ' +
        horizon.hold +
        ' 秒前投 ' +
        horizon.reach +
        '。放第三颗时引爆最早的一颗。',
    ],
    [
      '霍金辐射',
      '硬体   /   ' + horizon.control + ' 秒一发',
      '可存两发。无洞生成，单洞引爆，双洞加速融合。经过对手时向碰撞点牵引一次。',
    ],
    [
      '事件视界',
      '金刚体   /   ' + ultimate.cost + ' 豆',
      '普攻命中接奥义时加快发射。命中撕裂时空，落空有后摇。',
    ],
  ],
];
function horizonTraining(mode) {
  start(true, true);
  game.bot = false;
  const [p, o] = game.f;
  p.mp = 4;
  p.x = 537;
  o.x = 775;
  if (mode === 'oneWell') addWell(game, p, 718, 0.49);
  if (mode === 'twoWells') {
    addWell(game, p, o.x - 180);
    addWell(game, p, o.x + 180);
  }
  if (mode === 'ultWell') game.refillOpponent = false;
  if (mode === 'ultWell') o.hp = 2500;
  if (mode === 'avoidWell') {
    o.x = 1007;
    o.mp = 4;
    game.start(o, 'ult');
  }
  if (mode === 'avoidBlast') {
    addWell(game, o, 630, 0.105);
  }
  if (mode === 'avoidMerge') {
    addWell(game, o, 366);
    addWell(game, o, 744);
    game.start(o, 'two');
  }
}

module.exports = {
  ...require('./effects.js'),
  ...require('./ultimate.js'),
  draw,
  behind: armPass,
  fullName: '史蒂芬 · 霍金',
  latin: 'S T E P H E N    H A W K I N G',
  discipline: '黑 洞 物 理',
  portraits: [{ key: 'scholar', x: 0.458, y: 0.258, scene: true, background: 1 }],
  duel: [0.5, 0.28, 1.11],
  gallery: [0.47, 0.29, 1.02],
  tile: ['#196bb2', 3.2],
  tabs: ['黑 洞 物 理'],
  guide,
  preview: () => ({ wells: [{}, {}] }),
  names: (f) => ['脉冲', '黑洞', ['生成', '蒸发', '融合'][f.wells.length], '视界'],
  training: [
    ['蒸发练习', () => horizonTraining('oneWell')],
    ['双星融合', () => horizonTraining('twoWells')],
    ['视界终结', () => horizonTraining('ultWell')],
  ],
  avoid: ['闪避事件视界', () => horizonTraining('avoidWell')],
  extras() {
    btn('闪避蒸发', 333, 490, 150, 42, () => horizonTraining('avoidBlast'), false, 18);
    btn('闪避融合', 503, 490, 155, 42, () => horizonTraining('avoidMerge'), false, 18);
  },
  camera: (f, p) => ({ ascending: f.a?.k === 'horizon' && abs(f.x - p.x) < 580 }),
  background() {
    if (game.f.some((f) => f.a?.k === 'horizon' && !f.a.missed))
      rect(-300, -300, field.width + 600, 1400, '#0408316b');
  },
};
