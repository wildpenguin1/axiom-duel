'use strict';
const { clamp, abs, precision, maxHp } = require('../../core/rules.js');
const { classic, gravity } = require('./config.js');
const { dash, smash, grab } = classic;
const { spin, press, lift, drop, meteor } = gravity;
const { stepClassic, quake, advanceWave } = require('./classic.js');
const { up, advanceShot, gravityHit, stepSpin, stepMeteor } = require('./gravity.js');
const canChange = (f) => !f.g && f.hp < maxHp * classic.shiftAt;
const cost = (f) => (canChange(f) ? classic.shiftCost : f.g ? meteor.cost : grab.cost);
const cooldowns = (f) => (f.g ? [gravity.oneCD, gravity.twoCD] : [dash.cd, smash.cd]);
function cast(game, f, key) {
  const o = game.f[1 - f.id];
  if (key === 'ult') {
    if (canChange(f)) {
      if (f.mp < classic.shiftCost) return false;
      f.mp -= classic.shiftCost;
      f.cd[0] /= 2;
      f.cd[1] /= 2;
      game.act(f, 'shift', classic.shiftLength);
      f.safe = classic.shiftSafe;
      return true;
    }
    if (f.mp < cost(f)) return false;
    f.mp -= cost(f);
    if (f.g) game.act(f, 'meteor', meteor.duration, meteor.start, { n: 0, fly: !!f.air });
    else game.act(f, 'grab', grab.duration, grab.start);
    return true;
  }
  if (key === 'atk') {
    let n = f.air ? (f.seq === 4 || f.seq === 5 ? f.seq + 1 : 4) : f.chain ? f.seq + 1 : 1;
    if (n > (f.g ? 6 : 5)) n = 1;
    f.seq = n;
    f.chain = 0;
    const pursue = !!(f.chase && o.grace && !f.air);
    const approach = pursue && !f.g && o.juggled ? clamp((abs(o.x - f.x) - 348) / 2350, 0, 0.125) : 0;
    game.act(f, 'atk', (n === (f.g ? 6 : 5) ? 0.54 : 0.32) + approach, (n >= 4 ? 0.15 : 0.105) + approach, {
      n,
      pursue,
      approach,
    });
    f.chase = 0;
    return true;
  }
  if (key === 'one' && !f.cd[0]) {
    f.cd[0] = cooldowns(f)[0];
    if (!f.g) game.act(f, 'dash', dash.duration, dash.start);
    else if (f.air) game.act(f, 'drop', drop.duration, drop.start, { height: f.z });
    else game.act(f, 'press', press.duration, press.start);
    return true;
  }
  if (key === 'two' && !f.cd[1]) {
    if (f.air) {
      f.cd[1] = gravity.twoCD;
      game.act(f, 'spin', spin.duration, spin.start);
    } else game.act(f, 'charge', f.g ? gravity.hold : smash.charge);
    return true;
  }
  return false;
}
function attack(game, f, o, dt) {
  const a = f.a;
  a.t += dt;
  const { k, t, len, n } = a,
    dx = (o.x - f.x) * f.d,
    dy = abs(f.y - o.y);
  // The short dodge window also tests the original footprint, even if the slide has left reach.
  const near = (w, h, all = false) => {
    const inside = (x, y) => abs(y) <= h && abs(x) <= w && (all || x >= -34);
    return inside(dx, dy) || (precision(o) && inside((o.a.ox - f.x) * f.d, o.a.oy - f.y));
  };
  const hit = (d, opt = {}) =>
    game.hurt(f, o, d, { skill: k !== 'atk' && !['rush', 'meteor'].includes(k), ...opt });
  if (k === 'charge') {
    const long = f.g && f.twoLong;
    if (f.hold && !long && (f.g ? t + 1e-8 < len : t < len)) return;
    f.cd[1] = cooldowns(f)[1];
    if (!f.g)
      game.act(f, 'smash', smash.duration, smash.start, { power: clamp((t - 0.04) / (len - 0.04), 0, 1) });
    else if (!long && t + 1e-8 < len) game.act(f, 'lift', lift.duration, lift.start);
    else {
      up(game, f);
      if (near(spin.trigger, spin.triggerDepth, true))
        game.act(f, 'spin', spin.duration, spin.start, { auto: true });
      else game.act(f, 'rise', 0.26);
    }
    return;
  }
  if (k === 'dash' || k === 'grab' || k === 'rush') {
    stepClassic(game, f, o, dt, near, hit);
    if (a !== f.a) return;
  }
  if (k === 'drop') f.z = a.height * Math.max(0, 1 - (t / a.at) ** 2);
  if (k === 'atk' && a.pursue && t < a.at && o.grace && !o.down) {
    const step = Math.min(2550 * dt, Math.max(0, dx - (f.g ? 193 : 107)));
    f.x += f.d * step;
    f.y += clamp(o.y - f.y, -1100 * dt, 1100 * dt);
  }
  if (k === 'shift' && t >= classic.shiftFrame) f.g = true;
  if (k === 'meteor' && stepMeteor(game, f, hit)) return;
  if (!a.done && t >= a.at) {
    a.done = true;
    switch (k) {
      case 'atk': {
        if (f.g && n > 3) {
          const shot = { owner: f.id, action: a, x: f.x, y: f.y, z: f.z, d: f.d, travel: 0 };
          game.shots.push(shot);
          game.emit('star', f, n);
          break;
        }
        if (n === 3 && f.g) up(game, f);
        if (dx > 85) f.x += f.d * Math.min(32, dx - 82);
        game.emit('swing', f, n);
        const basic = f.g ? gravity.basic : classic.basic;
        game.strikeProps(
          f,
          (p) =>
            (p.x - f.x) * f.d >= -34 && (p.x - f.x) * f.d <= basic.range && abs(p.y - f.y) <= basic.depth,
          basic.damage[n - 1],
        );
        if (near(basic.range, basic.depth)) {
          const v = basic.launch[n - 1];
          hit(basic.damage[n - 1], {
            high: n === 4 || (n === 3 && f.g),
            vz: v,
            push: f.g && n === 2 ? -200 : 79,
            stun: 0.54,
            bounce: v < 0 ? 134 : 0,
          });
        }
        break;
      }
      case 'smash':
        quake(game, f, a);
        break;
      default:
        gravityHit(game, f, o, near, hit);
    }
  }
  if (k === 'spin') stepSpin(game, f, o, dt);
  if (t >= len) {
    if (k === 'atk') {
      f.chain = !f.g && n === 4 ? 0.23 : 0.51;
      if (f.g && n === 6) {
        f.air = f.z = 0;
        game.emit('skid', f);
      } else if (f.air) f.air = gravity.flightTime;
    }
    if (k === 'spin' || k === 'rise') up(game, f);
    if (k === 'meteor') f.z = f.air = 0;
    f.a = null;
  }
}
function projectiles(game, dt) {
  if (game.shots.length) {
    for (const s of game.shots) {
      advanceShot(game, s, dt);
      if (game.end) return;
    }
    game.shots = game.shots.filter((s) => !s.spent && s.travel < gravity.airShot.range);
  }
  if (game.waves.length) {
    for (const wave of game.waves) {
      advanceWave(game, wave, dt);
      if (game.end) return;
    }
    game.waves = game.waves.filter((w) => w.t < 1.03);
  }
}
module.exports = { cast, attack, canChange, cost, cooldowns, projectiles };
