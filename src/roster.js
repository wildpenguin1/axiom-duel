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
  draft = { train, pair: choices.slice(), level: selectedLevel };
  scene = 'select';
}
function acceptDraft() {
  choices.splice(0, 2, ...draft.pair);
  selectedLevel = draft.level;
  start(draft.train);
}
function openRoster() {
  returnTo = scene;
  profile = heroes.indexOf((scene === 'select' ? draft.pair : choices)[0]);
  chapter = 0;
  scene = 'roster';
}
function menuBack() {
  if (scene === 'fight') {
    pause();
    return;
  }
  scene = scene === 'art' ? 'roster' : scene === 'roster' ? returnTo : 'menu';
}
function lobbyKey(k) {
  if (k === 'escape') {
    menuBack();
    return;
  }
  if (scene === 'menu') {
    if (k === 'enter' || k === 't') openDraft(k === 't');
    if (k === 'c') openRoster();
  } else if (scene === 'select') {
    if (k === '1' || k === '2') {
      const i = +k - 1;
      draft.pair[i] = heroes[(heroes.indexOf(draft.pair[i]) + 1) % heroes.length];
    }
    if (k === 'arrowleft' || k === 'arrowright')
      draft.level = (draft.level + (k === 'arrowleft' ? 3 : 1)) % 4;
    if (k === 'c') openRoster();
    if (k === 'enter') acceptDraft();
  } else if (scene === 'roster') {
    if (+k >= 1 && +k <= heroes.length) {
      profile = +k - 1;
      chapter = 0;
    }
    const count = views[profile].tabs.length;
    if (k === 'arrowleft' || k === 'arrowright')
      chapter = (chapter + (k === 'arrowleft' ? count - 1 : 1)) % count;
    if (k === 'enter') scene = 'art';
  } else if (k === 'enter') menuBack();
}
function plate(i, page = 0) {
  const plates = views[i].portraits;
  return plates[Math.min(+page, plates.length - 1)];
}
function portrait(i, page, x, y, w, h, focus = 0.49, face = 0.29, scale = 1) {
  const art = plate(i, page),
    img = images[art.key],
    height = h * scale,
    width = (height * img.width) / img.height;
  const px = x + w * focus - width * art.x,
    py = y + h * face - height * art.y;
  c.drawImage(img, px, py, width, height);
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
    backdrop(plate(i).background);
    portrait(i, 0, 0, 0, 640, 650, ...views[i].duel);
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
function opening() {
  duelArt([heroes[0], heroes[1] || heroes[0]]);
  for (const side of [-1, 1]) {
    const x = 640 + side * 445;
    const view = views[side < 0 ? 0 : 1] || views[0];
    txt(view.fullName, x, 422, 27, white, 'center', true);
    txt(view.discipline, x, 465, 18, gold, 'center', true);
  }
  c.save();
  c.shadowColor = '#030918';
  c.shadowBlur = 14;
  c.shadowOffsetY = 6;
  c.drawImage(images.wordmark, 336, 306, 608, 200);
  c.restore();
  for (const side of [-1, 1]) {
    const x = 640 + side * 159;
    path(
      [
        [x, 537],
        [x + side * 118, 537],
      ],
      null,
      '#f6cd8277',
    );
    star(x, 537, 4);
  }
  txt('A X I O M     D U E L', 640, 537, 20, gold, 'center', true);
  musicButton(1169, 51);
  btn('角色列表', 349, 618, 238, 62, openRoster, false, 24);
  btn('人机对战   ›', 640, 618, 284, 72, () => openDraft(false), true, 28);
  btn('自由训练', 931, 618, 238, 62, () => openDraft(true), false, 24);
  txt(
    '横屏触控    /    WASD 移动    J 普攻    K、L 技能    U 奥义    I 闪避    Esc 暂停',
    640,
    691,
    16,
    '#c2d1e4',
  );
}
function heroTile(i, x, y, active, fn) {
  const color = active ? gold : '#8594b1';
  c.save();
  c.translate(x, y);
  path(
    [
      [-85, -37],
      [99, -37],
      [85, 37],
      [-99, 37],
    ],
    active ? '#302539' : '#101d35',
    color,
    active ? 3 : 1,
  );
  c.clip();
  c.save();
  path(
    [
      [-94, -37],
      [4, -37],
      [-10, 37],
      [-99, 37],
    ],
    views[i].tile[0],
  );
  c.clip();
  portrait(i, false, -97, -37, 94, 74, 0.51, 0.47, views[i].tile[1]);
  c.restore();
  path(
    [
      [4, -37],
      [-10, 37],
    ],
    null,
    color,
    2,
  );
  txt(heroNames[i], 41, 1, 24, active ? gold : white, 'center', true);
  c.restore();
  hot.push({ x, y, w: 192, h: 78, fn });
}
// Keep the original two-card placement. A larger cast gets a scrolling pair.
function heroStrip(x, y, index, select) {
  const start = heroes.length <= 2 ? 0 : Math.min(index, heroes.length - 2);
  heroes.slice(start, start + 2).forEach((id, i) => {
    const slot = start + i;
    if (heroes.length > 2) {
      // Fit arrow targets without overlapping either tile.
      const cx = x - 98 + i * 196;
      c.save();
      c.translate(cx, y);
      c.scale(0.91, 1);
      heroTile(slot, 0, 0, index === slot, () => {
        select(slot);
        tone(521);
      });
      c.restore();
      Object.assign(hot.at(-1), { x: cx, y, w: 175 });
    } else
      heroTile(slot, x - 108 + i * 216, y, index === slot, () => {
        select(slot);
        tone(521);
      });
  });
  if (heroes.length > 2)
    for (const d of [-1, 1]) {
      const cx = x + 215 * d;
      btn(
        d < 0 ? '‹' : '›',
        cx,
        y,
        34,
        64,
        () => select((index + d + heroes.length) % heroes.length),
        false,
        30,
      );
    }
}
function draftScreen() {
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
    txt(heroNames[idx], x, 390, 56, white, 'center', true);
    c.restore();
    heroStrip(x, 476, idx, (i) => (pair[side] = heroes[i]));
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
  portrait(profile, chapter, 0, 0, 508, 642, ...view.gallery);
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
  hot.push({ x: 246, y: 303, w: 465, h: 415, fn: () => (scene = 'art') });
  txt(view.fullName, 246, 499, 45, white, 'center', true);
  txt(view.latin, 246, 551, 19, gold, 'center', true);
  heroStrip(241, 638, profile, (i) => {
    profile = i;
    chapter = 0;
  });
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
    txt(['J', 'K', 'L', 'U'][i], 642, y - 17, 21, gold, 'left', true);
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
  txt('I    闪避 / 脱身', 530, 666, 21, gold, 'left');
  txt('受击时消耗 1 豆脱身，和闪避共用 10 秒冷却。', 1227, 666, 19, paper, 'right');
}
function fullArt() {
  const art = plate(profile, chapter),
    img = images[art.key];
  backdrop(art.background);
  const width = (720 * img.width) / img.height;
  c.drawImage(img, (1280 - width) / 2, 0, width, 720);
  btn('‹   返回技能', 135, 51, 207, 52, menuBack);
  hot.push({ x: 640, y: 360, w: 1280, h: 720, fn: menuBack });
}
