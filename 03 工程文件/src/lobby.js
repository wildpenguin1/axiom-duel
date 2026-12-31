// Home and the shared paged character catalogue use only the registered roster.
let featured = 0,
  picker = null;
const pageColumns = 5,
  pageSize = pageColumns * 2;
function fitName(name, x, y, width, size, color = white) {
  c.save();
  c.font = '700 ' + size + 'px Georgia,STKaiti,KaiTi,SimSun,serif';
  c.translate(x, y);
  c.scale(Math.min(1, width / Math.max(1, c.measureText(name).width)), 1);
  txt(name, 0, 0, size, color, 'center', true);
  c.restore();
}
function rotateFeature(dir) {
  featured = (featured + dir + heroes.length) % heroes.length;
  tone(432, 0.13, 0.04);
}
function horizontalFade(x1, x2, stops) {
  const g = c.createLinearGradient(x1, 0, x2, 0);
  for (const [p, color] of stops) g.addColorStop(p, color);
  return g;
}
function sky() {
  rect(0, 0, 1280, 720, grad(0, 720, '#10244b', '#030c1f'));
  const halo = c.createRadialGradient(901, 300, 15, 901, 300, 760);
  halo.addColorStop(0, '#9eeaff');
  halo.addColorStop(0.43, '#295ea9');
  halo.addColorStop(0.8, '#122b5a');
  halo.addColorStop(1, '#06122a');
  rect(0, 0, 1280, 720, halo);
  c.save();
  c.translate(908, 333);
  c.rotate(time * 0.012);
  for (const r of [262, 302, 311, 372, 455, 461, 628]) ring(0, 0, r, r, '#b2eaff59', 1);
  for (let i = 0; i < 144; i++) {
    c.rotate(tau / 144);
    rect(0, 311, 1.4, i % 6 ? 6 : 21, i % 6 ? '#d3e6ff90' : '#ffe2a3c7');
  }
  for (const tilt of [-0.51, 0.77]) {
    ring(0, 0, 612, 178, '#ffde9caa', 1.5, null, tilt);
    const a = tilt * 3 + time * 0.08;
    c.save();
    c.rotate(tilt);
    const x = 612 * Math.cos(a),
      y = 178 * Math.sin(a);
    glow(x, y, 27, '#ffc773', 0.6);
    star(x, y, 7);
    c.restore();
  }
  c.restore();
  for (let i = 0; i < 145; i++) {
    const x = hash(i + 8) * 1280,
      y = hash(i + 378) * 720;
    const q = 0.5 + 0.5 * Math.sin(time * 1.2 + i);
    if (i % 16 === 0) star(x, y, 2 + q * 3);
    else rect(x, y, 1 + q, 1 + q, '#d0edffad');
  }
}
function homeGlyph(id, x, y, color) {
  c.save();
  c.translate(x, y);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (id === 0) {
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      path(
        [
          [-9, 12],
          [-13, 8],
          [8, -13],
          [16, -16],
          [13, -8],
        ],
        color,
      );
      path(
        [
          [-17, 5],
          [-5, 17],
        ],
        null,
        color,
        3,
      );
      path(
        [
          [-14, 13],
          [-18, 17],
        ],
        null,
        color,
        4,
      );
      c.restore();
    }
  } else if (id === 3) {
    for (const x of [-13, 0, 13]) {
      const y = x ? 4 : -3;
      ring(x, y - 7, 5, 5, null, 0, color);
      path(
        [
          [x - 6, y + 10],
          [x - 5, y],
          [x + 5, y],
          [x + 6, y + 10],
        ],
        color,
      );
    }
  } else if (id === 1) {
    for (const r of [8, 15]) ring(0, 0, r, r, color, 2);
    for (let i = 0; i < 4; i++) {
      c.rotate(pi / 2);
      rect(-1, 11, 2, 9, color);
    }
    ring(0, 0, 2.3, 2.3, null, 1, color);
  } else {
    for (const d of [-1, 1]) {
      path(
        [
          [0, -11],
          [9 * d, -15],
          [17 * d, -15],
          [17 * d, 11],
          [9 * d, 11],
          [0, 15],
          [0, -11],
        ],
        null,
        color,
        2.2,
      );
      path(
        [
          [5 * d, -5],
          [12 * d, -7],
        ],
        null,
        color,
        1.8,
      );
      path(
        [
          [5 * d, 1],
          [12 * d, -1],
        ],
        null,
        color,
        1.8,
      );
    }
  }
  c.restore();
}
function homeAction(i, y, title, key, fn) {
  const x = 81,
    w = 391,
    h = i ? 68 : 82,
    main = i === 0;
  const shape = [
    [x + 14, y - h / 2],
    [x + w, y - h / 2],
    [x + w - 14, y + h / 2],
    [x, y + h / 2],
  ];
  const color = main ? '#172443' : paper;
  c.save();
  if (main) {
    c.shadowColor = '#f2b14c50';
    c.shadowBlur = 20;
  }
  path(
    shape,
    main
      ? horizontalFade(x, x + w, [
          [0, '#fee6ae'],
          [0.55, '#ffcd71'],
          [1, '#ef9c46'],
        ])
      : horizontalFade(x, x + w, [
          [0, '#203961f5'],
          [1, '#0c1c37ef'],
        ]),
    main ? '#ffedbb' : '#7c9dc48a',
    1.5,
  );
  c.shadowBlur = 0;
  path(
    [
      [x + 14, y - h / 2],
      [x, y + h / 2],
    ],
    null,
    main ? white : gold,
    4,
  );
  homeGlyph(i, x + 53, y, main ? ink : gold);
  rect(x + 91, y - 15, 1, 30, main ? '#19264455' : '#d7deeb44');
  txt(title, x + 117, y, main ? 31 : 27, color, 'left');
  const pad = window.desktopPad?.active;
  txt(pad ? '' : key, x + 308, y + 1, 16, main ? '#6a4419' : '#aac9e7', 'right');
  path(
    [
      [x + 343, y - 8],
      [x + 352, y],
      [x + 343, y + 8],
    ],
    null,
    color,
    2.6,
  );
  c.restore();
  hot.push({ x: x + w / 2, y, w, h, fn });
}
function arrowButton(x, y, dir, fn) {
  ring(x, y, 25, 25, '#ffdf9eb0', 1.4, '#06152cbd');
  path(
    [
      [x - dir * 4, y - 9],
      [x + dir * 5, y],
      [x - dir * 4, y + 9],
    ],
    null,
    gold,
    2.6,
  );
  hot.push({ x, y, w: 66, h: 66, fn });
}
function opening() {
  const i = featured,
    view = views[i];
  sky();
  c.save();
  // Portrait anchors also work for characters whose source is a wide scene.
  const art = plate(i),
    img = images[art.key];
  const mirror = art.x < 0.5;
  const h = Math.max(
    780,
    Math.min(980, (300 * img.height) / (Math.max(0.05, mirror ? art.x : 1 - art.x) * img.width)),
  );
  if (mirror) {
    c.translate(1280, 0);
    c.scale(-1, 1);
  }
  portrait(i, 0, 0, 0, 1280, 720, mirror ? 0.225 : 0.775, 0.285, h / 720);
  c.restore();
  rect(
    0,
    0,
    1050,
    720,
    horizontalFade(0, 1050, [
      [0, '#06132bf9'],
      [0.32, '#091938f4'],
      [0.51, '#0c2042ca'],
      [0.78, '#0b1d3d00'],
      [1, '#0b1d3d00'],
    ]),
  );
  rect(0, 366, 1280, 354, grad(366, 720, '#030b1e00', '#030b1efc'));
  rect(0, 0, 1280, 120, grad(0, 120, '#020b1b80', '#020b1b00'));
  for (let j = 0; j < 32; j++) {
    const x = hash(j + 307) * 1280,
      y = 720 - ((hash(j + 17) * 720 + time * (6 + (j % 7))) % 720);
    if (j % 6 === 1) star(x, y, 2 + Math.sin(time + j));
    else ring(x, y, 1.5, 1.5, null, 1, '#ffdda8a0');
  }
  c.save();
  c.shadowColor = '#000614';
  c.shadowBlur = 15;
  c.shadowOffsetY = 6;
  c.drawImage(images.wordmark, 47, 86, 517, 170);
  c.restore();
  for (const d of [-1, 1]) {
    path(
      [
        [286 + d * 120, 274],
        [286 + d * 201, 274],
      ],
      null,
      '#ffdc8ead',
      1,
    );
    star(286 + d * 201, 274, 4);
  }
  txt('A X I O M   D U E L', 286, 275, 20, gold, 'center', true);
  homeAction(0, 351, '1v1  单挑', 'Enter', () => openDraft(false));
  homeAction(3, 438, '3v3  接力', '3', () => openRelay());
  homeAction(1, 518, '自由训练', 'T', () => openDraft(true));
  homeAction(2, 598, '角色列表', 'C', openRoster);
  if (window.LocalMatch) btn('局域网对战', 596, 351, 196, 64, () => lan.open(), false, 23);
  motionArt.button(628, 50);
  musicButton(1164, 50);
  const cx = 946;
  c.save();
  c.shadowColor = '#061331';
  c.shadowBlur = 9;
  fitName(view.fullName, cx, 575, 346, 44);
  txt(view.discipline, cx, 625, 19, gold, 'center', true);
  c.restore();
  for (const d of [-1, 1]) {
    path(
      [
        [cx + d * 80, 625],
        [cx + d * 147, 625],
      ],
      null,
      '#f7d99591',
      1,
    );
    star(cx + d * 147, 625, 3.5);
    if (heroes.length > 1) arrowButton(cx + d * 214, 583, d, () => rotateFeature(d));
  }
  hot.push({
    x: cx,
    y: 590,
    w: 346,
    h: 110,
    fn: () => {
      returnTo = 'menu';
      profile = featured;
      chapter = 0;
      scene = 'roster';
    },
  });
  if (view.tapPortrait) hot.push({ x: 980, y: 277, w: 548, h: 510, fn: view.tapPortrait });
  const pad = window.desktopPad?.active;
  if (pad) {
    const [atk, one, two, ult, dodge] = pad.labels;
    txt(pad.title + '   ·   ' + dodge + ' 确认    ' + two + ' 返回    ' + pad.start + ' 暂停', 82, 662, 17, gold, 'left');
    txt(atk + ' 普攻    ' + one + ' / ' + two + ' 技能    ' + ult + ' 奥义    ' + dodge + ' 闪避', 82, 688, 16, paper, 'left');
  } else txt('WASD  移动     J  普攻     K / L  技能     U  奥义     I  闪避', 82, 666, 16, '#b6cde2', 'left');
}
function browseProfile() {
  openPicker('切换角色', profile, (i) => {
    profile = i;
    chapter = 0;
  });
}
function chooseButton(x, y, title, fn) {
  const w = 236;
  path(
    [
      [x - w / 2 + 10, y - 29],
      [x + w / 2, y - 29],
      [x + w / 2 - 10, y + 29],
      [x - w / 2, y + 29],
    ],
    '#0f2343ec',
    '#ffdb94',
    1.6,
  );
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) rect(x - 72 + dx * 6, y - 4 + dy * 6, 9, 9, gold);
  txt(title, x + 15, y, 23, paper);
  hot.push({ x, y, w, h: 62, fn });
}
function openPicker(title, index, choose, random = false) {
  picker = { title, choose, index, focus: Math.max(0, index), random };
}
function pickCharacter(i) {
  const pick = picker.choose;
  picker = null;
  pick(i);
  tone(528, 0.15, 0.07);
}
function turnPage(dir) {
  const pages = Math.ceil(heroes.length / pageSize);
  const page = (Math.floor(picker.focus / pageSize) + dir + pages) % pages;
  picker.focus = Math.min(heroes.length - 1, page * pageSize + (picker.focus % pageSize));
}
function pickerKey(k) {
  if (k === 'escape') {
    picker = null;
    return;
  }
  if (k === 'enter') {
    pickCharacter(picker.focus);
    return;
  }
  if (k === 'pageup' || k === 'pagedown') {
    turnPage(k === 'pageup' ? -1 : 1);
    return;
  }
  const jump = { arrowleft: -1, arrowright: 1, arrowup: -pageColumns, arrowdown: pageColumns }[k];
  if (jump) picker.focus = clamp(picker.focus + jump, 0, heroes.length - 1);
  const idx = Math.floor(picker.focus / pageSize) * pageSize + (k === '0' ? 9 : Number(k) - 1);
  if (/^[0-9]$/.test(k) && idx < heroes.length) pickCharacter(idx);
}
function pickerScreen() {
  sky();
  rect(0, 0, 1280, 720, '#06152ac9');
  const page = Math.floor(picker.focus / pageSize),
    pages = Math.ceil(heroes.length / pageSize);
  const from = page * pageSize,
    count = Math.min(pageSize, heroes.length - from);
  btn('‹   返回', 107, 62, 145, 52, () => {
    picker = null;
  });
  if (picker.random) btn('随机', 960, 60, 164, 48, () => pickCharacter(-1));
  txt(picker.title, 640, 60, 37, paper, 'center', true);
  txt('共 ' + heroes.length + ' 位', 1216, 61, 21, '#afcce9', 'right');
  path(
    [
      [67, 112],
      [1213, 112],
    ],
    null,
    '#adcbef55',
    1,
  );
  const big = heroes.length <= 3;
  const w = big ? 309 : 212,
    h = big ? 386 : 226,
    dx = w + (big ? 36 : 19);
  for (let n = 0; n < count; n++) {
    const i = from + n,
      v = views[i],
      row = Math.floor(n / pageColumns);
    const cols = Math.min(count - row * pageColumns, pageColumns);
    const x = 640 + ((n % pageColumns) - (cols - 1) / 2) * dx;
    const y = pages === 1 && count <= pageColumns ? 369 : 251 + row * 246;
    const active = i === picker.focus,
      edge = active ? gold : '#577599';
    c.save();
    c.translate(x, y);
    const frame = [
      [-w / 2 + 20, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2 - 20],
      [w / 2 - 20, h / 2],
      [-w / 2, h / 2],
      [-w / 2, -h / 2 + 20],
    ];
    path(frame, v.tile[0]);
    c.clip();
    rect(-w / 2, -h / 2, w, h, grad(-h / 2, h / 2, '#06163126', '#040e25'));
    ring(0, -16, w * 0.58, w * 0.58, '#ffe6af70', 2);
    portrait(i, 0, -w / 2, -h / 2, w, h, 0.5, 0.29, big ? 1.19 : 1.31);
    rect(-w / 2, -h * 0.12, w, h * 0.62, grad(-h * 0.12, h * 0.39, '#04132a00', '#04132afa'));
    if (i === picker.index) {
      path(
        [
          [-w / 2, 10 - h / 2],
          [76 - w / 2, 10 - h / 2],
          [66 - w / 2, 42 - h / 2],
          [-w / 2, 42 - h / 2],
        ],
        gold,
      );
      txt('当前', 34 - w / 2, 26 - h / 2, 16, ink);
    }
    fitName(heroNames[i], 0, h / 2 - (big ? 77 : 57), w - 20, big ? 42 : 30, active ? gold : white);
    fitName(v.discipline, 0, h / 2 - (big ? 32 : 24), w - 18, big ? 21 : 17, '#cee3f6');
    c.restore();
    c.save();
    c.translate(x, y);
    path([...frame, frame[0]], null, edge, active ? 3 : 1.6);
    c.restore();
    hot.push({ x, y, w, h, fn: () => {
      pickCharacter(i);
      if (scene === 'roster' && v.tapPortrait) v.tapCard(x, y, w, h);
    } });
  }
  if (pages > 1) {
    for (const d of [-1, 1]) arrowButton(640 + d * 114, 662, d, () => turnPage(d));
    txt(page + 1 + '  /  ' + pages, 640, 662, 23, paper);
  } else {
    path(
      [
        [486, 647],
        [794, 647],
      ],
      null,
      '#e2c48466',
    );
    star(640, 647, 6);
  }
}
