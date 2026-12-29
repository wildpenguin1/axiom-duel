'use strict';
const { protectedNow, resists } = require('../../core/rules.js');
const { at, crosses } = require('./phase.js');
function contact(g, f, o, a, prev, u) {
  const flags = { ult: true, grab: true, high: true, pin: true, quiet: true, push: 0 };
  if (!a.checked && crosses(prev, f, o, 67, 42)) {
    a.checked = true;
    const saved = o.recalled;
    if (
      !resists(o, flags) &&
      g.hurt(f, o, 200, flags) &&
      !g.end &&
      saved === o.recalled &&
      !protectedNow(o)
    ) {
      o.a = null;
      o.held = 'grid';
      o.queue = o.air = o.z = o.vz = o.vx = o.hang = o.stun = 0;
      o.juggled = false;
      o.sling = null;
      f.reverse = null;
      f.phases = [];
      f.volts = [];
      Object.assign(f, at(o.x + a.d * 100, o.y));
      g.act(f, 'grid', 5.25, 0, { lethal: a.lethal, ticks: 0, side: a.d });
      g.emit('openT', f);
      return;
    }
  }
  if (u === 1) a.done = true;
}
function exclusive(g, f, dt) {
  const a = f.a,
    o = g.f[1 - f.id];
  a.t += dt;
  const strike = (amt) => {
    if (o.hp > 0) g.hurt(f, o, amt, { ult: true, lock: true, grab: true, quiet: true, high: true });
  };
  if (!a.powered && a.t >= 1.1) {
    a.powered = true;
    strike(300);
    g.emit('towerT', f);
  }
  if (!a.pulse && a.t >= 2.68) {
    a.pulse = true;
    g.emit('pulseT', f);
  }
  while (a.ticks < 12 && a.t >= 3.02 + 0.14 * a.ticks - 0.004 * a.ticks * a.ticks) {
    strike(50);
    a.ticks++;
    g.emit('stepT', f, a.ticks);
  }
  if (!a.final && a.t >= 4.58) {
    a.final = true;
    strike(1700);
    g.emit('planetT', f);
  }
  if (a.t < a.len) return;
  o.held = false;
  o.stun = 0.57;
  o.vz = 620;
  o.juggled = true;
  o.vx = 380 * a.side;
  f.d = a.side;
  f.a = null;
  if (!o.hp) g.win(f, true);
}
module.exports = { contact, exclusive };
