'use strict';
const { clamp, field, protectedNow } = require('../../core/rules.js');
const traits = require('../../core/traits.js');
const pages = ['烈火燎原', '墨海翻涌', '交叉光束', '同声相应', '爆燃', '移形换影', '龙吸水', '余音绕梁'];
const glyph = '火浪光鸣爆镜风震';
const fuel = traits.tags('可燃 可吞吸 场上物'),
  bronze = traits.tags('拦截 可导电 可共振 场上物');
const bx = (x) => clamp(x, field.left, field.right);
const near = (u, v, r, h) => Math.abs(u.x - v.x) <= r && Math.abs(u.y - v.y) <= h;
const reflect = (mirror, p) => ({ x: 2 * mirror.x - p.x, y: 2 * mirror.y - p.y, d: -p.d });
function ink(f, k, p, len, extra = {}) {
  f.paint.push({ k, x: p.x, y: p.y, d: p.d || f.d, t: 0, len, ...extra });
}
function record(g, f, n) {
  if (f.pages.length === 4) f.pages.shift();
  f.pages.push(n);
  f.sealTime = 1.1;
  g.emit('writeS', f, n);
  ink(f, 'sign', f, 0.88, { n });
}
function strike(g, f, o, a, power, flags = {}) {
  const hit = g.hurt(f, o, power, { skill: true, high: true, ...flags }, a);
  if (hit && a.slot === 2 && !a.offered) {
    a.offered = true;
    f.follow = 2.65;
  }
  return hit;
}
function wave(f, source, k, pos, n, interval, delay = 0, extra = {}) {
  f.tides.push({ k, x: pos.x, y: pos.y, d: pos.d || f.d, source, n, i: 0, interval, wait: delay, ...extra });
}
function patch(f, x, y, life = 6) {
  f.oil.push({ x: bx(x), y, tags: fuel, radius: 47, life, burn: 0, by: -1 });
}
function ignite(f, seed, by) {
  if (!seed.life || seed.burn) return;
  seed.burn = 2.55;
  seed.by = by;
  seed.life = 2.55;
  ink(f, 'spark', seed, 0.36);
}
function surfaces(f) {
  return f.mirror ? [f.mirror, ...f.oil] : f.oil;
}
function react(g, f, other, obj, kind, token) {
  if (kind === 'remove') {
    obj.life = 0;
    return;
  }
  if (kind === 'burn') {
    ignite(f, obj, other.id);
    return;
  }
  if (kind === 'block') {
    obj.flash = 0.22;
    g.emit('clangS', f);
    return;
  }
  if (obj.last === token && token) return;
  obj.last = token;
  if (kind === 'charge' || kind === 'vibrate') {
    obj.lit = 1.3;
    ink(f, 'coil', obj, 0.62);
    if (near(obj, f, 161, 75)) g.hurt(other, f, 115, { high: true, origin: obj, stun: 0.23, push: 80 }, null);
  }
}
function updateOil(g, f, o, dt) {
  const wet = f.oil.find((q) => q.life > 0 && near(q, o, 53, 48));
  if (wet && !wet.burn && !o.z) f.stain = 1.2;
  if (f.stain > 0 && !o.z && !wet && f.oil.length < 38 && f.oil.some((q) => q.life > 0 && near(q, o, 86, 65)))
    patch(f, o.x, o.y, 3.2);
  if (wet && !o.z && !o.held && !o.stun && !o.a && !o.down && !o.rising && !o.forced) {
    const slip = f.slip;
    const gain = 1 - Math.exp(-7 * dt);
    slip.x += (o.dx - slip.x) * gain;
    slip.y += (o.dy - slip.y) * gain;
    // Drift only while coasting or reversing. Never overwrite the input.
    if (slip.x * o.dx <= 0) o.x = bx(o.x + slip.x * dt * 330);
    if (slip.y * o.dy <= 0) o.y = clamp(o.y + slip.y * dt * 170, field.top, field.bottom);
  } else f.slip.x = f.slip.y = 0;
  for (const q of f.oil) {
    q.life -= dt;
    if (q.life <= 0 || !q.burn) continue;
    q.burn -= dt;
    if (q.burn < 2.47 && !q.lit) {
      q.lit = true;
      for (const next of f.oil) if (near(q, next, 89, 70)) ignite(f, next, q.by);
    }
    const actor = g.f[q.by],
      victim = g.f[1 - q.by];
    if (!f.fireTick[q.by] && near(q, victim, 56, 47) && victim.z < 65) {
      f.fireTick[q.by] = 0.34;
      g.hurt(actor, victim, 64, { origin: q, periodic: true, sweep: true }, null);
    }
  }
  f.oil = f.oil.filter((p) => p.life > 0);
}
function tickWaves(g, f, o, dt) {
  for (const w of f.tides) {
    w.wait -= dt;
    if (w.wait > 1e-8 || g.end) continue;
    const i = w.i++,
      last = w.i === w.n;
    w.wait += w.interval;
    const hit = (d, flags) => strike(g, f, o, w.source, d, { origin: w, fromX: w.x, sweep: true, ...flags });
    if (w.k === 'chord') {
      const dx = (o.x - w.x) * w.d;
      if (dx >= -25 && dx < 560 && Math.abs(o.y - w.y) <= 68 + Math.max(0, dx) * 0.19)
        hit(49, { stun: 0.58, vz: last ? 323 : 213, push: 14 });
    } else if (w.k === 'wave') {
      w.x = bx(w.x + 80 * w.d);
      ink(f, 'wave', w, 0.4);
      if (near(w, o, 110, 81) && !w.exhausted && hit(121, { vz: last ? 496 : 262, push: 170, stun: 0.51 })) {
        w.count = (w.count || 0) + 1;
        w.exhausted = w.count >= 4;
      }
    } else if (w.k === 'wind') {
      if (
        near(o, w, 161, 106) &&
        hit(last ? 185 : 88, { push: 0, vz: last ? 520 : 194, stun: 0.58 }) &&
        !o.forced &&
        o.stun
      ) {
        o.x += (w.x - o.x) * 0.42;
        o.y += (w.y - o.y) * 0.55;
      }
    } else if (w.k === 'echo') {
      ink(f, 'echo', w, 0.41);
      g.emit('pluckS', f);
      if (near(o, w, 190, 95))
        hit(last ? 188 : 103, { stun: 0.55, vz: i ? 345 : 0, push: last ? 460 : 12, fromX: o.x + w.d * 10 });
    } else if (w.k === 'ring') {
      ink(f, 'echo', w, 0.34);
      if (near(o, w, 169, 91)) hit(94, { stun: 0.23, push: 27 });
    } else if (w.k === 'fire') {
      g.hurt(f, o, 48, { periodic: true, ult: true, high: true, sweep: true }, null);
      ink(f, 'spark', o, 0.35);
    } else if (w.k === 'after') {
      ink(f, 'echo', w, 0.44);
      if (near(w, o, 175, 84)) g.hurt(f, o, 95, { ult: true, stun: 0.59, vz: 320, sweep: true }, null);
    }
  }
  f.tides = f.tides.filter((w) => w.i < w.n);
}
function tick(g, f, dt) {
  const o = g.f[1 - f.id];
  for (const k of ['follow', 'ultCD', 'stain', 'sealTime', 'resonate', 'echoCD'])
    f[k] = Math.max(0, f[k] - dt);
  if (g.free) f.ultCD = 0;
  if (f.mark && (f.mark.left -= dt) <= 0) f.mark = null;
  if (f.mirror) {
    f.mirror.flash = Math.max(0, f.mirror.flash - dt);
    f.mirror.lit = Math.max(0, f.mirror.lit - dt);
    if ((f.mirror.life -= dt) <= 0) {
      f.mirror = null;
      f.resonate = 0;
    }
  }
  for (const p of f.paint) p.t += dt;
  f.paint = f.paint.filter((p) => p.t < p.len);
  if (f.oil.length) {
    for (let i = 0; i < 2; i++) f.fireTick[i] = Math.max(0, f.fireTick[i] - dt);
    updateOil(g, f, o, dt);
  }
  if (f.tides.length) tickWaves(g, f, o, dt);
}
function place(g, f, o, a, mirror) {
  const d = a.d,
    mark = f.mark;
  f.mark = null;
  const page = mark ? (mark.sound ? 6 : 4) + Number(mirror) : -1;
  if (page >= 0) record(g, f, page);
  if (mirror) {
    const x = bx(page === 5 ? (o.x + f.x + d * 97) / 2 : page === 7 ? o.x + 86 * d : f.x + 343 * d);
    const y = page === 5 ? (o.y + f.y) / 2 : page === 7 ? o.y : f.y;
    const m = (f.mirror = {
      x,
      y,
      d,
      tags: bronze,
      depth: 62,
      life: 8,
      flash: 0.18,
      lit: 0,
      source: a,
      used: !!mark,
    });
    f.resonate = 0;
    ink(f, 'toss', f, 0.23, { tx: x, ty: y });
    if (page === 7) wave(f, a, 'echo', m, 3, 0.46);
    else if (page === 5) {
      ink(f, 'echo', reflect(m, o), 0.42);
    } else if ((o.x - f.x) * d >= -18 && (o.x - x) * d <= 42 && Math.abs(f.y - o.y) < 62)
      strike(g, f, o, a, 241, { stun: 0.58, push: 196 });
    g.emit('clangS', f);
    return;
  }
  const x0 = page >= 0 ? o.x - 135 * d : f.x + 14 * d;
  const y = page >= 0 ? o.y : f.y;
  f.oil = [];
  f.stain = 0;
  f.slip = { x: 0, y: 0 };
  for (let i = 0; i < (page >= 0 ? 6 : 9); i++) patch(f, x0 + i * 54 * d, y);
  f.pool = { source: a, used: !!mark, d };
  ink(f, 'splash', { x: x0, y, d }, 0.43);
  if (page === 4) {
    const burst = { x: o.x + 66 * d, y: o.y, d };
    ink(f, 'burst', burst, 0.61);
    for (const q of f.oil) ignite(f, q, f.id);
    const dest = bx(f.x + d * 100);
    if (
      strike(g, f, o, a, 422, { sweep: true, vz: 416, push: 0, stun: 0.76, origin: burst }) &&
      o.stun &&
      !o.forced &&
      !protectedNow(o)
    ) {
      // Match the ordinary exp(-5t) knockback decay so the landing stays in reach.
      o.vx = (dest - o.x) * 5.22;
      o.y = f.y;
    }
  } else if (page === 6) {
    const at = { x: o.x, y: f.y, d };
    ink(f, 'wind', at, 1.12);
    wave(f, a, 'wind', at, 5, 0.18);
  } else if ((o.x - f.x) * d >= -30 && (o.x - f.x) * d <= 490 && Math.abs(o.y - f.y) <= 81) {
    if (strike(g, f, o, a, 245, { stun: 0.68, push: 55 })) f.stain = 1.2;
  }
  g.emit('inkS', f);
}
function light(g, f, o, a, sound) {
  const d = a.d;
  const reach = sound ? 545 : 835;
  const inside = (p) => {
    const dx = (p.x - f.x) * d;
    return dx >= -20 && dx <= reach && Math.abs(p.y - f.y) <= (sound ? 61 + Math.max(0, dx) * 0.19 : 49);
  };
  const m = f.mirror;
  const oil = f.oil.find((q) => !q.burn && q.life > 0 && inside(q));
  const useM = m && !m.used && inside(m),
    useOil = oil && !f.pool.used;
  // Only the newest eligible object writes a chapter for this cast.
  const chosen = useM && (!useOil || m.source.serial > f.pool.source.serial) ? m : useOil ? f.pool : null;
  const page = chosen ? (chosen === m ? 2 : 0) + Number(sound) : -1;
  if (chosen) {
    chosen.used = true;
    record(g, f, page);
    if (page === 0) ignite(f, oil, f.id);
    if (page === 1)
      wave(f, a, 'wave', { x: f.oil[0].x - 50 * d, y: f.oil[0].y, d }, Math.min(15, f.oil.length), 0.08);
    if (page === 2) ink(f, 'ray', m, 0.45, { d: -d, dy: 0 });
    if (page === 3) {
      f.resonate = 4.8;
      wave(f, a, 'ring', m, 1, 0.03);
    }
  }
  g.strikeProps(f, inside, 252);
  ink(f, sound ? 'sound' : 'ray', f, 0.45, { d });
  g.emit(sound ? 'pluckS' : 'sunS', f);
  const reflected = page === 2 && (m.x - o.x) * d >= 0 && (m.x - o.x) * d <= 710 && Math.abs(o.y - m.y) < 58;
  const direct = inside(o);
  if (!direct && !reflected) return;
  const flags = { stun: sound ? 0.73 : 0.78, push: 25, vz: sound ? 358 : 0, origin: direct ? f : m };
  if (!strike(g, f, o, a, (sound ? 325 : 350) + (reflected ? 154 : 0), flags)) return;
  if (sound) wave(f, a, 'chord', f, 2, 0.116, 0.112);
  if (!chosen && !g.end) f.mark = { sound, left: 3 };
}
module.exports = { pages, glyph, bx, near, reflect, ink, wave, tick, place, light, surfaces, react };
