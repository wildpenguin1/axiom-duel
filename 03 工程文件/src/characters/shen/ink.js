'use strict';
const { glyph } = require('./book.js');
const colors = ['#ff8950', '#70dfff', '#ffec93', '#91efcf', '#ffad62', '#8cf8fa', '#bfe787', '#e5acfa'];
function bronze(x, y, r, spin = 0, flash = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(spin);
  const brass = grad(-r, r, '#fff2ae', '#96491f');
  ring(0, 0, r, r, '#301c1c', 3, brass);
  ring(0, 0, r * 0.928, r * 0.928, '#f9c264', 1, '#193839');
  ring(0, 0, r * 0.772, r * 0.772, brass, r * 0.045, grad(-r, r, flash ? '#fffbd6' : '#9aefe2', '#12334f'));
  for (let j = 0; j < 32; j++) {
    c.rotate(tau / 32);
    rect(-r * 0.015, -r * 0.91, r * 0.03, r * (j % 4 ? 0.069 : 0.135), j % 4 ? '#ffdfa1' : '#82fff9');
  }
  c.save();
  c.rotate(-0.24);
  for (let j = 0; j < 3; j++)
    ring(0, 0, r * (0.36 + 0.078 * j), r * (0.61 - 0.1 * j), '#ffdf9c96', 1, null, j * 1.06);
  ring(0, 0, r * 0.12, r * 0.12, '#ffeab3', 2, '#101c2b');
  c.restore();
  c.restore();
}
// Both sheets are laid out as nine square paintings with a three-pixel safety inset.
function cell(sheet, n, r) {
  const side = sheet.width / 3;
  c.drawImage(
    sheet,
    (n % 3) * side + 3,
    Math.floor(n / 3) * side + 3,
    side - 6,
    side - 6,
    -r,
    -r,
    2 * r,
    2 * r,
  );
}
function icon(f, i, r) {
  const chapter = f.guidePage > 0 && i < 4;
  const tile = chapter
    ? (f.guidePage - 1) * 4 + i
    : [
        0,
        f.oneHeld || f.a?.k === 'bronze' ? 2 : 1,
        f.follow ? 5 : f.hold || f.a?.k === 'strings' ? 4 : 3,
        6,
        f.stun || f.held ? 8 : 7,
      ][i];
  c.save();
  ring(0, 0, r, r);
  c.clip();
  cell(chapter ? images.skChapters : images.skArts, tile, r);
  ring(0, 0, r - 1, r - 1, '#251321e6', 2);
  ring(0, 0, r - 3, r - 3, chapter ? colors[tile] : '#ffe0a0c9', 1.1);
  if (!chapter && (i === 1 || i === 2) && !(i === 2 && f.follow)) {
    // In the guide the inset shows the alternate long press. While charging
    // in combat the whole icon switches, leaving room for the progress arc.
    const preview = f.guidePage === 0;
    if (preview) {
      c.translate(r * 0.48, r * 0.36);
      const size = r * 0.39;
      ring(0, 0, size, size, '#ffeac2', 3);
      c.clip();
      cell(images.skArts, i === 1 ? 2 : 4, size);
    }
  }
  c.restore();
}
function resource(f) {
  const y = game.train ? 162 : 107,
    x = f.id ? 1017 : 263;
  c.save();
  c.translate(x, y);
  rect(-77, -17, 154, 34, '#1c1423de');
  rect(-75, -15, 150, 30, '#f5deb7');
  rect(-74, -14, 148, 28, '#29282b');
  for (const j of [-1, 1]) rect(j * 75 - 3, -20, 6, 40, '#ffcd82');
  for (let i = 0; i < 4; i++) {
    const n = f.pages[i],
      px = -54 + i * 36;
    if (i) rect(px - 18, -12, 1, 24, '#facc8173');
    if (n == null) {
      ring(px, 0, 3, 3, '#d9be81', 1);
      continue;
    }
    c.save();
    c.translate(px, 0);
    if (i === f.pages.length - 1 && f.sealTime > 0.75) {
      const u = (1.1 - f.sealTime) / 0.35;
      c.scale(0.3 + 0.7 * Math.min(1, 2 * u), 1 + 0.27 * Math.sin(pi * u));
    }
    txt(glyph[n], 0, 1, 22, colors[n], 'center', true);
    c.restore();
  }
  if (f.mark)
    txt(
      (f.mark.sound ? '共振 ' : '高温 ') + f.mark.left.toFixed(1),
      f.id ? -125 : 125,
      0,
      17,
      f.mark.sound ? '#8cffec' : '#ffce80',
    );
  c.restore();
}
module.exports = { bronze, colors, icon, resource };
