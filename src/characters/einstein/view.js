'use strict';
const { draw, companions, figure, scholar } = require('./motion.js');
const effects = require('./effects.js');
const { dial } = effects;
function icon(f, i, r) {
  const col = f.space ? '#63eaff' : '#fad77e';
  c.save();
  c.scale(r / 55, r / 55);
  rect(-56, -56, 112, 112, grad(-55, 55, f.space ? '#185494' : '#925022', '#10152e'));
  if (i === 0 || i === 4) {
    scholar(i ? 8 : 3, -10, 81, 1, 1, 0.59);
  } else if (i === 3) {
    if (f.space) c.drawImage(images.relSpace, 942, 28, 595, 595, -56, -55, 112, 110);
    else c.drawImage(images.relFinish, 345, 0, 554, 525, -56, -55, 112, 110);
  } else if (f.space) {
    for (let j = -1; j <= 1; j += 2) {
      for (let k = 0; k < 4; k++)
        ring(
          j * (i === 2 ? 24 : 6),
          0,
          11 + k * 3,
          26 + k * 4,
          col,
          2,
          null,
          j * (i === 2 ? 0.21 : 0.73) + k * 0.14,
        );
    }
    star(0, 0, 12);
  } else if (i === 2 && !f.domain) dial(0, 0, 43, 0.64, col, '#302434');
  else {
    dial(0, 0, 46, 0.14, col);
    if (!f.domain || i === 1) figure(16, -47, 102, 1, 1, 0.73);
    if (!f.domain || i === 2) figure(21, 21, 114, -1, 1, 0.77);
  }
  c.restore();
}
function finish(art, t, id) {
  const space = art === 4,
    img = images.relFinish,
    col = space ? '#8deaff' : gold;
  const p = progress(t, 0, 0.48),
    w = 1280 * (1 + 0.04 * p);
  rect(0, 0, 1280, 720, ink);
  c.save();
  c.globalAlpha = p;
  if (space) c.drawImage(images.relSpace, 640 - w / 2, 0, w, (w * 9) / 16);
  else c.drawImage(img, 0, 0, 1254, 624, 640 - w / 2, 0, w, w * 0.5);
  rect(0, 344, 1280, 376, grad(345, 650, '#05132b00', '#040b1b'));
  txt(
    space ? '广 义 相 对 论   /   光 线 偏 折' : '狭 义 相 对 论   /   时 间 膨 胀',
    640,
    487,
    26,
    col,
    'center',
    true,
  );
  c.globalAlpha = progress(t, 0.38, 0.5);
  txt(
    space ? '哪怕逼近光速，你这一拳也得绕过我。' : '我不必超越光速。胜负已分，你的秒针还没动。',
    640,
    553,
    32,
    white,
    'center',
    true,
  );
  c.restore();
}
function practice(space, ult) {
  start(true, true);
  game.bot = false;
  const [p, b] = game.f;
  p.space = space;
  p.mp = 4;
  b.x = 802;
  p.x = 558;
  if (ult) game.refillOpponent = false;
  if (ult) b.hp = 1500;
}
function status() {
  const f = game.f.find((x) => x.domain),
    p = game.f[localSide()];
  if (f) {
    const d = f.domain;
    rect(440, 165, 400, 36, '#07132fdd');
    txt(
      (d.space ? '时空曲率' : '时间膨胀') +
        '    ' +
        d.left.toFixed(1) +
        ' s' +
        (d.space ? '' : '     待结算 ' + d.bank),
      640,
      182,
      19,
      d.space ? blue : gold,
    );
    rect(440, 200, (400 * d.left) / (d.space ? 6 : 4), 3, d.space ? blue : gold);
  }
  // Private confirmation belongs on the local controls, never above the fighter.
  if (!p.gates || p.domain) return;
  const color = p.space ? '#86edff' : '#ffdc84';
  const cue = p.notice;
  if (cue && !cue.played) {
    cue.played = true;
    tone(p.space ? 415 : 880, 0.14, 0.13);
    tone(p.space ? 622 : 1320, 0.24, 0.08);
  }
  if (p.watch || p.space || cue) {
    const detail = p.watch
      ? '回溯  ' + p.watch.left.toFixed(1) + ' s'
      : p.space
        ? '桥口 ' +
          p.gates.length +
          '/2   ' +
          (p.travelCD ? '穿越 ' + p.travelCD.toFixed(1) : p.gates.length ? '可穿越' : '待放置')
        : '';
    const text = cue ? cue.label + (p.watch ? '  ' + p.watch.left.toFixed(1) + ' s' : '') : detail;
    rect(915, 363, 192, 35, '#041028ee');
    rect(915, 396, 192 * (p.watch ? p.watch.left / 5 : 1), 3, color);
    txt(text, 1011, 380, cue ? 21 : 18, color, 'center', true);
    if (cue || p.watch) {
      const pulse = cue ? cue.left / 0.85 : 0;
      ring(
        1042,
        473,
        61 + pulse * 9,
        61 + pulse * 9,
        color,
        2 + 3 * pulse,
        null,
        -pi / 2,
        tau * (p.watch ? p.watch.left / 5 : 1),
      );
    }
  }
}
module.exports = {
  ...effects,
  draw,
  companions,
  icon,
  finish,
  status,
  fullName: '阿尔伯特 · 爱因斯坦',
  latin: 'A L B E R T    E I N S T E I N',
  discipline: '相 对 论',
  portraits: [{ key: 'relativity', x: 0.514, y: 0.324, scene: true, background: 1 }],
  duel: [0.5, 0.27, 1.04],
  gallery: [0.47, 0.28, 0.99],
  tile: ['#965720', 1.4],
  tabs: ['狭义相对论', '广义相对论'],
  preview: (i) => ({ space: !!i }),
  names: (f) =>
    f.space
      ? f.domain
        ? ['掌击', '度规', '测地线', '曲率']
        : ['掌击', '收缩', '虫洞', '曲率']
      : [
          '连拳',
          f.domain ? '青年' : f.young ? '老年' : f.elder ? '青年' : '双生',
          f.watch ? '回溯' : f.domain ? '老年' : '固有时',
          '钟慢',
        ],
  guide: [
    [
      '以相对论为灵感的虚构招式。初始为时间形态，奥义结束后进入空间形态。',
      ['相对运动', '五段', '近身连击，第三段上挑。老年在场时每段都有远程支援。'],
      ['双生子效应', '硬体 / 9 秒', '青年遇敌三连击飞，落空到墙折返。长按老年协攻。已有一人则召另一人。'],
      [
        '固有时 · 回溯',
        '5 秒记录 / 18 秒冷却',
        '再按、到期或致命伤回溯，豆取高值。落点保护 0.1 秒，出招即解除。',
      ],
      ['时间膨胀', '4 豆 / 4 秒', '时停后统一结算。就绪技能自动放，冷却结束可手动补青年或老年。'],
    ],
    [
      '被动 · 度规：命中减速。领域中增强。领域结束后回到本体并切回时间形态。',
      ['相对运动', '五段', '近身连击。击飞入桥可在另一端短暂抓住敌人。'],
      ['长度收缩', '硬体 / 8 秒', '近处抓至身前，远处只拉近。领域「度规折叠」长按拉向本体并抓住。'],
      [
        '爱因斯坦–罗森桥',
        '放置 1 秒 / 穿越 8 秒',
        '放第二门起直达前一门，走出再入可返回。长按逐门抓人。领域「测地线斩」定身。',
      ],
      ['时空曲率', '4 豆 / 6 秒', '本体固定且免伤，控制隐形虚影出击。攻击短暂显形，全场减速。'],
    ],
  ],
  training: [
    ['双生回溯', () => practice(false, false)],
    ['虫洞练习', () => practice(true, false)],
    ['空间终结', () => practice(true, true)],
  ],
  avoid: [
    '对手展开时停',
    () => {
      start(true, true);
      const b = game.f[1];
      b.mp = 4;
      game.start(b, 'ult');
    },
  ],
  sound(k) {
    if (['still', 'warp', 'travel', 'releaseTime'].includes(k)) {
      tone(k === 'warp' ? 146 : 293, 0.55, 0.19);
      tone(587, 0.38, 0.11);
      noiseBurst(0.4, 1250, 0.22);
    }
  },
  muteUntil: 0.6,
};
