'use strict';
const {
  classic: { dash, smash, grab, rush },
} = require('./config.js');
const { abs, clamp, field, precision, protectedNow, resists } = require('../../core/rules.js');
function quake(game, f, a) {
  const p = a.power;
  const w = {
    owner: f.id,
    action: a,
    x: f.x,
    y: f.y,
    d: f.d,
    p,
    t: 0,
    front: 150,
    range: smash.range + smash.extend * p,
    depth: smash.depth + smash.widen * p,
    step: 1,
  };
  game.waves.push(w);
  game.emit('quake', f, p);
  advanceWave(game, w, 0);
}
function advanceWave(game, w, dt) {
  const f = game.f[w.owner],
    o = game.f[1 - w.owner],
    last = w.front;
  w.t += dt;
  // The contact band moves with the fault. Its wake stays visible but cannot hit.
  if (last >= w.range) return;
  w.front = Math.min(w.range, 150 + w.t * smash.speed);
  const inside = (x, y) => {
    const dx = (x - w.x) * w.d;
    return dx >= (dt ? last - 62 : -96) && dx <= w.front && abs(y - w.y) <= w.depth;
  };
  if (w.front >= 150 + w.step * 82) {
    game.emit('fracture', w, w.step++);
  }
  game.strikeProps(f, (p) => inside(p.x, p.y), smash.damage + smash.bonus * w.p, w);
  if (!w.action.hit && (inside(o.x, o.y) || (precision(o) && inside(o.a.ox, o.a.oy)))) {
    game.hurt(
      f,
      o,
      smash.damage + smash.bonus * w.p,
      { skill: true, origin: w, sweep: true, vz: smash.launch + smash.lift * w.p, push: 60 },
      w.action,
    );
  }
}
function stepClassic(game, f, o, dt, near, hit) {
  const a = f.a,
    { k, t } = a,
    dx = (o.x - f.x) * f.d;
  if (k === 'dash' && t >= a.at && t < dash.end && !a.hit) {
    if (t >= (a.trail || 0)) {
      game.emit('skid', f);
      a.trail = t + 0.06;
    }
    f.x += f.d * dash.speed * dt;
    game.strikeProps(
      f,
      (p) => (p.x - f.x) * f.d >= -34 && (p.x - f.x) * f.d <= dash.range && abs(f.y - p.y) <= dash.depth,
      dash.damage,
      a,
    );
    if (near(dash.range, dash.depth) && hit(dash.damage, { vz: dash.launch, push: dash.push })) a.hit = true;
  }
  if (k === 'grab' && t <= grab.end) {
    // Meter was spent at startup. Armor or a dodge can still prevent the lock.
    if (
      t >= a.at &&
      near(grab.range, grab.depth) &&
      !o.air &&
      !o.held &&
      !o.down &&
      o.z <= 220 &&
      !resists(o, { grab: true }) &&
      !game.perfect(o) &&
      !protectedNow(o) &&
      !game.blocked(f, o)
    ) {
      o.character.onInterrupt?.(o, f, game);
      if (game.end) return;
      o.held = 'rush';
      o.a = null;
      o.queue = o.chain = o.air = 0;
      o.z = o.vz = o.vx = o.bounce = o.hang = 0;
      game.act(f, 'rush', rush.duration, 0, { n: 0 });
      return;
    }
    if (dx > 125) f.x += f.d * Math.min(445 * dt, dx - 125);
    if (dx >= 0 && dx < 310) f.y += clamp(o.y - f.y, -88 * dt, 88 * dt);
  } else if (k === 'grab' && !a.missed) {
    a.missed = true;
    game.emit('miss', f);
  }
  if (k === 'rush') {
    if (!a.final) {
      o.x = clamp(f.x + f.d * 110, field.left, field.right);
      o.y = f.y;
    }
    if (t > 0.2 + a.n * rush.interval && a.n < rush.hits) {
      a.n++;
      hit(rush.damage, { lock: true, ult: true, high: true, push: 0 });
    }
    if (t >= rush.finalAt && !a.final) {
      a.final = true;
      o.held = false;
      hit(rush.finalDamage, { ult: true, high: true, push: 1300, vz: 850 });
      game.emit('impact', o);
    }
  }
}
module.exports = { stepClassic, quake, advanceWave };
