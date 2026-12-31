// Shared character art and pre-match navigation.
const heroes = characters.map((role) => role.id),
  heroNames = characters.map((role) => role.name);
const choices = [heroes[0], heroes[1] || heroes[0]];
let selectedLevel = 1,
  draft,
  profile = 0,
  chapter = 0,
  returnTo = 'menu';
function openDraft(train) {
  clearInput();
  draft = { train, pair: [heroes[featured], choices[1]], level: selectedLevel };
  scene = 'select';
}
function rollPair(pair) {
  return pair.map((id) => id ?? heroes[Math.floor(Math.random() * heroes.length)]);
}
function rollRelay({ teams, locks }) {
  return new Relay(
    teams.map((row, i) => shuffleTeam(heroes, row, locks[i])),
    locks,
  );
}
function acceptDraft() {
  if (draft.teams) {
    selectedLevel = draft.level;
    return start(false, false, rollRelay(draft));
  }
  choices.splice(0, 2, ...rollPair(draft.pair));
  selectedLevel = draft.level;
  featured = heroes.indexOf(choices[0]);
  start(draft.train);
}
function openRoster() {
  const selected = scene === 'select' ? heroes.indexOf(draft.pair[0]) : featured;
  openPicker('角色列表', Math.max(0, selected), (i) => {
    returnTo = scene;
    profile = i;
    chapter = 0;
    scene = 'roster';
  });
}
function menuBack() {
  if (lan.active) { lan.back(); return; }
  if (scene === 'fight') {
    pause();
    return;
  }
  scene = scene === 'art' ? 'roster' : scene === 'roster' ? returnTo : 'menu';
}
function lobbyKey(k) {
  if (picker) {
    pickerKey(k);
    return;
  }
  if (k === 'escape') {
    menuBack();
    return;
  }
  if (scene === 'menu') {
    if (k === 'arrowleft' || k === 'arrowright') rotateFeature(k === 'arrowleft' ? -1 : 1);
    if (k === '3') openRelay();
    if (k === 'enter' || k === 't') openDraft(k === 't');
    if (k === 'c') openRoster();
  } else if (scene === 'select') {
    if (draft.teams) {
      if (k === 'r') randomize();
      if (+k >= 1 && +k <= 6) setSeat(Math.floor((+k - 1) / 3), (+k - 1) % 3);
      if (k === 'enter') acceptDraft();
      return;
    }
    if (k === '1' || k === '2') {
      const i = +k - 1;
      draft.pair[i] = heroes[(heroes.indexOf(draft.pair[i]) + 1) % heroes.length];
    }
    if (k === 'arrowleft' || k === 'arrowright')
      draft.level = (draft.level + (k === 'arrowleft' ? 3 : 1)) % 4;
    if (k === 'c') openRoster();
    if (k === 'enter') acceptDraft();
  } else if (scene === 'roster') {
    if (k === 'c') browseProfile();
    const slot = k === '0' ? 10 : +k;
    if (slot >= 1 && slot <= heroes.length) {
      profile = slot - 1;
      chapter = 0;
    }
    const count = views[profile].tabs.length;
    if (k === 'arrowleft' || k === 'arrowright')
      chapter = (chapter + (k === 'arrowleft' ? count - 1 : 1)) % count;
    if (k === 'enter') scene = 'art';
  } else if (k === 'enter') menuBack();
}
function plate(i, page = 0) {
  const v = views[i];
  if (v.displayPlate && (scene === 'menu' || scene === 'roster' || scene === 'art')) return v.displayPlate();
  const plates = v.portraits;
  return plates[Math.min(+page, plates.length - 1)];
}
function portrait(i, page, x, y, w, h, focus = 0.49, face = 0.29, scale = 1) {
  const art = plate(i, page),
    img = images[art.key],
    height = h * scale * (art.zoom || 1),
    width = (height * img.width) / img.height;
  const px = x + w * focus - width * art.x,
    py = y + (art.scene ? Math.min(0, h * face - height * art.y) : h * face - height * art.y);
  motionArt.draw(art.key, px, py, width, height, h);
}
function mystery(x, y, w, h, mirror = false) {
  c.save();
  c.translate(x + w / 2, y);
  c.scale(h / 300, h / 300);
  const half = (w * 150) / h;
  rect(-half, 0, half * 2, 300, grad(0, 300, '#112343', '#44719a'));
  for (const r of [65, 80, 110]) ring(0, 103, r, r, '#9fe5ff55', 0.7);
  for (let j = 0; j < 36; j++) {
    const a = (j * tau) / 36;
    path(
      [
        [83 * Math.cos(a), 103 + 83 * Math.sin(a)],
        [88 * Math.cos(a), 103 + 88 * Math.sin(a)],
      ],
      null,
      '#d6faff88',
      1,
    );
  }
  c.beginPath();
  c.moveTo(-133, 300);
  c.lineTo(-115, 198);
  c.quadraticCurveTo(-111, 171, -69, 159);
  c.lineTo(-27, 143);
  c.lineTo(-24, 125);
  c.bezierCurveTo(-37, 119, -47, 87, -41, 76);
  c.bezierCurveTo(-54, 3, 51, 4, 41, 76);
  c.bezierCurveTo(47, 87, 37, 119, 24, 125);
  c.lineTo(27, 143);
  c.lineTo(69, 159);
  c.quadraticCurveTo(111, 171, 115, 198);
  c.lineTo(133, 300);
  c.closePath();
  c.shadowColor = '#70dfff';
  c.shadowBlur = 16;
  c.strokeStyle = '#a0dafe';
  c.lineWidth = 1.4;
  c.stroke();
  c.fillStyle = '#02050b';
  c.fill();
  c.shadowBlur = 0;
  if (mirror) c.scale(-1, 1);
  txt('?', 0, 87, 61, '#ffe0a0', 'center', true, 900);
  c.restore();
}
function duelArt(pair) {
  for (let side = 0; side < 2; side++) {
    const i = heroes.indexOf(pair[side]);
    c.save();
    if (side) {
      c.translate(1280, 0);
      c.scale(-1, 1);
    }
    const top = side ? 570 : 710,
      bottom = side ? 710 : 570;
    path(
      [
        [0, 0],
        [top, 0],
        [bottom, 720],
        [0, 720],
      ],
      ink,
    );
    c.clip();
    if (i < 0) mystery(-80, 0, 800, 720, side);
    else {
      backdrop(plate(i).background);
      portrait(i, 0, 0, 0, 640, 650, ...views[i].duel);
    }
    c.restore();
  }
  path(
    [
      [710, 0],
      [570, 720],
    ],
    null,
    gold,
    3,
  );
  rect(0, 0, 1280, 720, grad(192, 556, '#07112600', '#060e20'));
  rect(0, 0, 1280, 140, grad(0, 131, '#061024cc', '#06102400'));
}
function draftScreen() {
  if (draft.teams) return relayDraft();
  const { pair, train, level } = draft;
  duelArt(pair);
  rect(0, 0, 1280, 94, grad(0, 94, '#06102299', '#06102200'));
  btn('‹   返回', 102, 48, 145, 48, menuBack);
  btn('角色列表', 1169, 48, 164, 48, openRoster);
  txt(train ? '自 由 训 练' : '人 机 对 战', 640, 45, 30, paper, 'center', true);
  for (let side = 0; side < 2; side++) {
    const x = side ? 963 : 317,
      idx = heroes.indexOf(pair[side]);
    c.save();
    c.shadowColor = '#020819';
    c.shadowBlur = 9;
    c.shadowOffsetY = 2;
    txt(side ? 'AI   /   对手' : 'P1   /   玩家', x, 337, 20, side ? '#ffc485' : '#9ce9ff');
    fitName(heroNames[idx] ?? '随机', x, 390, 410, 56);
    c.restore();
    btn(
      '随机',
      x + 192,
      476,
      102,
      53,
      () => {
        pair[side] = null;
      },
      false,
      19,
    );
    chooseButton(x, 476, side ? '选择对手' : '选择玩家', () =>
      openPicker(
        side ? '选择对手' : '选择玩家',
        idx,
        (i) => {
          pair[side] = heroes[i] ?? null;
        },
        true,
      ),
    );
  }
  c.save();
  c.translate(640, 323);
  c.rotate(-0.11);
  path(
    [
      [-85, 0],
      [0, -81],
      [85, 0],
      [0, 81],
    ],
    '#060e23e0',
    gold,
    2,
  );
  txt('VS', 0, 0, 66, gold, 'center', true, 900);
  c.restore();
  path(
    [
      [60, 547],
      [1220, 547],
    ],
    null,
    '#839cbc55',
  );
  txt('人机难度', 79, 596, 23, paper, 'left');
  difficulties.forEach((d, i) =>
    btn(
      d.name,
      291 + 156 * i,
      596,
      145,
      54,
      () => {
        draft.level = i;
        tone(480 + i * 75);
      },
      level === i,
      23,
    ),
  );
  txt(
    train
      ? '训练默认木桩，暂停后可开启所选难度的人机。'
      : [
          '反应较慢，连招间隙较长，适合熟悉技能。',
          '偶尔预判走位，能衔接短连招。',
          '主动寻找破绽，擅长追击和闪避。',
          '保留原版强度，抓住破绽后持续施压。',
        ][level],
    80,
    660,
    20,
    '#abbfda',
    'left',
  );
  btn(train ? '进入训练   ›' : '开始对战   ›', 1062, 613, 282, 76, acceptDraft, true, 29);
}
function rosterScreen() {
  const view = views[profile],
    info = view.guide[chapter],
    f = { character: characters[profile], ...view.preview(chapter) };
  backdrop(plate(profile, chapter).background);
  const [focus, face, scale] = view.gallery;
  portrait(profile, chapter, 0, 0, 508, 642, plate(profile, chapter).galleryX ?? focus, face, scale);
  rect(0, 0, 530, 720, grad(320, 620, '#050e2200', '#050e22'));
  path(
    [
      [536, 0],
      [1280, 0],
      [1280, 720],
      [464, 720],
    ],
    '#09162b',
    gold,
    2,
  );
  btn('‹   返回', 103, 48, 145, 48, menuBack);
  btn('查看立绘', 368, 48, 167, 48, () => (scene = 'art'));
  hot.push({ x: 246, y: 303, w: 465, h: 415, fn: view.tapPortrait || (() => (scene = 'art')) });
  view.continueCard?.();
  fitName(view.fullName, 246, 499, 428, 45);
  txt(view.latin, 246, 551, 19, gold, 'center', true);
  chooseButton(241, 638, '切换角色', browseProfile);
  txt('技能', 564, 58, 30, paper, 'left', true);
  if (view.tabs.length === 1) txt(view.tabs[0], 1210, 58, 27, gold, 'right', true);
  else
    view.tabs.forEach((s, i) => btn(s, 747 + 191 * i, 58, 180, 50, () => (chapter = i), i === chapter, 21));
  const fit = (s, x, y, w, color, size = 20) => {
    c.save();
    c.font = '700 ' + size + 'px "Microsoft YaHei", sans-serif';
    const scale = Math.min(1, w / c.measureText(s).width);
    c.translate(x, y);
    c.scale(scale, 1);
    txt(s, 0, 0, size, color, 'left');
    c.restore();
  };
  fit(info[0], 555, 128, 681, '#b8cef0');
  for (let i = 0; i < 4; i++) {
    const [name, meta, description] = info[i + 1],
      y = 216 + i * 116;
    path(
      [
        [544, y - 56],
        [1232, y - 56],
      ],
      null,
      '#9ec0e637',
    );
    c.save();
    c.translate(580, y);
    ring(0, 0, 39, 39, gold, 2, ink);
    c.clip();
    view.icon(f, i, 38);
    c.restore();
    txt(window.desktopPad?.active?.labels[i] ?? ['J', 'K', 'L', 'U'][i], 642, y - 17, 21, gold, 'left', true);
    txt(name, 675, y - 17, 26, i === 3 ? gold : white, 'left', true);
    txt(meta, 1227, y - 17, 18, '#95cefb', 'right');
    fit(description, 642, y + 21, 589, '#d3dfed');
  }
  path(
    [
      [528, 622],
      [1232, 622],
    ],
    null,
    '#9ec0e660',
  );
  txt((window.desktopPad?.active?.labels[4] ?? 'I') + '    闪避 / 脱身', 530, 666, 21, gold, 'left');
  txt(view.escapeGuide ?? '受击时消耗 1 豆脱身，和闪避共用 10 秒冷却。', 1227, 666, 19, paper, 'right');
}
function fullArt() {
  const art = plate(profile, chapter),
    img = images[art.key];
  backdrop(art.background);
  const width = (720 * img.width) / img.height;
  motionArt.draw(art.key, (1280 - width) / 2, 0, width, 720, 720);
  motionArt.button(1164, 51);
  btn('‹   返回技能', 135, 51, 207, 52, menuBack);
  hot.push({ x: 640, y: 360, w: 1280, h: 720, fn: views[profile].tapPortrait || menuBack });
}
