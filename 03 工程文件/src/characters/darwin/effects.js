'use strict';
const { spirit, imprint, skill, seeds, spray } = require('./aspects.js');
const { slot } = require('./forms.js');
const { aim } = require('./animal.js');
const { field, clamp } = require('../../core/rules.js');
const mint = '#9fffd5',
  sun = '#ffca62';
function ribbon(x, y, X, Y, h, w, color) {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo((x + X) / 2, (y + Y) / 2 - h, X, Y);
  c.quadraticCurveTo((x + X) / 2 - w, (y + Y) / 2 - h + w * 2, x, y);
  c.fillStyle = color;
  c.fill();
}
function grass(x, y, w, h, t, count = 48) {
  for (let i = 0; i < count; i++) {
    const u = Math.sin(31 * i),
      k = 0.6 + 0.4 * Math.cos(13 * i),
      wind = Math.sin(t * 6 + i * 0.36) * 14;
    ribbon(
      x + w * u,
      y + Math.cos(i) * 8,
      x + w * u + wind + 22,
      y - h * (0.28 + 0.72 * k),
      9,
      4 + (i % 7),
      ['#19452a', '#4e9c32', '#bde857', '#f3ffa2'][i % 4],
    );
  }
}
function burst(x, y, t, col) {
  c.save();
  c.globalAlpha *= 1 - t;
  c.translate(x, y);
  for (let i = 0; i < 23; i++) {
    c.rotate(2.4);
    const r = 24 + (60 + (i % 6) * 14) * Math.sqrt(t);
    path(
      [
        [r - 44, 0],
        [r - 11, 3 + (i % 4)],
        [r, 0],
        [r - 20, -3],
      ],
      i % 3 ? col : white,
    );
  }
  ring(0, 0, 78 * t, 78 * t, white, 4 * (1 - t));
  c.restore();
}
// Each trail follows its own contact height, from tail sweep to rising flower.
function swipe(p, u) {
  const id = p.form,
    i = p.n - 1;
  const y = [
    [-117, -143, -139],
    [-179, -44, -143],
    [-26, -125, -103],
    [-145, -135, -177],
    [-95, -25, 0],
    [-69, -165, -136],
    [-135, -128, -156],
    [-146, -114, -176],
    [-23, -146, 0],
  ][id][i];
  const col = ['#69ffec', '#6fdaff', '#c6ef61', sun, '#ffd28c', '#6aefc0', '#a4dd5e', '#ff8fa3', '#edff75'][
    id
  ];
  if (id >= 1 && id <= 3) return imprint(p, u, y);
  const reach = p.w - 12 * u;
  const high = (id === 3 || id === 7) && i === 2;
  const bend = high ? -55 : i === 1 ? 32 : -17;
  const strands = id === 3 ? 3 : 2;
  for (let j = 0; j < strands; j++) {
    const dy = j * 10;
    ribbon(25 + 65 * u, -101 + dy, reach - 6 * j, y + dy, bend, 7 - 2 * j, j === 0 ? '#ffffeb' : col);
  }
  imprint(p, u, y);
  c.translate(reach - 26, y);
  if (id === 0) {
    ring(0, 0, 9 + 19 * u, 13 + 24 * u, col, 2.5);
    ring(0, 0, 4 + 14 * u, 9 + 19 * u, white, 1);
  }
  for (let j = 0; j < 9; j++) {
    const theta = j * 2.4 + i,
      r = (12 + (j % 4) * 7) * (1 + u),
      x = Math.cos(theta) * r - 32 * u,
      h = Math.sin(theta) * r - 22 * u;
    if (id === 0 || id === 1 || id === 5) ring(x, h, 1 + (j % 3), 1 + (j % 3), col, 1.3);
    else
      ribbon(
        x,
        h,
        x - 10 - j,
        h + Math.cos(theta) * 12,
        id === 7 ? 8 : 3,
        id === 7 ? 6 : 3,
        j % 3 ? col : white,
      );
  }
}
function trace(p, color) {
  const u = p.t / p.len;
  c.save();
  c.translate(p.x, p.y - p.z);
  c.scale(p.d, 1);
  c.globalAlpha *= 1 - u * u;
  switch (p.kind) {
    case 'basicSwipe':
      swipe(p, u);
      break;
    case 'burst':
      spirit(14, 0, -37, 220 + 185 * u, -0.2 + u * 0.43);
      seeds(0, -22, u, 232);
      ring(0, 0, 236 * Math.sqrt(u), 106 * Math.sqrt(u), '#ffb355', 6 * (1 - u));
      burst(0, -23, u, '#ff6039');
      break;
    case 'spark':
      c.scale(0.53, 0.53);
      burst(0, 0, u, color);
      break;
    case 'grass':
      spirit(8, Math.min(p.w, 20 + 2300 * p.t) - 69, 0, 142);
      ribbon(0, 0, p.w * u, 0, 18, 9, mint);
      break;
    case 'shot':
      c.globalCompositeOperation = 'lighter';
      ribbon(83, -22, p.w, 0, 6, 6, sun);
      spirit(4, 139 + u * 46, -17, 163, -0.03);
      burst(128, -17, u, sun);
      break;
    case 'wave':
      for (let j = 2; j >= 0; j--) {
        const x = 600 * (1 - (1 - u) ** 3) - j * 62;
        spirit(5, x, -93, 298 - j * 33, -0.1, 0.95 - j * 0.25);
      }
      spray(504 * u, -135, u, 17);
      break;
    case 'wind':
      for (let i = 0; i < 7; i++) spirit(8, (i - 3) * 65 * u, -52 - 119 * u, 96, i * 0.45 - 2.92);
      break;
    case 'shock':
      if (p.wide) {
        ring(0, 0, 245 * Math.sqrt(u), 104 * Math.sqrt(u), '#a7eb68', 8 * (1 - u));
        for (let i = 0; i < 12; i++) {
          const x = 235 * Math.cos((i * pi) / 6) * Math.sqrt(u),
            y = 94 * Math.sin((i * pi) / 6) * Math.sqrt(u);
          ribbon(x, y, x * 1.16, y - 86 * Math.sin(pi * u), 45, 13, i % 2 ? '#d4ff83' : '#499758');
        }
      } else ring(0, 0, 165 * Math.sqrt(u), 38 * Math.sqrt(u), sun, 6 * (1 - u));
      for (let j = 0; j < 19; j++) ribbon(0, 0, (j - 9) * 21 * u, 0, (30 + (j % 5) * 21) * u, 9, color);
      break;
    case 'bloom':
      spirit(7, 0, -55, 143 + 55 * u, -1.2);
      break;
    case 'wood':
      spirit(6, 0, -36, 400, 0);
      grass(0, 0, 207, 170, p.t);
      burst(0, -54, u, mint);
      break;
    default: {
      if (p.move === 'fire') {
        const angle = [-0.37 + u, -0.62 + 0.8 * u, 0][p.index];
        spirit(15 + p.index, p.w * 0.58, -108 + 35 * u, p.w * 0.86, angle);
      } else if (p.move === 'mantis') {
        for (let j = 0; j < 3; j++)
          ring(
            p.w * (0.38 + 0.38 * u + j * 0.102),
            -108,
            9 + 17 * u,
            24 + u * 31 - j * 3,
            j === 1 ? '#fffddb' : '#ff9148',
            4,
          );
        for (let j = -2; j <= 2; j++) {
          ribbon(92, -108 + j * 7, p.w, -108 + j * (14 + 14 * u), 34 * j, 12, j ? '#fff3a9' : '#fff');
        }
        spray(p.w, -104, u, p.charge ? 24 : 15);
        if (p.charge) ring(p.w, -107, 48 * u, 121 * u, '#bdf6ff', 6 * (1 - u));
        break;
      } else if (p.move === 'virus') {
        spirit(0, p.w * 0.61, -112, p.w * 0.82);
      }
      const col = p.kind === 'flame' ? '#ff7b26' : color;
      for (let j = 0; j < 6; j++) {
        const y = -75 - j * 8;
        ribbon(
          30 + u * 50,
          y,
          (p.w || 152) * (1 - 0.04 * j),
          y - 15,
          (j - 3) * 23 * (p.n % 2 ? -1 : 1),
          j ? 6 : 14,
          j === 3 ? white : col,
        );
      }
    }
  }
  c.restore();
}
function thing(p) {
  const x = p.x,
    y = p.y - (p.z || 0);
  c.save();
  c.translate(x, y);
  c.scale(p.d || 1, 1);
  if (p.kind === 'fruit') {
    const age = p.grounded ? Math.min(1, p.t / 4) : 0;
    c.translate(0, -18);
    c.scale(1 + age * 0.2, 1 - 0.42 * age);
    ring(0, 0, 23, 22, '#5b241d', 3, age > 0.6 ? '#88412a' : '#e63325');
    for (let j = 0; j < age * 16; j++)
      ring(16 * Math.cos(j * 5), 14 * Math.sin(j * 2), 5, 4, null, 0, '#431e1aad');
    ring(-9, -9, 7, 4, null, 0, '#ffd185');
    ribbon(0, -16, 21, -27, 13, 9, '#70ad3a');
    if (age > 0.87) burst(0, 0, (age - 0.87) * 4, sun);
  } else if (p.kind === 'trap') {
    ring(0, 0, 196, 96, mint, 3, '#26837355');
    spirit(0, 0, -33, 198, 0.2 * Math.sin(p.t * 19));
    for (let i = 0; i < 18; i++)
      ring(137 * Math.cos(i + p.t * 6), 58 * Math.sin(i * 5), 9, 5, mint, 2, '#077069cc', i);
  } else if (p.kind === 'fall' || p.kind === 'fallen') {
    if (p.kind === 'fallen') {
      c.translate(-165, 0);
      c.rotate((1.5 * p.t) / 0.12);
    }
    const h = p.kind === 'fall' ? 332 * clamp((p.age + 0.02) * 9, 0, 1) : 332;
    path(
      [
        [-45, 0],
        [-21, -h],
        [-6, -h + 14],
        [13, -h],
        [24, -h + 8],
        [38, 0],
      ],
      '#643521',
      '#301c19',
      4,
    );
    for (let j = -3; j <= 3; j++) ribbon(j * 11, 0, j * 6, -h + 16, j * 4, 7, j % 2 ? '#965524' : '#dda64b');
    grass(0, 0, 63, 63, p.t || p.left);
  } else {
    c.rotate(p.kind === 'spear' ? p.t - 0.1 : 0);
    ribbon(-135, 0, 0, 0, 1, 5, sun);
    path(
      [
        [-92, -3],
        [-8, -3],
        [-24, -11],
        [12, 0],
        [-24, 11],
        [-8, 3],
        [-92, 3],
      ],
      '#fff6ce',
      '#573628',
      2,
    );
  }
  c.restore();
}
const { net, mushrooms } = require('./mycelium.js');
function behind(f) {
  const a = f.a;
  if (f.net) net(f.net);
  const q = f.follow[2];
  if (q && f.flora) {
    ribbon(f.x, f.y, q.x, q.y, 18, 8, mint);
    grass(q.x, q.y, 18, 55, q.left);
  }
  if ((a?.k === 'leap' || a?.k === 'dive') && !a.wall && !a.done) {
    const r = clamp(a.t / a.at, 0, 1);
    c.save();
    c.globalAlpha *= 0.3 + 0.6 * r;
    ring(a.x, a.y, 245, 104, '#67a92c', 3, '#a1ff6733');
    ring(a.x, a.y, 142, 66, white, 2, '#62bd503b');
    c.restore();
  }
  if (a?.k === 'perch' && f.id === localSide()) {
    const p = lan.playing ? aim(f, lan.pad.dx, lan.pad.dy, f.auto) : aim(f);
    c.save();
    c.beginPath();
    c.rect(field.left, field.top, field.right - field.left, field.bottom - field.top);
    c.clip();
    ring(p.x, p.y, 142, 66, white, 3, '#36ef9266');
    c.setLineDash([10, 7]);
    ring(p.x, p.y, 245, 104, mint, 3);
    c.restore();
    for (let i = -1; i <= 1; i++) ring(p.x + i * 12, p.y - 11 + i * i * 5, 4, 4, null, 0, mint);
    ring(p.x, p.y + 4, 10, 7, null, 0, mint);
  }
}
function props(f, add) {
  const a = f.a,
    o = game.f[1 - f.id],
    col = f.flora ? mint : sun;
  if (f.net) mushrooms(f.net, add);
  for (const p of f.things) add(p.y + 0.5, () => thing(p));
  const tree = f.follow[1];
  if (tree?.k === 'fall') add(tree.y, () => thing(tree));
  add(f.y + 1, () => {
    if (f.mark > 0)
      for (let i = 0; i < 6; i++)
        ring(
          o.x + 22 * Math.cos(i + game.t * 4),
          o.y - o.z - 94 + 22 * Math.sin(i + game.t * 4),
          6,
          6,
          '#e7bbff',
          2,
          '#771aab',
        );
    if (f.grasp?.kind === 'vineD')
      for (let i = 0; i < 8; i++)
        ring(o.x, o.y - 20 - i * 18, 54, 14, i % 2 ? '#416d18' : '#b9e152', 7, null, Math.sin(i) * 0.4);
    for (const p of f.tracesD) trace(p, col);
    if (f.kelp > 0) {
      const t = game.t * 5;
      spirit(5, f.x + 48 * Math.cos(t), f.y - 32, 118, -0.24, 0.68);
    }
    if (!a) return;
    skill(f, a);
    if (a.k === 'rest' || a.k === 'burrow' || a.k === 'emerge')
      grass(f.x, f.y, a.k === 'rest' ? 140 : 56, a.k === 'burrow' ? 31 : 78, a.t);
    if (a.k === 'fern') {
      const x = f.x + f.d * a.r;
      for (let i = 0; i < 4; i++) ribbon(f.x, f.y - 115, x, f.y - 36, 11 * i, 10, i % 2 ? mint : '#4b8935');
      ring(x, f.y - 52, 45, 45, '#93c33b', 13);
      spirit(13, x - f.d * 14, f.y - 58, 112, 0.55 * Math.sin(a.r / 81));
    }
    if (a.k === 'select' && a.head && f.flora) {
      grass(a.head.x, a.head.y, a.retry ? 147 : 228, 212, a.t);
      spirit(7, a.head.x, a.head.y - 86, 280, -1.5);
    }
    if (
      ['rhino', 'swoop', 'drift', 'dive', 'fin'].includes(a.k) &&
      a.caught == null &&
      !a.done &&
      a.t > 0.05
    ) {
      for (let i = 0; i < 6; i++)
        ribbon(f.x - f.d * 141, f.y - f.z - 15 * i, f.x, f.y - f.z - 13 * i, 15, 6, '#ffeca38a');
    }
  });
}
// One translucent seal on the actor. Read the live form after 3A, even
// while the attack is still drawing the previous limb.
const glyphs = ['菌', '鱼', '蛙', '鹰', '人', '菇', '蕨', '花', '草'];
function foreground() {
  for (const f of game.f) {
    if (!f.formCue || f.selecting || f.down || f.held || f.a?.k === 'burrow') continue;
    const t = 0.78 - f.formCue;
    const pop = clamp(t / 0.14, 0, 1) - 1;
    const scale = 1 + 2.8 * pop ** 3 + 1.8 * pop ** 2;
    const gold = f.flora ? '#aaffb3' : '#ffcf64';
    c.save();
    c.translate(f.x, f.y - f.z - 110);
    c.scale(scale, scale);
    c.globalAlpha *= 0.62 * clamp(t / 0.079, 0, 1) * clamp(f.formCue / 0.31, 0, 1);
    ring(0, 0, 48, 48, '#17130ce0', 7, '#03152853');
    ring(0, 0, 48, 48, gold, 3.6);
    c.font = '900 71px "STKaiti","KaiTi","Noto Serif CJK SC",serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const glyph = glyphs[slot(f)];
    c.lineJoin = 'round';
    c.strokeStyle = '#081322';
    c.lineWidth = 6;
    c.strokeText(glyph, 0, 3);
    c.fillStyle = gold;
    c.fillText(glyph, 0, 3);
    c.restore();
  }
}
module.exports = { behind, props, grass, burst, ribbon, foreground };
