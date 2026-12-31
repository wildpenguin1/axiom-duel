'use strict';
const titan = require('./titan.js');
const { classic } = require('./config.js');
function apple(x, y) {
  c.save();
  c.translate(x, y);
  ring(0, 0, 32, 32, '#ffe389', 2, '#ffdb762b');
  ring(-6, 0, 14, 17, null, 1, '#cf2832', -0.38);
  ring(6, 0, 14, 17, null, 1, '#ed3435', 0.38);
  ring(-8, -6, 3, 6, null, 1, '#fff5ce', 0.42);
  path(
    [
      [0, -10],
      [3, -26],
    ],
    null,
    '#543431',
    3,
  );
  ring(10, -22, 9, 4, null, 1, '#72ad49', -0.48);
  c.restore();
}
// Pose clips sampled in simulation time. Contact keys stay pinned through hit stop.
function runningPose(sheet, phase) {
  return [sheet, Math.floor((phase % 1) * 8)];
}
function pose(f) {
  if (f.victory != null) {
    const i = Math.min(2, Math.floor(f.victory * 9));
    return f.g ? ['arcana', [0, 9, 4][i]] : ['power', i];
  }
  const a = f.a,
    k = a?.k,
    t = a?.t || 0,
    u = a ? t / a.len : 0;
  const sample = (sheet, list, p = u) => [
    sheet,
    list[clamp(Math.floor(p * list.length), 0, list.length - 1)],
  ];
  const strike = (sheet, pre, post) =>
    t < a.at ? sample(sheet, pre, t / a.at) : sample(sheet, post, (t - a.at) / (a.len - a.at));
  const fall = f.g ? 'tumble' : 'crash',
    run = f.g ? 'coatRun' : 'run';
  if (f.down) return sample(fall, [9, 10, 11, 12], (1.5 - f.down) / 0.27);
  if (f.rising) return sample(fall, f.g ? [12, 13, 14, 15] : [12, 13, 14, 17, 15], 1 - f.rising / 0.4);
  if (f.held === 'spin') return sample(fall, [4, 5, 6, 8, 6, 5], (game.f[1 - f.id].a.t - 0.13) / 0.81);
  if (f.juggled || (f.z && !f.air)) {
    const i =
      f.vz < -800
        ? 8
        : f.vz > 365
          ? 3
          : f.vz > 90
            ? 4
            : f.hang || f.vz >= 0
              ? 5
              : f.z > 88
                ? 6
                : f.z > 35
                  ? 8
                  : 10;
    return [fall, f.recoil < 0.06 ? 2 : i];
  }
  if (f.held || f.stun || !f.hp) {
    if (!f.g && f.held === 'rush') return ['crash', f.flash > 0.1 ? 2 : 16];
    if (f.held === 'void' || f.held === 'metric') return [fall, 1];
    if (f.held) return [fall, [0, 1, 2, 1][(game.f[1 - f.id].a?.n ?? 1) % 4]];
    return sample(fall, f.combo % 2 ? [1, 0, 2, 0, 15] : [2, 3, 0, 1, 15], 1 - f.stun / 0.55);
  }
  if (k === 'escape' && t >= a.at) {
    if (f.moving) return runningPose(run, f.walk);
    return sample(run, [11, 11, 15, 15], (t - a.at) / (a.len - a.at));
  }
  if (k === 'dodge' && a.y && !a.crossed) return sample(run, [8, 0, 2, 3, 5, 6, 7, 11]);
  if (k === 'dodge' || k === 'escape')
    return sample(run, [8, 9, 10, 10, 9, 11], k === 'escape' ? t / a.at : u);
  if (k === 'rush') {
    if (t < 0.2) return sample('power', [13, 14, 15], t / 0.2);
    const { interval, finalAt } = classic.rush;
    // Each hit owns a contact and a short recoil. Index from the hit counter
    // so an impact held by hit-stop cannot drift into the opposite punch.
    if (t < 2.42) {
      const phase = (t - 0.2) / interval - (a.n - 1);
      if (!a.n) return ['hooks', 1];
      return a.n % 2
        ? sample('hooks', [2, 2, 1, 3], phase)
        : sample('boxing', [4, 4, 6, 7], phase);
    }
    if (t < finalAt) return sample('boxing', [7, 1, 2, 2, 2, 1], (t - 2.42) / (finalAt - 2.42));
    return sample('hooks', [2, 2, 2, 2, 1, 3, 0], (t - finalAt) / (a.len - finalAt));
  }
  if (k === 'grab') return sample('power', [12, 13, 13, 13, 14, 12, 8]);
  if (k === 'dash')
    return sample(
      'power',
      [8, 9, 9, 10, 10, 11, 11, 7],
      a.hit ? 0.42 + 0.58 * progress(t, a.confirm, a.len - a.confirm) : u,
    );
  if (k === 'charge') return f.g ? sample('arcana', [8, 9, 10]) : sample('power', [0, 1, 2], t / 0.42);
  if (k === 'smash') return strike('power', a.power > 0.25 ? [2, 3, 4] : [1, 2, 3, 4], [5, 5, 6, 6, 7, 0]);
  if (k === 'shift')
    return f.g
      ? sample('arcana', [11, 10, 9, 8, 0], (t - classic.shiftFrame) / 0.92)
      : sample('run', [12, 13, 14, 13], t / classic.shiftFrame);
  if (k === 'drop') return strike('arcana', [12, 13, 14, 15], [14, 7, 6, 8, 0]);
  if (k === 'spin') return sample('arcana', [12, 13, 14, 13, 12, 11, 10, 12, 13, 14, 12]);
  if (k === 'meteor')
    return a.fly
      ? sample('aerial', [6, 7, 10, 10, 11, 11, 12, 7, 6, 7, 13, 14])
      : sample('arcana', [1, 9, 10, 11, 11, 5, 6, 7, 7, 6, 8, 0]);
  if (k === 'press') return strike('arcana', [1, 2, 4, 5], [6, 7, 7, 8, 0]);
  if (k === 'lift') return strike('arcana', [7, 8, 9], [10, 11, 4, 9, 8, 0]);
  if (k === 'atk' && t < a.approach) return sample(run, [0, 1, 2, 3], t / a.approach);
  if (k === 'atk' && !f.g) {
    switch (a.n) {
      case 1:
        return strike('hooks', [0, 1], [2, 2, 1, 3]);
      case 2:
        return strike('boxing', [1, 2, 3], [4, 5, 5, 6, 7, 8]);
      case 3:
        return strike('hooks', [4, 5], [7, 7, 6, 5, 3]);
      case 4:
        return strike('hooks', [8, 9, 9, 10], [11, 11, 11, 10, 8]);
      case 5:
        return strike('hooks', [8, 12, 12, 13], [14, 14, 14, 15, 15, 8]);
    }
  }
  if (k === 'atk' && a.n <= 2)
    return a.n === 1
      ? strike('arcana', [0, 1, 2], [3, 3, 2, 1])
      : strike('arcana', [1, 9, 10], [11, 4, 10, 9]);
  if (k === 'atk' && a.n === 3 && !f.air) return sample('aerial', [0, 1, 2], t / a.at);
  if (f.air) {
    if (k === 'atk' && a.n >= 4) {
      if (a.n === 6) return strike('aerial', [7, 10, 12], [11, 11, 13, 13, 14, 14, 15]);
      return strike('aerial', a.n === 4 ? [5, 6, 8] : [7, 12, 8], a.n === 4 ? [9, 9, 8, 7] : [10, 10, 12, 7]);
    }
    if (!a && f.air < 0.31) return sample('aerial', [12, 13, 14, 15], 1 - f.air / 0.31);
    if (f.ascent < 0.38) return sample('aerial', [2, 3, 4, 5, 6, 7], f.ascent / 0.38);
    return sample('aerial', [6, 7, 12, 7], (game.t * 1.35) % 1);
  }
  if (f.moving) return runningPose(run, f.walk);
  return f.g ? ['aerial', 0] : ['hooks', 0];
}
const scales = {
  aerial: 0.834,
  arcana: 0.834,
  tumble: 0.84,
  coatRun: 0.83,
};
const pivots = {
  aerial: [0.54, 0.61, 0.65, 0.42, 0.47, 0.44, 0.51, 0.51, 0.55, 0.41, 0.44, 0.51, 0.51, 0.53, 0.64, 0.52],
  arcana: [0.56, 0.55, 0.34, 0.33, 0.5, 0.35, 0.4, 0.44, 0.41, 0.44, 0.42, 0.42, 0.51, 0.51, 0.51, 0.47],
};
function drawF(f) {
  const [clip, i] = pose(f);
  const sprite = f.g ? null : titan.frame(clip, i);
  const sheet = sprite?.sheet ?? clip;
  const [sx, sy, w, h] = sprite?.rect ?? bounds[sheet][i];
  const s = sprite?.scale ?? scales[sheet];
  const a = f.a,
    k = a?.k,
    t = a?.t || 0,
    x = f.x,
    y = f.y - f.z,
    b = f.id ? red : blue;
  const pivot = sprite?.pivot ?? pivots[sheet]?.[i] ?? 0.5;
  const breath =
    !f.stun && !a && !f.moving && !f.air && !f.down && !f.rising ? 2 * Math.sin(game.t * 4 + f.id) : 0;
  const after =
    fx.find((e) => e.k === 'perfect' && e.id === f.id) ||
    fx.find((e) => (e.k === 'dodge' || e.k === 'escape') && e.id === f.id);
  const accent = after?.k === 'escape' ? '#ffbe39' : '#43e5ff';
  if (after) {
    const history = (after.frames ??= []);
    if ((a?.perfect || a?.k === after.k) && (!history.length || game.t - history.at(-1).t > 0.023)) {
      history.push({ t: game.t, x, y, pivot, sheet, sx, sy, w, h, s, d: f.d });
      if (history.length > 7) history.shift();
    }
    for (const ghost of history) {
      const life = 1 - (game.t - ghost.t) / 0.32;
      if (life <= 0 || life > 0.99) continue;
      const { x, y, d, sheet, sx, sy, w, h, s, pivot } = ghost;
      c.save();
      c.translate(x, y);
      c.scale(d, 1);
      c.globalAlpha = 0.55 * life;
      c.shadowColor = accent;
      c.shadowBlur = 12;
      c.drawImage(images[sheet], sx, sy, w, h, -w * s * pivot, -h * s, w * s, h * s);
      c.restore();
    }
  }
  ring(x, f.y, 65 - f.z * 0.075, 10, b, 1.5, '#080f2266');
  c.save();
  c.translate(x, y);
  c.scale(f.d, 1);
  if (f.rising || f.wake || f.escapeSafe || (k === 'dodge' && f.safe))
    c.globalAlpha = 0.42 + 0.09 * Math.sin(game.t * 17);
  const transfer =
    k === 'atk' && !f.air
      ? Math.sin((pi * t) / a.len) * 10
      : k === 'rush' && t > 3
        ? 18 * Math.sin(pi * progress(t, 3, 0.58))
        : 0;
  c.drawImage(
    images[sheet],
    sx - 1,
    sy - 1,
    w + 2,
    h + 2,
    -w * s * pivot + transfer,
    -h * s + breath,
    (w + 2) * s,
    (h + 2) * s,
  );
  if (after && after.t < 0.27) {
    c.shadowBlur = 24;
    c.shadowColor = accent;
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.83 * (1 - after.t / 0.27);
    c.drawImage(images[sheet], sx, sy, w, h, -w * s * pivot, -h * s, w * s, h * s);
  }
  c.restore();
  if (k === 'shift') apple(x + f.d * 66, y - 21 - out(progress(t, 0, 1.17)) * 142 + 12 * Math.sin(t * 5));
  if (!f.down && !f.rising) {
    const top = Math.max(103, y - h * s - 13);
    path(
      [
        [x - 10 * f.d, top - 8],
        [x + 11 * f.d, top],
        [x - 10 * f.d, top + 8],
        [x - 6 * f.d, top],
      ],
      b,
      ink,
      2,
    );
  }
}
function skillIcon(f, i) {
  const hurt = f.stun || f.held;
  if (!f.g) return ['laws', [0, 1, 2, change(f) ? 6 : 3, hurt ? 5 : 4][i]];
  return ['orbits', [f.air ? 4 : 0, f.air ? 5 : 1, f.air ? 6 : 2, 3, hurt ? 8 : 7][i]];
}
function icon(f, i, r) {
  const [sheet, j] = skillIcon(f, i),
    [sx, sy, w, h] = bounds[sheet][j];
  c.drawImage(images[sheet], sx, sy, w, h, -r, -r, 2 * r, 2 * r);
}
module.exports = { draw: drawF, icon };
