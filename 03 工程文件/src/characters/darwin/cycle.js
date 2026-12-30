'use strict';
const { slot, stages, moves } = require('./forms.js');
function progress(f) {
  const a = f.a;
  if (f.attackGap >= f.character.restartGap || f.stun || f.down || f.held) return 0;
  if (a?.k === 'atk') return a.flowing ? 3 : a.n - 1 + Number(!!a.fired);
  return f.chain ? f.seq : 0;
}
module.exports = function cycle() {
  const f = game.f[localSide()];
  if (f.character.id !== 'darwin' || f.selecting || intro || game.end) return;
  const active = f.evo || 1,
    count = progress(f),
    color = f.flora ? '#9ef5ad' : '#ffcd6f';
  const size = images.daIcons.width / 5;
  const pulse = f.a?.k === 'atk' && f.a.fired && f.a.n === 3 ? Math.max(0, 1 - (f.a.t - f.a.at) * 6) : 0;
  c.save();
  c.translate(596, 655);
  path(
    [
      [-216, 0],
      [-188, -35],
      [188, -35],
      [216, 0],
      [188, 49],
      [-188, 49],
    ],
    '#061625de',
    '#a6beaf89',
    1.4,
  );
  path(
    [
      [-207, 0],
      [-183, -30],
      [183, -30],
      [207, 0],
    ],
    null,
    '#e6ecbf40',
    1,
  );
  for (let i = 1; i <= 5; i++) {
    const current = i === active,
      id = slot(f, i),
      icon = moves[id][id === 1 || id === 3 ? 5 : 4],
      x = (i - 3) * 76;
    c.save();
    c.translate(x, -7);
    if (i < 5)
      path(
        [
          [25, 0],
          [48, 0],
          [42, -4],
          [48, 0],
          [42, 4],
        ],
        null,
        i === active ? color : '#91a6b0',
        1.6,
      );
    if (current) {
      ring(0, 0, 24 + 6 * pulse, 24 + 6 * pulse, color, 1.4, '#0b1d2e');
      ring(0, 0, 22, 22, color, 2.4);
    } else c.globalAlpha = 0.72;
    const r = current ? 21 : 16;
    c.save();
    ring(0, 0, r, r, current ? '#fff4d5' : '#abbbbf', 1.4);
    c.clip();
    c.drawImage(
      images.daIcons,
      (icon % 5) * size + 3,
      Math.floor(icon / 5) * size + 3,
      size - 6,
      size - 6,
      -r,
      -r,
      r * 2,
      r * 2,
    );
    c.restore();
    txt(stages[id + 1], 0, 35, current ? 17 : 15, current ? color : '#e8f3fc');
    if (current)
      for (let j = 0; j < 3; j++) {
        const left = (j - 1) * 17;
        path(
          [
            [left - 7, 50],
            [left - 5, 46],
            [left + 7, 46],
            [left + 5, 50],
          ],
          j < count ? color : '#445464',
          color,
          0.75,
        );
      }
    c.restore();
  }
  c.restore();
};
