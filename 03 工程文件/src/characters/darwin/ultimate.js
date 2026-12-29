'use strict';
const { Armor, clamp } = require('../../core/rules.js');
const { move, axis, point, face, follow, strike, hold, release, ground } = require('./forms.js');
function begin(g, f) {
  const retry = f.follow[2],
    o = g.f[1 - f.id];
  if (f.grasp || (!retry && f.mp < 4)) return false;
  if (!retry) f.mp -= 4;
  f.follow[2] = null;
  let [x, y] = axis(f);
  if (retry && !f.flora && Math.hypot(f.dx, f.dy) < 0.12) x = -retry.d;
  if (x) f.d = Math.sign(x);
  const root = f.flora;
  const a = move(g, f, 'select', root ? 0.6 : 0.54, root ? 0.18 : 0.08, { retry, root });
  const distance = root ? (Math.hypot(f.dx, f.dy) > 0.12 ? 260 : 80) : retry ? 260 : 340;
  const dest = root && retry ? retry : { x: f.x + x * distance, y: f.y + y * distance };
  point(a, dest.x, dest.y);
  g.emit('branchD', f);
  return true;
}
function cast(g, f, o, a) {
  const u = clamp((a.t - a.at) / 0.27, 0, 1);
  if (a.t >= a.at && !a.done) {
    let x = a.x,
      y = a.y;
    if (!a.root || a.retry) {
      const k = a.root ? 1 - u : u;
      x = a.sx + (a.x - a.sx) * k;
      y = a.sy + (a.y - a.sy) * k;
      if (!a.root) {
        f.air = 1;
        point(f, x, y);
        f.z = (a.retry ? 115 : 32) * Math.sin(Math.PI * u);
      }
    }
    a.head = { x, y };
    if (Math.abs(o.x - x) < (a.root && !a.retry ? 104 : 78) && Math.abs(o.y - y) <= 42 && o.z < 230) {
      if (
        (a.root || !a.retry || u >= 0.4) &&
        strike(
          g,
          f,
          o,
          400,
          { skill: false, ult: true, grab: true, high: true, pin: true, quiet: true, push: 0 },
          a,
        )
      ) {
        if (g.end) return;
        ground(f);
        hold(f, o, 5, 'origin');
        f.d = face(f, o);
        move(g, f, 'origin', 4.2, 0, { d: f.d, root: a.root, lethal: a.lethal, armor: Armor.DIAMOND });
        f.follow = [null, null];
        f.kelp = 0;
        g.emit('treeD', f);
        return;
      }
    }
    if (u === 1) {
      a.done = true;
      ground(f);
    }
  }
  if (a.t >= a.len) {
    if (!a.retry) follow(f, 2, 'retry', a.root ? 1.2 : 0.8, { x: a.x, y: a.y, d: f.d });
    f.a = null;
  }
}
function exclusive(g, f, dt) {
  const a = f.a,
    o = g.f[1 - f.id];
  a.t += dt;
  if (!a.second && a.t >= 2.45) {
    a.second = true;
    if (o.hp) g.hurt(f, o, 600, { lock: true, quiet: true, ult: true, high: true, grab: true });
    g.emit('splitD', f);
  }
  if (a.t < 4.2) return;
  release(f, o);
  point(o, f.x + f.d * 136, f.y);
  if (!o.hp) g.win(f, true);
  else g.hurt(f, o, 1500, { ult: true, grab: true, high: true, vz: 615, push: 415, stun: 0.56 });
  if (!o.hp) {
    o.vz = 615;
    o.vx = f.d * 415;
    o.juggled = true;
  }
  f.a = null;
  g.emit('choiceD', f);
}
module.exports = { begin, cast, exclusive };
