'use strict';
const form = {
  你: '30 22 14 05;23 2c;60 52 44 35;52 c2 b4;85 8b 7c 6c;67 58 49; a7 b8 ca',
  好: '30 25 17 49 5a;03 53 56 48 3a 1c 0c;71 c1 94 9b 8c 7c;66 c6',
  世: '04 c4;21 2b cb;60 68 a8 a0',
  界: '11 b1 b6 16 11;61 66;13 b3;46 28 09;86 a8 c9;38 3a 1c;98 9c',
  我: '51 32 12;32 3b 2c 1c;04 c4;08 27 56;70 76 88 ab bc cc ca;91 a2;b6 99 6b 5b',
  思: '21 a1 a6 26 21;61 66;23 a3;19 1a 0b;38 3b 4c 8c 9b 9a;57 79; a8 ca',
  故: '30 36;03 63;16 56 5b 1b 16 1c;81 74 65;73 c3;b3 a7 89 6b 5c;75 87 9a cc',
  在: '50 42 34 16 07;02 c2;34 3c;85 8b;56 b6;4b cb',
  正: '11 b1;61 6b;66 b6;25 2b;0b cb',
  学: '11 22;50 61; a0 82;05 03 c3 c5;36 96 68 6b 5c 4c;19 b9',
  习: '11 b1 bb ac 8c;34 56;09 38 87',
  预: '01 51 33;23 34;05 55 46;25 2b 1c 0b;71 c1;91 83;68 63 b3 b8;95 98 8a 6c;a9 cc',
  测: '01 12;04 15;17 0b;38 31 71 78;53 58 49 2b;69 7b;93 99;c0 cb bc ac',
  成: '0b 19 13 c3;16 56 59 4a 3a;70 76 89 ab bc cb ca;a0 b1;b5 98 6b 5c',
  功: '01 51;31 39;0a 39 58;80 85 78 6a 4c;63 c3 cb bc ac',
  考: '31 91;60 64;04 c4;b0 94 76 49 1a 0a;56 a6;58 4a aa ab 9c 7c',
  '，': '29 39 3a 2b 1c;29 2a',
  '。': '19 39 4a 4b 3c 1c 0b 0a 19',
  '＞': '12 56 1a',
  '＿': '1b 6b',
};
const glyphs = {};
function glyph(ch) {
  if (glyphs[ch]) return glyphs[ch];
  if (!form[ch]) {
    const a = document.createElement('canvas');
    a.width = a.height = 15;
    const b = a.getContext('2d');
    b.font = 'bold 13px "Microsoft YaHei",sans-serif';
    b.textBaseline = 'middle';
    b.fillText(ch, 0, 7);
    const data = b.getImageData(0, 0, 15, 15).data;
    const dots = [];
    for (let i = 0; i < 225; i++) if (data[i * 4 + 3] > 94) dots.push([i % 15, Math.floor(i / 15)]);
    return (glyphs[ch] = dots);
  }
  const points = new Set();
  const put = (x, y) => points.add(x + 16 * y);
  for (let line of form[ch].split(';')) {
    const v = line
      .trim()
      .split(/ +/)
      .map((s) => [parseInt(s[0], 16), parseInt(s[1], 16)]);
    let [x, y] = v[0];
    put(x, y);
    for (let [r, b] of v.slice(1)) {
      const n = Math.max(Math.abs(r - x), Math.abs(b - y));
      for (let i = 1; i <= n; i++) put(Math.round(x + ((r - x) * i) / n), Math.round(y + ((b - y) * i) / n));
      x = r;
      y = b;
    }
  }
  return (glyphs[ch] = Array.from(points, (z) => [z % 16, Math.floor(z / 16)]));
}
function draw(ctx, str, level, elapsed, cy = 166, scale = 1, colour = '#7affca') {
  const boot = level < 6,
    t = elapsed / 1000,
    wait = level === 7 ? Math.min(1.08 / str.length, 0.145) : Math.min(0.39 / str.length, 0.058),
    step = 4 * scale;
  const letters = Array.from((boot ? '＞' : '') + str + (boot ? '＿' : ''));
  const widths = letters.map((c) => ('，。＞＿'.includes(c) ? 9 : 16));
  const count = letters.length;
  let pen = Math.round(640 - ((widths.reduce((a, b) => a + b, 0) - 3) * step) / 2);
  const base = cy - 6 * step - Math.round(3 * scale * Math.min(1, t * 3));
  let dots = [];
  for (let i = 0; i < count; i++) {
    const ch = letters[i],
      p = t - (boot ? i - 1 : i) * wait - (level === 6 && i > 2 ? 0.11 : 0);
    const lit = ch === '＿' ? p >= 0 && t % 0.66 < 0.43 : true;
    if (lit && p >= 0)
      for (const [x, y] of glyph(ch)) {
        if (p < 0.1 && x + ((y * 5 + x * 7) % 9) > p * 220) continue;
        dots.push([pen + x * step, base + y * step, p, ch === '＞' || ch === '＿']);
      }
    pen += step * widths[i];
  }
  ctx.save();
  const box = (x, y, w, h, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x * scale, y * scale, w * scale, h * scale);
  };
  for (let [x, y] of dots) {
    ctx.fillStyle = '#06192b97';
    ctx.fillRect(x - 2.9 * scale, y - 1.5 * scale, 9.8 * scale, 10 * scale);
  }
  for (let [x, y] of dots) {
    ctx.fillStyle = '#05142a';
    ctx.fillRect(x - 2 * scale, y - 2 * scale, 8 * scale, 8 * scale);
  }
  for (const [x, y, p, isCtrl] of dots) {
    ctx.save();
    ctx.translate(x, y);
    box(0.5, -0.85, 0.65, 1, '#7f9ca6');
    box(2.53, -0.85, 0.65, 1, '#7f9ca6');
    box(1.48, 3.15, 0.7, 1.35, '#638190');
    box(0, 0, 3.52, 3.52, isCtrl ? '#ffe6ac' : p < 0.12 ? '#fff' : colour);
    box(0.25, 0.05, 2.8, 0.72, '#ffffffba');
    box(2.75, 1, 0.75, 2.5, '#00072942');
    ctx.restore();
  }
  ctx.restore();
}

module.exports = draw;
