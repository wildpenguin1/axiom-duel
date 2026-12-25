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
function skyTrails(g, t) {
  if (g) {
    for (let i = 0; i < 5; i++) {
      let a = -0.38 + i * 0.14 + t * 0.014;
      ring(746, 279, 580 + i * 58, 220 + i * 20, '#ffe293ac', i === 2 ? 3 : 1, null, a);
    }
    for (let i = 0; i < 21; i++) {
      let p = (i * 0.327 + t * 0.39) % 1,
        x = hash(i + 466) * 1820 - 680 * p,
        y = -200 + p * 1050;
      path(
        [
          [x + 175, y - 218],
          [x - 3, y],
          [x + 5, y - 2],
        ],
        '#ffdc8977',
      );
      star(x, y, 3 + 9 * hash(i));
    }
  } else {
    const u = out(progress(t, 0.22, 0.72));
    for (let i = 0; i < 42; i++) {
      let y = hash(i + 50) * 860 - 80,
        x = hash(i + 84) * 1880 - 760 * u;
      path(
        [
          [x, y],
          [x + 240, y - 103],
          [x + 10, y + hash(i) * 15],
        ],
        i % 3 ? '#ffe899b8' : '#151120bc',
      );
    }
  }
}
function scatter(g, t) {
  for (let i = 1; i < 76; i++) {
    let h = hash(i),
      angle = hash(i + 80) * tau,
      dist = 80 + h * 730 + out(progress(t, 0.43, 0.77)) * 236;
    let x = g ? (hash(i + 80) * 1480 - 32 * t + 150) % 1480 : 600 + dist * Math.cos(angle);
    let y = g ? 720 - ((h * 720 + t * (28 + h * 18)) % 800) : 406 + dist * Math.sin(angle) * 0.66 + t * 7;
    if (g) star(x, y, 1 + hash(i + 65) * (5 + Math.sin(i + 4 * t) * 3));
    else {
      c.save();
      c.translate(x, y);
      c.rotate(angle + 0.35 * t);
      let s = 3 + hash(i + 65) * 16;
      path(
        [
          [-s, 0],
          [0, -s * 0.36],
          [s, 0],
          [-s * 0.53, s * 0.28],
        ],
        i % 3 ? '#ffe196' : '#191422',
      );
      c.restore();
    }
  }
}
function seal(x, y, text) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.09);
  rect(-24, -46, 48, 92, '#b4271e');
  c.lineWidth = 1.7;
  c.strokeStyle = '#ffe8ba';
  c.strokeRect(-20, -42, 40, 84);
  txt(text[0], 0, -19, 33, '#fff3d2', 'center', true);
  txt(text[1], 0, 18, 33, '#fff3d2', 'center', true);
  c.restore();
}
function lettering(g, t) {
  let reveal = out(progress(t, 0.83, 0.46));
  if (!reveal) return;
  c.save();
  c.translate(0, 0);
  c.rotate(-0.065);
  c.beginPath();
  c.rect(-50, 0, 820 * reveal, 800);
  c.clip();
  brushBand(-35, 159, 746, 232, g ? '#87dafa' : '#db241b', -0.04);
  brushBand(-35, 133, 723, 229, '#fff0cd', -0.026);
  c.drawImage(images.brush, 0, g ? 512 : 0, 1536, 512, 14, 128, 619, 215);
  c.restore();
  c.save();
  c.globalAlpha = out(progress(t, 1.08, 0.27));
  brushBand(-8, 68, 351, 51, '#0b0c19', -0.046);
  txt('牛顿', 86, 89, 33, paper, 'center', true);
  txt(g ? '万 有 引 力' : '经 典 力 学', 215, 83, 21, gold);
  seal(638, 249, '奥义');
  c.restore();
  const cut = titles[0].indexOf('，') + 1;
  const lines = g ? [titles[1]] : [titles[0].slice(0, cut), titles[0].slice(cut)];
  c.save();
  c.translate(-15, 379);
  c.rotate(-0.052);
  for (let i = 0; i < lines.length; i++) {
    const p = out(progress(t, 1.29 + i * 0.27, 0.46));
    if (!p) continue;
    c.save();
    c.translate(i * 35, 63 * i);
    c.beginPath();
    c.rect(0, -21, 615 * p, 109);
    c.clip();
    brushBand(-38, -5, g ? 577 : i ? 647 : 541, 68, '#0a0c19');
    txt(lines[i], 60, 28, g ? 40 : 35, white, 'left', true);
    c.restore();
  }
  c.restore();
}
function fallenApple(t) {
  const p = progress(t, 0.76, 1.47);
  if (!p) return;
  c.save();
  c.translate(506 + 64 * p, 609 + 46 * p * p);
  c.rotate(0.35 - p * 1.13);
  c.globalAlpha = out(progress(t, 0.76, 0.31));
  let s = 0.35 + 0.52 * p;
  c.scale(s, s);
  c.shadowColor = '#ffbb4b';
  c.shadowBlur = 28;
  const a = c.createRadialGradient(-20, -18, 1, 2, 9, 66);
  a.addColorStop(0, '#ff8752');
  a.addColorStop(0.5, '#e42819');
  a.addColorStop(1, '#5b0311');
  c.beginPath();
  c.moveTo(0, -39);
  c.bezierCurveTo(-69, -68, -70, 10, -32, 45);
  c.bezierCurveTo(-15, 60, -6, 43, 11, 50);
  c.bezierCurveTo(55, 63, 83, -72, 0, -39);
  c.fillStyle = a;
  c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = '#ffce64';
  c.lineWidth = 2;
  c.stroke();
  path(
    [
      [-3, -32],
      [3, -66],
      [10, -68],
      [1, -31],
    ],
    '#542119',
  );
  path(
    [
      [2, -50],
      [18, -70],
      [53, -71],
      [32, -51],
    ],
    '#74932a',
    '#e6da73',
  );
  ring(-27, -20, 7, 14, null, 1, '#fff3ccbb', 0.62);
  c.restore();
}
function finishCard(g, t, id) {
  if (t < 0.27) {
    arena();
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
  backdrop(g);
  skyTrails(g, t);
  if (g) ring(913, 246, 679, 324, '#ffda8299', 2, null, -0.42);
  let u = out(progress(t, 0.27, g ? 0.72 : 0.37));
  c.save();
  if (!g) c.translate((1 - u) * 398 + Math.sin(103 * t) * 12 * (1 - progress(t, 0.5, 0.31)), (u - 1) * 166);
  else c.translate(0, -127 * (1 - u));
  if (g) c.drawImage(images.cosmos, 314, 4, 1098, 732);
  else c.drawImage(images.impact, 121, 8, 1170, 780);
  c.restore();
  if (!g) {
    let p = progress(t, 0.4, 0.57);
    for (let i = 0; i < 4; i++)
      ring(
        381,
        490,
        124 + 498 * p + 17 * i,
        100 + 393 * p + 13 * i,
        'rgba(255,226,141,' + (1 - p) + ')',
        i === 0 ? 14 : 3,
        null,
        -0.5,
      );
  } else {
    fallenApple(t);
  }
  scatter(g, t);
  lettering(g, t);
  if (t < 0.45) rect(0, 0, 1280, 720, 'rgba(255,242,202,' + (1 - progress(t, 0.27, 0.18)) + ')');
  if (t < 3.45) return;
  c.save();
  c.globalAlpha = out(progress(t, 3.45, 0.25));
  rect(0, 602, 1280, 118, grad(602, 720, '#06112600', '#060e21e0'));
  txt('P' + (id + 1) + '  胜利', 93, 666, 30, paper, 'center', true);
  btn('重看奥义', 795, 663, 155, 49, replayFinish, false, 19);
  btn('再来一局', 966, 663, 160, 49, () => start(game.train), true, 19);
  btn('返回首页', 1137, 663, 158, 49, () => (scene = 'menu'), false, 19);
  c.restore();
}
module.exports = { finish: finishCard, finishSound, replay: (g) => tone(g ? 124 : 72, 0.58, 0.3) };
