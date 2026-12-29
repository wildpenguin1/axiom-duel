'use strict';
const { resists } = require('../../core/rules.js');
const { series: s, sum } = require('./config.js');
const ready = (f) => f.count > 0 && !f.sumCD;
function reach(f, o) {
  const strike = f.a?.k === 'atk' ? f.a : f.chain && f.sketch;
  return strike?.hit && !strike.melee && o.stun && !o.forced ? s.confirmReach : s.reach;
}
function begin(g, f) {
  if (!ready(f)) return false;
  const n = f.count,
    full = n === s.max;
  const o = g.f[1 - f.id];
  const range = reach(f, o);
  f.count = 0;
  f.sumSpan = full ? s.fullCD : s.cd;
  f.sumCD = g.free ? 0 : f.sumSpan;
  // Store the price, interval and target count once. Later hits cannot shorten this cooldown.
  const at = 0.23,
    interval = 0.024 + 0.055 * (1 - n / s.max),
    pairAt = at + n * interval + 0.12;
  g.act(f, 'sum', pairAt + 1.08, at, {
    n,
    range,
    ...(range > s.reach ? { x: o.x, y: o.y } : {}),
    full,
    interval,
    pairAt,
    landed: 0,
    total: 0,
    tag: full ? 'sealedSum' : 'sum',
  });
  return true;
}
function update(g, f, o, a) {
  if (a.t < a.at) return;
  if (!a.done) {
    a.done = true;
    const dx = (o.x - f.x) * f.d;
    const opts = { grab: true, high: true, ult: true, term: true, push: 0, pin: true };
    if (
      dx < -35 ||
      dx > a.range ||
      Math.abs(f.y - o.y) > s.depth ||
      resists(o, opts) ||
      !g.hurt(f, o, 1, opts)
    ) {
      f.count = Math.min(s.max, f.count + Math.floor(a.n / 2));
      a.missed = true;
      a.len = 0.66;
      return;
    }
    a.landed = 1;
    a.total = 1;
    a.x = o.x;
    a.y = o.y;
    if (o.wake) a.detached = true;
    else o.held = a.tag;
  }
  if (a.missed) return;
  if (o.held !== a.tag) a.detached = true;
  // Each displayed term is exactly one damage event. Neither pairing nor the throw inflicts damage.
  const due = Math.min(a.n, 1 + Math.floor((a.t - a.at) / a.interval));
  while (!a.detached && a.landed < due) {
    const term = a.landed + 1;
    if (!g.hurt(f, o, term, { term: true, ult: true, lock: true, quiet: true, high: true })) {
      if (o.held === a.tag) o.held = false;
      a.detached = true;
      break;
    }
    a.landed = term;
    a.total = sum(term);
    if (o.held !== a.tag) a.detached = true;
    if (term % 6 === 0) g.emit('chime', f, term);
  }
  if (!a.detached) o.z = 38 * Math.min(1, (a.t - a.at) * 6);
  if (!a.pairing && a.t >= a.pairAt) {
    a.pairing = true;
    g.emit('pairTerms', f);
  }
  if (!a.result && a.t >= a.pairAt + 0.55) {
    a.result = true;
    g.emit('proof', f, a.total);
  }
  if (a.t >= a.len) {
    if (!a.detached) Object.assign(o, { held: false, vx: 370 * f.d, vz: 375, stun: 0.5, juggled: true });
    if (a.lethal) g.win(f, true);
  }
}
module.exports = { ready, begin, update, reach };
