'use strict';
const canvas = document.querySelector('canvas'),
  c = canvas.getContext('2d'),
  pi = Math.PI,
  tau = pi * 2;
const ink = '#101c34',
  gold = '#fbd484',
  paper = '#fff3d1',
  white = '#fff',
  blue = '#42cfff',
  red = '#ff674e';
const images = {},
  pointers = new Map(),
  keys = new Set(),
  joy = { x: 144, y: 559 };
let scene = 'menu',
  game,
  flash = 0,
  shake = 0,
  cam = 640,
  zoom = 1,
  fx = [],
  hot = [],
  sound = true,
  audio,
  time = 0,
  last = 0,
  freeze = 0,
  intro = 0;
const controls = [
  ['atk', 1162, 602, 77, 'J'],
  ['one', 990, 609, 57, 'K'],
  ['two', 1042, 473, 56, 'L'],
  ['ult', 1183, 419, 62, 'U'],
  ['dodge', 864, 610, 51, 'I'],
];
const pressAt = new Map();
const activeActions = new Set();
let pendingTrait = null;
function sowChord() {
  if (!pendingTrait) return;
  pendingTrait = null;
  const f = game.f[localSide()];
  if (lan.playing) lan.button(f.character.chord, true);
  else game.input(f, f.character.chord);
  pressAt.set('one', time);
  pressAt.set('two', time);
}
function crossButton(v, pos) {
  if (!pendingTrait || pendingTrait !== v.key) return;
  const [, x, y, r] = controls[v.key === 'one' ? 2 : 1];
  if (Math.hypot(pos.x - x, pos.y - y) <= r + 9) sowChord();
}
const bind = { j: 'atk', k: 'one', l: 'two', u: 'ult', i: 'dodge' };
const views = characters.map((role) => role.view());
const roleViews = new Map(characters.map((role, i) => [role.id, views[i]]));
const viewFor = (f) => roleViews.get(f.character.id);
// One shared mix bus. Control stacked transients during hit stop.
let bus;
function mixer() {
  if (bus) return bus;
  bus = audio.createGain();
  bus.gain.value = 0.88;
  const low = audio.createBiquadFilter(),
    lim = audio.createDynamicsCompressor();
  low.type = 'lowpass';
  low.frequency.value = 6600;
  lim.threshold.value = -15;
  lim.knee.value = 9;
  lim.ratio.value = 5;
  lim.attack.value = 0.002;
  lim.release.value = 0.105;
  bus.connect(low);
  low.connect(lim);
  lim.connect(audio.destination);
  // Short, progressively darker early reflections, parallel to dry impacts.
  for (const [ms, gain, cut] of [
    [19, 0.29, 3100],
    [37, 0.22, 1900],
    [71, 0.16, 1350],
    [113, 0.12, 890],
  ]) {
    const d = audio.createDelay(),
      wet = audio.createGain(),
      eq = audio.createBiquadFilter();
    d.delayTime.value = ms / 1000;
    wet.gain.value = gain;
    eq.type = 'lowpass';
    eq.frequency.value = cut;
    bus.connect(d);
    d.connect(eq);
    eq.connect(wet);
    wet.connect(lim);
  }
  return bus;
}
function tone(hz = 160, dur = 0.16, loud = 0.08) {
  if (!sound || !audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  const high = hz > 300;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(hz * (0.958 + Math.random() * 0.08), t);
  osc.frequency.exponentialRampToValueAtTime(hz * (high ? 0.99 : 0.42), t + dur * (high ? 0.95 : 0.32));
  gain.gain.setValueAtTime(0.00001, t);
  gain.gain.exponentialRampToValueAtTime(loud * (high ? 0.36 : 1), t + (high ? 0.039 : 0.003));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(mixer());
  osc.start(t);
  osc.stop(t + dur);
}
function unlock() {
  try {
    if (!audio) audio = new AudioContext();
    if (audio.state === 'suspended' || audio.state === 'interrupted') audio.resume().catch(() => {});
    music.update();
  } catch {}
}
document.addEventListener('visibilitychange', () => {
  music.background(document.hidden);
  if (!document.hidden && audio) unlock();
});
function musicButton(x, y) {
  if (!music.available) return;
  const blocked = !audio || audio.state !== 'running';
  btn(
    !music.enabled ? '音乐关闭' : blocked ? '点按播放音乐' : '音乐开启',
    x,
    y,
    166,
    46,
    () => {
      if (!blocked || !music.enabled) music.toggle();
    },
    false,
    18,
  );
}
// Separate a committed evade from a button press, even with combat music enabled.
function evasionSound(escape) {
  if (!sound || !audio) return;
  const now = audio.currentTime;
  for (const [delay, from, to, length, level] of escape
    ? [
        [0, 360, 71, 0.24, 0.21],
        [0.085, 540, 1080, 0.13, 0.065],
        [0.145, 1080, 760, 0.24, 0.05],
      ]
    : [
        [0, 210, 880, 0.115, 0.095],
        [0.075, 910, 320, 0.15, 0.053],
      ]) {
    const t = now + delay,
      voice = audio.createOscillator(),
      gain = audio.createGain();
    voice.type = 'sine';
    voice.frequency.setValueAtTime(from, t);
    voice.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(level, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    voice.connect(gain);
    gain.connect(mixer());
    voice.start(t);
    voice.stop(t + length);
  }
  noiseBurst(escape ? 0.39 : 0.23, escape ? 1540 : 3240, escape ? 0.49 : 0.33, escape ? 0.015 : 0.047);
}
function event(k, f, v) {
  for (const view of views) view.event?.(k, f, v);
  combatFeedback(k, f, v);
  if (
    k === 'impact' ||
    views.some((view) => view.accent?.(k)) ||
    k === 'perfect' ||
    k === 'counter' ||
    (k === 'hit' && v > 370)
  )
    music.accent();
  if (k === 'fracture') return;
  if (k === 'hit' || k === 'impact') {
    shake = Math.max(shake, k === 'impact' ? 13 : v > 370 ? 8 : 3);
    if (v > 900) flash = 0.035;
  }
  if (k === 'hit' || k === 'damageTick')
    tone(94 + (f.combo % 4) * 11 + Math.random() * 26, v >= 380 ? 0.36 : 0.115, v >= 380 ? 0.29 : 0.12);
  for (const view of views) view.sound?.(k);
  if (k === 'dodge' || k === 'escape') evasionSound(k === 'escape');
  const target = game.f[1 - f.id],
    src = k === 'hit' || k === 'damageTick' ? target : f;
  if (k === 'counter') {
    noiseBurst(0.16, 1860, 0.25);
    tone(245, 0.18, 0.26);
    tone(607, 0.17, 0.23);
  }
  if (k === 'perfect') {
    noiseBurst(0.45, 2920, 0.16);
    tone(618, 0.38, 0.23);
    tone(930, 0.5, 0.17);
  }
  const life = {
    dodge: 0.76,
    blink: 0.34,
    counter: 0.8,
    perfect: 0.94,
    hit: 0.46,
    damageTick: 0.32,
    swing: 0.24,
    wave: 0.88,
    impact: 0.7,
    pressWave: 0.8,
    miss: 0.65,
    escape: 0.88,
    takeoff: 0.65,
    slam: 0.48,
    land: 0.41,
    wall: 0.43,
    skid: 0.2,
  }[k];
  if (life)
    fx.push({
      k: k === 'damageTick' ? 'hit' : k,
      periodic: k === 'damageTick',
      x: f.x,
      y: f.y,
      z: f.z,
      d: src.d,
      v,
      t: 0,
      id: f.id,
      ...(k === 'escape' || k === 'dodge' || k === 'perfect' ? { ox: f.a.ox, oy: f.a.oy } : {}),
      serial: f.combo,
      g: src.g,
      skill: src.a?.k,
      life,
    });
}
function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function path(points, fill, stroke, width = 1) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (fill) {
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function ring(x, y, r, h, color, width = 2, fill = null, angle = 0, end = tau) {
  c.beginPath();
  c.ellipse(x, y, r, h, angle, 0, end);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
}
function txt(s, x, y, size = 20, color = white, align = 'center', serif = false, weight = 700) {
  c.fillStyle = color;
  c.textBaseline = 'middle';
  c.textAlign = align;
  c.font =
    weight +
    ' ' +
    size +
    'px ' +
    (serif ? 'Georgia,STKaiti,KaiTi,SimSun,serif' : 'Arial,"Microsoft YaHei",sans-serif');
  c.fillText(s, x, y);
}
function grad(y, end, a, b) {
  let g = c.createLinearGradient(0, y, 0, end);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  return g;
}
function btn(s, x, y, w, h, fn, primary = false, size = 21) {
  let a = x - w / 2,
    b = y - h / 2;
  path(
    [
      [a + 12, b],
      [a + w, b],
      [a + w - 12, b + h],
      [a, b + h],
    ],
    primary ? gold : '#0a1730ed',
    gold,
    1.6,
  );
  txt(s, x, y + 1, size, primary ? ink : paper);
  hot.push({ x, y, w, h, fn });
}
const armorColors = { [Armor.HARD]: '#81e4ff', [Armor.SUPER]: '#ff9a79', [Armor.DIAMOND]: '#ffda74' };
function armorBadge(f) {
  const type = armorOf(f);
  if (!type) return;
  const color = armorColors[type],
    w = type.length === 3 ? 44 : 35;
  c.save();
  c.translate(f.id ? 969 : 311, 36);
  if (f.armorFlash > 0) {
    c.shadowColor = color;
    c.shadowBlur = (16 * f.armorFlash) / 0.17;
  }
  path(
    [
      [-w + 6, -13],
      [w, -13],
      [w - 6, 13],
      [-w, 13],
    ],
    f.armorFlash > 0.09 ? white : color,
  );
  txt(type, 0, 1, 20, ink);
  c.restore();
}
function hud(f) {
  const b = f.id ? red : blue;
  c.save();
  c.translate(f.id ? 1280 : 0, 0);
  if (f.id) c.scale(-1, 1);
  path(
    [
      [19, 18],
      [553, 18],
      [524, 88],
      [20, 88],
    ],
    '#0a182ee8',
    gold,
    1.4,
  );
  rect(37, 54, 481, 18, '#4b4651');
  rect(37, 54, (481 * f.hp) / maxHp, 18, b);
  rect(37, 54, (481 * f.hp) / maxHp, 4, '#ffffff66');
  if (!viewFor(f).meter)
    for (let i = 0; i < 4; i++) {
      let x = 43 + 34 * i;
      path(
        [
          [x, 82],
          [x + 12, 94],
          [x, 106],
          [x - 12, 94],
        ],
        i < f.mp ? gold : ink,
        paper,
        1.5,
      );
    }
  c.restore();
  viewFor(f).meter?.(f);
  viewFor(f).resource?.(f);
  let x = f.id ? 1238 : 42,
    align = f.id ? 'right' : 'left',
    compact = !!armorOf(f);
  txt(
    (lan.playing && f.id === localSide() ? '我' : f.id ? 'P2' : 'P1') +
      (compact ? '  ' : '    ') +
      f.character.name +
      (compact ? ' / ' : '   /   ') +
      form(f),
    x,
    37,
    21,
    white,
    align,
  );
  txt(f.hp + '   /   ' + maxHp, f.id ? 773 : 507, 37, 18, paper, f.id ? 'left' : 'right');
  armorBadge(f);
  const name =
    f.escapeLag > 0
      ? '替身后摇 ' + (Math.ceil(f.escapeLag * 10) / 10).toFixed(1)
      : f.a?.k === 'escape' && f.a.t >= f.a.at
        ? '替身收招'
        : f.rising
          ? '起身'
          : f.wake
            ? '无敌 ' + f.wake.toFixed(1)
            : f.down
              ? '倒地'
              : label(f, f.a?.k);
  if (name) {
    const w = name.length * 20 + 28,
      center = f.id ? 867 : 413;
    rect(center - w / 2, 94, w, 32, ink);
    txt(name, center, 110, 18, gold);
  }
  if (f.grace && f.combo > 1) {
    const source = game.f[1 - f.id];
    const color = viewFor(source).comboColor?.(source) ?? ink;
    c.save();
    if (color !== ink) {
      c.shadowBlur = 8;
      c.shadowColor = '#001133';
    }
    txt(f.combo + ' HIT', f.id ? 138 : 1142, 198, 43, color, 'center', true, 900);
    txt('连伤  ' + f.damage, f.id ? 138 : 1142, 235, 19, color);
    c.restore();
  }
}
function controller() {
  let f = game.f[localSide()];
  ring(joy.x, joy.y, 94, 94, '#fff8db', 2, '#08173368');
  ring(joy.x, joy.y, 77, 77, '#fff9', 1);
  ring(joy.x + f.dx * 55, joy.y + f.dy * 55, 39, 39, gold, 3, '#122442cc');
  const view = viewFor(f),
    names = [...view.names(f), f.stun || f.held ? '替身' : '闪避'];
  controls.forEach(([key, x, y, r, k], i) => {
    const cd =
        view.skillCD?.(f, i) ??
        (f.domain && (i === 1 || i === 2)
          ? f.domain.used[i - 1]
            ? f.domain.left
            : f.space
              ? 0
              : f.cd[i - 1]
          : (i === 1 && f.character.oneReady?.(f)) || (i === 2 && f.character.twoReady?.(f))
            ? 0
            : f.cd[[3, 0, 1, 3, 2][i]] || 0),
      ult = i === 3 && !f.coding,
      ready = ult && canUltimate(f);
    const age = time - (pressAt.get(key) ?? -1),
      pulse = clamp(1 - age / 0.24, 0, 1);
    const held = keys.has(k.toLowerCase()) || heldByPointer(key);
    const press = Math.max(held ? 0.65 : 0, pulse * pulse);
    c.save();
    c.translate(x, y);
    c.scale(1 - 0.13 * press, 1 - 0.13 * press);
    if (f.selecting && (i === 0 || i === 3)) c.globalAlpha = 0.38;
    skillButton(f, i, 0, 0, r, window.desktopPad?.active?.labels[i] ?? k, names[i], cd, ready);
    if (i === 0) view.attackBadge?.(f, r);
    if (i === 1 || i === 2) view.badge?.(f, r, i);
    if (i === 3) view.ultimateBadge?.(f,r);
    if (i === 4) evasionButton(r);
    if (press) ring(0, 0, r - 2, r - 2, white, 4, 'rgba(255,224,150,' + 0.29 * press + ')');
    c.restore();
    if (pulse) {
      c.save();
      c.globalAlpha = pulse;
      const radius = r + 3 + 25 * (1 - pulse);
      ring(x, y, radius, radius, white, 2 + 3 * pulse);
      for (let j = 0; j < 4; j++)
        ring(x, y, radius + 5, radius + 5, gold, 4, null, (j * pi) / 2 + age * 3, 0.72);
      c.restore();
    }
  });
}
function skillButton(f, i, x, y, r, key, label, cd, ready) {
  const edge = ready ? '#ffdf75' : '#f3d6a0',
    a = i === 3 && !f.coding;
  c.save();
  c.translate(x, y);
  if (ready) {
    c.shadowBlur = 15 + 7 * Math.sin(time * 7);
    c.shadowColor = '#ff9300';
  }
  ring(0, 0, r, r, edge, 2, '#0a1431');
  c.shadowBlur = 0;
  c.save();
  ring(0, 0, r - 2, r - 2);
  c.clip();
  viewFor(f).icon(f, i, r);
  if (cd || (a && !ready)) rect(-r, -r, r * 2, r * 2, cd ? '#061332c9' : '#0a112559');
  rect(-r, r * 0.38, 2 * r, r * 0.62, grad(r * 0.38, r * 0.94, '#06132700', '#010820'));
  c.restore();
  if (cd) {
    ring(
      0,
      0,
      r - 3,
      r - 3,
      '#78ddff',
      5,
      null,
      -pi / 2,
      Math.min(1, cd / (viewFor(f).duration?.(f, i) || [1, ...f.character.cooldowns(f), 1, dodgeCD][i])) *
        tau,
    );
    txt(viewFor(f).cooldownText?.(cd, i) ?? cd.toFixed(1), 0, -3, 28);
  }
  if (ready) ring(0, 0, r + 5, r + 5, '#fff4a4', 3, null, time * 4, pi * 1.25);
  c.shadowColor = 'black';
  c.shadowBlur = 4;
  txt(label, 0, r * 0.69, i === 0 ? 22 : 18, white, 'center', true);
  const badge = a ? (viewFor(f).costLabel ? 64 : 46) : 26;
  rect(-r * 0.74 - badge / 2, -r * 0.74 - 11, badge, 22, '#081730ed');
  if (!window.desktopPad?.badge(i, -r * 0.74, -r * 0.74)) {
    txt(
      key + (a ? ' · ' + (viewFor(f).costLabel?.(f) ?? f.character.cost(f)) : ''),
      -r * 0.74,
      -r * 0.74,
      15,
      edge,
    );
  }
  c.restore();
}
// Local camera. Exponential damping makes a direction tap harmless even at 30 Hz.
let look = 1,
  panY = -20,
  viewTime = 0,
  viewHeading = 1,
  turnTime = 0;
function followPlayer(p, b, close, wide, ascending, focusX, topY) {
  const dt = clamp(time - viewTime, 0, 0.06);
  viewTime = time;
  const ease = (a, b, k) => a + (b - a) * (1 - Math.exp(-dt * k));
  if (p.d !== viewHeading) {
    viewHeading = p.d;
    turnTime = 0;
  }
  turnTime += dt;
  if (turnTime > 0.085) look = ease(look, viewHeading, 5.7);
  const special = close && !game.f.some((f) => f.a?.final);
  // Establish both starting positions before easing into local directional framing.
  const opening = game.establish ? 1 - progress(game.t, 0.12, 0.85) : 0;
  const normal = 1.275 - 0.245 * opening - 0.105 * progress(p.z, 92, 102);
  // Leave space below the flying player for the far edge of the deeper arena.
  const framed = p.air ? Math.max(0.955, 585 / (field.bottom - p.y + p.z + 249)) : normal;
  const target = ascending ? 1.06 : wide ? 1.04 : special ? 1.38 : Math.min(normal, framed);
  zoom = ease(zoom, target, 4.2);
  const edge = 640 / zoom - 151;
  const focus =
    focusX ??
    (special ? (p.x + b.x) / 2 : (p.x + look * 174) * (1 - opening) + field.width * 0.5 * opening);
  const goal = clamp(focus, edge, field.width - edge);
  const error = goal - cam;
  const shift = Math.sign(error) * Math.max(0, abs(error) - 9);
  cam += clamp(ease(0, shift, 7.3), -880 * dt, 880 * dt);
  // Keep the controlled fighter inside the frame after a fast throw or cross-up.
  cam = clamp(cam, p.x - 496 / zoom, p.x + 496 / zoom);
  cam = clamp(cam, edge, field.width - edge);
  const top =
    445 + (Math.min(p.y - p.z - 249, topY, ascending ? ascending.y - 391 : Infinity) - 445) * zoom;
  const rise = clamp(119 - top, -22, 176);
  panY = ease(panY, rise, 9);
}
function offscreen(b) {
  const x = 640 + (b.x - cam) * zoom;
  if (x >= -12 && x <= 1292) return;
  const dir = x < 0 ? -1 : 1;
  c.save();
  c.translate(dir > 0 ? 1261 : 19, 312);
  c.scale(dir, 1);
  path(
    [
      [-19, -20],
      [4, 0],
      [-19, 20],
      [-12, 0],
    ],
    red,
    ink,
    3,
  );
  c.restore();
}
function arena() {
  const p = game.f[localSide()],
    b = game.f[1 - localSide()];
  const framing = game.f.map((f) => viewFor(f).camera?.(f, p));
  if (game.fall) finishCamera();
  else
    followPlayer(
      viewFor(p).cameraSubject?.(p) ?? (p.domain?.space ? p.domain.avatar : p),
      b,
      framing.some((a) => a?.close),
      framing.some((a) => a?.wide),
      game.f.find((f, i) => framing[i]?.ascending),
      framing.find((a) => a?.focusX != null)?.focusX,
      Math.min(framing[0]?.topY ?? Infinity, framing[1]?.topY ?? Infinity),
    );
  const cut = game.f.find((f) => f.character.isExclusive?.(f));
  if (cut && viewFor(cut).opaqueCutscene) {
    viewFor(cut).cutscene(cut.a.t);
    btn('Ⅱ', 640, 55, 70, 37, pause, false, 17);
    return;
  }
  c.save();
  c.translate(
    640 + (Math.random() - 0.5) * shake * 0.68,
    445 + panY + (Math.random() - 0.5) * shake * 0.52,
  );
  c.scale(zoom, zoom);
  c.translate(-cam, -445);
  rect(-360, -360, field.width + 720, 1280, '#a7dfff');
  const width = field.width + 410;
  if (!views.some((view) => view.scenery?.(width)))
    c.drawImage(images.arena, -205, 405 - width * 0.337, width, (width * 9) / 16);
  for (const view of views) view.background?.();
  sceneFX(false);
  for (const view of views) view.ground?.();
  drawDebris(false);
  for (const f of game.f) viewFor(f).behind?.(f);
  // Sort upright objects by ground contact, never by sprite height or airborne offset.
  // Stable ties put the fighter in front when emerging at the gate's exact Y.
  const layers = [];
  const add = (y, draw, fighter = null) => layers.push({ y, draw, fighter });
  for (const f of game.f) viewFor(f).props?.(f, add);
  for (const f of game.f) {
    const view = viewFor(f);
    add(f.y + (view.frontOnTie?.(f) ? .01 : 0), () => view.draw(f), f);
    view.companions?.(f, (y, draw) => add(y, draw, f));
  }
  for (const { draw, fighter: f } of layers.sort((a, b) => a.y - b.y)) {
    const frozen = f && game.frozenBy && viewFor(game.frozenBy).frozenTint?.(f);
    if (frozen) {
      c.save();
      c.filter = 'grayscale(' + frozen + ')';
    }
    draw();
    if (frozen) c.restore();
  }
  drawDebris(true);
  sceneFX(true);
  for (const view of views) view.foreground?.();
  c.restore();
  if (cut) {
    viewFor(cut).cutscene(cut.a.t);
    btn('Ⅱ', 640, 55, 70, 37, pause, false, 17);
    return;
  }
  if (flash > 0) rect(0, 0, 1280, 720, '#ffffffe0');
  if (game.fall) {
    victoryBand();
    return;
  }
  skillNotices();
  offscreen(b);
  hud(p);
  hud(b);
  path(
    [
      [559, 8],
      [721, 8],
      [697, 84],
      [583, 84],
    ],
    ink,
    gold,
    2,
  );
  if (game.relay) {
    txt('第 ' + game.relay.round + ' 轮', 640, 43, 29, paper, 'center', true);
    relayHUD(game.relay);
  } else txt(game.train ? '∞' : Math.ceil(game.time), 640, 43, 49, paper, 'center', true);
  btn('Ⅱ', 640, 109, 70, 37, pause, false, 17);
  if (game.train) {
    btn('训练设置', 258, 119, 135, 39, pause, false, 17);
    btn('重置', 1022, 119, 103, 39, () => start(true, true), false, 17);
    if (!intro) txt(game.bot ? '人机' : '木桩', 640, 145, 16, ink);
  }
  for (const view of views) view.status?.();
  controller();
  if (!intro && p.selecting) {
    rect(413, 153, 454, 44, '#081628e6');
    txt('一技能 · 动物     二技能 · 植物', 640, 175, 21, gold, 'center', true);
  }
  viewFor(b).drill?.(p, b);
  if (intro > 0) openingCue(3.5 - intro);
}
function pause() {
  if (game.end) return;
  if (lan.playing) return lan.pause();
  scene = scene === 'pause' ? 'fight' : 'pause';
  clearInput();
}
function panel() {
  rect(0, 0, 1280, 720, '#061027bc');
  const train = game.train;
  rect(208, 73, 864, 576, '#0a1930f7');
  c.strokeStyle = gold;
  c.lineWidth = 1;
  c.strokeRect(217, 82, 846, 558);
  musicButton(949, 135);
  btn(
    '重新选人',
    335,
    135,
    163,
    46,
    () => (game.relay ? openRelay(game.relay) : openDraft(train)),
    false,
    19,
  );
  txt(train ? '训练设置' : '对战暂停  ·  ' + game.level.name, 640, 136, 34, paper, 'center', true);
  if (train) {
    const p = game.f[0],
      o = game.f[1];
    const options = [
      ['自身血量 45%', () => (p.hp = maxHp * 0.45)],
      viewFor(p).refill?.(p) ?? ['补满奥义点', () => (p.mp = 4)],
      ['对手血量 10%', () => (o.hp = maxHp * 0.1)],
      ...viewFor(p).training,
      [
        game.bot ? '人机 · ' + game.level.name : '对手 · 木桩',
        () => {
          game.bot = !game.bot;
          o.practiceArmor = Armor.NONE;
          o.mind = null;
          o.oneHeld = o.longCast = false;
          o.restUntil = 0;
          o.dx = o.dy = o.hold = o.think = 0;
        },
      ],
      [game.free ? '技能 · 无冷却' : '技能 · 正常冷却', () => (game.free = !game.free)],
      viewFor(o).avoid,
    ];
    options.forEach(([s, fn], i) =>
      btn(s, 403 + (i % 3) * 237, 218 + Math.floor(i / 3) * 72, 225, 57, fn, false, 20),
    );
    if (!game.bot) {
      const modes = Object.values(Armor);
      btn(
        '木桩抗打断 · ' + (o.practiceArmor || '无'),
        425,
        431,
        266,
        48,
        () => {
          o.practiceArmor = modes[(modes.indexOf(o.practiceArmor) + 1) % modes.length];
          o.armorFlash = 0;
        },
        false,
        20,
      );
      const help = [
        '点按切换硬体、霸体、金刚体',
        '普攻无法打断，技能和抓取可打断',
        '只有抓取可以打断',
        '任何攻击都无法打断，仍会扣血',
      ];
      txt(help[modes.indexOf(o.practiceArmor)], 800, 431, 21, armorColors[o.practiceArmor] || paper);
    }
  } else {
    const pad = window.desktopPad?.active;
    const [atk, one, two, ult, dodge] = pad?.labels ?? ['J', 'K', 'L', 'U', 'I'];
    const guide = [
      [
        '移动与朝向',
        pad
          ? pad.title + '  左摇杆或十字键移动，' + pad.start + ' 暂停。'
          : '左侧摇杆或 WASD 移动，左右决定朝向。',
      ],
      ['攻击与技能', `按住普攻（${atk}）连击，${one} / ${two} 释放技能，${ult} 使用奥义。`],
      [
        '闪避',
        pad ? '方向 + ' + dodge + ' 闪避，受击时按同一键替身。' : '方向 + I 闪避，也可上下滑动闪避键。',
      ],
      ...(viewFor(game.f[localSide()]).pauseGuide ?? [
        ['替身', '受击按 I 耗 1 豆，共用 10 秒冷却。落地后 0.2 秒无敌，只能移动。'],
        ['破招', '在对手技能前摇时用普攻命中，回 1 豆并刷新技能冷却。'],
        ['完美闪避', '命中前一瞬闪避，回 1 豆，技能剩余冷却减半，闪避立即可用。'],
      ]),
    ];
    guide.forEach(([title, body], i) => {
      const y = 201 + 45 * i;
      if (!(i % 2)) rect(250, y - 21, 780, 42, '#21365291');
      txt(title, 268, y, 21, gold, 'left');
      txt(pad ? body.replace(/\bI\b/g, dodge) : body, 404, y, 19, paper, 'left', false, 500);
    });
  }
  if (train && game.bot) txt('前摇时普攻可破招　·　被击中前一瞬闪避可触发完美闪避', 640, 431, 19, paper);
  if (train) viewFor(game.f[1]).extras?.();
  btn(
    sound ? '音效开启' : '音效关闭',
    train ? 700 : 640,
    490,
    182,
    42,
    () => {
      sound = !sound;
      if (bus) bus.gain.value = sound ? 0.88 : 0;
    },
    false,
    18,
  );
  btn('返回首页', 400, 573, 207, 56, () => (scene = 'menu'));
  btn('重新开始', 640, 573, 207, 56, restartMatch);
  btn('继续游戏', 880, 573, 207, 56, pause, true);
}
function result() {
  if (scene === 'finishing') {
    winnerView().finish(game.end.art, freeze, game.end.id);
    hot = [];
    const fade = progress(freeze - (winnerView().skip || 0), 3, 0.3);
    if (fade) {
      c.save();
      c.globalAlpha = fade;
      showImpact();
      c.restore();
    }
    return;
  }
  if (scene === 'resolve' && !game.fall) {
    showImpact();
    return;
  }
  arena();
  hot = [];
  if (scene !== 'end') return;
  const { id, art } = game.end;
  rect(0, 530, 1280, 190, grad(530, 702, '#02081700', '#050d22ef'));
  txt(
    id < 0 ? '平局' : (id ? 'P2' : 'P1') + (game.relay ? '   全队获胜' : '   胜利'),
    218,
    639,
    35,
    paper,
    'center',
    true,
  );
  if (lan.playing) {
    btn('返回联机大厅', 939, 639, 295, 62, () => lan.leave(), true);
    return;
  }
  if (art >= 0) btn('重看奥义', 617, 639, 202, 58, replayFinish);
  btn('再来一局', 844, 639, 202, 58, () => start(game.train), true);
  btn('返回首页', 1071, 639, 202, 58, () => (scene = 'menu'));
}
function clearInput() {
  pressAt.clear();
  activeActions.clear();
  pendingTrait = null;
  keys.clear();
  pointers.clear();
  if (lan.playing) {
    lan.release();
    return;
  }
  if (game) {
    let p = game.f[0];
    p.character.holdUlt?.(p,false);
    p.auto = p.oneHeld = p.oneLong = p.twoLong = false;
    p.hold = p.dx = p.dy = p.queue = 0;
  }
}
function restartMatch() {
  if (!game.relay && draft?.pair) choices.splice(0, 2, ...rollPair(draft.pair));
  start(game.train, game.train);
}
function start(train, reset = false, relay = null) {
  if (!relay && !train && (scene === 'pause' || scene === 'end') && game?.relay)
    relay = rollRelay(game.relay);
  else if (!relay && !reset && scene === 'end' && draft?.pair)
    choices.splice(0, 2, ...rollPair(draft.pair));
  intro = train && reset ? 0 : relay?.round > 1 ? 1 : 3.5;
  debris.length = 0;
  if (bus) bus.gain.value = sound ? 0.88 : 0;
  game = new Battle(train, event, relay?.lineup() ?? choices, selectedLevel);
  game.refillOpponent = train;
  relay?.enter(game);
  scene = 'fight';
  if (lan.playing) lan.beginRound();
  else if (!relay || relay.round === 1) game.lab?.seed(Math.floor(Math.random() * 4294967296));
  game.prepareChoices(lan.playing);
  fx = [];
  if (!reset) music.round();
  game.establish = !!intro;
  cam = intro ? field.width / 2 : game.f[0].x + 174;
  zoom = intro ? 1.03 : 1.275;
  look = viewHeading = 1;
  viewTime = time;
  panY = -20;
  turnTime = 0;
  shake = flash = freeze = 0;
  clearInput();
  tone(580);
}
function move() {
  let f = lan.playing ? lan.pad : game.f[0],
    x = +keys.has('d') - keys.has('a'),
    y = +keys.has('s') - keys.has('w');
  for (let v of pointers.values())
    if (v.key === 'joy') {
      x = (v.x - joy.x) / 62;
      y = (v.y - joy.y) / 62;
      break; // Keep the first thumb in control until it lifts.
    }
  let len = Math.max(1, Math.hypot(x, y));
  f.dx = x / len;
  f.dy = y / len;
}
// One logical button can have multiple physical owners. Only send the first
// press and the last release, including when a LAN frame has several edges.
function syncAction(key) {
  if (scene !== 'fight' || game.end || intro) return;
  const on =
    heldByPointer(key) || controls.some(([name, , , , k]) => name === key && keys.has(k.toLowerCase()));
  if (activeActions.has(key) === on) return;
  if (on) {
    activeActions.add(key);
    pressAt.set(key, time);
  } else activeActions.delete(key);
  const local = game.f[localSide()];
  if (local.selecting && key !== 'dodge') {
    if (on && (key === 'one' || key === 'two')) {
      if (lan.playing) lan.button(key, true);
      else game.input(local, key);
    }
    return;
  }
  // Only a single released button selects a trait. Overlap or slide commits once.
  if (local.character.chord && (key === 'one' || key === 'two')) {
    if (on) {
      const other = key === 'one' ? 'two' : 'one';
      if (activeActions.has(other)) sowChord();
      else pendingTrait = key;
    } else if (pendingTrait === key) {
      pendingTrait = null;
      if (lan.playing) {
        lan.button(key, true);
        lan.button(key, false);
      } else game.input(local, key);
    }
    return;
  }
  if (lan.playing) return lan.button(key, on);
  const f = game.f[0];
  if (on && f.character.ownsInput?.(f)) return game.input(f, key);
  if (key === 'one') {
    // Hit stop and slow motion must not turn an actual long press into a tap.
    if (on) {
      f.oneSince = performance.now();
      f.oneLong = false;
    } else if (f.oneHeld && f.character.longPress) {
      f.oneLong = performance.now() - f.oneSince >= f.character.longPress * 1000;
    }
    f.oneHeld = on;
  }
  if (key === 'atk') f.auto = on;
  if (key === 'ult') f.character.holdUlt?.(f,on);
  if (key === 'two') {
    if (on) {
      f.twoSince = performance.now();
      f.twoLong = false;
    } else if (f.hold) f.twoLong = performance.now() - f.twoSince >= f.character.longPress * 1000;
    f.hold = on;
  }
  if (on) game.input(f, key);
}
function point(e) {
  let r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) * 1280) / r.width, y: ((e.clientY - r.top) * 720) / r.height };
}
function heldByPointer(key) {
  for (const v of pointers.values()) if (v.key === key) return true;
  return false;
}
function pressControl(id, e) {
  unlock();
  const { x, y } = point(e);
  let h = hot.find((h) => abs(x - h.x) <= h.w / 2 && abs(y - h.y) <= h.h / 2);
  if (h) {
    hot = [];
    h.fn();
    return;
  }
  if (scene !== 'fight' || game.end) return;
  let key =
    x < 382 && y > 350 ? 'joy' : controls.find(([, a, b, r]) => Math.hypot(x - a, y - b) < r + 9)?.[0];
  if (!key) return;
  const v = { x, y, key },
    f = game.f[0],
    before = f.a;
  const alreadyHeld = heldByPointer(key);
  pointers.set(id, v);
  move();
  if (alreadyHeld || key === 'joy') return true;
  syncAction(key);
  if (lan.playing && key === 'dodge') {
    v.netSwipe = true;
    return true;
  }
  if (key === 'dodge' && f.a !== before && f.a?.k === 'dodge') {
    v.slide = f.a;
    f.a.awaitSwipe = Math.hypot(f.dx, f.dy) < 0.15;
  }
  return true;
}
function steerSwipe(v, pos) {
  if (v.netSwipe) {
    if (!v.sent && Math.hypot(pos.x - v.x, pos.y - v.y) > 22) {
      lan.swipe(pos.x - v.x, pos.y - v.y);
      v.sent = true;
    }
    return;
  }
  const f = game.f[0];
  if (v.slide && f.a === v.slide && Math.hypot(pos.x - v.x, pos.y - v.y) > 22)
    game.steerDodge(f, pos.x - v.x, pos.y - v.y);
}
function dragControl(id, e) {
  const v = pointers.get(id);
  if (!v || scene !== 'fight') return;
  const pos = point(e);
  if (v.key === 'joy') {
    Object.assign(v, pos);
    move();
  }
  crossButton(v, pos);
  if (v.slide || v.netSwipe) steerSwipe(v, pos);
}
function liftControl(id, end) {
  const v = pointers.get(id);
  if (!v) return;
  if (end && scene === 'fight' && !game.end) crossButton(v, point(end));
  else if (!end && pendingTrait === v.key) pendingTrait = null;
  if (end && (v.netSwipe || v.slide)) steerSwipe(v, point(end));
  if (v.slide) v.slide.awaitSwipe = false;
  pointers.delete(id);
  move();
  if (v.key !== 'joy') syncAction(v.key);
}
bindSurfaceInput(canvas, pressControl, dragControl, liftControl);
window.onkeydown = (e) => {
  if (e.repeat) return;
  unlock();
  let k = e.key.toLowerCase();
  if (scene === 'lan' || (lan.playing && ['pause', 'end'].includes(scene))) return lan.key(k);
  if (['menu', 'select', 'roster', 'art'].includes(scene)) {
    lobbyKey(k);
    return;
  }
  if (scene === 'end') {
    if (k === 'enter') start(game.train);
    else if (k === 'r' && game.end.art >= 0) replayFinish();
    return;
  }
  if (scene === 'finishing' || scene === 'resolve' || (scene === 'fight' && game.end)) return;
  if (k === 'escape' || k === 'p') {
    pause();
    return;
  }
  if (scene !== 'fight') return;
  if (game.train && k === 'r') {
    start(true, true);
    return;
  }
  keys.add(k);
  move();
  if (bind[k]) syncAction(bind[k]);
};
window.onkeyup = (e) => {
  let k = e.key.toLowerCase();
  keys.delete(k);
  if (scene === 'fight' && game) {
    move();
    if (bind[k]) syncAction(bind[k]);
  }
};
window.onblur = () => {
  if (scene === 'fight' && !game.end) pause();
};
function loop(now) {
  let dt = clamp((now - last) / 1000, 0, 0.06);
  last = now;
  time += dt;
  window.desktopPad?.poll();
  hot = [];
  if (lan.active) lan.pump();
  if (scene === 'fight' && !lan.playing) {
    const lead = game.f[0],
      threshold = lead.character.longPress * 1000;
    if (lead.oneHeld && performance.now() - lead.oneSince >= threshold) lead.oneLong = true;
    if (lead.hold && performance.now() - lead.twoSince >= threshold) lead.twoLong = true;
  }
  if (scene === 'fight') {
    if (intro > 0) {
      const before = intro;
      intro = Math.max(0, intro - dt);
      dt = Math.max(0, dt - before);
      if (!intro) for (const [key] of controls) syncAction(key);
      if (before > 2.5 && intro <= 2.5) {
        tone(143, 0.55, 0.28);
        noiseBurst(0.19, 550, 0.22);
      }
      if (before > 1 && intro <= 1) {
        tone(97, 0.52, 0.36);
        tone(755, 0.34, 0.13);
        noiseBurst(0.36, 1640, 0.21);
      }
    }
    if (!intro && dt > 0) {
      if (game.end && game.impact) {
        if (game.end.art >= 0) {
          replayFinish();
          freeze = winnerView().skip || 0;
        } else {
          scene = 'resolve';
          freeze = 0;
          clearInput();
        }
      } else {
        if (lan.playing) lan.step(dt);
        else {
          if (!game.end) viewFor(game.f[1]).runDrill?.();
          // A rounding-only final tick would reset moving after a full stride.
          for (let t = 0; dt - t > 1e-8 && !game.end; t += 1 / 120) game.tick(Math.min(1 / 120, dt - t));
        }
      }
    }
    if (!game.end) {
      if (!game.frozenBy) fx = fx.filter((e) => (e.t += dt) < e.life);
      shake *= Math.exp(-dt * 9);
      flash -= dt;
      if (!game.frozenBy) stepDebris(dt);
    }
  }
  if (scene === 'finishing') runFinish(dt);
  else if (scene === 'resolve') resolveTick(dt);
  else if (scene === 'end') {
    game.t += dt;
    const w = game.f[game.end.id];
    if (w) w.victory += dt;
  }
  const muteScene = scene === 'finishing' && freeze < winnerView().muteUntil;
  music.silence(muteScene || (scene === 'fight' && !!game?.frozenBy));
  music.update();
  if (scene === 'menu' && bus && sound && !bus.gain.value) bus.gain.value = 0.88;
  if (picker) pickerScreen();
  else if (scene === 'lan') lan.draw();
  else if (scene === 'menu') opening();
  else if (scene === 'select') draftScreen();
  else if (scene === 'roster') rosterScreen();
  else if (scene === 'art') fullArt();
  else if (scene === 'end' || scene === 'finishing' || scene === 'resolve') result();
  else {
    arena();
    if (scene === 'pause') {
      hot = [];
      if (lan.playing) lan.pausePanel();
      else panel();
    }
  }
  if (scene === 'fight' && lan.playing && !game.end) lan.status();
  if (scene === 'fight') captureImpact();
  roundFade();
  window.desktopPad?.draw();
  window.desktopPointer?.();
  requestAnimationFrame(loop);
}
rect(0, 0, 1280, 720, ink);
txt('公理之外   /   载入中', 640, 360, 32, gold);
Promise.all(
  Object.keys(art).map(
    (k) =>
      new Promise((ok, fail) => {
        let img = (images[k] = new Image());
        img.onload = ok;
        img.onerror = fail;
        img.src = art[k];
      }),
  ),
).then(() => {
  if (music.available) unlock();
  requestAnimationFrame(loop);
});
