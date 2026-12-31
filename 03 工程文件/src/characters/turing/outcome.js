'use strict';
const net = require('./brain.js');

// A takeover earns at most one verdict. An escape reopens the exchange:
// neither an early hit nor a quiet half second during invulnerability settles it.
function begin(b, ctx, index, o) {
  const defensive = ctx.danger >= 2;
  const q = (b.reward = {
    index,
    x: ctx.vec,
    until: b.clock + 1500,
    defensive,
    threat: defensive && !!o.a && !o.a.done && !o.phased,
    hit: false,
    opened: false,
    failed: false,
    perfect: false,
    escape: b.clock < b.escapeUntil ? b.escapeSide : '',
    follow: false,
    punished: false,
    reply: false,
  });
  if (q.escape) q.until = Math.max(q.until, b.escapeUntil);
}
function escape(b, enemy) {
  b.escapeSide = enemy ? 'theirs' : 'ours';
  b.escapeUntil = b.clock + 1650;
  const q = b.reward;
  if (q && !q.failed && (enemy ? q.opened : true)) {
    q.escape = b.escapeSide;
    q.until = Math.max(q.until, b.escapeUntil);
    q.follow = q.reply = false;
  }
  if (b.study && enemy) {
    b.study.escaped = true;
    b.study.end = b.escapeUntil;
  }
}
function contact(b, enemy, cc, amount, automated) {
  const q = b.reward,
    study = b.study;
  if (study && cc) {
    if (enemy) study.failed = true;
    else {
      study.connected = true;
      if (study.escaped) study.follow = true;
    }
  }
  if (!q) return;
  if (enemy) {
    if (cc) {
      q.failed = true;
      q.punished = !!q.escape;
    }
    return;
  }
  // A player's later attack cannot turn an AI whiff into a rewarded opener.
  if (!automated) return;
  if (amount > 0) q.hit = true;
  if (!cc) return;
  q.opened = true;
  if (q.escape) q.follow = true;
}
function grade(q) {
  if (q.punished) return [q.escape === 'theirs' ? 'counteredAfterEscape' : 'caughtAfterEscape', -9];
  if (q.failed) return [q.opened ? 'punished' : q.defensive ? 'failedDefense' : 'stuffed', -7];
  if (q.follow) return [q.escape === 'theirs' ? 'recaught' : 'reversal', 8];
  if (q.escape === 'theirs') {
    if (q.reply) return ['missedPursuit', -3];
    if (!q.opened && !q.defensive) return ['whiff', -4];
    return [q.opened ? 'forcedEscape' : 'reset', 0];
  }
  if (q.opened) return ['confirmed', 6];
  if (q.defensive) {
    if (q.perfect) return ['perfect', 7];
    return q.threat ? ['evaded', 4] : ['noThreat', 0];
  }
  return q.hit ? ['armorOnly', -1] : ['whiff', -4];
}
function settle(g, f, blocked) {
  const b = f.brain,
    q = b.reward;
  if (!q) return;
  if (blocked) q.failed = true;
  if (f.a?.perfect && b.pulse) q.perfect = true;
  if (!g.end && (b.pulse || b.clock < q.until)) return;
  const [reason, score] = grade(q);
  b.reward = null;
  b.lastVerdict = reason;
  if (score) {
    net.train(b, q.x, q.index, score);
    if (q.route) net.train(b, q.route.x, q.route.index, score > 0 ? 2 : -3);
  }
  if (score > 0) {
    f.mp = Math.min(4, f.mp + 1);
    g.emit('rewardT', f);
  }
}
module.exports = { begin, escape, contact, settle };
