'use strict';
const { clamp } = require('../../core/rules.js');
const { axis, point, near, move, follow, trail, strike, hold, toward, dist } = require('./forms.js');
const { fire, drop } = require('./field.js');
const { heal, returnDamage } = require('./defense.js');
function recast(g, f, k) {
  const a = f.a;
  if (k === 'two' && a.k === 'rest') {
    returnDamage(g, f, g.f[1 - f.id]);
    return true;
  }
  if (k === 'one' && a.k === 'burrow' && a.t >= 0.13) {
    const [x, y] = axis(f);
    f.d = Math.sign(x) || f.d;
    move(g, f, 'emerge', 0.55, 0.23, { x, y });
    return true;
  }
  if (k === 'one' && a.k === 'fern' && !a.back) {
    a.back = true;
    return true;
  }
}
function cast(g, f, k, q) {
  switch (k) {
    case 'mesh':
      f.net = { x: f.x, y: f.y, w: 180, h: 55, left: 7 };
      move(g, f, k, 1.34, 0);
      break;
    case 'kelp':
      f.kelp = 2.5;
      return;
    case 'fern':
      move(g, f, k, 0.82, 0.08, { r: 0 });
      break;
    case 'timber': {
      const a = move(g, f, k, 0.37, 0.16);
      point(a, f.x + f.d * (176 + 195 * Math.max(0, f.d * f.dx)), f.y);
      break;
    }
    case 'fall':
      move(g, f, k, 0.28, 0.08);
      drop(f, q);
      break;
    case 'bloom':
      move(g, f, k, 0.97, 0.075);
      break;
    case 'fruit':
      move(g, f, k, 0.43, 0.16, { meter: {} });
      break;
    case 'burrow':
      move(g, f, k, 2.13, 0.13);
      break;
    case 'rest':
      move(g, f, k, 3, 0, { paid: 0 });
      break;
  }
  g.emit('greenD', f);
}
function tick(g, f, o, a, dt) {
  const t = a.t;
  switch (a.k) {
    case 'mesh': {
      if (a.done) return;
      if (!f.oneHeld || t >= 1.2) {
        a.done = true;
        a.len = t + 0.14;
      }
      const u = clamp(t / 1.2, 0, 1);
      Object.assign(f.net, { w: 180 + 658 * u, h: 55 + 55 * u, left: 7 });
      break;
    }
    case 'fern': {
      if (t < a.at) return;
      a.r = clamp(a.r + (a.back ? -1 : 1) * dt * 1400, 0, 395);
      if (a.r >= 395) a.back = true;
      if (!a.done && near(f, o, a.r + 28, 48) && Math.abs(o.x - f.x) >= a.r - 39) {
        a.done = true;
        const close = !a.back && a.r <= 132;
        a.pull = strike(g, f, o, 515, { vz: close ? 411 : 0, push: 0, stun: 0.6 }) && !close;
        a.back = true;
      }
      if (a.pull && o.stun && !o.held && !o.safe) toward(o, f, dt * 1640, 85);
      if (a.back && !a.r) a.len = Math.min(a.len, t + 0.1);
      break;
    }
    case 'timber':
      if (!a.done && t >= a.at) {
        a.done = true;
        follow(f, 1, 'fall', { kind: 'fall', x: a.x, y: a.y, d: f.d, meter: a });
        if (dist(a, o) < 121) strike(g, f, o, 300, { origin: a, high: true, vz: 495 });
      }
      break;
    case 'bloom':
    case 'emerge': {
      if (a.done) return;
      const flower = a.k === 'bloom';
      if (flower && (t < a.at || t > a.at + 0.8)) {
        if (t > a.at) a.done = true;
        return;
      }
      if (!flower) {
        const u = clamp(t / a.at, 0, 1);
        point(f, a.sx + 304 * a.x * u, a.sy + 180 * a.y * u);
        if (t > a.at) {
          a.done = true;
          return;
        }
      }
      if (
        near(f, o, flower ? 218 : 120, flower ? 60 : 52) &&
        strike(g, f, o, flower ? 530 : 570, { grab: true, high: flower, pin: true })
      ) {
        hold(f, o, 0.4);
        point(o, f.x + f.d * 84, f.y);
        a.done = true;
        a.len = t + 0.31;
        trail(f, 'bloom', o.x, o.y, 65, 0.41);
      }
      break;
    }
    case 'fruit':
      if (t >= a.at && !a.done) {
        a.done = true;
        fire(g, f, a, 3);
      }
      break;
    case 'rest': {
      const total = Math.floor(Math.min(3, t + 1e-8) * 10) * 20;
      heal(f, total - a.paid);
      a.paid = total;
      if (t >= 3) returnDamage(g, f, o);
      break;
    }
  }
}
module.exports = { cast, tick, recast };
