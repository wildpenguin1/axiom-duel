'use strict';
const falls = [
  [45, 14, 376, 465],
  [458, 63, 759, 465],
  [890, 0, 1182, 450],
  [41, 489, 396, 771],
  [397, 534, 810, 752],
  [830, 644, 1254, 769],
  [3, 922, 441, 1246],
  [455, 894, 782, 1249],
  [878, 785, 1190, 1254],
];
// Forehead anchors in the sprite's original cell coordinates. The sweep inherits
// the same head rotation, mirroring and walk frame as the character.
function reflection(img, i, foot, u) {
  if (u <= 0 || u >= 1) return;
  const center = (img === images.vnCommand ? [191, 186, 167, 167] : [212, 210, 208, 206, 219, 218, 216, 216])[
    i
  ];
  if (!center) return;
  c.save();
  c.translate(center - 181, 21 - foot);
  c.rotate(0.48);
  c.beginPath();
  c.ellipse(0, 0, 10.4, 6.7, 0, 0, tau);
  c.clip();
  c.globalAlpha *= Math.sin(pi * u) ** 0.72;
  const x = u * 23 - 12;
  const g = c.createRadialGradient(x, 0, 0, x, 0, 12);
  g.addColorStop(0, '#fffffd');
  g.addColorStop(0.42, '#fff49c');
  g.addColorStop(1, '#ffbf3d00');
  rect(-12, -8, 24, 16, g);
  c.beginPath();
  c.moveTo(x - 9, -1);
  c.quadraticCurveTo(x, -9, x + 10, -1);
  c.quadraticCurveTo(x, -5, x - 9, -1);
  c.fillStyle = '#fff';
  c.fill();
  ring(x, 0, 4.2, 2.7, null, 0, '#fff');
  c.restore();
}
function pose(img, i, x, y, d, s = 1, angle = 0, shine = 0) {
  const fall = img === images.vnFall;
  const l = (i % 4) * 362,
    t = Math.floor(i / 4) * 362;
  const [a, b, r, h] = fall ? falls[i] : [l, t, l + 362, t + 362];
  const k = s * (fall ? 0.452 : img === images.vnStride ? 0.58 : 0.59);
  const foot = fall ? h - b - 4 : img === images.vnStride ? 356 : 351;
  c.save();
  c.translate(x, y);
  c.rotate(angle * d);
  c.scale(d * k, k);
  c.drawImage(img, a, b, r - a, h - b, (a - r) / 2, -foot, r - a, h - b);
  if (shine) reflection(img, i, foot, shine);
  c.restore();
}
function machine(i, x, y, w, d = 1, angle = 0) {
  const ry = [212, 220, 220, 625, 625, 629, 1016, 1032, 1034][i];
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(d, 1);
  c.drawImage(
    images.vnMachine,
    (i % 3) * 418,
    Math.floor(i / 3) * 418,
    418,
    418,
    -w / 2,
    ((Math.floor(i / 3) * 418 - ry) * w) / 418,
    w,
    w,
  );
  c.restore();
}
function draw(f) {
  const { x, y, z, d, a } = f,
    t = a?.t || 0,
    base = y - z;
  ring(x, y, 56, 10, f.id ? red : blue, 2, '#07122177');
  c.save();
  if (f.wake || f.rising || f.escapeSafe) c.globalAlpha *= 0.56;
  const phase = (game.t + f.id * 2.7) % 10.6;
  const flash = (phase < 5 ? phase - 1.45 : phase - 7.18) / 0.34;
  const stance = (i, h = 0, r = 0) => pose(images.vnStride, i, x, base - h, d, 1, r, i < 8 ? flash : 0);
  const hand = (i, r = 0) => pose(images.vnCommand, i, x, base, d, 1, r, i < 4 ? flash : 0);
  if (f.down || f.rising || f.stun || f.juggled || f.held) {
    const i = f.down
      ? 5
      : f.rising
        ? f.rising > 0.18
          ? 6
          : 7
        : f.juggled
          ? f.vz > 180
            ? 2
            : f.vz < -100
              ? 4
              : 3
          : f.combo % 2
            ? 1
            : 0;
    pose(images.vnFall, i, x, base, d);
  } else if (f.victory != null) stance(f.victory < 0.32 ? 10 : 11);
  else if (a?.k === 'dodge' || a?.k === 'escape')
    stance(t < a.len * 0.5 ? 8 : 9, Math.sin((pi * t) / a.len) * 8);
  else if (a?.k === 'atk') {
    const u = t / a.len,
      j = t - a.at;
    const move = a.turn === 'up' || a.turn === 'lift' ? 6 : a.turn === 'back' ? 7 : a.turn === 'down' ? 5 : 2;
    const list = [
      [1, 2, 2, 1],
      [3, 3, 4, 4],
      [4, move, move, 3],
      [7, 8, 8, 9],
      [9, 9, 10, 11],
    ][a.n - 1];
    hand(
      list[j < -0.046 ? 0 : j < -0.012 ? 1 : u < 0.78 ? 2 : 3],
      Math.sin(u * pi) * 0.05 * (a.n % 2 ? 1 : -1),
    );
  } else if (a) hand(a.done ? 10 : 9);
  else if (f.polish) hand(11);
  else if (f.moving) stance(Math.floor(f.walk * 12) % 8);
  else if (f.coding) hand(3, 0.014 * Math.sin(game.t * 4));
  else if (f.programs?.some((p) => p.k === 5 && !p.step)) hand(4);
  else if (f.writing) hand(f.writing > 0.17 ? 3 : 4);
  else if (f.programs?.some((p) => p.t < 0.25)) hand(8);
  else hand(0, 0.009 * Math.sin(game.t * 3.3));
  c.restore();
}
module.exports = { draw, pose, machine };
