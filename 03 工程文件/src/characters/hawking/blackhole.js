'use strict';
const { horizon, fieldForce: force, blast } = require('./config.js');
const { Armor, armorOf, precision, protectedNow, clamp, field } = require('../../core/rules.js');
// One field per caster. Mass is expressed in units of a fresh first-skill well.
const influence = (m) => force.baseRange + force.extraRange * m;
const core = (m) => 8 + 23 * Math.sqrt(Math.max(0, m));
const separation = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Ground rings are ellipses. Undo their depth scale to test for edge contact.
function fieldsOverlap(a, b) {
  return (
    a.id === b.id && Math.hypot(a.x - b.x, (a.y - b.y) / force.depthScale) <= influence(a.m) + influence(b.m)
  );
}
// Lock the cast lane. Only the arena boundary can shorten a forward throw.
function forwardPoint(f) {
  return { x: clamp(f.x + f.d * horizon.reach, field.left, field.right), y: f.y };
}
function addWell(g, f, x = f.x, m = 1, y = f.y) {
  if (f.wells.length === 2) {
    const oldest = f.wells.shift();
    f.wells[0].forced = false;
    detonate(g, f, oldest);
  }
  const h = { x, y, m, age: 0, id: f.id };
  f.wells.push(h);
  g.emit('birth', h);
  return h;
}
function detonate(g, f, h, merge = false) {
  // The well belongs to a fighter slot, even when both players have the same kit.
  if (h.id !== f.id) throw Error('Foreign well in detonation');
  const o = g.f[1 - h.id],
    r = merge ? blast.mergeRange + h.m * blast.extraRange : blast.evaporateRange;
  g.emit(merge ? 'merger' : 'evaporation', h, r);
  const inside = (p) => Math.hypot(p.x - h.x, (p.y - h.y) * 1.38) <= r;
  g.strikeProps(f, inside, merge ? Math.round(blast.merge + blast.bonus * h.m) : blast.evaporate);
  if (inside(o) || (precision(o) && inside({ x: o.a.ox, y: o.a.oy }))) {
    // Attribute this blast independently of a concurrent normal, throw or skill.
    const action = { k: 'blast', t: 0 };
    const stamp = o.recalled;
    const hit = g.hurt(
      f,
      o,
      merge ? Math.round(blast.merge + blast.bonus * h.m) : blast.evaporate,
      {
        skill: true,
        high: true,
        sweep: true,
        origin: h,
        vz: blast.launch,
        push: 0,
        stun: blast.stun,
        apexHold: blast.apexHold,
        comboWindow: blast.comboWindow,
      },
      action,
    );
    // Snapshot the blast, including when its well has already evaporated.
    // Never widen the original hit test or pull through a perfect dodge.
    if (hit && stamp === o.recalled && !g.end && inside(o) && canPull(o)) {
      f.implosion = { x: h.x, y: h.y, left: blast.collapse };
    }
  }
}
function collapseHit(f, o, dt) {
  const p = f.implosion;
  if (!p) return;
  if (!canPull(o)) {
    f.implosion = null;
    return;
  }
  const next = Math.max(0, p.left - dt);
  const k = 1 - (next / p.left) ** 2;
  o.x += (p.x - o.x) * k;
  o.y += (p.y - o.y) * k;
  p.left = next;
  if (!next) f.implosion = null;
}
function canPull(o) {
  return !(o.held || o.down || o.rising || o.sling || protectedNow(o) || armorOf(o) === Armor.DIAMOND);
}
// Test the distance to the actual path travelled this tick, including both endpoints.
function passedBy(h, dx, dy, o) {
  const len2 = dx * dx + dy * dy;
  if (!len2) return false;
  const x = o.x - h.x,
    y = o.y - h.y;
  const t = clamp((x * dx + y * dy) / len2, 0, 1);
  return Math.hypot(x - dx * t, y - dy * t) <= core(h.m) + force.sweepMargin;
}
// Both moving cores share one pull budget on the oldest well. It disappears
// with that well on replacement or collision. The mass centre stays fixed.
function sweepPull(g, o, a, b, x, y, dt) {
  if (!canPull(o)) {
    if (a.tug) a.tug.left = 0;
    return;
  }
  const share = b.m / (a.m + b.m);
  if (!a.tug) {
    if (!passedBy(a, x * share, y * share, o) && !passedBy(b, -x * (1 - share), -y * (1 - share), o)) return;
    const cx = a.x + (b.x - a.x) * share,
      cy = a.y + (b.y - a.y) * share;
    const distance = Math.hypot(cx - o.x, cy - o.y);
    const limit = Math.min(force.tugLimit, distance * 0.25);
    a.tug = { cx, cy, left: limit, rate: limit / force.tugDuration };
    if (limit > 1) g.emit('wellPull', { id: a.id, x: o.x, y: o.y }, Math.atan2(cy - o.y, cx - o.x));
  }
  const tug = a.tug;
  if (tug.left <= 0) return;
  const dx = tug.cx - o.x,
    dy = tug.cy - o.y;
  const d = Math.hypot(dx, dy);
  const step = Math.min(tug.left, dt * tug.rate, d);
  if (d > 0) {
    o.x += (dx * step) / d;
    o.y += (dy * step) / d;
  }
  tug.left = step === d ? 0 : tug.left - step;
}
function updateWells(g, f, dt) {
  const hs = f.wells,
    o = g.f[1 - f.id];
  collapseHit(f, o, dt);
  // Compare the visible radii before evaporation can erase a grazing overlap.
  const converging = hs.length === 2 && (hs[0].forced || fieldsOverlap(hs[0], hs[1]));
  for (const h of [...hs]) {
    h.age += dt;
    // Forced convergence commits both masses until the collision.
    if (!h.forced) h.m -= dt / horizon.life;
    if (h.m <= 1e-8) {
      hs.splice(hs.indexOf(h), 1);
      detonate(g, f, h);
      if (g.end) return;
    }
  }
  if (converging && hs.length === 2) {
    const [a, b] = hs,
      r = separation(a, b),
      sum = a.m + b.m;
    const contact = core(a.m) + core(b.m);
    const drift = sum * (force.drift + force.attraction / (r + 12));
    const ramp = clamp(Math.min(a.age, b.age) / force.approachTime, 0, 1);
    // The pair must close at least as fast as their two rings shrink.
    const speed = a.forced
      ? force.forcedSpeed + force.forcedScale * r + drift
      : Math.max((2 * force.extraRange) / horizon.life + 1, drift * (0.3 + 0.7 * ramp));
    const k = Math.min(1, (speed * dt) / Math.max(0.001, r)),
      x = (b.x - a.x) * k,
      y = (b.y - a.y) * k;
    if (a.forced) sweepPull(g, o, a, b, x, y, dt);
    a.x += (x * b.m) / sum;
    a.y += (y * b.m) / sum;
    b.x -= (x * a.m) / sum;
    b.y -= (y * a.m) / sum;
    if (r * (1 - k) <= contact) {
      const h = {
        x: (a.x * a.m + b.x * b.m) / sum,
        y: (a.y * a.m + b.y * b.m) / sum,
        m: Math.min(1, sum),
        age: 0,
        id: f.id,
      };
      hs.splice(0, 2, h);
      detonate(g, f, h, true);
      if (g.end || a.forced) return;
    }
  }
  // Do not stack ordinary per-well drift on top of the forced sweep.
  if (f.implosion || hs[0]?.forced || !canPull(o)) return;
  let x = 0,
    y = 0;
  for (const h of hs) {
    const r = separation(h, o),
      range = influence(h.m);
    if (r >= range || !r) continue;
    const a = Math.min(1 / dt, (force.pull * h.m * Math.sqrt(1 - r / range)) / r);
    x += (h.x - o.x) * a;
    y += (h.y - o.y) * a;
  }
  // Even two overlapping fields allow walking out along the slower vertical axis.
  const scale = dt / Math.max(1, Math.hypot(x, y) / force.maxPull);
  o.x = clamp(o.x + x * scale, field.left, field.right);
  o.y = clamp(o.y + y * scale, field.top, field.bottom);
}
module.exports = { forwardPoint, influence, core, separation, fieldsOverlap, addWell, detonate, updateWells };
