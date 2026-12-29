'use strict';
const { clamp, field } = require('../../core/rules.js');
const { bell: b } = require('./config.js');

// Guided and ordinary waves share one origin, one damage budget and one return.
// Once a wave leaves the default arc, keep its live coordinates on every transition.
function turn(w) {
  w.back = true;
  w.turnX = w.x;
  w.turnY = w.y;
  w.d = Math.sign(w.x - w.start) || w.d;
  w.leg = Math.max(0.24, Math.hypot(w.x - w.start, w.y - w.origin.y) / b.pursuitSpeed);
  w.end = w.x;
  w.flight = w.leg;
  w.next = w.flight + b.interval;
  w.front = 0;
}
function guide(w, o, dt) {
  w.routed = true;
  const speed = b.pursuitSpeed;
  w.flight += dt;
  if (w.back) {
    const u = clamp((w.flight - w.leg) / w.leg, 0, 1);
    const mix = u * u * (2 - u);
    w.x = w.turnX + (w.start - w.turnX) * mix;
    w.y = w.turnY + (w.origin.y - w.turnY) * mix;
    w.front = -Math.min(1, u * 5);
    return;
  }
  if (w.tracking) {
    // Continue through the opponent until the trailing shoulder passes them.
    if (!w.passing || Math.abs(o.x - w.x) > b.radius + 20)
      w.d = Math.sign(o.x - w.x) || w.d;
    w.end = clamp(o.x + w.d * b.radius, field.left, field.right);
    const dx = w.end - w.x, dy = o.y - w.y;
    const distance = Math.hypot(dx, dy);
    const step = speed * dt * (w.passing ? 0.54 : 1);
    const mix = Math.min(1, step / (distance || 1));
    w.x += dx * mix;
    w.y += dy * mix;
    const close = Math.abs(o.x - w.x) <= b.radius + 1e-6 && Math.abs(o.y - w.y) <= b.width;
    w.passing = close;
    w.tail = close && distance <= step + 1e-6;
    w.leg = w.flight + Math.max(0.25, distance / speed);
    if (w.tail) turn(w);
  } else {
    // Losing the field never teleports the rider or grants another 420 units.
    const end = clamp(w.start + w.d * b.reach, field.left, field.right);
    const left = Math.max(0, (end - w.x) * w.d);
    w.x += w.d * Math.min(left, speed * dt);
    w.end = end;
    w.leg = w.flight + left / speed;
    w.front = Math.min(1, left / 95);
    if (left <= speed * dt) turn(w);
  }
}
module.exports = { guide };
