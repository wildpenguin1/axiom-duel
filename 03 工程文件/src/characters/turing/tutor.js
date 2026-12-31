'use strict';
const net = require('./brain.js');
const kit = require('./kit.js');
const outcome = require('./outcome.js');
const { field, clamp, protectedNow } = require('../../core/rules.js');
const messages = [
  [0, '你好，世界'],
  [25, '正在学习'],
  [50, '预测成功'],
  [75, '我在学习'],
  [90, '我在思考'],
  [99, '我思'],
  [100, '我思，故我在。'],
];
const control = (g, f) =>
  !!(
    f.stun ||
    f.down ||
    f.held ||
    f.rising ||
    f.forced ||
    f.juggled ||
    f.sling ||
    f.hang ||
    (g.frozenBy && g.frozenBy !== f)
  );
function speak(f, text, span = 1420, special = false) {
  if (f.brain.skin && !text.includes('喵') && !special)
    text = text.replace(/[。？]?$/, (s) => '喵' + (s || '。'));
  f.logs.push({ text, span, special });
  if (f.logs.length > 10) f.logs.shift();
}
function report(g, f) {
  const b = f.brain;
  if (f.logs[0]?.at != null && b.clock - f.logs[0].at >= f.logs[0].span) f.logs.shift();
  const old = f.level;
  while (f.level < messages.length && b.iq >= messages[f.level][0]) f.level++;
  if (old < f.level) {
    // Do not queue stale milestones behind a more recent level.
    const [mark, s] = messages[f.level - 1];
    f.logs = f.logs.filter((m) => m.special);
    speak(f, s, mark === 100 ? 2150 : 1300);
    if (mark === 100) speak(f, '你好，世界。', 1550);
  }
  const line = f.logs[0];
  if (line && line.at == null) {
    line.at = b.clock;
    g.emit('logT', f);
  }
}
function switchMode(g, f) {
  const b = f.brain;
  if (b.pulse) return false;
  b.mode = (b.mode + 1) % 3;
  if (!b.mode) b.read = null;
  g.emit('modeT', f, b.mode);
  return true;
}
function hold(f, on) {
  f.holding = on && !f.brain.pulse && f.mp === 2 && !f.brain.skin;
  f.press = 0;
}
function costume(g, f, dt) {
  const b = f.brain;
  if (f.mp !== 2) hold(f, false);
  if (!f.holding) return;
  f.press += dt;
  if (f.press < 2 - 1e-7) return;
  hold(f, false);
  b.skin = true;
  f.changeAt = b.clock;
  f.logs.length = 0;
  g.emit('modeT', f, 3);
  if (b.iq === 100) {
    speak(f, '我知道你想干什么喵。', 2600, true);
    speak(f, '仅此一次喵。', 2200, true);
  } else {
    speak(f, '正在分配资源', 1200, true);
    speak(f, '左右耳加载完成', 1500, true);
    speak(f, '这也是人工智能的一部分喵？', 3400, true);
  }
}
function record(b, f, o, index) {
  if (index < 0 || b.pulse || b.acting) return;
  const ctx = net.situation(b, f, o);
  const escaping = f.a?.k === 'escape';
  b.study = {
    index,
    x: ctx.vec,
    end: b.clock + (escaping ? 1650 : 480),
    failed: false,
    connected: false,
    danger: ctx.danger,
    escaping,
    escaped: b.escapeSide === 'theirs' && b.clock < b.escapeUntil,
  };
}
// One owner from the first movement frame through the last recovery frame.
// The chain can extend on confirmed contact. A miss never starts another plan.
function release(f) {
  const b = f.brain;
  if (!b.pulse) return;
  b.pulse = null;
  if (b.reward) b.reward.until = Math.max(b.reward.until, b.clock + 450);
  b.returned = b.clock;
  b.lock = Math.max(b.lock, b.clock + 700);
}
function filterInput(g, f, key) {
  const b = f.brain,
    p = b.pulse;
  if (!p) return false;
  if (control(g, f)) {
    release(f);
    return false;
  }
  if (key === 'one' && b.clock - p.since >= 2000) release(f);
  return true;
}
function issue(g, f, index, axis) {
  const b = f.brain,
    prev = [f.dx, f.dy, f.d];
  // Near a wall a backwards dodge runs out of space. Use the open lane.
  const room = axis > 0 ? f.x - field.left : field.right - f.x;
  const vertical = index === 2 && room < kit.dodgeMotion.x / 2;
  f.dx = vertical ? 0 : index === 2 ? -axis : axis;
  f.dy = vertical ? (f.y < (field.top + field.bottom) / 2 ? 1 : -1) : 0;
  let ok = false;
  b.acting = true;
  try {
    ok = g.start(f, net.actions[index]);
    return ok;
  } finally {
    b.acting = false;
    [f.dx, f.dy] = prev;
    if (!ok) f.d = prev[2];
  }
}
function act(g, f, o, b, ctx, index) {
  if (index < 3 && !issue(g, f, index, ctx.axis)) return false;
  f.queue = 0;
  f.q = '';
  b.pulse = {
    since: b.clock,
    index,
    axis: ctx.axis,
    advance: index === 3 || (index >= 5 && ctx.danger < 2),
    until: b.clock + 235,
  };
  b.lock = b.clock + (b.mode === 1 ? 4000 : 2500);
  outcome.begin(b, ctx, index, o);
  b.trials++;
  b.study = null;
  g.emit('autoT', f);
  return true;
}
function maintain(g, f, o, b, active) {
  const p = b.pulse;
  if (!p) return;
  if (!b.mode || control(g, f) || !o.hp || !f.hp) return release(f);
  if (!active || f.a) return;
  // If the defender spent a substitution, watch the new position rather
  // than continuing to punch their old one. Commit once protection ends.
  const q = b.reward;
  if (q?.escape === 'theirs' && !q.reply && b.mode === 2 && !q.failed) {
    if (b.clock - p.since >= 2700 || b.clock >= b.escapeUntil || o.down || o.rising) return release(f);
    const dx = o.x - f.x;
    const self = kit.inspect(g, f, Math.abs(dx), Math.abs(o.y - f.y));
    const next = self.punch ? 0 : self.catch ? 1 : -1;
    if (next < 0) return release(f);
    if (protectedNow(o) || o.a?.k === 'escape') return;
    if (net.select(b, [next]) < 0) return release(f);
    p.axis = Math.sign(dx) || f.d;
    if (!issue(g, f, next, p.axis)) return release(f);
    q.reply = true;
    p.index = next;
    p.advance = false;
    return;
  }
  if (p.index === 2 || o.down || o.rising || o.held || o.phased || protectedNow(o)) return release(f);
  if (p.index >= 3 && !p.advance) {
    if (b.clock >= p.until) release(f);
    return;
  }
  if (b.mode !== 2 || b.clock - p.since >= 2700) return release(f);
  const dx = o.x - f.x,
    dy = o.y - f.y;
  if (dx * p.axis < 0) return release(f);
  const self = kit.inspect(g, f, Math.abs(dx), Math.abs(dy));
  let next = 0;
  if (p.advance) {
    if (!self.punch && !self.catch) {
      if (b.clock >= p.until || (p.index === 5 && dy >= 0) || (p.index === 6 && dy <= 0)) return release(f);
      return;
    }
    if (!self.punch) next = 1;
  } else {
    // Stop at the end of a string, after a whiff, or on an escape.
    if (!o.stun || !self.punch || (p.index === 0 && self.n === 1)) return release(f);
    if (o.stun < self.first && !o.juggled) return release(f);
  }
  if (!issue(g, f, next, p.axis)) return release(f);
  p.index = next;
  p.advance = false;
}
function decide(g, f, o, b) {
  const recovery = f.a?.k === 'atk' && f.a.done;
  const repeating = recovery || f.auto || (f.queue && f.q === 'atk');
  if (
    !b.mode ||
    b.pulse ||
    f.holding ||
    b.lock > b.clock ||
    b.hesitateUntil > b.clock ||
    b.reward ||
    (f.a && !recovery) ||
    (f.queue && f.q !== 'atk') ||
    f.escapeLag ||
    control(g, f) ||
    f.selecting ||
    o.down ||
    o.rising ||
    o.held ||
    o.phased ||
    !f.hp ||
    !o.hp
  )
    return;
  const ctx = net.situation(b, f, o);
  const { x, y, danger, vec } = ctx;
  const self = kit.inspect(g, f, x, y);
  // Never replace an intended string with AI offense, or interrupt its active hits.
  if (repeating && (danger < 2 || o.stun || (!o.a && !b.read))) return;
  if (recovery) {
    if (self.dodge && self.recovery > 0 && net.select(b, [2]) === 2) act(g, f, o, b, ctx, 2);
    return;
  }
  const aggressive = b.mode === 2;
  const values = net.scores(b, vec).values;
  const picks = [];
  if (danger >= 2) {
    if (self.dodge) picks.push([2, 18 * danger + (b.read ? 12 : 0)]);
    const step = self.sidestep * 0.2;
    if (f.y >= field.top + step) picks.push([5, 15 * danger + (o.y >= f.y ? 6 : 0)]);
    if (f.y <= field.bottom - step) picks.push([6, 15 * danger + (o.y < f.y ? 6 : 0)]);
    if (ctx.edge >= self.walk * 0.23) picks.push([4, 12 * danger]);
  }
  if (aggressive && !repeating && !protectedNow(o) && danger < 2) {
    // A sampled dodge is a reason to wait, not to spend a grab on invulnerability.
    if (b.read?.key === 'dodge' && o.a?.k === 'dodge') return;
    const punish = b.read?.key === 'dodge' || o.stun > 0;
    const opening = punish || o.a || o.moving || f.moving || b.read;
    if (opening) {
      if (self.punch) {
        const fast = self.first <= kit.tape.active && self.endLag < 0.2;
        const lethal = self.damage * 0.79 >= o.hp;
        picks.push([0, 32 + (punish ? 15 : 0) + (fast ? 6 : 0) + (lethal ? 14 : 0)]);
      }
      if (self.catch) picks.push([1, self.punch ? 26 : 40]);
      if (!picks.length) {
        const depth = f.cd[1] ? kit.depth : kit.tape.depth;
        const reach = f.cd[1] ? kit.chain[0][3] + kit.chain[0][4] : kit.tape.reach;
        // Commit to one axis only when a short step can actually open a line.
        if (y > depth && y <= depth + self.sidestep * 0.22 && x <= reach)
          picks.push([ctx.dy > 0 ? 6 : 5, 22]);
        else if (y <= depth && x > reach && x <= reach + self.walk * 0.22) picks.push([3, 22]);
      }
    }
  }
  const ranked = picks
    .map(([i, prior]) => ({
      i,
      score: prior + clamp(values[i], -22, 22),
    }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  if (!ranked.length || ranked[0].score < (aggressive ? 5 : 37)) return;
  const choice = net.select(
    b,
    ranked.map((p) => p.i),
  );
  if (choice >= 0) act(g, f, o, b, ctx, choice);
}
function tick(g, dt) {
  const lab = g.lab;
  lab.time += dt;
  const elapsed = Math.round(lab.time * 1000);
  const active = !g.frozenBy && !g.f.some((f) => f.character.isExclusive?.(f)) && g.stop <= 0;
  const plans = [];
  for (let i = 0; i < 2; i++) {
    const b = lab.teams[i],
      f = g.f[i],
      o = g.f[1 - i];
    if (!b) continue;
    const clock = lab.offsets[i] + elapsed;
    b.clock = clock;
    const blocked = control(g, f);
    maintain(g, f, o, b, active);
    if (b.study) {
      const s = b.study;
      if (blocked) s.failed = true;
      if (clock >= s.end) {
        const success = s.follow || (!s.escaped && (s.connected || (s.index >= 2 && s.danger >= 2)));
        const score = s.failed
          ? s.escaped || s.escaping
            ? -4
            : -2
          : s.follow
            ? 4
            : success
              ? 2
              : s.index < 2
                ? -1
                : 0;
        if (score) net.train(b, s.x, s.index, score);
        if (score > 0) net.learn(b, 4, 270);
        b.study = null;
      }
    }
    costume(g, f, dt);
    outcome.settle(g, f, blocked);
    report(g, f);
    if (f.auto || f.a || f.moving || blocked || f.dx || f.dy || f.writing) f.idle = 0;
    else f.idle += dt;
    if (f.idle > 16 && !f.letter) {
      f.letter = clock;
      speak(f, '检测到私人信件');
      speak(f, '访问被拒绝');
    }
    if (b.read && clock >= b.read.end) b.read = null;
    const edge = b.iq === 100 && lab.pressed[1 - i];
    if (
      active &&
      b.mode &&
      b.iq === 100 &&
      clock >= b.lock &&
      clock >= b.scan &&
      edge &&
      !blocked &&
      (!f.a || f.a.k === 'atk') &&
      !b.reward &&
      !b.pulse &&
      Math.abs(f.x - o.x) < 720
    ) {
      // Only associate a newly visible move, never a previous move that is still recovering.
      const move = !o.phased && o.a && o.a.t <= dt + 1e-6 ? o.a.k : null;
      // Internal intent only. Wait out a dodge, or plan an escape at the next
      // cancellable frame. Never forward the sampled key to the HUD.
      b.read = { key: edge, end: clock + (edge === 'dodge' ? 480 : 350), move };
      b.scan = clock + 12000;
    }
    // Inspect the first open frame before a held button starts the next punch.
    const boundary = !f.a && (f.auto || (f.queue && f.q === 'atk'));
    if (active && (b.read || boundary || clock >= f.nextThink)) {
      f.nextThink = clock + (b.iq < 25 ? 104 : b.iq < 50 ? 79 : b.iq < 75 ? 62 : 46);
      plans.push([f, o, b]);
    }
    if (
      active &&
      !blocked &&
      !b.pulse &&
      clock - (b.returned ?? -5000) > 32 &&
      f.moving &&
      !f.a &&
      clock >= b.nextSample
    ) {
      const dx = Math.round(f.x),
        dy = Math.round(f.y);
      if (Math.abs(dx - b.mx) + Math.abs(dy - b.my) > 16 && (o.a || o.stun)) {
        record(
          b,
          f,
          o,
          Math.abs(dy - b.my) > Math.abs(dx - b.mx)
            ? dy > b.my
              ? 6
              : 5
            : (dx - b.mx) * (o.x - f.x) > 0
              ? 3
              : 4,
        );
        net.learn(b, 1, 200);
      }
      b.mx = dx;
      b.my = dy;
      b.nextSample = clock + 550;
    }
  }
  if (active || g.frozenBy || g.f.some((f) => f.character.isExclusive?.(f))) lab.pressed.fill('');
  for (const args of plans) decide(g, ...args);
}
function movement(f) {
  const p = f.brain.pulse;
  if (!p) return null;
  if (p.index < 3) return [0, 0];
  return [p.index === 3 ? p.axis : p.index === 4 ? -p.axis : 0, p.index === 5 ? -1 : p.index === 6 ? 1 : 0];
}
function install(g, relay = null) {
  const teams = g.f.map((f) => f.brain || null);
  if (!relay && !teams.some(Boolean)) return;
  const lab = (g.lab = { teams, pressed: ['', ''], time: 0, offsets: teams.map((b) => b?.clock || 0) });
  lab.tick = tick;
  lab.seed = (seed) => {
    if (relay) relay.learningSeed = seed;
    teams.forEach((b, side) => {
      if (b) seedSide(b, seed, side);
    });
  };
  lab.command = (f, key) => {
    const observer = g.f[1 - f.id].brain;
    if (observer?.iq === 100 && observer.mode) lab.pressed[f.id] = key;
  };
  lab.action = (f, a) => {
    for (let i = 0; i < 2; i++) {
      const b = teams[i];
      if (!b) continue;
      if (a.k === 'escape') outcome.escape(b, i !== f.id);
      if (b.acting && i === f.id) a.machine = true;
      net.observeMove(b, f, i !== f.id, a);
      if (
        i !== f.id &&
        b.reward?.defensive &&
        !a.done &&
        !b.reward.threat &&
        b.pulse &&
        a.k !== 'escape' &&
        a.k !== 'dodge' &&
        net.situation(b, g.f[i], f).danger >= 2
      )
        b.reward.threat = true;
      if (i === f.id && !b.acting && !b.pulse) {
        const k = a.k === 'atk' ? 0 : a.k === 'dodge' || a.k === 'escape' ? 2 : a.k === 'readTape' ? 1 : -1;
        if (k >= 0) record(b, f, g.f[1 - i], k);
      }
    }
  };
  lab.contact = (f, o, amount, cc, up, automated) => {
    for (let i = 0; i < 2; i++) {
      const b = teams[i];
      if (!b) continue;
      net.impact(b, i !== f.id, o, amount, cc, up);
      outcome.contact(b, i !== f.id, cc, amount, automated);
      if (cc && i === o.id) release(o);
    }
  };
  lab.finish = () => {
    for (const f of g.f) if (f.brain) outcome.settle(g, f, control(g, f));
  };
  lab.signature = () => teams.map((b) => (b ? net.checksum(b) : 0));
}
function seedSide(b, seed, side) {
  b.rng = (seed ^ Math.imul(side + 1, 2654435761)) >>> 0;
}
function setup(g) {
  install(g);
  // Only revealed, active Turings learn. No reserve lineup is queried.
  g.attachRelay = (relay) => {
    const saved = (relay.learners ||= [null, null]);
    for (const f of g.f) {
      if (!f.brain) continue;
      if (!saved[f.id]) {
        saved[f.id] = f.brain;
        if (relay.learningSeed != null) seedSide(f.brain, relay.learningSeed, f.id);
      } else {
        f.brain = net.resetRound(saved[f.id]);
        f.level = messages.filter(([mark]) => f.brain.iq >= mark).length;
        f.brain.mx = Math.round(f.x);
        f.brain.my = Math.round(f.y);
      }
    }
    install(g, relay);
  };
}
module.exports = { setup, filterInput, hold, movement, switchMode, speak, control };
