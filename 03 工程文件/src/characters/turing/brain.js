'use strict';
// All weights are signed integers. A team retains one network, not a replay buffer.
// Opponent data is empirical. The actor knows its own move set in kit.js.
const { clamp, field, dodgeMotion } = require('../../core/rules.js');
const limits = [15, 15, 20, 15, 15, 20];
const count = 24,
  hidden = 14,
  outputs = 11;
const actions = ['atk', 'two', 'dodge', 'toward', 'away', 'up', 'down', 'pull', 'knee', 'behind', 'swap'];
function create() {
  return {
    points: [0, 0, 0, 0, 0, 0],
    iq: 0,
    partial: 0,
    budget: 1000,
    paidAt: 0,
    mode: 0,
    lock: 0,
    scan: 0,
    clock: 0,
    skin: false,
    book: {},
    style: Array(outputs).fill(0),
    next: {},
    trials: 0,
    rng: 1337,
    hesitateUntil: 0,
    lastRoute: -1,
    routeRun: 0,
    nextSample: 0,
    mx: 0,
    my: 0,
    w: Int16Array.from({ length: count * hidden }, (_, i) => ((i * 177 + ((i * i * 11) % 97)) % 31) - 15),
    v: new Int16Array(hidden * outputs),
    updated: 0,
    last: null,
    lastMove: '',
    lastKey: '',
  };
}
function gain(b, i, n = 1) {
  const delta = Math.min(100 - b.iq, n);
  b.points[i] += delta;
  b.iq += delta;
}
// One point costs 1000 units. Only a real sample can spend the current
// allowance. It recovers at 1.8 points/s and idle time cannot be banked.
function learn(b, channel, units) {
  if (b.iq >= 100) return;
  const refill = Math.floor((b.clock * 9) / 5);
  b.budget = Math.min(1600, b.budget + refill - b.paidAt);
  b.paidAt = refill;
  const used = Math.min(b.budget, units);
  b.budget -= used;
  b.partial += used;
  if (b.partial >= 1000) {
    const whole = Math.floor(b.partial / 1000);
    gain(b, channel, whole);
    b.partial -= 1000 * whole;
  }
}
function resetRound(b) {
  b.study = b.reward = b.pulse = b.read = null;
  b.hesitateUntil = 0;
  b.escapeUntil = 0;
  b.escapeSide = '';
  b.returned = null;
  b.lastMove = b.lastKey = '';
  for (const r of Object.values(b.book)) r.cast = null;
  return b;
}
function observeMove(b, actor, enemy, a) {
  if (!a || actor.phased) return;
  const id = (enemy ? 'e:' : 'p:') + actor.character.id + '/' + a.k;
  const r = (b.book[id] ||= {
    seen: 0,
    hits: 0,
    range: 0,
    span: 0,
    delay: 0,
    damage: 0,
    control: 0,
    launch: 0,
    armor: 0,
    interval: 0,
    cast: null,
    button: '',
  });
  const previous = b[enemy ? 'lastMove' : 'lastKey'];
  if (enemy && previous && previous !== id) {
    const row = (b.next[previous] ||= {});
    row[id] = Math.min(255, (row[id] || 0) + 1);
    learn(b, 4, row[id] <= 2 ? 390 : 120);
  }
  const gap = r.cast == null ? 0 : b.clock - r.cast;
  if (enemy && gap > 0 && a.k !== 'atk' && a.k !== 'dodge' && a.k !== 'escape') {
    // A repeated cast is an upper bound, not proof the button was ready sooner.
    r.interval = r.interval ? Math.min(r.interval, gap) : gap;
    learn(b, 3, 730);
  } else if (enemy && gap > 0 && a.k !== 'atk') learn(b, 3, 380);
  r.seen++;
  r.cast = b.clock;
  r.ox = Math.round(actor.x);
  r.oy = Math.round(actor.y);
  if (a.armor) r.armor++;
  r.connected = false;
  if (enemy) learn(b, 0, r.seen <= 2 ? 510 : 75);
  else if (!b.acting && !b.pulse) learn(b, 0, a.k === 'atk' ? 165 : 325);
  b[enemy ? 'lastMove' : 'lastKey'] = id;
}
function impact(b, enemy, target, amount, held, launched) {
  const r = b.book[enemy ? b.lastMove : b.lastKey];
  if (!r || r.cast == null || b.clock - r.cast > 3000) return;
  const delay = b.clock - r.cast;
  r.delay = r.hits ? Math.min(r.delay, delay) : delay;
  r.hits++;
  r.range = Math.max(r.range, Math.abs(Math.round(target.x) - r.ox));
  r.span = Math.max(r.span, Math.abs(Math.round(target.y) - r.oy));
  r.damage = Math.max(amount, r.damage);
  if (held) r.control++;
  if (launched) r.launch++;
  // Multiple ticks of the same cast still refine the hit model, but only
  // the first impact is a new exchange. Being hit teaches less than acting.
  if (!r.connected) {
    r.connected = true;
    if (enemy) learn(b, 1, r.hits === 1 ? 540 : 155);
    else learn(b, 2, b.pulse ? 340 : 420);
  }
}
function remaining(b, r) {
  return r?.interval && r.cast != null ? Math.max(0, r.cast + r.interval - b.clock) : 0;
}
function situation(b, f, o) {
  const dx = Math.round(o.x - f.x),
    x = Math.abs(dx),
    dy = Math.round(o.y - f.y),
    y = Math.abs(dy);
  const enemy = 'e:' + o.character.id + '/';
  const visible = !o.phased && o.a;
  const active = visible && b.book[enemy + visible.k];
  let danger = 0;
  if (active?.hits && x <= active.range + 32 && y <= active.span + 20) {
    const lead = active.delay - (b.clock - active.cast);
    if (lead >= -60 && lead <= Math.round(dodgeMotion.safe * 1000) - 15) danger = active.control ? 3 : 2;
  }
  let available = 0,
    likely = 0;
  const row = b.next[b.lastMove];
  if (row)
    for (const k of Object.keys(row)) {
      const r = b.book[k];
      if (r.hits && !remaining(b, r) && k.startsWith(enemy) && x <= r.range + 30 && y <= r.span + 15)
        likely = Math.max(likely, row[k]);
    }
  if (likely >= 2 && !visible) danger = b.iq >= 75 && likely >= 3 && x <= 260 ? 2 : 1;
  for (const k of Object.keys(b.book)) if (k.startsWith(enemy) && remaining(b, b.book[k])) available++;
  // One sampled button, interpreted using this match's observations only.
  if (b.read && b.read.key !== 'dodge') {
    const { key, move } = b.read;
    const sample = move && b.book[enemy + move];
    const known = sample?.hits > 0;
    const reach = known ? sample.range + 48 : key === 'atk' ? 260 : 720;
    const depth = known ? sample.span + 32 : key === 'atk' ? 65 : 140;
    const lead = known ? sample.delay - (b.clock - sample.cast) : 0;
    if (x <= reach && y <= depth && lead <= Math.round(dodgeMotion.safe * 1000) - 25 && lead >= -60)
      danger = Math.max(danger, key === 'ult' ? 4 : 3);
  }
  const axis = dx === 0 ? f.d : dx < 0 ? -1 : 1;
  const edge = Math.round(axis > 0 ? f.x - field.left : field.right - f.x);
  const vec = [
    1,
    x < 140,
    x < 260,
    x < 490,
    x > 530,
    y <= 42,
    y <= 90,
    dy < -42,
    dy > 42,
    axis !== f.d,
    !!visible,
    !!o.stun,
    !!o.down,
    o.z > 0,
    !!o.held,
    !!available,
    edge < 240,
    !!f.chain,
    f.hp < o.hp,
    f.mp >= 3,
    danger > 0,
    danger > 1,
    danger > 2,
    !!o.moving,
  ].map(Number);
  return { vec, axis, x, y, dy, danger, edge };
}
// One hidden layer with clipped rectifiers. Both layers update from a
// delayed signed target, as well as a per-action prior for rare situations.
function scores(b, x) {
  const h = [],
    values = b.style.slice();
  for (let j = 0; j < hidden; j++) {
    let s = 0;
    for (let i = 0; i < count; i++) s += x[i] * b.w[j * count + i];
    h[j] = clamp(s, 0, 96);
    for (let k = 0; k < outputs; k++) values[k] += Math.trunc((h[j] * b.v[k * hidden + j]) / 256);
  }
  return { h, values };
}
function train(b, x, k, reward) {
  const { h, values } = scores(b, x);
  const error = clamp(reward * 22 - values[k], -96, 96);
  for (let j = 0; j < hidden; j++) {
    if (!h[j]) continue;
    const index = k * hidden + j,
      old = b.v[index];
    b.v[index] = clamp(old + Math.round((error * h[j]) / 640), -96, 96);
    if (h[j] === 96) continue;
    for (let i = 0; i < count; i++)
      if (x[i]) {
        const n = j * count + i;
        b.w[n] = clamp(b.w[n] + Math.round((error * old) / 720), -48, 48);
      }
  }
  b.style[k] = clamp(b.style[k] + reward, -36, 36);
  b.updated++;
  learn(b, 5, Math.abs(reward) >= 4 ? 1400 : reward > 0 ? 505 : 180);
}
// Entries are legal actions, highest score first. A miss with no alternative
// means hesitation. One draw per decision, never one independent retry per frame.
function select(b, ranked, follow = false) {
  // Preserve the learning curve through 99. Emergence sharply cuts exploration.
  const [initial, target, emerged] = follow ? [32, 8, 2] : b.mode === 2 ? [40, 10, 3] : [28, 5, 1];
  const chance = b.iq === 100 ? emerged * 100 : initial * 100 - (initial - target) * b.iq;
  b.rng = (Math.imul(b.rng, 1664525) + 1013904223) >>> 0;
  const roll = (b.rng / 4294967296) * 10000;
  if (roll >= chance) return ranked[0];
  if (ranked.length > 1) return ranked[ranked.length > 2 && roll < chance / 4 ? 2 : 1];
  b.hesitateUntil = b.clock + 360;
  return -1;
}
function checksum(b) {
  let n = 2166136261;
  const feed = (v) => {
    n = Math.imul(n ^ v, 16777619);
  };
  for (const v of b.w) feed(v);
  for (const v of b.v) feed(v);
  const state = JSON.stringify([
    b.clock,
    b.iq,
    b.budget,
    b.paidAt,
    b.partial,
    b.points,
    b.style,
    b.book,
    b.next,
    b.mode,
    b.skin,
    b.lock,
    b.scan,
    b.lastKey,
    b.lastMove,
    b.read,
    b.pulse,
    b.reward,
    b.escapeSide,
    b.escapeUntil,
    b.study,
    b.updated,
    b.trials,
    b.returned,
    b.rng,
    b.hesitateUntil,
    b.lastRoute,
    b.routeRun,
    b.mx,
    b.my,
    b.nextSample,
  ]);
  for (let i = 0; i < state.length; i++) feed(state.charCodeAt(i));
  return n >>> 0;
}
module.exports = {
  create,
  resetRound,
  observeMove,
  impact,
  remaining,
  situation,
  scores,
  select,
  train,
  gain,
  learn,
  actions,
  checksum,
  limits,
};
