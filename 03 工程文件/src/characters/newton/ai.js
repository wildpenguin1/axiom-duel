'use strict';
const {
  field,
  abs,

  change,
  windup,
  protectedNow,
  Armor,
  armorOf,
} = require('../../core/rules.js');
const { tactics } = require('../../core/bot.js');
const { botDecision } = require('../../core/difficulty.js');
const {
  classic,
  gravity: { airShot, meteor, basic: gravityBasic },
} = require('./config.js');
const { cost } = require('./skills.js');
module.exports = function planNewton(game, f, o, dt) {
  // Decide once per visible charge, without reacting to a cast behind the bot.
  if (o.a?.k === 'horizon' && o.a.t > 0.23 && f.seenCast !== o.a) {
    f.seenCast = o.a;
    f.slipAt =
      (o.x - f.x) * f.d > 0 && Math.random() < 0.7 * game.level.defend
        ? 0.32 + Math.random() * 0.32
        : Infinity;
  }
  if (
    !f.a &&
    !f.stun &&
    !f.held &&
    o.a?.k === 'horizon' &&
    o.a.t > f.slipAt &&
    o.a.t < 1.31 &&
    abs(f.y - o.y) < 80
  ) {
    f.dx = 0;
    f.dy = o.y < 540 ? 1 : -1;
    if (o.a.done && !f.cd[2] && abs(f.x - o.x) < o.a.travel + 150) game.botAction(f, 'dodge');
    return;
  }
  // Commit to a short footwork plan. Decisions read visible actions, never buffered inputs.
  const mind = (f.mind ??= { until: 0, plan: '', side: 1 });
  const dx = o.x - f.x,
    dy = o.y - f.y,
    r = abs(dx),
    lane = abs(dy),
    toward = Math.sign(dx) || f.d;
  const gap = f.g ? 212 : 123,
    wall = (f.x < field.left + 90 && toward > 0) || (f.x > field.right - 90 && toward < 0);
  const side = o.y < 541 ? 1 : -1;
  const plan = (name, duration, flank = side) => {
    mind.plan = name;
    mind.until = game.t + duration;
    mind.side = flank;
  };
  const walk = (dir, targetY = f.y) => {
    f.dx = dir;
    f.dy = abs(targetY - f.y) > 10 ? Math.sign(targetY - f.y) : 0;
  };
  const withdraw = (space) => {
    if (wall && r < space) walk(lane > 72 ? toward : 0, o.y + side * 125);
    else walk(r < space ? -toward : 0, o.y + side * 107);
  };
  if (f.a?.k === 'charge') {
    f.hold = f.a.t < mind.release;
    return;
  }
  f.hold = 0;
  if (!botDecision(game, f, o, dt)) return;
  walk(0);
  const active = o.a,
    move = active?.k;
  const team = tactics(game, f, o);
  const canBreak = !o.escapeSpent && o.mp > 0;
  const canEvade = !f.cd[2] && f.mp > 0;
  const winning = f.hp > o.hp + 700,
    urgent = !game.train && game.time < 12 && !winning;
  const go = (key) => {
    if (key === 'ult' && team.save) return false;
    if (!game.botAction(f, key)) return false;
    mind.until = 0;
    return true;
  };
  const second = (hold = 0) => {
    mind.release = hold;
    f.hold = hold > 0;
    return go('two');
  };
  if (f.stun || f.held) {
    // Keep the shared cooldown for a committed string, launcher or a dangerous low-HP hit.
    if (
      canEvade &&
      !team.reserve &&
      f.held !== 'rush' &&
      (f.held === 'spin' ||
        move === 'meteor' ||
        f.hp < 1650 ||
        team.defend ||
        f.combo >= 3 ||
        f.damage >= 600 ||
        (f.juggled && f.combo >= 2))
    ) {
      if (go('dodge')) plan('reset', 0.77);
    }
    return;
  }
  if (f.a?.k === 'escape') {
    withdraw(315);
    return;
  }
  if (f.a && !f.air) {
    // Commit resources only after confirming a real opening.
    if (
      f.a.k === 'atk' &&
      f.a.hit &&
      f.a.t >= f.a.confirm + 0.07 &&
      o.stun &&
      !protectedNow(o) &&
      o.escapeSpent
    ) {
      if (!team.save && f.mp >= cost(f) && !change(f) && r < 150 && lane < 55) {
        go('ult');
        return;
      }
      if (!f.g && !f.cd[1] && f.a.n >= 2 && r < 400 && lane < 63) second();
    }
    return;
  }
  const protectedFoe = protectedNow(o) || o.down;
  const stagger = o.stun > 0 || o.juggled;
  const armor = armorOf(o);
  const punish =
    active &&
    !active.hit &&
    active.t > (move === 'dash' ? 0.36 : active.at) &&
    ['atk', 'smash', 'press', 'lift', 'grab', 'drop', 'spin', 'dash'].includes(move);
  // Learn only from actions that were actually visible. Decay old habits over time.
  const attention = r < 670 && !f.stun && !f.held;
  const facing = (f.x - o.x) * o.d > 0;
  if (attention && active && active !== mind.seen) {
    mind.seen = active;
    if (['atk', 'dash', 'charge', 'dodge', 'escape', 'press', 'lift'].includes(move)) {
      mind.aggression = 0.7 * (mind.aggression || 0) + 0.3 * Number(move === 'atk' || move === 'dash');
      mind.evades = 0.68 * (mind.evades || 0) + 0.32 * Number(move === 'dodge' || move === 'escape');
      mind.reserve = Math.random() < 0.66;
    }
  }
  const threat = attention && facing && active && !active.hit;
  const swing = attention && move === 'charge' && !o.g && r < 570;
  const danger = game.waves.find(
    (w) =>
      w.owner === o.id &&
      !w.action.hit &&
      w.front < w.range &&
      (f.x - w.x) * w.d <= w.range &&
      abs(f.y - w.y) < w.depth + 4 &&
      (f.x - w.x) * w.d > w.front,
  );
  const jabDepth = (f.g ? gravityBasic : classic.basic).depth;
  const canJab = !o.air && r < (f.g ? 245 : 147) && lane <= jabDepth;
  const slip = () => {
    walk(0, o.y + side * 132);
    if (go('dodge')) {
      plan('punish', 0.55);
      return true;
    }
    return false;
  };
  if (!f.a && !protectedFoe && !f.air) {
    // A committed charge gives enough warning to interrupt with a normal.
    if (canJab && windup(o) && move === 'charge' && active.t > 0.095 && active.len - active.t > 0.11) {
      go('atk');
      return;
    }
    if (danger) {
      const timeToHit = ((f.x - danger.x) * danger.d - danger.front) / classic.smash.speed;
      if (timeToHit <= 0.115 && !f.cd[2] && mind.reserve && slip()) return;
      walk(0, danger.y + (danger.y < 541 ? 1 : -1) * 140);
      return;
    }
    if (move === 'charge' && active.t <= 0.095 && !o.air) {
      walk(0);
      return;
    }
    if (swing && active.t > 0.14) {
      if (lane < 100) {
        withdraw(445);
        return;
      }
      walk(r > 165 ? toward : 0, o.y + side * 128);
      return;
    }
    if (
      threat &&
      move === 'dash' &&
      active.t > 0.08 &&
      active.t < 0.32 &&
      r < 370 &&
      lane < 63 &&
      !f.cd[2] &&
      mind.reserve &&
      !f.g &&
      slip()
    )
      return;
    if (
      threat &&
      move === 'press' &&
      active.t > 0.11 &&
      active.t < 0.22 &&
      r < 430 &&
      lane < 97 &&
      !f.cd[2] &&
      slip()
    )
      return;
  }
  if (f.a) {
    walk(r < 168 ? -toward : r > 300 ? toward : 0, o.y);
    return;
  }
  if (change(f) && !team.save && f.mp >= classic.shiftCost) {
    go('ult');
    return;
  }
  // Avoid trading into invulnerability or a live ultimate, and don't spend on a knockdown.
  if (protectedFoe || (armor === Armor.DIAMOND && move !== 'horizon')) {
    if (move === 'meteor' && r <= meteor.radius && f.g && f.mp >= cost(f) && !protectedFoe) {
      go('ult');
      return;
    }
    withdraw(f.g ? 490 : 380);
    plan('reset', 0.16);
    return;
  }
  // Against a ranged caster, close diagonally and punish a committed cast.
  if (game.difficulty >= 2 && !f.air) {
    if (team.cheap && canJab && !armor && go('atk')) return;
    const stationary = move === 'seed' || move === 'radiate' || (move === 'travel' && active.open);
    if (stationary && lane < 56) {
      if (f.g && r < 421 && !f.cd[0] && go('one')) return;
      if (!f.g && r < 158 && f.mp >= 4 && !team.save && !change(f) && go('ult')) return;
      if (!f.g && !f.cd[0] && r < 390 && go('one')) return;
    }
    if ((o.wells || o.elder) && !stagger && !punish && r > 310 && r < 650 && lane < 57 && move === 'atk') {
      walk(toward, o.y + side * 116);
      return;
    }
  }
  if (mind.plan === 'reset' && game.t < mind.until) {
    withdraw(330);
    return;
  }
  if (!team.save && f.mp >= cost(f)) {
    if (f.g && r <= meteor.radius && (!canBreak || stagger || o.hp <= 2000 || urgent || team.push || r > 490)) {
      go('ult');
      return;
    }
    if (
      !f.g &&
      !o.air &&
      lane < 59 &&
      r < (stagger || punish ? 236 : 148) &&
      (stagger || punish || armor || o.hp <= 2500 || urgent || team.push)
    ) {
      go('ult');
      return;
    }
  }
  if (f.air) {
    if (!f.cd[1] && r < 335 && lane < 92 && (armor || !canBreak || stagger)) {
      second();
      return;
    }
    if (!f.cd[0] && r < 238 && lane < 90 && armor !== Armor.SUPER) {
      go('one');
      return;
    }
    walk(r < 155 && !wall ? -toward : r > 300 ? toward : 0, o.y);
    if (lane <= airShot.depth && r < airShot.range - 18) go('atk');
    return;
  }
  // Grab through super armor. A classic fighter must leave the attack lane instead.
  if (armor === Armor.SUPER || o.air) {
    if (
      f.g &&
      r < 430 &&
      lane < 100 &&
      !f.cd[0] &&
      (!facing || move !== 'dash' || r > 375 || active.t > 0.3 || f.wake > 0.25)
    ) {
      go('one');
      return;
    }
    if (f.g && o.air && r < 465 && lane < 132 && !f.cd[1] && !armor) {
      second();
      return;
    }
    if (lane < 63 && r < 435 && !f.cd[2] && (!canEvade || f.hp < 2600 || wall)) {
      walk(0, o.y + side * 130);
      go('dodge');
      return;
    }
    withdraw(285);
    return;
  }
  // Convert real openings. Save long cooldowns when the opponent still has an escape.
  if (stagger || punish || armor === Armor.HARD) {
    if (f.g && r < 424 && lane < 95 && !f.cd[0] && (armor || r > 245 || !canBreak)) {
      go('one');
      return;
    }
    if (!f.cd[1] && r < (f.g ? 465 : 414) && lane < (f.g ? 134 : 63) && (armor || !canBreak || punish)) {
      second(!f.g && stagger && o.stun > 0.43 ? 0.18 : 0);
      return;
    }
    if (!f.g && !f.cd[0] && lane < 51 && r < 480 && (r > 150 || armor)) {
      go('one');
      return;
    }
    if (!armor && lane <= jabDepth && r < gap + 30) {
      go('atk');
      return;
    }
    if (armor) {
      withdraw(245);
      return;
    }
    walk(r > gap ? toward : 0, o.y);
    return;
  }
  if (
    threat &&
    move === 'atk' &&
    !active.done &&
    lane < 49 &&
    r < (o.g ? 266 : 179) &&
    !f.cd[0] &&
    active.t > 0.073
  ) {
    withdraw(265);
    return;
  }
  // Pick one plan and keep it long enough to be readable. Don't roll a skill every tick.
  if (game.t >= mind.until) {
    const roll = Math.random(),
      cautious = !urgent && (winning || !canEvade || canBreak);
    const hunter = (mind.aggression || 0) > 0.48;
    const patient = winning && game.time < 18 && !game.train;
    const choice =
      wall || urgent || team.push || (!canBreak && !winning)
        ? 'close'
        : patient && r > 315
          ? 'guard'
          : r > 630
            ? 'return'
            : !facing && r < 315
              ? 'punish'
              : (mind.evades || 0) > 0.35 && canBreak
                ? 'feint'
                : roll < (cautious ? 0.29 : 0.12)
                  ? 'bait'
                  : roll < (cautious ? 0.55 : 0.33)
                    ? 'flank'
                    : 'close';
    const next = mind.plan === 'bait' || mind.plan === 'flank' || mind.plan === 'feint';
    plan(
      next && !patient ? 'close' : hunter && !urgent && !wall ? 'flank' : choice,
      0.48 + Math.random() * 0.47,
    );
    mind.commit = !canBreak || urgent || o.spentSkill || !facing || roll > 0.81;
  }
  const stance = mind.plan;
  if (stance === 'guard') {
    walk(r < 372 ? -toward : 0, 539);
    return;
  }
  if (stance === 'return' && r > 540) {
    walk(toward, o.y);
    return;
  }
  if (stance === 'feint') {
    if (mind.until - game.t > 0.31 && r > 175) walk(toward, o.y);
    else withdraw(314);
    return;
  }
  if (stance === 'bait') {
    if (r < 258) withdraw(257);
    else walk(r > 361 ? toward : 0, o.y + mind.side * 69);
    return;
  }
  if (stance === 'flank') {
    // Cross the opponent's line only at the end of a sidestep.
    const end = mind.until - game.t < 0.23;
    walk(r > (end ? gap : gap + 47) ? toward : 0, end ? o.y : o.y + mind.side * 110);
    return;
  }
  if (canJab) {
    if (!f.cd[1] && !canBreak && !facing && Math.random() < 0.45) second(f.g ? 0.4 : 0);
    else go('atk');
    return;
  }
  // Lead a moving opponent. Prefer normals when the enemy can break a long combo.
  const lead = o.moving ? 0.22 * game.level.lead : 0;
  const likelyY = abs(dy + o.vy * lead);
  const closing = r + toward * o.vx * lead;
  const commit = mind.commit || stance === 'punish' || !facing;
  if (
    !f.g &&
    closing > 247 &&
    closing < 405 &&
    likelyY < 51 &&
    !f.cd[1] &&
    (f.cd[0] || !canBreak) &&
    commit
  ) {
    second(0);
    return;
  }
  if (f.g && closing < 456 && likelyY < 125 && !f.cd[1] && (likelyY > 66 || !canBreak) && commit) {
    second();
    return;
  }
  if (
    !f.cd[0] &&
    closing > (f.g ? 232 : 181) &&
    closing < (f.g ? 397 : 471) &&
    likelyY < (f.g ? 83 : 37) &&
    commit
  ) {
    go('one');
    return;
  }
  walk(r > gap ? toward : 0, o.y);
};
