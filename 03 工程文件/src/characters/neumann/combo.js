'use strict';
const { field, clamp, resists, protectedNow } = require('../../core/rules.js');
const frames = [
  [0.21, 0.084, 100, 178],
  [0.25, 0.109, 110, 202],
  [0.3, 0.131, 130, 209],
  [0.32, 0.12, 140, 213],
  [0.42, 0.18, 220, 243],
];
const X = (x) => clamp(x, field.left, field.right),
  Y = (y) => clamp(y, field.top, field.bottom);
// During the second hit and third windup the stick selects a throw, not a facing.
// A short flick stays selected after returning to neutral. A new direction overrides it.
function branch(f, d) {
  if (Math.abs(f.dy) > 0.42) return f.dy < 0 ? 'up' : 'down';
  if (Math.abs(f.dx) > 0.22) return f.dx * d < 0 ? 'back' : 'push';
  return '';
}
const chainTime = 0.52;
function confirmed(f, o) {
  return f.bus && f.bus.n === f.seq && o.stun > 0 && !o.held && !o.down && !protectedNow(o);
}
function canFollow(f, o) {
  const grace = f.seq === 4 ? 0.14 : 0.2;
  return f.seq >= 2 && f.seq <= 4 && f.chain >= chainTime - grace - 1e-8 && confirmed(f, o);
}
function holdFacing(f, o) {
  if (!canFollow(f, o)) return false;
  if (f.seq === 2) f.branchTurn = branch(f, f.branchD) || f.branchTurn;
  return true;
}
function begin(g, f) {
  const o = g.f[1 - f.id];
  // Button release is timed from impact (including hit stop). For confirmed
  // redirects allow a deliberate tap after recovery, within the defender's stun.
  const linked = f.chain && confirmed(f, o);
  const n = canFollow(f, o) ? f.seq + 1 : g.basicStep(f, 5);
  const [len, at, power, reach] = frames[n - 1];
  if (n === 3) f.d = f.branchD || f.d;
  else if (linked && n > 1) f.d = Math.sign(o.x - f.x) || f.bus.d;
  const turn = n === 3 ? branch(f, f.d) || f.branchTurn || 'lift' : '';
  const target = linked && n >= 3 ? { x: f.bus.x, y: f.bus.y } : null;
  f.seq = n;
  f.chain = 0;
  f.bus = null;
  f.branchTurn = '';
  f.branchD = 0;
  g.act(f, 'atk', len, at, { n, power, reach, turn, target, sx: f.x, d: f.d });
  return true;
}
function finish(f, a) {
  f.chain = chainTime;
  if (a.n === 2) {
    f.branchD = a.d;
    f.branchTurn = a.buffer || '';
  }
}
function shift(f, o, a) {
  const d = a.d;
  let x = o.x,
    y = o.y;
  if (a.n === 2) x = f.x + 95 * d;
  if (a.turn === 'up') y -= 100;
  if (a.turn === 'down') y += 100;
  if (a.turn === 'push') x += 144 * d;
  if (a.turn === 'back') x = f.x - 119 * d;
  x = X(x);
  y = Y(y);
  if (a.n === 2 || a.n === 3) {
    // At the rear wall the opponent can only slide as far as the boundary.
    // Use a small forward step to leave room for a real side switch.
    const step = a.turn === 'back' ? Math.max(0, 76 - (f.x - x) * d) : 0;
    a.drag = { x: o.x, y: o.y, toX: x, toY: y, step };
  }
  f.bus = { n: a.n, x, y, d: a.turn === 'back' ? -d : d };
}
function tick(g, f, o, a) {
  const j = a.t - a.at;
  if (a.n === 2 && j >= -1e-8) a.buffer = branch(f, a.d) || a.buffer;
  if (a.n === 3 && !a.done) a.turn = branch(f, a.d) || a.turn;
  if (a.n === 1 && !a.done) {
    const advance = Math.min(50, Math.max(0, (o.x - a.sx) * a.d - 93));
    f.x = X(a.sx + a.d * advance * (1 - Math.max(0, 1 - a.t / a.at) ** 2));
  }
  if (j >= -1e-8 && !a.done) {
    a.done = true;
    const touch = (q) => {
      const dx = (q.x - f.x) * a.d;
      const front = dx >= -26 && dx <= a.reach && Math.abs(q.y - f.y) <= 39;
      if (!a.target) return front;
      // The third punch keeps its regular hitbox. A brief step between taps
      // cannot make it lose the opponent just pulled in by the second.
      const near = Math.abs(q.x - a.target.x) <= 94 && Math.abs(q.y - a.target.y) <= 46;
      return a.n === 3 ? front || (q === o && o.stun > 0 && near) : near;
    };
    g.strikeProps(f, touch, a.power, a);
    a.tip = touch(o) ? { x: o.x, y: o.y } : a.target || { x: f.x + a.d * a.reach, y: f.y };
    g.emit('pressN', f, a.n);
    if (touch(o)) {
      const last = a.n === 5,
        opts = {
          high: true,
          stun: 0.55,
          pin: !last,
          push: last ? 405 : 0,
          vz: last ? 459 : a.turn === 'lift' ? 314 : a.turn === 'back' ? 300 : 0,
        };
      const hard = resists(o, opts),
        serial = o.recalled;
      if (
        g.hurt(f, o, a.power, opts) &&
        !g.end &&
        !last &&
        serial === o.recalled &&
        !o.forced &&
        !protectedNow(o) &&
        o.stun &&
        !hard
      )
        shift(f, o, a);
    }
  }
  const m = a.drag;
  if (m && o.stun && !o.held && !o.forced && !protectedNow(o)) {
    const u = clamp(j / 0.118, 0, 1),
      r = u * u * (3 - 2 * u);
    if (m.step) f.x = X(a.sx + a.d * m.step * r);
    o.x = m.x + (m.toX - m.x) * r;
    o.y = m.y + (m.toY - m.y) * r;
    if (u === 1) {
      a.drag = null;
      if (a.turn === 'back') f.d = -a.d;
    }
  }
}
module.exports = { begin, tick, finish, holdFacing, canFollow, confirmed };
