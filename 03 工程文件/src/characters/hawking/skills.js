'use strict';
const { pulse, shot } = require('./config.js');
const { abs, precision, resists } = require('../../core/rules.js');
const shots = require('../../core/projectiles.js');
const mass = require('./mass.js');
const orb = require('./blackhole.js');
const disk = require('./accretion.js');
const ult = require('./evaporation.js');
const micro = shots.define('hawking.pulse');
function command(g, f, k) {
  if (k !== 'one' && k !== 'two') return;
  if (f.held || f.down || f.rising || f.stun || f.forced || f.disk) return false;
  // Accept both buttons during the 100 ms wind-up. Do not wait for release.
  if (f.a?.k === 'seed' && !f.a.done && k === 'two' && !f.cd[1]) {
    f.a.deploy = true;
    return true;
  }
  if (!f.orb) return;
  if (f.a && !['atk', 'seed'].includes(f.a.k)) return false;
  if (k === 'one') {
    orb.detonate(g, f, f.orb);
    return true;
  }
  if (f.cd[1]) return false;
  return disk.open(g, f, true);
}
function cast(g, f, key) {
  const o = g.f[1 - f.id];
  if (key === 'ult') return ult.begin(g, f, o);
  if (key === 'atk') {
    const n = f.chain && f.seq < 4 ? f.seq + 1 : 1;
    f.seq = n;
    f.chain = 0;
    g.act(f, 'atk', pulse.duration[n - 1], pulse.start[n - 1], { n });
    return true;
  }
  if (f.disk || f.orb || f.implosion?.capture) return false;
  if (key === 'one' && !f.cd[0]) {
    f.cd[0] = shot.cd;
    g.act(f, 'seed', shot.duration, shot.windup);
  } else if (key === 'two' && !f.cd[1]) disk.open(g, f, false);
  else return false;
  if (f.grip?.hand) disk.release(f, o);
  return true;
}
function attackPulse(g, f, o, a) {
  const n = a.n, range = pulse.range[n - 1];
  g.emit('pulse', f, range);
  const inside = (x, y) => (x - f.x) * f.d >= -25 && (x - f.x) * f.d <= range && abs(y - f.y) <= pulse.depth;
  const p = n <= 2 && shots.trace(g, f, micro, { x: f.x + f.d * range, y: f.y });
  if (n <= 2 && !p) return;
  g.strikeProps(f, (q) => inside(q.x, q.y), pulse.damage[n - 1]);
  if (!inside(o.x, o.y) && !(precision(o) && inside(o.a.ox, o.a.oy))) return;
  const bound = !!f.grip && o.held === 'gravity';
  const finisher = bound && n === 4 && f.grip.hand;
  const grab = !bound && n === 3 && f.mass >= 100 && !resists(o, { grab: true });
  const serial = o.recalled;
  if (finisher) disk.release(f, o);
  if (!g.hurt(f, o, pulse.damage[n - 1], {
    high: n >= 3, vz: grab ? 0 : pulse.launch[n - 1], push: n === 4 ? 201 : 39,
    projectile: p, stun: pulse.stun, grab, lock: bound, quiet: bound && !finisher,
  })) return;
  mass.add(f, 1);
  if (grab && !g.end && serial === o.recalled) disk.hold(f, o, o, 0.62, true);
  if (bound && (o.forced || !o.hp || serial !== o.recalled)) disk.release(f, o);
}
function attack(g, f, o, dt) {
  const a = f.a;
  a.t += dt;
  if (!a.done && a.t + 1e-8 >= a.at) {
    a.done = true;
    if (a.k === 'seed') {
      orb.fire(g, f);
      if (a.deploy) disk.open(g, f, true);
    }
    if (a.k === 'atk') attackPulse(g, f, o, a);
    if (a.k === 'horizon') ult.consume(g, f, o, a);
  }
  if (a.t >= a.len && f.a === a) {
    if (a.k === 'atk') f.chain = 0.52;
    f.a = null;
  }
}
function interrupt(f, o) {
  if (f.disk && !f.disk.remote) disk.close(f);
  if (f.grip?.hand) disk.release(f, o);
}
function defeat(f, o) {
  if (f.grip) disk.release(f, o);
  f.disk = f.orb = f.implosion = null;
}
module.exports = { command, cast, attack, onInterrupt: interrupt, onDefeat: defeat, exclusive: ult.exclusive };
