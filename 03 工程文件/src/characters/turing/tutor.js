'use strict';
const net = require('./brain.js');
const { field, clamp } = require('../../core/rules.js');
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
function speak(f, text, span = 2100, special = false) {
  if (f.brain.skin && !text.includes('喵') && !special)
    text = text.replace(/[。？]?$/, (s) => '喵' + (s || '。'));
  f.logs.push({ text, span, special });
  if (f.logs.length > 10) f.logs.shift();
}
function report(g, f) {
  const line = f.logs[0],
    b = f.brain;
  if (line) {
    if (line.at == null) {
      line.at = b.clock;
      g.emit('logT', f);
    }
    if (b.clock - line.at >= line.span) f.logs.shift();
  }
  while (f.level < messages.length && b.iq >= messages[f.level][0]) {
    const [mark, s] = messages[f.level++];
    speak(f, s, mark === 100 ? 3450 : 1900);
    if (mark === 100) speak(f, '你好，世界。', 2700);
  }
}
function switchMode(g, f) {
  const b = f.brain;
  b.mode = (b.mode + 1) % 3;
  if (!b.mode) b.pulse = b.read = null;
  g.emit('modeT', f, b.mode);
  return true;
}
function hold(f, on) {
  f.holding = on && f.mp === 2 && !f.brain.skin;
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
  if (index < 0 || b.pulse) return;
  b.study = { index, x: net.situation(b, f, o).vec, end: b.clock + 480, combo: o.combo, failed: false };
}
function reward(g, f, b) {
  const q = b.reward;
  if (!q) return;
  if (control(g, f)) q.fail = true;
  if (q.until > b.clock) return;
  net.train(b, q.x, q.index, q.fail ? -6 : 6);
  b.reward = null;
  if (!q.fail) {
    f.mp = Math.min(4, f.mp + 1);
    g.emit('rewardT', f);
  }
}
function act(g, f, o, b, ctx, index) {
  const key = net.actions[index];
  const prev = [f.dx, f.dy, f.d];
  if (index < 3) {
    f.dx = index === 2 ? -ctx.axis : ctx.axis;
    f.dy = 0;
    b.acting = true;
    const ok = g.start(f, key);
    b.acting = false;
    f.dx = prev[0];
    f.dy = prev[1];
    if (!ok) {
      f.d = prev[2];
      return false;
    }
  }
  const span = index === 1 ? 360 : index === 2 ? 310 : 230;
  // Drop just the buffered repeat. A held attack resumes from its actual button state.
  if (f.queue && f.q === 'atk') f.queue = 0;
  b.pulse = { until: b.clock + span, index, axis: ctx.axis };
  b.lock = b.clock + (b.mode === 1 ? 4000 : 2500);
  b.reward = { until: b.clock + 1500, x: ctx.vec, index, fail: false };
  b.trials++;
  b.study = null;
  g.emit('autoT', f);
  return true;
}
function decide(g, f, o, b) {
  const recovery = f.a?.k === 'atk' && f.a.done;
  const repeating = recovery || f.auto || (f.queue && f.q === 'atk');
  if (
    !b.mode ||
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
  const { x, y, danger, vec, axis } = ctx;
  // Never replace an intended string with AI offense, or interrupt its active hits.
  if (repeating && (danger < 2 || o.stun || (!o.a && !b.read))) return;
  if (recovery) {
    if (!f.cd[2] && net.select(b, [2]) === 2) act(g, f, o, b, ctx, 2);
    return;
  }
  const aggressive = b.mode === 2;
  // Unlike the CPU opponent, even the distances come from observed hit samples.
  const own = b.book['p:turing/atk'],
    tape = b.book['p:turing/readTape'];
  const values = net.scores(b, vec).values;
  const picks = [];
  if (danger >= 2) {
    if (!f.cd[2]) picks.push([2, 18 * danger]);
    if (f.y > field.top + 58) picks.push([5, 15 * danger + (o.y >= f.y ? 6 : 0)]);
    if (f.y < field.bottom - 58) picks.push([6, 15 * danger + (o.y < f.y ? 6 : 0)]);
    if (ctx.edge > 133) picks.push([4, 12 * danger]);
  }
  if (aggressive && !repeating && !f.holding && b.read?.key !== 'dodge' && danger < 2) {
    if (own?.hits && x <= own.range + 24 && y <= own.span + 19) picks.push([0, 32 + (o.stun ? 18 : 0)]);
    if (tape?.hits && !f.cd[1] && x <= tape.range + 28 && y <= tape.span + 18) picks.push([1, 28]);
    if (!picks.length && (danger === 1 || (!danger && (o.stun || o.a || b.read)))) {
      if (y >= 60) picks.push([ctx.dy > 0 ? 6 : 5, 18]);
      else if (x > 170 && x < 550) picks.push([3, 18]);
    }
    // Bounded exploration: try legal buttons, never the ultimate.
    if (!picks.length && !danger && x < 505 && y < 105 && (o.a || o.moving || f.moving || o.stun))
      {
        picks.push([0, 12]);
        if (!f.cd[1]) picks.push([1, 12]);
      }
  }
  const ranked = picks.map(([i, prior]) => ({
    i, score: prior + clamp(values[i], -22, 22) + (i === 1 && !tape && own ? 6 : 0),
  })).sort((a, b) => b.score - a.score || a.i - b.i);
  if (!ranked.length || ranked[0].score < (aggressive ? 5 : 37)) return;
  const choice = net.select(b, ranked.map(p => p.i));
  if (choice >= 0) act(g, f, o, b, ctx, choice);
}
function tick(g, dt) {
  const lab = g.lab;
  lab.time += dt;
  const clock = Math.round(lab.time * 1000);
  const active = !g.frozenBy && !g.f.some((f) => f.character.isExclusive?.(f)) && g.stop <= 0;
  const plans = [];
  for (let i = 0; i < 2; i++) {
    const b = lab.teams[i],
      f = g.f[i],
      o = g.f[1 - i];
    if (!b) continue;
    b.clock = clock;
    const blocked = control(g, f);
    if (b.pulse && (blocked || clock >= b.pulse.until)) b.pulse = null;
    if (b.study) {
      const s = b.study;
      if (blocked) s.failed = true;
      if (clock >= s.end) {
        const good = !s.failed && (s.index > 1 || s.combo < o.combo);
        net.train(b, s.x, s.index, good ? 2 : -1);
        if (good) net.gain(b, 4);
        b.study = null;
      }
    }
    if (f.brain) {
      costume(g, f, dt);
      reward(g, f, b);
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
        Math.abs(f.x - o.x) < 720
      ) {
        // Only associate a newly visible move, never a previous move that is still recovering.
        const move = !o.phased && o.a && o.a.t <= dt + 1e-6 ? o.a.k : null;
        b.read = { key: edge, end: clock + 220, move };
        b.scan = clock + 12000;
        const label = { atk: '普攻', one: '一技能', two: '二技能', ult: '奥义', dodge: '闪避' };
        f.readLabel = label[edge] || '指令';
        speak(f, '已读取' + f.readLabel);
      }
      // Inspect the first open frame before a held button starts the next punch.
      const boundary = !f.a && (f.auto || (f.queue && f.q === 'atk'));
      if (active && (b.read || boundary || clock >= f.nextThink)) {
        f.nextThink = clock + (b.iq < 25 ? 104 : b.iq < 50 ? 79 : b.iq < 75 ? 62 : 46);
        plans.push([f, o, b]);
      }
    }
    if (active && !blocked && !b.pulse && f.moving && !f.a && clock >= b.nextSample) {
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
        net.gain(b, 1);
      }
      b.mx = dx;
      b.my = dy;
      b.nextSample = clock + 550;
    }
  }
  lab.pressed.fill('');
  for (const args of plans) decide(g, ...args);
}
function movement(f) {
  const p = f.brain.pulse;
  if (!p || p.index < 3) return null;
  return [p.index === 3 ? p.axis : p.index === 4 ? -p.axis : 0, p.index === 5 ? -1 : p.index === 6 ? 1 : 0];
}
function install(g, teams, time = 0) {
  if (!teams.some(Boolean)) return;
  const lab = (g.lab = { teams, pressed: ['', ''], time });
  lab.tick = tick;
  lab.seed = (seed) => {
    teams.forEach((b, side) => {
      if (b) b.rng = (seed ^ Math.imul(side + 1, 2654435761)) >>> 0;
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
      net.observeMove(b, f, i !== f.id, a);
      if (i === f.id && !b.acting && !b.pulse) {
        const k = a.k === 'atk' ? 0 : a.k === 'dodge' || a.k === 'escape' ? 2 : a.k === 'readTape' ? 1 : -1;
        if (k >= 0) record(b, f, g.f[1 - i], k);
      }
    }
  };
  lab.contact = (f, o, amount, cc, up) => {
    for (let i = 0; i < 2; i++) {
      const b = teams[i];
      if (!b) continue;
      net.impact(b, i !== f.id, o, amount, cc, up);
      if (cc && i === o.id) {
        if (b.reward) b.reward.fail = true;
        if (b.study) b.study.failed = true;
      }
    }
  };
  lab.signature = () => teams.map((b) => (b ? net.checksum(b) : 0));
}
function setup(g) {
  install(
    g,
    g.f.map((f) => f.brain || null),
  );
  // Both seats learn in relay even while the identity of reserves is private.
  g.attachRelay = (relay) => {
    const teams = (relay.learners ||= [net.create(), net.create()]);
    for (const f of g.f) {
      const b = net.resetRound(teams[f.id]);
      if (f.brain) {
        f.brain = b;
        f.level = Math.max(0, messages.filter((x) => b.iq >= x[0]).length - 1);
      }
    }
    install(g, teams, teams[0].clock / 1000);
  };
}
module.exports = { setup, hold, movement, switchMode, speak, control };
