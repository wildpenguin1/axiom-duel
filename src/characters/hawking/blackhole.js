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
    g.emit('vanish', f.wells.shift());
    f.wells[0].forced = false;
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
  if (inside(o) || (precision(o) && inside({ x: o.a.ox, y: o.a.oy }))) {
    // Attribute this blast independently of a concurrent normal, throw or skill.
    const action = { k: 'blast', t: 0 };
    g.hurt(
      f,
      o,
      merge ? Math.round(blast.merge + blast.bonus * h.m) : blast.evaporate,
      {
        skill: true,
        high: true,
        sweep: true,
        vz: blast.launch,
        push: 0,
        stun: blast.stun,
        apexHold: blast.apexHold,
        comboWindow: blast.comboWindow,
      },
      action,
    );
  }
}
function updateWells(g, f, dt) {
  const hs = f.wells,
    o = g.f[1 - f.id];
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
      : Math.max((2 * force.extraRange) / horizon.life, drift * (0.3 + 0.7 * ramp));
    const k = Math.min(1, (speed * dt) / Math.max(0.001, r)),
      x = (b.x - a.x) * k,
      y = (b.y - a.y) * k;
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
      if (g.end) return;
    }
  }
  if (o.held || o.down || o.rising || o.sling || protectedNow(o) || armorOf(o) === Armor.DIAMOND) return;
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
