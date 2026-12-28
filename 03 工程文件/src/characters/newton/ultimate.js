'use strict';
const titles = ['力能改变物体的状态，这在你身上得到了很好的印证', '你看，苹果已经落下了'];
function finishSound(from, to, g) {
  const cues = g
    ? [
        [0.36, 622, 0.95],
        [0.49, 932, 1],
        [0.64, 1244, 0.95],
        [1.14, 115, 0.45],
        [1.87, 831, 1],
        [2.22, 1244, 1],
      ]
    : [
        [0.2, 98, 0.25],
        [0.52, 72, 0.66],
        [0.54, 142, 0.25],
        [1.02, 92, 0.42],
        [1.24, 145, 0.16],
        [1.76, 86, 0.45],
      ];
  for (const [at, hz, len] of cues) if (from < at && to >= at) tone(hz, len, g ? 0.09 : 0.2);
}
function finishCard(g, t, id) {
  if (t < 0.27) {
    showImpact();
    hot = [];
    const x = (game.f[1 - id].x - cam) * zoom + 640,
      y = 396;
    c.save();
    c.translate(x, y);
    for (let i = 0; i < 65; i++) {
      c.rotate(0.097);
      const r = hash(i) * 141 + 990 * t;
      path(
        [
          [r * 0.14, 0],
          [r * 3, hash(i) * 64],
          [r * 4, -7],
        ],
        i % 3 ? '#fff3cecc' : '#0b0b20eb',
      );
    }
    c.restore();
    return;
  }
  illustratedFinish(
    g ? images.celestial : images.impulse,
    t - 0.27,
    g ? '万 有 引 力   /   天 体 坠 落' : '经 典 力 学   /   绝 对 作 用 力',
    titles[g ? 1 : 0] + '。',
    g ? '#9cdbff' : gold,
    g
      ? 'See? The apple has already fallen.'
      : 'Force changes the state of motion. You’ve just proved my point.',
  );
}
module.exports = { finish: finishCard, finishSound, replay: (g) => tone(g ? 124 : 72, 0.58, 0.3) };
