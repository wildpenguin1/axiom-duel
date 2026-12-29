'use strict';
const { move, near, face, strike, trail, toward } = require('./forms.js');
const shots = require('../../core/projectiles.js');
const bullet = shots.define('darwin.shot'),
  blade = shots.define('darwin.leaf');
const steps = [
  [0.09, 154, 95, 0.26],
  [0.11, 148, 105, 0.27],
  [0.13, 150, 120, 0.3],
  [0.15, 164, 145, 0.31],
  [0.17, 172, 195, 0.38],
];
function start(g, f) {
  const n = g.basicStep(f, 5),
    phase = (f.evo % 5) + 1;
  const [at, reach, dmg, len] = steps[n - 1],
    link = f.link && f.attackGap < 0.15;
  f.link = false;
  f.seq = n;
  f.chain = 0;
  const o = g.f[1 - f.id];
  const approach = link ? Math.max(0, Math.abs(o.x - f.x) - 96) / 1900 : 0;
  move(g, f, 'atk', len + approach, at + approach, { n, phase, reach, dmg, approach, link });
  return true;
}
function ranged(g, f, o, a) {
  const leaf = f.flora;
  if (!a.p) {
    a.p = shots.launch(f, leaf ? blade : bullet, { d: f.d });
    trail(f, leaf ? 'grass' : 'shot', f.x, f.y, 92, 0.24, { w: 360 });
    g.emit('dartD', f);
  }
  const p = a.p,
    x = p.x,
    step = leaf ? Math.min(360, Math.max(0, (a.t - a.at) * 2300 + 20)) : 360;
  if (!shots.advance(g, p, p.origin.x + p.d * step, p.y)) return;
  const touch = (q) => Math.abs(q.y - p.y) <= 24 && (q.x - x) * p.d >= -24 && (q.x - p.x) * p.d <= 0;
  g.strikeProps(f, touch, a.dmg, p);
  if (!touch(o)) {
    if (step < 360) {
      a.done = false;
      a.len = Math.max(a.len, a.t + 0.16);
    }
    return;
  }
  const end = f.lastV;
  if (
    !strike(
      g,
      f,
      o,
      a.dmg,
      {
        skill: false,
        projectile: p,
        high: true,
        stun: 0.64,
        vz: end ? -670 : 0,
        pin: !end,
        push: end ? 480 : 0,
      },
      a,
    )
  )
    return;
  if (end) {
    o.z = Math.max(6, o.z);
    o.juggled = true;
    o.bounce = o.hang = 0;
    o.vz = -720;
    a.len = a.t + 0.38;
    f.link = false;
  } else {
    f.lastV = true;
    f.link = true;
    a.len = a.t + 0.125;
  }
}
function tick(g, f, o, a, dt) {
  if (a.link && a.t <= a.at) {
    if (!o.stun || o.safe || o.forced || o.down || o.held) {
      a.link = false;
    } else {
      f.d = face(f, o);
      if (f.flora) toward(o, f, 2050 * dt, 88);
      else toward(f, o, 2050 * dt, 88);
    }
  }
  if (a.done || a.t + 1e-8 < a.at) return;
  a.done = true;
  if (!a.fired) {
    a.fired = true;
    f.evo = a.phase;
    g.emit('adapt', f, a.n);
  }
  if (f.evo === 5) return ranged(g, f, o, a);
  const close = (q) => near(f, q, a.reach, 32);
  g.strikeProps(f, close, a.dmg);
  trail(f, 'swipe', f.x, f.y, f.z, 0.21, { n: a.n, phase: f.evo, w: a.reach });
  if (!close(o)) return;
  const last = a.n === 5;
  const opts = {
    skill: false,
    stun: 0.5,
    high: true,
    push: 32,
    vz: last ? -1150 : a.n === 4 ? 550 : 0,
    bounce: last ? 406 : 0,
  };
  if (!strike(g, f, o, a.dmg, opts, a)) return;
  if (last) {
    o.z = Math.max(6, o.z);
    o.juggled = true;
  }
  if (a.n === 3) toward(o, f, 36, 80);
  if (f.evo > 1) {
    if (!f.flora && f.dx * f.d > 0.1) toward(f, o, 42, 78);
    if (f.flora && f.reclaim > 0) {
      toward(o, f, 42, 78);
      f.reclaim = 0;
    }
  }
  if (f.mark > 0) {
    f.mark = 0;
    toward(o, f, 78, 74);
    trail(f, 'spark', o.x, o.y, 60);
  }
}
module.exports = { start, tick };
