'use strict';
const { clamp, field } = require('../../core/rules.js');
const { trail, strike, dist } = require('./forms.js');
const shots = require('../../core/projectiles.js');
const types = {};
for (const name of ['fruit', 'spear', 'arrow', 'rifle']) types[name] = shots.define('darwin.' + name);
const ranges = [595, 805, 980, 672];
function fire(g, f, a, i) {
  const kind = ['spear', 'arrow', 'rifle', 'fruit'][i],
    p = shots.launch(f, types[kind], {
      kind,
      d: f.d,
      t: 0,
      meter: a.meter,
      speed: [1500, 2130, 0, 1010][i],
      range: ranges[i],
      z: 92,
      dmg: [275, 285, 440, 540][i],
    });
  if (i === 3) p.dy = clamp(f.dy, -1, 1) * 0.42;
  if (i === 2) {
    trail(f, 'shot', f.x, f.y, 100, 0.21, { w: ranges[2] });
    g.emit('dartD', f);
  }
  f.things.push(p);
}
function hitProp(g, f, o, p) {
  const close = (q) => Math.abs(q.x - p.x) <= p.w && Math.abs(q.y - p.y) <= p.h;
  g.strikeProps(f, close, p.dmg, p);
  if (close(o)) return strike(g, f, o, p.dmg, { origin: p, stun: 0.57, push: 50, ...p.opts }, p.meter);
}
function explode(g, f, o, p) {
  p.spent = true;
  p.w = 236;
  p.h = 106;
  p.opts = { high: true, projectile: p.grounded ? undefined : { ...p, spent: false } };
  hitProp(g, f, o, p);
  trail(f, 'burst', p.x, p.y, p.z, 0.42);
  g.emit('fruitD', f);
}
function tickThing(g, f, o, p, dt) {
  p.t += dt;
  if (p.kind === 'trap') {
    if (p.t > 0.45) p.spent = true;
    else if (dist(p, o) < p.w && Math.abs(p.y - o.y) <= p.h) {
      p.spent = true;
      hitProp(g, f, o, p);
      trail(f, 'spark', p.x, p.y, 32);
    }
    return;
  }
  if (p.kind === 'fallen') {
    if (p.t > 0.12) {
      p.spent = true;
      hitProp(g, f, o, p);
      trail(f, 'wood', p.x, p.y, 0, 0.42, { d: p.d });
    }
    return;
  }
  if (p.grounded) {
    if (p.t >= 4 || (!o.air && o.z < 90 && dist(p, o) < 142)) explode(g, f, o, p);
    return;
  }
  const fruit = p.kind === 'fruit',
    old = p.x;
  const s = Math.min(p.range, p.speed ? p.t * p.speed : p.range),
    u = s / p.range;
  const x = clamp(p.origin.x + p.d * s, field.left, field.right);
  if (!shots.advance(g, p, x, clamp(p.origin.y + s * (p.dy || 0), field.top, field.bottom))) return;
  if (fruit) p.z = 90 * (1 - u) + 117 * Math.sin(u * Math.PI);
  if (p.kind === 'spear') p.z = 104 - 58 * u * u;
  const inside = (q) =>
    (q.x - old) * p.d >= -26 && (q.x - p.x) * p.d <= 22 && Math.abs(q.y - p.y) <= (fruit ? 77 : 68);
  if (!fruit) g.strikeProps(f, inside, p.dmg, p);
  if (inside(o) && (!fruit || Math.abs(p.z - o.z - 80) < 117)) {
    if (fruit) {
      explode(g, f, o, p);
      return;
    }
    const last = p.kind === 'rifle';
    strike(
      g,
      f,
      o,
      p.dmg,
      {
        projectile: p,
        high: true,
        push: last ? 380 : p.kind === 'spear' ? 285 : 0,
        vz: last ? 345 : 0,
        stun: 0.55,
      },
      p.meter,
    );
    p.spent = true;
  }
  if (s >= p.range || x === field.left || x === field.right) {
    if (fruit) {
      p.grounded = true;
      p.t = 0;
      p.z = 0;
    } else p.spent = true;
  }
}
function drop(f, t) {
  const d = Math.sign(f.dx) || t.d;
  f.things.push({
    kind: 'fallen',
    x: t.x + d * 165,
    y: t.y,
    d,
    t: 0,
    w: 242,
    h: 100,
    opts: { sweep: true, push: 415, fromX: t.x, vz: 360, high: true },
    meter: t.meter,
    dmg: 350,
  });
}
function update(g, f, dt) {
  const o = g.f[1 - f.id];
  for (const key of ['mark', 'kelp', 'reclaim', 'tideLock', 'formCue'])
    if (f[key]) f[key] = Math.max(0, f[key] - dt);
  if (f.waveLock && !(o.juggled || o.stun || o.down || o.rising || o.held)) f.waveLock = false;
  if (f.lastV && !(o.stun || o.held || o.juggled || o.down || o.forced || o.rising || o.hang)) {
    f.lastV = false;
    f.link = false;
  }
  if (f.net) {
    const m = f.net;
    if ((m.left -= dt) <= 0) f.net = null;
    else if (Math.abs(m.x - o.x) <= m.w && Math.abs(m.y - o.y) <= m.h) o.strideFactor *= 0.7;
  }
  for (let i = 0; i < 3; i++) {
    const q = f.follow[i];
    if (!q) continue;
    q.age += dt;
    if (q.source && f.a?.k === q.source) continue;
    q.source = null;
    if ((q.left -= dt) <= 1e-8) {
      if (q.k === 'fall') drop(f, q);
      f.follow[i] = null;
    }
  }
  for (const p of f.things) {
    tickThing(g, f, o, p, dt);
    if (g.end) return;
  }
  f.things = f.things.filter((p) => !p.spent);
  f.tracesD = f.tracesD.filter((p) => (p.t += dt) < p.len);
  if (f.grasp && f.grasp.kind !== 'origin') {
    if (o.held !== 'nature') f.grasp = null;
    else if ((f.grasp.time -= dt) <= 0) require('./forms.js').release(f, o);
  }
}
module.exports = { update, drop, fire };
