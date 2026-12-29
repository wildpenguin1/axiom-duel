'use strict';
const shots = require('../../core/projectiles.js');
const pea = shots.define('mendel.pea');
// Low bit = wrinkled, high bit = short. The four possible gametes use
// the same bits to indicate inheritance of a recessive allele.
const { clamp, protectedNow, resists } = require('../../core/rules.js');
const capacity = 3,
  cd = 6;
const names = ['高茎圆粒', '高茎皱粒', '矮茎圆粒', '矮茎皱粒'];
const patchRadius = 220, depthScale = 1.85;
const seedHp = (kind) => (kind & 1 ? 180 : 300);
const growTime = (kind) => (kind & 2 ? 1.2 : 3);
const seed = (p, kind) => ({
  x: p.x,
  y: p.y,
  z: 0,
  kind,
  hp: seedHp(kind),
  t: 0,
  grow: growTime(kind),
  shots: 0,
  next: 0,
});
function recharge(f) {
  f.stock = capacity;
  f.cd[0] = f.cd[1] = 0;
}
function cooldown(g, f, dt) {
  if (f.notice && (f.notice.left -= dt) <= 0) f.notice = null;
  if (g.free) recharge(f);
  if (f.stock < capacity && f.cd[0] < 1e-8) {
    f.stock++;
    f.cd[0] = f.cd[1] = f.stock < capacity ? cd : 0;
  }
}
function plant(g, f) {
  f.plants.push(seed(f, f.traits));
  f.stock--;
  if (!f.cd[0]) f.cd[0] = f.cd[1] = cd;
  g.act(f, 'sow', 0.24, 0.05);
  f.a.done = true;
  return true;
}
function damage(g, owner, test, power, source) {
  for (const p of owner.plants) {
    if (p.t >= p.grow || p.hp <= 0 || !test(p)) continue;
    if (source) {
      const hits = (source.seedHits ??= new Set());
      if (hits.has(p)) continue;
      hits.add(p);
    }
    p.hp -= power;
    p.flash = 0.14;
    if (p.hp <= 0) g.emit('uproot', owner);
  }
  if (owner.plants.some((p) => p.hp <= 0)) owner.plants = owner.plants.filter((p) => p.hp > 0);
}
const ground = (o) => !o.z && !o.air && !o.vz && !o.juggled;
const near = (p, o, r = patchRadius) => Math.hypot(p.x - o.x, (p.y - o.y) * depthScale) <= r;
function release(f, o) {
  if (o.held === 'vine') {
    o.held = false;
    o.stun = 0.14;
  }
  f.bind = null;
}
function bind(f, o, p, duration, pull) {
  if (!o.hp || o.forced || protectedNow(o) || resists(o, { grab: true })) return;
  f.bind = { p, pull, left: duration, t: 0, x: o.x, y: o.y, z: o.z };
  o.held = 'vine';
  o.vx = o.vz = o.air = o.hang = o.stun = 0;
  o.juggled = false;
  o.sling = null;
}
function tether(f, o, dt) {
  const b = f.bind;
  if (!b) return;
  if (o.held !== 'vine' || !o.hp || !f.hp || protectedNow(o)) {
    release(f, o);
    return;
  }
  b.t += dt;
  if (b.pull) {
    const w = 1 - Math.pow(1 - Math.min(1, b.t / 0.36), 3);
    o.x = b.x + (b.p.x - b.x) * w;
    o.y = b.y + (b.p.y - b.y) * w;
    o.z = w === 1 ? 0 : b.z * (1 - w) + Math.sin(w * Math.PI) * 55;
  }
  if ((b.left -= dt) <= 1e-8) {
    o.z = 0;
    release(f, o);
  }
}
function hit(g, f, o, p, power, opts) {
  const serial = o.recalled;
  const bound = o.held === 'vine';
  const ok = g.hurt(f, o, power, { skill: true, origin: p, push: 0, ...opts, lock: bound, quiet: bound }, p);
  return ok && serial === o.recalled && !o.forced;
}
function tall(g, f, o, p, age) {
  const grab = p.kind === 1;
  if (!p.aim) {
    if (age > 8) return false;
    if (o.down || protectedNow(o) || !near(p, o, 1060)) return true;
    p.aim = { x: o.x, y: o.y, z: o.z };
    p.shotAt = age + 0.18;
  }
  if (age < p.shotAt) {
    Object.assign(p.aim, { x: o.x, y: o.y, z: o.z });
    return true;
  }
  if (!p.flight) {
    p.flight = clamp(Math.hypot(p.x - p.aim.x, p.y - p.aim.y) / 1700, 0.1, 0.6);
    g.emit('pod', f);
  }
  const u = clamp((age - p.shotAt) / p.flight, 0, 1);
  const ball = (p.ball ??= shots.launch(f, pea, {}, p));
  if (!p.shots && !shots.advance(g, ball, p.x + (p.aim.x - p.x) * u, p.y + (p.aim.y - p.y) * u)) return false;
  ball.z = 110 + (p.aim.z - 110) * u;
  if (u < 1) return true;
  if (!p.shots) {
    p.shots = 1;
    if (!grab) g.strikeProps(f, (q) => near(p.aim, q, 105), 1100);
    if (near(p.aim, o, 108) && Math.abs(o.z - p.aim.z) < 125) {
      if (grab) {
        if (!resists(o, { grab: true }) && hit(g, f, o, p, 460, { projectile: ball, high: true, grab: true }))
          bind(f, o, p, 1.16, true);
      } else hit(g, f, o, p, 1100, { projectile: ball, high: true, vz: 450, push: 255 });
    }
  }
  return f.bind?.p === p || age < p.shotAt + p.flight + 0.13;
}
function patch(g, f, o, p, age) {
  if (p.kind === 3) {
    if (
      age < 3 &&
      p.shots < 2 &&
      age >= p.next &&
      ground(o) &&
      near(p, o) &&
      !o.held &&
      !resists(o, { grab: true })
    ) {
      if (hit(g, f, o, p, 230, { sweep: true, grab: true, pin: true })) {
        p.shots++;
        p.next = age + 1.4;
        bind(f, o, p, 0.8, false);
      }
    }
    return age < 3 || f.bind?.p === p;
  }
  if (p.shots < 10 && age + 1e-8 >= p.next) {
    p.next = ++p.shots * 0.25;
    const last = p.shots === 10;
    g.strikeProps(f, (q) => near(p, q), 110);
    if (ground(o) && near(p, o)) {
      const bound = o.held === 'vine';
      hit(g, f, o, p, 110, {
        sweep: true,
        periodic: !!p.award && !last && !o.down,
        stun: 0.25,
        vz: last && !bound ? 410 : 0,
        push: last && !bound ? 155 : 0,
      });
    }
  }
  return age < 2.5;
}
function tick(g, f, dt) {
  const o = g.f[1 - f.id];
  tether(f, o, dt);
  if (!f.plants.length) return;
  f.plants = f.plants.filter((p) => {
    if (g.end) return true;
    p.t += dt;
    p.flash = Math.max(0, (p.flash || 0) - dt);
    if (p.t + 1e-8 < p.grow) return true;
    p.t = Math.max(p.t, p.grow);
    return (p.kind < 2 ? tall : patch)(g, f, o, p, p.t - p.grow);
  });
}
module.exports = {
  seed,
  patchRadius,
  depthScale,
  seedHp,
  growTime,
  names,
  capacity,
  cd,
  damage,
  plant,
  cooldown,
  recharge,
  tick,
  release,
  bind,
  ground,
  near,
};
