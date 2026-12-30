'use strict';
const { slot, move, near, face, strike, trail, point } = require('./forms.js');
const shots = require('../../core/projectiles.js');
const bullet = shots.define('darwin.shot'),
  blade = shots.define('darwin.leaf');
// Rows follow the skill table in forms.js. Each strike has its own active
// time, reach, damage and recovery. The third beat belongs to the old
// stage all the way through recovery, even after the skill buttons change.

const chains = [
  // Capsid jab, flagellum backfist, palm burst
  [
    [0.09, 196, 95, 0.26],
    [0.11, 191, 105, 0.27],
    [0.14, 208, 145, 0.31],
  ],
  // Fin, tail, mantis club
  [
    [0.084, 194, 93, 0.25],
    [0.11, 208, 109, 0.27],
    [0.14, 217, 149, 0.32],
  ],
  // Webbed hand, frog kick, snapping jaw
  [
    [0.096, 196, 98, 0.26],
    [0.116, 215, 112, 0.28],
    [0.142, 212, 144, 0.315],
  ],
  // Feather blade, talon kick, wing uppercut
  [
    [0.09, 197, 96, 0.25],
    [0.12, 206, 110, 0.28],
    [0.15, 208, 145, 0.31],
  ],
  // Flint, hammer, rifle
  [
    [0.092, 196, 98, 0.26],
    [0.12, 203, 117, 0.28],
    [0.17, 450, 195, 0.38],
  ],
  // Kelp lash, fungal palm, tide
  [
    [0.09, 198, 93, 0.26],
    [0.115, 192, 105, 0.28],
    [0.14, 212, 143, 0.31],
  ],
  // Coiled fern, bark elbow, timber thrust
  [
    [0.09, 197, 95, 0.26],
    [0.12, 184, 118, 0.28],
    [0.15, 218, 150, 0.325],
  ],
  // Rosebud, fruit hook, rising bloom
  [
    [0.09, 198, 95, 0.26],
    [0.115, 199, 110, 0.27],
    [0.15, 210, 145, 0.31],
  ],
  // Grass sweep, sickle, wind blade
  [
    [0.085, 196, 95, 0.25],
    [0.11, 202, 113, 0.27],
    [0.17, 450, 195, 0.38],
  ],
];
// Anticipation, drive and braking are anchored to the attack clock. A step
// commits in the facing direction even on a whiff. Never home onto another lane.
const strides = [
  [72, 64, 94],
  [87, 99, 105],
  [77, 116, 126],
  [92, 110, 123],
  [82, 92, 0],
  [68, 80, 84],
  [72, 94, 81],
  [74, 86, 97],
  [84, 89, 0],
];
function closeX(mover, target, amount, stop) {
  const gap = target.x - mover.x;
  point(mover, mover.x + Math.sign(gap) * Math.min(amount, Math.max(0, Math.abs(gap) - stop)), mover.y);
}
function drive(f, o, a) {
  const t = Math.min(1, Math.max(0, (a.t - a.approach) / (a.at - a.approach)));
  const next = strides[a.form][a.n - 1] * t * t * (3 - 2 * t);
  let travel = next - a.distance;
  a.distance = next;
  if (Math.abs(f.y - o.y) <= 44) {
    const gap = (o.x - f.x) * f.d;
    if (gap >= 0) travel = Math.min(travel, Math.max(0, gap - 105));
  }
  point(f, f.x + f.d * travel, f.y);
}
function start(g, f) {
  // Steps 1 and 2 wind up. The third strike repeats across forms until the
  // shared release window expires or another action breaks the string.
  const step = g.basicStep(f, 4),
    n = Math.min(step, 3),
    phase = f.evo || 1,
    form = slot(f, phase);
  const [at, reach, dmg, len] = chains[form][n - 1],
    link =
      step === 4 && f.link && f.attackGap < f.character.restartGap && Math.abs(g.f[1 - f.id].y - f.y) <= 44;
  f.link = false;
  f.seq = n;
  f.chain = 0;
  const o = g.f[1 - f.id];
  const approach = link ? Math.max(0, Math.abs(o.x - f.x) - 96) / 1900 : 0;
  move(g, f, 'atk', len + approach, at + approach, {
    n,
    distance: 0,
    flowing: step === 4,
    phase,
    form,
    reach,
    dmg: Math.round(dmg * (n === 3 ? 1.2 : 1.1)),
    approach,
    link,
  });
  return true;
}
function ranged(g, f, o, a) {
  const leaf = f.flora;
  if (!a.p) {
    a.p = shots.launch(f, leaf ? blade : bullet, { d: f.d });
    trail(f, leaf ? 'grass' : 'shot', f.x, f.y, 92, leaf ? 0.3 : 0.24, { w: a.reach });
    g.emit('dartD', f);
  }
  const p = a.p,
    x = p.x,
    step = leaf ? Math.min(a.reach, Math.max(0, (a.t - a.at) * 2300 + 20)) : a.reach;
  if (!shots.advance(g, p, p.origin.x + p.d * step, p.y)) return;
  const touch = (q) => Math.abs(q.y - p.y) <= 44 && (q.x - x) * p.d >= -24 && (q.x - p.x) * p.d <= 0;
  g.strikeProps(f, touch, a.dmg, p);
  if (!touch(o)) {
    if (step < a.reach) {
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
    if (Math.abs(o.y - f.y) > 44 || !o.stun || o.safe || o.forced || o.down || o.held) {
      a.link = false;
    } else {
      f.d = face(f, o);
      if (f.flora) closeX(o, f, 2050 * dt, 88);
      else closeX(f, o, 2050 * dt, 88);
    }
  }
  if (!a.done && !a.link) drive(f, o, a);
  if (a.done || a.t + 1e-8 < a.at) return;
  a.done = true;
  if (!a.fired) {
    a.fired = true;
    if (a.n === 3) {
      f.evo = (a.phase % 5) + 1;
      f.formCue = .78;
      g.emit('adapt', f, a.n);
    }
  }
  if (a.phase === 5 && a.n === 3) return ranged(g, f, o, a);
  const close = (q) => near(f, q, a.reach, 44);
  // A forward step can cross a stationary seedling before contact. Sweep
  // scenery from the planted foot, without extending a fighter's rear hitbox.
  g.strikeProps(
    f,
    (p) => close(p) || (!a.link && near({ x: a.sx, y: f.y, d: f.d }, p, (f.x - a.sx) * f.d, 44)),
    a.dmg,
  );
  trail(f, 'basicSwipe', f.x, f.y, f.z, 0.255, { n: a.n, phase: a.phase, w: a.reach, form: a.form });
  if (!close(o)) return;
  const upper = a.n === 3 && a.phase === 4;
  const opts = {
    skill: false,
    stun: 0.5,
    high: true,
    push: a.phase === 5 && a.n === 2 ? 195 : 32,
    vz: upper ? 550 : 0,
  };
  if (!strike(g, f, o, a.dmg, opts, a)) return;
  // Finish a short string within reach of the next opener. The hammer
  // and sickle make a little space for the final projectile instead.
  if (a.n === 3) closeX(o, f, 55, 80);
  if (f.flora && f.reclaim > 0 && a.phase > 1 && a.phase < 5) {
    closeX(o, f, 42, 78);
    f.reclaim = 0;
  }
  if (f.mark > 0) {
    f.mark = 0;
    closeX(o, f, 78, 74);
    trail(f, 'spark', o.x, o.y, 60);
  }
}
module.exports = { start, tick };
