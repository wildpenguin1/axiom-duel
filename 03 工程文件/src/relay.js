// Relay draft and between-round presentation. Keep each side's selections independent.
function openRelay(previous) {
  clearInput();
  const first = [heroes[featured], ...heroes.filter((id) => id !== heroes[featured])].slice(0, 3);
  draft = {
    train: false,
    level: selectedLevel,
    teams: previous ? previous.teams.map((row) => row.slice()) : [first, first.slice().reverse()],
    locks: previous ? previous.locks.map((row) => row.slice()) : [Array(3).fill(false), Array(3).fill(false)],
  };
  scene = 'select';
}
function randomize(side) {
  for (const i of side === undefined ? [0, 1] : [side]) draft.locks[i].fill(false);
  tone(520);
}
function setSeat(side, n) {
  const row = draft.teams[side],
    locks = draft.locks[side];
  openPicker(
    (side ? '对手' : '玩家') + ' · 第 ' + (n + 1) + ' 位',
    locks[n] ? heroes.indexOf(row[n]) : -1,
    (idx) => {
      if (idx < 0) {
        locks[n] = false;
        return;
      }
      const other = row.indexOf(heroes[idx]);
      if (other !== -1) {
        row[other] = row[n];
        if (!locks[n]) locks[other] = false;
      }
      row[n] = heroes[idx];
      locks[n] = true;
    },
    true,
  );
}
function relayDraft() {
  sky();
  rect(0, 0, 1280, 720, grad(0, 720, '#06132acc', '#050f20fa'));
  btn('‹   返回', 104, 50, 146, 48, menuBack);
  txt('3v3   /   接 力 对 战', 640, 48, 34, paper, 'center', true);
  btn('全部随机', 1151, 50, 177, 48, () => randomize());
  txt('点头像选定角色，点「改为随机」隐藏该位置。进场揭晓随机结果，同队不重复。', 640, 99, 19, '#bfdbf3');
  for (let side = 0; side < 2; side++) {
    const base = side ? 665 : 40,
      color = side ? '#ff957e' : '#75d9ff';
    txt(side ? 'P2   /   人机' : 'P1   /   玩家', base + 4, 152, 25, color, 'left');
    btn('全队随机', base + 498, 151, 145, 42, () => randomize(side), false, 18);
    for (let j = 0; j < 3; j++) {
      const x = base + 194 * j,
        y = 191,
        w = 180,
        h = 262;
      const i = heroes.indexOf(draft.teams[side][j]),
        locked = draft.locks[side][j];
      const shape = [
        [x + 15, y],
        [x + w, y],
        [x + w, y + h - 15],
        [x + w - 15, y + h],
        [x, y + h],
        [x, y + 15],
      ];
      c.save();
      path(shape, locked ? views[i].tile[0] : ink);
      c.clip();
      if (locked) portrait(i, 0, x, y, w, h, plate(i).seatX ?? 0.5, 0.36, 1.16);
      else mystery(x, y, w, h);
      rect(x, y, w, h, grad(y + 112, y + h, '#06172b00', '#020c1c'));
      path(
        [
          [x, y],
          [x + 87, y],
          [x + 75, y + 32],
          [x, y + 32],
        ],
        color,
      );
      txt(['首发', '接力', '压阵'][j], x + 41, y + 17, 18, ink);
      fitName(locked ? heroNames[i] : '随机', x + w / 2, y + h - 30, w - 12, 29);
      c.restore();
      path(shape, null, locked ? gold : color, 1.6);
      hot.push({ x: x + w / 2, y: y + h / 2, w, h, fn: () => setSeat(side, j) });
      btn(
        locked ? '改为随机' : '选择角色',
        x + w / 2,
        488,
        w,
        46,
        () => {
          if (locked) draft.locks[side][j] = false;
          else setSeat(side, j);
        },
        locked,
        20,
      );
    }
  }
  txt('胜者留场，残血补至 10%　 ·　 败方下一人继承奥义点　 ·　 击败对方全队获胜', 640, 551, 20, paper);
  txt('人机难度', 47, 631, 22, paper, 'left');
  difficulties.forEach((d, i) =>
    btn(
      d.name,
      228 + i * 150,
      631,
      140,
      54,
      () => {
        draft.level = i;
      },
      draft.level === i,
      21,
    ),
  );
  btn('开始接力   ›', 1060, 628, 302, 76, acceptDraft, true, 29);
}
function relayHUD(r) {
  for (let side = 0; side < 2; side++) {
    // Under the four meter diamonds when the network or program slots occupy the original row.
    const lower = !!(game.f[side].brain || game.f[side].memory);
    const y = lower ? 132 : 104;
    for (let n = 0; n < 3; n++) {
      const offset = (lower ? 58 : 188) + n * 36;
      const x = side ? 1280 - offset : offset;
      const active = n === r.index[side],
        out = n < r.index[side];
      ring(x, y, 14, 14, active ? ink : '#acbed4', 1.5, active ? gold : ink);
      txt(out ? '×' : n + 1, x, y, 17, active ? ink : out ? '#ec847c' : paper);
    }
  }
}

// The finishing card pauses the fight. Resolve the last impulse only after it returns.
function captureImpact() {
  if (!game.end || game.impact || scene !== 'fight') return;
  game.impact = document.createElement('canvas');
  game.impact.width = canvas.width;
  game.impact.height = canvas.height;
  game.impact.getContext('2d').drawImage(canvas, 0, 0);
  game.next = game.relay?.settle(game) ?? null;
  if (lan.playing) lan.nextFighter();
  hot = [];
}
function showImpact() {
  c.drawImage(game.impact, 0, 0, 1280, 720);
}
function runFinish(dt) {
  const before = freeze;
  freeze += dt;
  winnerView().finishSound?.(before, freeze, game.end.art);
  const elapsed = freeze - (winnerView().skip || 0);
  if (elapsed < 3.3) return;
  if (game.rewatch) {
    game.rewatch = false;
    scene = 'end';
  } else scene = 'resolve';
  freeze = 0;
  viewTime = time;
}
function beginResolve() {
  clearInput();
  const winner = game.f[game.end.id],
    loser = game.f[1 - game.end.id];
  game.fall = { age: 0, ground: null, zoom, cam, panY };
  if (!winner || loser.hp) {
    game.fall.ground = 0;
    return;
  }
  for (const f of game.f) {
    f.moving = f.auto = f.phased = false;
    f.held = f.sling = f.locked = null;
    f.safe = f.wake = f.escapeSafe = f.rising = f.escapeLag = 0;
  }
  loser.a = null;
  loser.stun = 1;
  loser.juggled = true;
  loser.down = 0;
  if (loser.z <= 0) loser.vz = Math.max(loser.vz, 255);
  loser.vx = (loser.x >= winner.x ? 1 : -1) * clamp(Math.abs(loser.vx), 185, 470);
  tone(105, 0.32, 0.17);
}
function resolveTick(dt) {
  freeze += dt;
  if (freeze < 0.085) return;
  if (!game.fall) beginResolve();
  const state = game.fall;
  const winner = game.f[game.end.id],
    loser = game.f[1 - game.end.id];
  state.age += dt;
  // Slow both the suspended effects and the fighters. Never run damage or AI after KO.
  const step = dt * (state.ground === null ? 0.38 + 0.62 * progress(state.age, 1.25, 0.6) : 1);
  game.t += step;
  fx = fx.filter((e) => (e.t += step) < e.life);
  stepDebris(step);
  flash -= step;
  shake *= Math.exp(-step * 9);
  for (const f of game.f) {
    f.flash = Math.max(0, f.flash - step);
    f.recoil += step;
    if (f.traces) f.traces = f.traces.filter((v) => (v.left -= step) > 0);
  }
  if (winner) {
    if (winner.a && (winner.a.t += step) >= winner.a.len) winner.a = null;
    winner.z = Math.max(0, winner.z - 470 * step);
    if (!winner.z) winner.air = 0;
    if (winner.domain) {
      winner.domain.age += step;
      winner.domain.shown = Math.max(0, winner.domain.shown - step);
    }
  }
  if (state.ground === null) {
    loser.x = clamp(loser.x + loser.vx * step, field.left, field.right);
    loser.vx *= Math.exp(-step * 2.1);
    loser.vz -= 1480 * step;
    loser.z += loser.vz * step;
    if (loser.z <= 0) {
      loser.z = loser.vz = loser.vx = loser.stun = 0;
      loser.juggled = false;
      loser.down = 1.5;
      state.ground = 0;
      game.emit('land', loser, 1);
    }
    return;
  }
  state.ground += dt;
  if (loser?.down) loser.down = Math.max(0.1, loser.down - dt);
  if (winner && state.ground >= 0.38) {
    winner.a = null;
    winner.domain = null;
    if (winner.gates) winner.young = winner.elder = null;
    winner.stun = winner.down = winner.flash = winner.z = 0;
    winner.victory = state.ground - 0.38;
    winner.d = Math.sign(loser.x - winner.x) || winner.d;
  }
  if (state.ground >= 2.2) {
    if (game.next) {
      const r = game.relay;
      if (lan.playing && !lan.canAdvance()) return;
      r.advance(game.next);
      start(false, true, r);
    } else scene = 'end';
  }
}
function finishCamera() {
  const s = game.fall,
    w = game.f[game.end.id],
    l = game.f[1 - game.end.id];
  if (!w) return;
  const blend = out(progress(s.age, 0, 0.68));
  const pan = progress(s.ground || 0, 0.04, 0.78);
  const focus = pan * pan * (3 - 2 * pan);
  const center = l.x + clamp((w.x - l.x) * 0.5, -160, 160);
  const target = center + (w.x - center) * focus;
  zoom = s.zoom + (Math.max(s.zoom * 1.16, 1.46) - s.zoom) * blend;
  const edge = 640 / zoom - 148;
  cam = clamp(s.cam + (target - s.cam) * blend, edge, field.width - edge);
  const y = (l.y - l.z - 90) * (1 - focus) + (w.y - 105) * focus;
  panY = s.panY + (clamp((445 - y) * zoom - 25, -140, 200) - s.panY) * blend;
}
function victoryBand() {
  const s = game.fall;
  if (!s || s.ground === null) return;
  const t = s.ground - 0.72;
  if (t <= 0) return;
  const u = out(progress(t, 0, 0.23));
  c.save();
  c.globalAlpha = u;
  rect(0, 0, 1280, 180, grad(0, 180, '#030d20dc', '#030d2000'));
  rect(0, 530, 1280, 190, grad(530, 720, '#030d2000', '#030d20cc'));
  c.translate(640, 82 - 24 * (1 - u));
  c.rotate(-0.038);
  c.scale(1.03 - 0.14 * u, 1.03 - 0.14 * u);
  brushBand(-285, -45, 559, 100, '#b77724', 0.025);
  brushBand(-295, -50, 595, 100, '#06152df5');
  txt(game.end.id < 0 ? '平  局' : '胜 负 已 分', 0, -3, 65, gold, 'center', true, 900);
  c.restore();
}
function roundFade() {
  if (scene === 'resolve' && game.next && game.fall?.ground > 1.95)
    rect(0, 0, 1280, 720, 'rgba(5,12,27,' + progress(game.fall.ground, 1.95, 0.25) + ')');
  if (scene === 'fight' && game.relay?.round > 1 && intro > 0.8)
    rect(0, 0, 1280, 720, 'rgba(5,12,27,' + progress(intro, 0.8, 0.2) + ')');
}
