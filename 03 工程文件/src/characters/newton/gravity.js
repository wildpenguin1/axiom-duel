'use strict';
const shots = require('../../core/projectiles.js');
const bolt = shots.define('newton.bolt');
const {
  gravity: { airShot, spin, flightTime, meteor, lift, press, drop },
} = require('./config.js');
const { abs, clamp, field, precision, resists } = require('../../core/rules.js');
function up(game, f) {
  if (!f.air) {
    f.ascent = 0;
    game.emit('takeoff', f);
  }
  f.air = flightTime;
  f.seq = 3;
  f.vz = 0;
}
// The projectile owns its launch lane, facing and travel clock, even if Newton moves.
function advanceShot(game, s, dt) {
  const f = game.f[s.owner],
    o = game.f[1 - s.owner],
    from = s.travel;
  s.travel = Math.min(airShot.range, from + dt * airShot.speed);
  const p = (s.bolt ??= shots.launch(f, bolt, { d: s.d }, s));
  if (!shots.advance(game, p, s.x + s.d * s.travel)) {
    s.spent = true;
    return;
  }
  const inside = (x, y) => {
    const along = (x - s.x) * s.d;
    // The back of the bolt still covers a fighter stepping through its tip between ticks.
    return along >= Math.max(0, from - 18) && along <= s.travel && abs(y - s.y) <= airShot.depth;
  };
  game.strikeProps(f, (p) => inside(p.x, p.y), airShot.damage[s.action.n - 4], s);
  if (inside(o.x, o.y) || (precision(o) && inside(o.a.ox, o.a.oy))) {
    const i = s.action.n - 4;
    game.hurt(
      f,
      o,
      airShot.damage[i],
      { high: true, origin: s, projectile: p, vz: airShot.launch[i], push: 79, stun: 0.54, bounce: i === 2 ? 490 : 0 },
      s.action,
    );
    s.spent = true;
  }
}
// Fix the return point at release. Neither a moving caster nor the next shot can steer it.
function launchSling(game, f, o) {
  const d = f.d,
    room = d > 0 ? field.right - f.x : f.x - field.left;
  const peak = Math.min(444, room),
    wall = room <= 444;
  const start = Math.min(170, room);
  o.sling = {
    x: f.x,
    d,
    wall,
    peak,
    start,
    t: 0,
    turn: wall ? 0.02 + (0.14 * (peak - start)) / 274 : 0.16,
    end: wall ? clamp(peak * 0.58, 98, 206) : 210,
    z: o.z,
  };
  o.held = false;
  o.vz = o.vx = 0;
  o.stun = 0.83;
  o.juggled = true;
  o.grace = 1.25;
  o.y = f.y;
  o.x = f.x + d * start;
}
function returnSling(game, f, dt) {
  const s = f.sling,
    prior = s.t;
  s.t += dt;
  if (s.wall && prior < s.turn && s.t >= s.turn) game.emit('wall', f, 1);
  const u = clamp((s.t - s.turn) / (spin.returnTime - s.turn), 0, 1);
  const reach =
    s.t < s.turn
      ? s.start + (s.peak - s.start) * Math.sin((Math.PI * 0.5 * s.t) / s.turn)
      : s.peak + (s.end - s.peak) * (s.wall ? 1 - (1 - u) ** 2 : u * u * (3 - 2 * u));
  const x = s.x + s.d * reach,
    p = Math.min(1, s.t / spin.returnTime);
  f.vx = (x - f.x) / dt;
  f.x = x;
  f.z = s.z + (129 - s.z) * p + 47 * Math.sin(Math.PI * p);
  if (p >= 1) {
    f.sling = null;
    f.vz = f.vx = 0;
    f.hang = 0.075;
  }
}
function fly(game, f, dt) {
  f.ascent += dt;
  const a = f.a,
    landing = a?.k === 'meteor' || (a?.k === 'atk' && a.n === 6);
  if (!a) f.air = Math.max(0, f.air - dt);
  const u = clamp(f.ascent / 0.38, 0, 1),
    v = clamp((landing ? a.len - a.t : a ? 1 : f.air) / 0.31, 0, 1);
  if (a?.k !== 'drop')
    f.z = (174 + 5 * Math.sin(5.5 * (f.ascent - 0.38))) * u * u * (3 - 2 * u) * v * v * (3 - 2 * v);
  if (!f.air) {
    f.seq = 0;
    game.emit('skid', f);
  }
}
function gravityHit(game, f, o, near, hit) {
  const a = f.a;
  switch (a.k) {
    case 'lift':
      game.emit('wave', f, lift.range);
      game.strikeProps(f, (p) => abs(p.y - f.y) <= lift.depth && abs(p.x - f.x) <= lift.range, lift.damage);
      if (near(lift.range, lift.depth, true))
        hit(lift.damage, { high: true, vz: lift.launch, stun: lift.stun, push: 0 });
      break;
    case 'press':
      game.emit('pressWave', f);
      game.strikeProps(
        f,
        (p) => abs(p.y - f.y) <= press.depth && abs(p.x - f.x) <= press.range && (p.x - f.x) * f.d >= -34,
        press.damage,
      );
      if (near(press.range, press.depth))
        hit(press.damage, { grab: true, sweep: true, high: true, pin: true, stun: press.stun, push: 0 });
      break;
    case 'drop':
      f.z = f.air = 0;
      game.emit('wave', f, drop.range);
      game.strikeProps(f, (p) => abs(p.y - f.y) <= drop.depth && abs(p.x - f.x) <= drop.range, drop.damage);
      if (near(drop.range, drop.depth, true))
        hit(drop.damage, { sweep: true, high: true, vz: drop.launch, push: 86 });
      break;
    case 'spin':
      if (near(a.auto ? spin.autoRange : spin.range, spin.depth, true)) {
        const canGrab = !resists(o, { grab: true });
        const before = o.recalled;
        if (
          hit(spin.damage, { grab: true, high: true, push: 0 }) &&
          canGrab &&
          o.recalled === before &&
          !o.forced
        ) {
          o.held = 'spin';
          o.vz = 0;
        }
      }
      break;
  }
}
function stepSpin(game, f, o, dt) {
  const a = f.a,
    { k, t } = a;
  if (k === 'spin' && a.hit && !a.detached && o.held === 'spin') {
    // Leave a landing lane even if the throw starts flush against a wall.
    if (t > 0.76) f.x += clamp(clamp(f.x, field.left + 124, field.right - 124) - f.x, -dt * 1190, dt * 1190);
    let r = ((t - a.at) / 0.81) * Math.PI * 2;
    o.x = clamp(f.x + Math.cos(r) * 170 * f.d, field.left, field.right);
    o.y = f.y + Math.sin(r) * 60;
    o.z = Math.max(0, f.z + Math.sin(r) * 48);
    if (t >= spin.throwAt) launchSling(game, f, o);
  }
}
function stepMeteor(game, f, hit) {
  const a = f.a,
    { t } = a;
  if (a.lethal) {
    if (t >= meteor.finishAt) game.win(f, true);
    return true;
  }
  if (a.n < meteor.hits && t >= a.at + a.n * meteor.interval) {
    a.n++;
    const target = game.f[1 - f.id];
    game.strikeProps(f, (p) => abs(p.x - f.x) <= meteor.radius, meteor.damage);
    if (abs(target.x - f.x) > meteor.radius) return;
    hit(meteor.damage, { ult: true, high: true, sweep: true, stun: 0.67, vz: 145, push: 0 });
    game.emit('impact', game.f[1 - f.id]);
  }
}
module.exports = { up, advanceShot, launchSling, returnSling, fly, gravityHit, stepSpin, stepMeteor };
