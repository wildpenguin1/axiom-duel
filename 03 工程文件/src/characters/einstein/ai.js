'use strict';
const { botDecision, abilityRoll } = require('../../core/difficulty.js');
const { field, protectedNow, resists, clamp } = require('../../core/rules.js');
const { basicDepth, projectionDepth, rayDepth } = require('./common.js');
const { tactics } = require('../../core/bot.js');

// The stopped world does not advance g.t, so use the domain's own clock.
function stopped(g, f) {
  const d = f.domain;
  f.auto = false;
  f.dx = f.dy = 0;
  if (f.a || d.age < (d.nextChoice ?? g.level.delay)) return;
  const level = g.level;
  d.nextChoice = d.age + level.delay * (1.2 - level.confirm) + Math.random() * level.jitter;
  if (abilityRoll(level.hesitate)) return;
  if (!d.used[0] && !f.cd[0]) g.botAction(f, 'one');
  if (!d.used[1] && !f.cd[1]) g.botAction(f, 'two');
  if (d.bank < 4200 && g.botAction(f, 'atk')) {
    d.strikes = (d.strikes || 0) + 1;
    if (d.strikes >= level.pressure) {
      d.strikes = 0;
      d.nextChoice = d.age + f.a.len + level.reset;
    }
  }
}
function project(g, f, o) {
  const d = f.domain,
    p = d.avatar;
  const dir = Math.sign(o.x - f.x) || f.d;
  const gap = Math.abs(o.x - p.x),
    lane = Math.abs(o.y - p.y);
  const side = Math.sign(o.x - p.x) || p.d;
  const facing = gap < 12 || p.d === side;
  const forward = (o.x - p.x) * dir;
  const far = Math.abs(o.x - f.x) > 360;
  const cross =
    g.difficulty >= 2 &&
    !d.used[0] &&
    d.left > 1.2 &&
    o.x + dir * 62 > field.left &&
    o.x + dir * 62 < field.right;
  f.dx = cross && forward > -56 ? dir : gap > 115 ? side : 0;
  f.dy = lane > 15 ? Math.sign(o.y - p.y) : 0;
  if (protectedNow(o) || o.down || f.a) return;
  const use = (k) => g.botAction(f, k);
  if (facing && !d.used[1] && gap < 362 && lane < 67 && !o.held && use('two')) return;
  // Fold only if the segment from the body to the projection actually crosses the target.
  const x = p.x - f.x,
    y = p.y - f.y;
  const u = clamp(((o.x - f.x) * x + (o.y - f.y) * y) / (x * x + y * y || 1), 0, 1);
  const onLine = Math.hypot(o.x - f.x - u * x, o.y - f.y - u * y) < 92;
  if (!d.used[0] && onLine && (!o.held || o.stun < 0.24) && (!cross || forward <= -26 || d.left < 1.35)) {
    f.oneHeld = g.difficulty >= 2 && !far && d.left > 0.45 && abilityRoll(g.level.confirm);
    f.dx = f.dy = 0;
    if (use('one')) return;
    f.oneHeld = false;
  }
  // A turn takes movement input, just as it does for the player.
  if (!facing) {
    if (!cross || forward < -56) f.dx = side;
    return;
  }
  if (gap < 212 && lane <= projectionDepth && (!cross || o.held || forward < 0)) use('atk');
}
function plan(g, f, o, dt) {
  if (f.a?.k === 'twins' || f.a?.k === 'bridge' || f.domain?.charging != null) return;
  f.oneHeld = f.hold = false;
  if (!botDecision(g, f, o, dt)) return;
  const use = (k) => g.botAction(f, k),
    team = tactics(g, f, o);
  const expert = g.difficulty >= 2;
  const dx = o.x - f.x,
    dir = Math.sign(dx) || f.d,
    r = Math.abs(dx),
    lane = Math.abs(o.y - f.y);
  const side = f.y > 540 ? -1 : 1;
  const walk = (x, y) => {
    f.dx = x;
    f.dy = Math.abs(y - f.y) > 14 ? Math.sign(y - f.y) : 0;
  };
  const anchor = f.watch;
  if (f.stun || f.held) {
    if (
      anchor &&
      (anchor.hp - f.hp > (expert ? 310 : 600) || f.held || f.juggled || f.hp < 1200) &&
      use('two')
    )
      return;
    if (!team.reserve && (f.damage > 530 || f.juggled || f.held || team.defend)) use('dodge');
    return;
  }
  if (f.domain) return project(g, f, o);
  if (f.a) return;
  if (protectedNow(o) || o.down) {
    if (f.space && o.down && !f.gates.length && !f.cd[1] && !f.travelCD && use('two')) return;
    walk(r < 204 ? -dir : 0, o.y + side * 80);
    return;
  }
  const lead = g.level.lead;
  const aimY = o.y + o.vy * lead * 0.17;
  const targetX = o.x + o.vx * lead * 0.26;
  const punish = o.stun || o.a?.done || o.escapeSpent;
  const near = r < 177 && lane <= basicDepth;
  walk(r > 119 ? dir : 0, aimY);

  if (team.cheap && near && !resists(o, {}) && use('atk')) return;
  if (anchor && anchor.hp - f.hp > 450 && use('two')) return;
  if (f.mp === 4 && !team.save && !o.held && (!f.space || r < 615 || team.push) && use('ult')) return;
  if (
    expert &&
    !punish &&
    lane < 72 &&
    ((o.a?.k === 'dash' && r < 355) || (o.a?.k === 'charge' && r < 490) || (o.a?.k === 'horizon' && r < 675))
  ) {
    walk(0, o.y + side * 150);
    if (!f.cd[2] && o.a.t > 0.09) use('dodge');
    return;
  }
  if (!f.space) {
    // Preserve a ready twins cast before sending one twin out, then bait with the anchor.
    if (!anchor && !f.cd[1] && r < 660 && (!expert || !f.cd[0] || f.hp < 2100 || o.a)) {
      if (use('two') && expert && r > 200) walk(dir, aimY);
    }
    const saved = f.watch;
    if (saved && saved.cd === 0 && f.cd[0] && (f.young || f.elder) && !(f.young && f.elder)) {
      const bait = expert && r > 230 && !o.stun && saved.left > 4.48 && !f.young?.back;
      if (!bait && abilityRoll(g.level.confirm) && use('two')) return;
    }
    if (!f.cd[0] && !(f.young && f.elder) && r < 645 && (lane < 72 || near)) {
      f.oneHeld = !f.young && !f.elder && (r < 225 || (!expert && abilityRoll(0.26)));
      if (use('one')) return;
      f.oneHeld = false;
    }
    if (f.elder && expert && lane <= rayDepth && r < 425 && (!o.moving || punish) && use('atk')) return;
    if (f.young?.back && expert && !near) walk(dir, o.y + (o.y - f.young.y) * 0.45);
  } else {
    const doors = f.gates;
    const ready = !f.cd[1] && !f.travelCD;
    const enter = () => {
      f.hold = true;
      if (use('two')) return true;
      f.hold = false;
      return false;
    };
    const covers = (m) => Math.abs(targetX - m.x) < 154 && Math.abs(aimY - m.y) < 86;
    const linked = doors.length === 2;
    const behind =
      linked &&
      doors.find((m) => (m.x - o.x) * dir > -12 && (m.x - o.x) * dir < 88 && Math.abs(m.y - o.y) < 55);
    if (expert && behind && near && !resists(o, {}) && (!f.chain || f.seq < 3) && use('atk')) return;
    if (expert && !doors.length && !f.cd[1] && !f.travelCD && (o.stun > 0.29 || r > 280) && use('two'))
      return;
    if (doors.length === 1 && !f.travelCD) {
      const first = doors[0];
      const gap = Math.hypot(first.x - f.x, first.y - f.y);
      if (!f.cd[1] && gap > 202 && (covers(first) || r < 186) && use('two')) return;
      // If the first exit is guarded, back out on a diagonal to plant the second.
      if (expert && gap <= 202 && covers(first) && !o.held && !o.stun && r < 235 && !o.a) {
        const away = f.x - dir * 230;
        if (away > field.left && away < field.right) {
          walk(-dir, o.y + side * 90);
          return;
        }
      }
    }
    if (ready && linked && doors.some(covers) && (!o.held || o.juggled) && enter()) return;
    if (ready && doors.length === 1 && covers(doors[0]) && (o.hp <= 750 || (r > 235 && o.stun)) && enter())
      return;
    if (
      !f.cd[0] &&
      r < 355 &&
      lane < 86 &&
      !o.held &&
      (!expert || !near || o.a || punish || resists(o, {})) &&
      use('one')
    )
      return;
    if (!f.cd[1] && !o.held && !o.stun) {
      const previous = doors[doors.length - 1];
      const spaced = !previous || Math.hypot(previous.x - f.x, previous.y - f.y) > 275;
      // The second gate teleports us back. Place it at the predicted fight, not next to the first.
      if (!doors.length && !f.travelCD && r > 165 && use('two')) return;
      if (doors.length === 1 && spaced && r < 155 && lane < 80 && use('two')) return;
      if (
        linked &&
        expert &&
        spaced &&
        r > 345 &&
        doors.every((m) => Math.abs(m.x - o.x) > 460) &&
        use('two')
      )
        return;
    }
    if (expert && linked && behind && lane > 52) walk(0, o.y);
  }
  if (near && !resists(o, {})) use('atk');
}
module.exports = plan;
module.exports.stopped = stopped;
