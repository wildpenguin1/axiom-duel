'use strict';
const { clamp } = require('../../core/rules.js');
const { pose, machine } = require('./motion.js');
const { sparks } = require('./effects.js');
const unit = (x) => clamp(x, 0, 1),
  mint = '#7dffdb',
  amber = '#ffd580';
module.exports = function (t) {
  const f = game.f.find((q) => q.a?.k === 'minimax'),
    o = game.f[1 - f.id];
  c.save();
  rect(0, 0, 1280, 720, '#04151b');
  if (t < 3.44) {
    const aim = unit((t - 2.52) / 0.92);
    const ease = aim * aim * (3 - 2 * aim);
    c.translate(827 - 187 * ease, 389 + 26 * ease);
    c.scale(1 + 0.66 * ease, 1 + 0.66 * ease);
    c.translate(-827, -389);
    for (let x = 0; x < 1280; x += 42) rect(x, 0, 1, 720, '#35827e55');
    for (let y = 0; y < 720; y += 42) rect(0, y, 1280, 1, '#35827e55');
    for (let j = 0; j < 4; j++) ring(364, 350, 70 + j * 86, 70 + j * 86, '#6afac659', 2);
    machine(4, 108, 378, 425, 1, t * 0.8);
    pose(
      images.vnCommand,
      t < 0.38 ? 11 : t < 0.68 ? 3 : t < 2.18 ? 2 : t < 2.69 ? 9 : 10,
      273,
      656,
      1,
      2.56,
    );
    const order = [1.13, 1.84, 8, 2.1, 1.52];
    for (let i = 0; i < 5; i++) {
      const u = 1 - (1 - unit((t - 0.35) / 0.53)) ** 3,
        delta = t - order[i];
      const x = 827 + (i - 2) * 146 * u,
        y = 469 + Math.abs(i - 2) * 76 * u;
      if (delta > 0.32) continue;
      c.save();
      c.globalAlpha *= 1 - unit(delta / 0.32);
      path(
        [
          [473, 252],
          [600, 252],
          [x, y - 246],
          [x, y],
        ],
        null,
        delta >= 0 ? '#ee5242' : mint,
        3,
      );
      ring(x, y, 73, 21, mint, 2, '#082621');
      if (i !== 2) c.globalAlpha *= 0.65 * u;
      viewFor(o).draw({ ...o, x, y, z: 0, d: -1, a: null, held: 'minimax', stun: 0.1 });
      txt('0' + (i + 1), x, y + 39, 21, amber);
      if (delta >= 0) {
        sparks(x, y - 88, unit(delta / 0.32));
        for (const s of [-1, 1])
          path(
            [
              [x - 65, y - 88 + s * 67],
              [x + 65, y - 88 - s * 67],
            ],
            null,
            '#ff4737',
            9,
          );
      }
      c.restore();
    }
    txt('MINIMAX    /    ' + String(5 - f.a.ticks).padStart(2, '0'), 78, 91, 28, mint, 'left');
    if (t > 2.1) {
      const engage = unit((t - 2.1) * 4);
      const rad = 112 - 34 * ease;
      c.save();
      c.translate(827, 389);
      ring(0, 0, rad, rad, amber, 4, null, t, tau * engage);
      c.globalAlpha = engage;
      for (let j = 0; j < 32; j++) {
        c.save();
        c.rotate((j * tau) / 32 + aim * 1.57);
        rect(rad + 5, -0.9, j % 4 ? 5 : 12, 1.8, j % 4 ? mint : amber);
        c.restore();
      }
      for (let j = 0; j < 4; j++) {
        c.rotate(pi / 2);
        const s = rad + 28 - ease * 64;
        path(
          [
            [s, -19],
            [s - 14, 0],
            [s, 19],
          ],
          null,
          amber,
          4,
        );
        path(
          [
            [s + 9, 0],
            [s + 250, 0],
          ],
          null,
          '#8effd666',
          1.5,
        );
      }
      if (aim > 0) {
        const y = -150 + 300 * unit(aim * 1.65);
        rect(-rad, y, rad * 2, 2, mint);
        for (let j = 0; j < 20; j++) {
          const r = 206 * (1 - ((aim * 1.4 + j * 0.117) % 1));
          const a = j * 2.4;
          path(
            [
              [r * Math.cos(a), r * Math.sin(a)],
              [(r + 15) * Math.cos(a), (r + 15) * Math.sin(a)],
            ],
            null,
            amber,
            1.7,
          );
        }
        const impact = unit((aim - 0.71) / 0.29);
        if (impact > 0) {
          ring(0, 0, 65 * impact, 65 * impact, null, 0, '#ffcf6699');
          rect(-4 * impact, -460, 8 * impact, 920, '#fffbe8');
          rect(-650, -2 * impact, 1300, 4 * impact, '#fffbe8');
          c.globalAlpha = impact ** 4;
          rect(-900, -600, 1800, 1200, '#fffbe8');
        }
      }
      c.restore();
    }
  } else {
    const v = t - 3.44,
      u = v / 1.46,
      k = 1 + 0.135 * u;
    c.translate(640 + Math.sin(80 * v) * 14 * (1 - u), 360 + Math.sin(115 * v) * 11 * (1 - u));
    c.scale(k, k);
    c.translate(-640, -360);
    c.drawImage(images.vnCloud, -23, -18, 1326, 756);
    for (let i = 0; i < 3; i++) {
      const radius = unit((v - i * 0.18) / 0.71) * 1520;
      ring(640, 520, radius, 0.21 * radius, '#fff6c09c', 13);
    }
    for (let j = 0; j < 62; j++) {
      const a = j * 2.399,
        r = (v * 590 + j * 108) % 980,
        x = Math.cos(a),
        y = Math.sin(a);
      path(
        [
          [640 + x * r, 520 + y * r],
          [640 + x * (r + 40), 520 + y * (r + 40)],
        ],
        null,
        j % 3 ? '#ffeb84' : '#241511',
        (j % 5) + 1,
      );
    }
    c.globalAlpha = 1 - unit(v / 0.19);
    rect(-60, -60, 1400, 860, '#fffbea');
  }
  c.restore();
};
