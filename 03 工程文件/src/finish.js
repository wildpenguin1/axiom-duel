// Finisher timeline. All distances are expressed in the 1280 × 720 battle viewport.
const progress = (t, start, duration) => clamp((t - start) / duration, 0, 1);
const out = (p) => 1 - (1 - p) ** 3;
const hash = (n) => {
  let x = Math.sin(n * 172.48 + 3.8) * 48892;
  return x - Math.floor(x);
};
const plates = [];
// One cached grain tile, shifted on a separate film clock. No frame readback,
// audio changes or simulation RNG. Only the illustration moves, never the type.
let emulsion;
function filmStock(t) {
  if (!emulsion) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 256;
    const brush = tile.getContext('2d'),
      noise = brush.createImageData(256, 256);
    let s = 71421;
    for (let i = 0; i < noise.data.length; i += 4) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const light = s >> 31 ? 255 : 0;
      noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = light;
      noise.data[i + 3] = s >>> 27;
    }
    brush.putImageData(noise, 0, 0);
    emulsion = c.createPattern(tile, 'repeat');
  }
  const frame = Math.floor(t * 24);
  c.save();
  c.translate(-((frame * 73) % 256), -((frame * 119) % 256));
  c.globalAlpha *= 0.72;
  rect(0, 0, 1540, 980, emulsion);
  c.restore();
}
function illustratedFinish(img, t, title, line, color, subtitle, crop) {
  const appear = out(progress(t, 0, 0.25)),
    p = progress(t, 0, 0.48);
  const tick = Math.floor(t * 24),
    kick = Math.exp(-t * 6.5);
  const sway = Math.sin(t * 66) * 5.2 * kick + 0.64 * (hash(tick + 74) - 0.5);
  const lift = Math.sin(t * 91) * 3.5 * kick + 0.84 * (hash(tick + 8) - 0.5);
  const w = 1280 * (1.012 + 0.028 * p);
  rect(0, 0, 1280, 720, '#040a14');
  c.save();
  c.globalAlpha = appear;
  const args = crop || [0, 0, img.width, img.height];
  c.drawImage(img, ...args, 640 - w / 2 + sway, -4 + lift, w, w * (crop ? 0.5 : img.height / img.width));
  const vignette = c.createRadialGradient(640, 306, 242, 640, 310, 748);
  vignette.addColorStop(0, '#070b1900');
  vignette.addColorStop(1, '#03061287');
  rect(0, 0, 1280, 720, vignette);
  rect(0, 342, 1280, 378, grad(342, 642, '#040b1800', '#030916'));
  rect(0, 635, 1280, 85, grad(635, 720, '#03091600', '#02050c'));
  filmStock(t);
  // Brief shutter opening, second lighter glint, then settle.
  const exposure =
    0.18 * Math.exp(-(((t - 0.065) / 0.052) ** 2)) + 0.055 * Math.exp(-(((t - 0.21) / 0.059) ** 2));
  c.globalAlpha = exposure + 0.012 * hash(tick + 88);
  rect(0, 0, 1280, 720, '#fff4d6');
  c.globalAlpha = appear;
  c.shadowColor = '#000915';
  c.shadowBlur = 6;
  txt(title, 640, 503, 24, color, 'center', true);
  const gap = c.measureText(title).width * 0.5 + 25;
  for (const d of [-1, 1]) {
    const x = 640 + d * gap,
      len = 145 * out(progress(t, 0.08, 0.51));
    const foil = c.createLinearGradient(x, 0, x + d * (len + 1), 0);
    foil.addColorStop(0, color);
    foil.addColorStop(1, color + '00');
    rect(x, 503, d * len, 1.6, foil);
    path(
      [
        [x - 5, 504],
        [x, 500],
        [x + 5, 504],
        [x, 508],
      ],
      color,
    );
  }
  const show = out(progress(t, 0.21, 0.46));
  c.globalAlpha = show;
  txt(line, 640, 565 + 9 * (1 - show), 36, white, 'center', true, 700);
  c.globalAlpha = out(progress(t, 0.33, 0.42));
  c.font = 'italic 23px Georgia, "Times New Roman", serif';
  c.fillStyle = '#f2eada';
  c.fillText(subtitle, 640, 614, 1110);
  c.restore();
}
// Chinese scholars use hand-lettered title and verse layers on top of the
// static finisher painting. The same entry point serves victory and replay.
function inkFinish(card, t) {
  const image = images[card.art];
  const x = card.x ?? 310;
  const shown = out(progress(t, 0, 0.24));
  c.save();
  rect(0, 0, 1280, 720, '#071324');
  c.globalAlpha = shown;
  const w = 1280 * (1.002 + 0.017 * out(progress(t, 0, 1.16)));
  c.drawImage(image, 640 - w / 2, 0, w, (w * image.height) / image.width);
  const wash = c.createRadialGradient(x, 740, 58, x, 740, 335);
  wash.addColorStop(0, '#041322f5');
  wash.addColorStop(0.52, '#03162998');
  wash.addColorStop(1, '#02233300');
  rect(0, 0, 1280, 720, wash);
  rect(0, 612, 1280, 108, grad(612, 720, '#050b1600', '#030b18de'));
  // An uneven advancing edge reveals the strokes without distorting their shapes.
  function write(sheet, y, width, start, duration) {
    const q = out(progress(t, start, duration));
    if (!q) return;
    const h = width * sheet.height / sheet.width;
    const left = x - width / 2;
    c.save();
    if (q < 1) {
      const edge = left + (width + 38) * q;
      const contour = [[left, y - h / 2]];
      for (let i = 0; i <= 28; i++)
        contour.push([edge - hash(100 + i) * 28, y - h / 2 + (i / 28) * h]);
      contour.push([left, y + h / 2]);
      path(contour);
      c.clip();
    }
    c.shadowColor = '#020913';
    c.shadowBlur = 6;
    c.drawImage(sheet, left, y - h / 2, width, h);
    c.restore();
  }
  write(images[card.titleArt], 567, 438, 0.05, 0.65);
  write(images[card.verseArt], 654, 296, 0.31, 0.84);
  c.restore();
}
function replayFinish() {
  game.rewatch = scene === 'end';
  clearInput();
  hot = [];
  scene = 'finishing';
  freeze = 0;

  winnerView().replay?.(game.end.art);
}
function winnerView() {
  return viewFor(game.f[game.end.id]);
}
function backdrop(g) {
  if (plates[g]) {
    c.drawImage(plates[g], 0, 0);
    return;
  }
  const sheet = document.createElement('canvas');
  sheet.width = 1280;
  sheet.height = 720;
  const b = sheet.getContext('2d'),
    r = b.createRadialGradient(833, 224, 30, 716, 314, 832);
  const colors = g
    ? ['#fff1b1', '#4f84b6', '#1b386b', '#101637', '#030919']
    : ['#fff4bb', '#ffb039', '#d13519', '#661229', '#250d23'];
  colors.forEach((v, i) => r.addColorStop(i / 4, v));
  b.fillStyle = r;
  b.fillRect(0, 0, 1280, 720);
  if (!g) {
    b.save();
    b.translate(880, 328);
    for (let i = 0; i < 205; i++) {
      b.rotate(0.031);
      b.fillStyle = i % 2 ? '#ffce6966' : '#3d092666';
      b.beginPath();
      b.moveTo(150 + hash(i) * 620, 0);
      b.lineTo(1230, hash(271 + i) * 66);
      b.lineTo(1260, -1);
      b.fill();
    }
    b.restore();
  }
  for (let i = 0; i < 11000; i++) {
    b.fillStyle = i % 2 ? '#fcdfac27' : '#13122730';
    b.fillRect(hash(i) * 1280, hash(i + 17003) * 720, 1 + hash(i + 3) * 4, 1);
  }
  if (g)
    for (let i = 0; i < 560; i++) {
      b.fillStyle = i % 4 ? '#fff8d876' : '#fff8d8';
      let size = hash(i + 834) * 2.6;
      b.fillRect(hash(i) * 1280, hash(i * 2 + 721) * 720, size, size);
    }
  plates[g] = sheet;
  c.drawImage(sheet, 0, 0);
}
function brushBand(x, y, w, h, color, tilt = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  let pts = [
    [0, 0],
    [w * 0.85, -h * 0.07],
  ];
  for (let i = 0; i <= 28; i++) pts.push([w * (0.89 + 0.13 * hash(i + 42)), (h * i) / 28]);
  pts.push([0, h]);
  path(pts, color);
  for (let i = 0; i < 45; i++) {
    let yy = (i % 2 ? 1 : 0) * h + (hash(i + 73) - 0.6) * 0.23 * h;
    path(
      [
        [0, yy],
        [w * hash(i) * 1.12, yy - h * 0.05],
        [0, yy + hash(i + 20) * 6],
      ],
      color,
    );
  }
  c.restore();
}
function star(x, y, r) {
  path(
    [
      [x - r, y],
      [x - 2, y - 2],
      [x, y - r * 1.65],
      [x + 2, y - 2],
      [x + r, y],
      [x + 2, y + 2],
      [x, y + r * 1.65],
      [x - 2, y + 2],
    ],
    '#fff8da',
  );
}
