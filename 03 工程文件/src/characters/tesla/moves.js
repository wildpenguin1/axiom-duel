'use strict';
const { clamp, protectedNow, resists } = require('../../core/rules.js');
const { point, at, trail, append, line, crosses, spawn } = require('./phase.js');
const ultimate = require('./ultimate.js');
const steps = [90, 75, 180, 95, 320],
  power = [100, 115, 117, 138, 218];
function axis(f) {
  const n = Math.hypot(f.dx, f.dy);
  return n > 0.16 ? [f.dx / n, f.dy / n] : [f.d, 0];
}
function begin(g, f, k, n = 0, back = null) {
  const [x, y] = axis(f),
    start = point(f),
    w = n ? steps[n - 1] : k === 'breakdown' ? 455 : 445;
  const dest = back || at(f.x + w * x, f.y + w * y * (n ? 0.18 : k === 'surge' ? 0.22 : 0.7));
  const atTime = n ? [0.12, 0.13, 0.1, 0.14, 0.165][n - 1] : 0.06;
  const span = n ? [0.052, 0.055, 0.092, 0.064, 0.145][n - 1] : 0.17;
  const len = n ? [0.28, 0.29, 0.3, 0.32, 0.46][n - 1] : 0.31;
  f.d = Math.sign(dest.x - start.x) || f.d;
  g.act(f, k, len, atTime, { n, start, dest, span, back: !!back, d: f.d });
  if (!n) g.emit('dashT', f);
  return true;
}
function cast(g, f, key) {
  if (key === 'atk') {
    const n = g.basicStep(f, 5);
    f.seq = n;
    f.chain = 0;
    return begin(g, f, 'atk', n);
  }
  if (key === 'one') {
    const back = f.reverse;
    if (!back && f.cd[0]) return false;
    if (!back) f.cd[0] = 6;
    f.reverse = null;
    begin(g, f, 'surge', 0, back?.start);
    f.a.award = !!back?.awarded;
    return true;
  }
  if (key === 'two' && !f.cd[1]) {
    const [x, y] = axis(f),
      orb = at(f.x + 82 * x, f.y + 55 * y);
    f.cd[1] = 8;
    g.act(f, 'leader', 2.25, 0.05, { orb, route: line(f, orb), d: f.d });
    g.emit('chargeT', f);
    return true;
  }
  if (key === 'ult' && f.mp >= 4) {
    f.mp -= 4;
    return begin(g, f, 'breakdown');
  }
  return false;
}
function command(g, f, k) {
  const a = f.a;
  if (a?.k === 'leader' && k === 'two') {
    a.jump = true;
    return true;
  }
  if (a?.k === 'surge' && k === 'one' && !a.back) {
    a.returning = true;
    return true;
  }
  if ((a?.k === 'surge' || a?.n === 5) && !a.done && a.hit) return false;
}
function guide(g, f, o, a, dt) {
  const orb = a.orb;
  if (!a.jump) {
    Object.assign(orb, at(orb.x + f.dx * 830 * dt, orb.y + f.dy * 495 * dt));
    append(a.route, orb);
  }
  if (a.t < 0.09 || (!a.jump && a.t < a.len)) return;
  const saved = a.route;
  trail(f, 'bolt', f, orb, 0.24);
  Object.assign(f, point(orb));
  f.d = Math.sign(o.x - f.x) || f.d;
  g.act(f, 'impulse', 0.235, 0, { done: true });
  trail(f, 'nova', f, f, 0.33, '#a895ff');
  g.emit('impactT', f);
  const inside = (p) => crosses(f, f, p, 154, 68);
  g.strikeProps(f, inside, 340);
  if (inside(o) && g.hurt(f, o, 340, { high: true, skill: true, push: 38, stun: 0.54 }))
    spawn(f, saved, true);
}
function move(g, f, o, a) {
  const n = a.n,
    u = clamp((a.t - a.at) / a.span, 0, 1),
    prev = point(f);
  const path = a.dest;
  const s = 1 - (1 - u) ** 2;
  const pos = at(a.start.x + (path.x - a.start.x) * s, a.start.y + (path.y - a.start.y) * s);
  // Short steps stop at punching distance. Cross-up and finisher always pass through.
  if (n && n !== 3 && n !== 5 && Math.abs(o.y - pos.y) < 34 && (o.x - a.start.x) * a.d >= 0) {
    pos.x =
      a.d > 0
        ? Math.min(pos.x, Math.max(a.start.x, o.x - 73))
        : Math.max(pos.x, Math.min(a.start.x, o.x + 73));
  }
  Object.assign(f, pos);
  if (!a.started) {
    a.started = true;
    if (n) g.emit('stepT', f, n);
  }
  if (a.k === 'breakdown') return ultimate.contact(g, f, o, a, prev, u);
  const dash = !n || n === 3 || n === 5;
  const head = dash ? f : { x: f.x + f.d * 107, y: f.y };
  const test = (p) => crosses(prev, head, p, dash ? 57 : 29, dash ? 35 : 30);
  g.strikeProps(f, test, n ? power[n - 1] : a.back ? 236 : 316, a);
  if (!a.checked && test(o)) {
    a.checked = true;
    const flags = {
      high: true,
      skill: !n,
      stun: n === 5 ? 0.62 : 0.46,
      fromX: a.start.x,
      push: n === 2 ? 135 : n === 5 ? 71 : 32,
      vz: n === 4 ? 450 : n === 5 ? 480 : 0,
    };
    if (g.hurt(f, o, n ? power[n - 1] : a.back ? 236 : 316, flags, a)) {
      if (n === 5 || !n) {
        spawn(f, line(a.start, a.dest), false, n === 5);
        a.carry = n === 5 && !protectedNow(o) && !resists(o, flags) && o.stun > 0;
      }
    }
  }
  if (a.carry && o.stun && !o.held && !protectedNow(o) && !o.down) {
    Object.assign(o, at(f.x + a.d * 75, f.y));
    if (u === 1) {
      o.vz = 520;
      o.vx = 85 * a.d;
      o.juggled = true;
    }
  }
  if (u < 1) return;
  a.done = true;
  if (n === 3 || n === 5) f.d = Math.sign(o.x - f.x) || -a.d;
  if (a.k === 'surge' && !a.back) {
    f.reverse = { start: a.start, left: 2, duration: 2, awarded: a.award };
  }
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (a.k === 'leader') return guide(g, f, o, a, dt);
  if (!a.done && a.t >= a.at) move(g, f, o, a);
  if (f.a !== a || g.end) return;
  if (a.returning && a.done && f.reverse) {
    cast(g, f, 'one');
    return;
  }
  if (a.t >= a.len) {
    if (a.k === 'atk') f.chain = 0.52;
    f.a = null;
  }
}
module.exports = { cast, attack, command };
