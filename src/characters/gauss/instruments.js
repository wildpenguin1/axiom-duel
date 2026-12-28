'use strict';
// Brass fittings share dimensions between the hand props, HUD and attack silhouettes.
function compass(length, spread) {
  c.save();
  for (const side of [-1, 1]) {
    c.save();
    c.rotate(side * spread);
    const w = length * 0.056;
    path(
      [
        [-w, 0],
        [w, 0],
        [w * 0.6, length * 0.78],
        [-w * 0.6, length * 0.78],
      ],
      grad(0, length, '#fff6ad', '#a95315'),
      '#4d270f',
      1.6,
    );
    path(
      [
        [0, 0],
        [0, length * 0.78],
      ],
      null,
      '#fff2aa',
      1.5,
    );
    path(
      [
        [-w * 0.55, length * 0.78],
        [w * 0.55, length * 0.78],
        [0, length],
      ],
      side === 1 ? '#e7ffff' : '#2e2831',
      '#f9c770',
      1,
    );
    c.restore();
  }
  const reach = length * 0.42 * Math.tan(spread);
  rect(-reach, length * 0.42, reach * 2, 2, gold);
  ring(0, 0, length * 0.104, length * 0.104, '#ffe3a1', 1.4, '#904212');
  ring(0, 0, length * 0.047, length * 0.047, '#ffeab7', 1, gold);
  c.restore();
}
function protractor(r) {
  c.save();
  c.beginPath();
  c.arc(0, 0, r, Math.PI, 2 * Math.PI);
  c.lineTo(-r, 0);
  c.strokeStyle = '#643316';
  c.lineWidth = r * 0.27;
  c.stroke();
  c.strokeStyle = '#f1b348';
  c.lineWidth = r * 0.21;
  c.stroke();
  c.strokeStyle = '#fff2bb';
  c.lineWidth = 1.4;
  c.stroke();
  for (let j = 0; j <= 36; j++) {
    c.save();
    c.rotate((j * Math.PI) / 36);
    rect(-r - 2, -0.6, j % 3 ? 3 : 6, 1.25, '#401b11');
    c.restore();
  }
  ring(0, 0, r * 0.13, r * 0.13, paper, 1, '#b6692b');
  c.restore();
}
function star(x, y, size, color) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  path(
    [
      [-1, 0],
      [-0.14, -0.13],
      [0, -1.6],
      [0.14, -0.13],
      [1, 0],
      [0.14, 0.13],
      [0, 1.6],
      [-0.14, 0.13],
    ],
    color,
  );
  c.restore();
}
module.exports = { compass, protractor, star };
