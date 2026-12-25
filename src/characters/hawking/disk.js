'use strict';
// Gravity fields and finisher.
function shadowDisk(x, y, r, t, tilt = -0.22, tint = null) {
  if (r < 0.1) return;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  glow(0, 0, 2.1 * r, tint || '#6587ef', tint ? 0.93 : 0.62);
  for (let i = 0; i < 8; i++) {
    ring(
      0,
      0,
      r * (1.06 + 0.019 * i),
      r * (1.06 + 0.019 * i),
      i % 2 ? '#ceeaff6a' : '#ffffff66',
      r * 0.028,
      null,
      i * 1.57 + t * (i % 2 ? 1 : -1),
      4,
    );
  }
  ring(0, 0, r, r, '#ffffff', Math.max(1.4, r * 0.05), '#01020a');
  const w = 3 * r;
  glow(0, 0, w, tint || '#94ccff', 0.96, 0.095);
  for (let i = 0; i < 13; i++) {
    const p = i / 13;
    const angle = t * (3 - p * 2) + i * 1.31;
    c.beginPath();
    c.ellipse(0, 0, r * (1.18 + 1.82 * p), r * (0.028 + 0.104 * p), 0, angle, angle + pi * 1.3);
    c.strokeStyle = i % 3 ? tint || '#d4e8ffd9' : '#fff';
    c.lineWidth = Math.max(1, r * 0.022);
    c.stroke();
  }
  path(
    [
      [-w, 0],
      [0, -r * 0.056],
      [w, 0],
      [0, r * 0.056],
    ],
    '#ffffff',
  );
  c.restore();
}
module.exports = shadowDisk;
