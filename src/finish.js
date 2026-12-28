// Finisher timeline. All distances are expressed in the 1280 × 720 battle viewport.
const progress = (t, start, duration) => clamp((t - start) / duration, 0, 1);
const out = (p) => 1 - (1 - p) ** 3;
const hash = (n) => {
  let x = Math.sin(n * 172.48 + 3.8) * 48892;
  return x - Math.floor(x);
};
const plates = [];
// Full-bleed KO art. Keep both lines clear of the action and the result overlay.
function illustratedFinish(img, t, title, line, color) {
  const p = progress(t, 0, 0.48);
  const w = 1280 * (1 + 0.04 * p);
  rect(0, 0, 1280, 720, ink);
  c.save();
  c.globalAlpha = p;
  c.drawImage(img, 640 - w / 2, 0, w, (w * img.height) / img.width);
  rect(0, 360, 1280, 360, grad(375, 618, '#05132b00', '#040b1b'));
  c.shadowColor = '#03091b';
  c.shadowBlur = 9;
  txt(title, 640, 525, 26, color, 'center', true);
  c.globalAlpha = progress(t, 0.38, 0.5);
  txt(line, 640, 588, 32, white, 'center', true);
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
