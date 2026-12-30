'use strict';
const { clamp, field } = require('../../core/rules.js');
const colors = ['#51eaff', '#b887ff'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const at = (x, y) => ({ x: clamp(x, field.left, field.right), y: clamp(y, field.top, field.bottom) });
const point = (f) => ({ x: f.x, y: f.y });
function trail(f, kind, p, q = p, len = 0.18, color = colors[0]) {
  f.volts.push({ kind, p: point(p), q: point(q), len, t: 0, color });
}
function line(start, end) {
  return [
    { ...point(start), s: 0 },
    { ...point(end), s: dist(start, end) },
  ];
}
function append(route, p) {
  const last = route[route.length - 1],
    d = dist(last, p);
  if (d < 0.001) return;
  route.push({ ...point(p), s: last.s + d });
}
// Swept test in the arena's ground plane. Depth and screen height are distinct.
function crosses(p, q, o, w, h) {
  const x = (o.x - p.x) / w,
    y = (o.y - p.y) / h,
    dx = (q.x - p.x) / w,
    dy = (q.y - p.y) / h;
  const u = clamp((x * dx + y * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return (x - u * dx) ** 2 + (y - u * dy) ** 2 <= 1;
}
function spawn(f, route, arc = false, finisher = false) {
  for (const e of f.phases) trail(f, 'fade', e, e, 0.15, e.color);
  const length = route[route.length - 1].s;
  f.phases = colors.map((color, i) => ({
    ...point(route[0]),
    route,
    length,
    arc,
    finisher,
    color,
    third: i === 1,
    age: 0,
    delay: 0.35 * (1 + i),
    span: clamp(length / 2650, 0.105, 0.88),
    s: 0,
    index: 1,
    d: f.d,
    hit: false,
  }));
}
function outbound(g, f, o, e, to) {
  while (e.index < e.route.length) {
    const end = e.route[e.index],
      start = e.route[e.index - 1];
    const u = clamp((to - start.s) / (end.s - start.s || 1), 0, 1);
    const q = { x: start.x + (end.x - start.x) * u, y: start.y + (end.y - start.y) * u };
    if (!e.hit && crosses(e, q, o, 60, 33)) shock(g, f, o, e);
    if (q.x !== e.x) e.d = Math.sign(q.x - e.x);
    Object.assign(e, q);
    if (end.s > to) break;
    e.index++;
  }
  if (to >= e.length && e.finisher && !e.hit && crosses(e, e, o, 132, 33)) shock(g, f, o, e);
  if (to >= e.length && e.arc && !e.burst) {
    e.burst = true;
    trail(f, 'nova', e, e, 0.23, e.color);
    if (!e.hit && crosses(e, e, o, 154, 68)) shock(g, f, o, e);
  }
}
function shock(g, f, o, e) {
  e.hit = true;
  g.hurt(
    f,
    o,
    e.third ? 132 : 75,
    { high: true, origin: e, fromX: e.x, stun: e.third ? 0.52 : 0.34, push: 32, vz: e.third ? 425 : 0 },
    null,
  );
}
function tick(g, f, dt) {
  const o = g.f[1 - f.id];
  f.parryCD = Math.max(0, f.parryCD - dt);
  f.volts = f.volts.filter((v) => (v.t += dt) < v.len);
  if (f.reverse && f.a?.k !== 'surge' && (f.reverse.left -= dt) <= 1e-8) f.reverse = null;
  // Resolve outside the source's active hit callback, which can still be using its action.
  if (f.discharge) {
    const p = f.discharge;
    f.discharge = null;
    trail(f, 'bolt', p, o, 0.25, '#ffde89');
    g.hurt(f, o, 280, { exact: true, high: true, stun: 0.4, push: 0, origin: p, retaliation: true }, null);
    if (g.end) return;
  }
  for (const e of f.phases) {
    e.age += dt;
    const t = e.age - e.delay;
    if (t < 0) continue;
    if (!e.back) {
      e.s = Math.min(e.length, (t / e.span) * e.length);
      outbound(g, f, o, e, e.s);
      if (t >= e.span) {
        e.back = true;
        e.index = e.route.length - 1;
      }
      if (g.end) return;
    } else {
      // Return is purely defensive. Lifetime, not arrival, causes dissipation.
      const u = (t - e.span) / 0.8;
      if (u >= 1) {
        e.dead = true;
        trail(f, 'fade', e, e, 0.16, e.color);
        continue;
      }
      e.s = e.length * (1 - u);
      while (e.index > 1 && e.route[e.index - 1].s > e.s) e.index--;
      const a = e.route[e.index - 1],
        b = e.route[e.index];
      const k = clamp((e.s - a.s) / (b.s - a.s || 1), 0, 1);
      e.d = Math.sign(a.x - b.x) || e.d;
      e.x = a.x + (b.x - a.x) * k;
      e.y = a.y + (b.y - a.y) * k;
    }
  }
  f.phases = f.phases.filter((e) => !e.dead);
}
function select(f) {
  if (f.parryCD > 1e-7) return;
  const aim = Math.hypot(f.dx, f.dy) > 0.2;
  let best,
    score = -Infinity;
  for (const e of f.phases) {
    const r = dist(f, e);
    if (r < 45) continue;
    const dot = aim ? ((e.x - f.x) * f.dx + (e.y - f.y) * f.dy) / r : 0;
    const rank = r + Math.max(0, dot) * 5000;
    if (rank > score) {
      score = rank;
      best = e;
    }
  }
  return best;
}
function parry(g, f, o, opts) {
  if (
    f.a?.k !== 'atk' ||
    f.a.t >= 0.15 ||
    opts.grab ||
    opts.lock ||
    opts.periodic ||
    opts.retaliation ||
    f.stun ||
    f.held
  )
    return false;
  const e = select(f);
  if (!e) return false;
  const p = point(f);
  f.phases = f.phases.filter((v) => v !== e);
  f.parryCD = 3;
  f.discharge = p;
  f.x = e.x;
  f.y = e.y;
  f.d = Math.sign(o.x - f.x) || f.d;
  f.a = null;
  f.seq = f.queue = f.chain = 0;
  trail(f, 'bolt', p, f, 0.22, e.color);
  trail(f, 'fade', p, p, 0.19, e.color);
  g.emit('phaseT', f);
  return true;
}
module.exports = { at, point, dist, line, append, crosses, spawn, tick, trail, select, parry };
