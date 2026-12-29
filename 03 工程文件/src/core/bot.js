'use strict';
const { clamp, moveSpeed, field, protectedNow } = require('./rules.js');
const { abilityRoll } = require('./difficulty.js');
// Estimate movement from past positions. Never sample the opponent's controls,
// queued buttons, cooldowns, time anchor or hidden projection.
function observe(g, f, o) {
  const m = (f.observation ??= { x: o.x, y: o.y, at: g.t, vx: 0, vy: 0, escapeUntil: 0 });
  const elapsed = g.t - m.at;
  if (elapsed >= 0.075) {
    const dx = o.x - m.x,
      dy = o.y - m.y;
    const discontinuity = Math.hypot(dx, dy) > elapsed * 750 || o.phased;
    m.vx = discontinuity ? 0 : clamp(dx / elapsed, -moveSpeed.x, moveSpeed.x);
    m.vy = discontinuity ? 0 : clamp(dy / elapsed, -moveSpeed.y, moveSpeed.y);
    m.at = g.t;
    m.x = o.x;
    m.y = o.y;
  }
  const domain = o.domain?.space ? { space: true } : null;
  const a = domain || o.phased ? null : o.a;
  if (a && a !== m.last) {
    m.last = a;
    if (a.k === 'escape' || a.k === 'dodge') m.escapeUntil = g.t + 6;
    if (['dash', 'press', 'metric', 'twins', 'seed'].includes(a.k)) m.spentUntil = g.t + 1.2;
  }
  return {
    character: o.character,
    id: o.id,
    x: o.x,
    y: o.y,
    z: o.z,
    d: o.d,
    hp: o.hp,
    mp: o.character.escapeCost === 0 ? 1 : o.mp,
    nodes: o.nodes,
    fieldLife: o.fieldLife,
    plants: o.plants,
    wave: o.wave,
    stun: o.stun,
    held: o.held,
    combo: o.combo,
    grace: o.grace,
    safe: o.safe,
    wake: o.wake,
    down: o.down,
    rising: o.rising,
    forced: o.forced,
    juggled: o.juggled,
    air: o.air,
    g: o.g,
    space: o.space,
    practiceArmor: o.practiceArmor,
    phased: o.phased,
    orb: o.orb,
    disk: o.disk,
    mass: o.mass,
    gates: o.gates,
    young: o.young,
    elder: o.elder,
    rays: o.rays,
    a,
    domain,
    moving: !!(m.vx || m.vy),
    vx: m.vx,
    vy: m.vy,
    escapeSpent: m.escapeUntil > g.t,
    spentSkill: m.spentUntil > g.t,
  };
}
function tactics(g, f, o) {
  const r = g.relay;
  if (!r) return {};
  const ours = 2 - r.index[f.id],
    theirs = 2 - r.index[o.id];
  const next = r.teams[f.id][r.index[f.id] + 1];
  const cheap = o.hp <= (f.character.id === 'hawking' ? 105 : f.character.id === 'einstein' ? 180 : 85);
  const last = ours === 0,
    behind = ours < theirs;
  const units = f.character.meter?.exit(f) ?? f.mp;
  const bank =
    g.difficulty >= 2 &&
    ours > 0 &&
    f.hp < 1100 &&
    o.hp > 4300 &&
    units >= 3 &&
    !o.stun &&
    !o.held &&
    !o.escapeSpent &&
    !o.a?.done;
  const save = theirs > 0 && (cheap || (o.hp <= 520 && (o.stun || o.escapeSpent || o.mp === 0)));
  return {
    save: save || bank,
    cheap,

    // A fresh Einstein can turn four inherited points into a domain immediately.
    reserve:
      bank &&
      (next === 'einstein' || next === 'hawking' || next === 'gauss') &&
      units === 4 &&
      !f.held &&
      !f.juggled &&
      f.damage < 850,
    push: g.difficulty > 0 && (last || behind || o.hp <= 1300) && !save,
    defend: f.hp <= 1300 && (last || units > 1),
  };
}
// A threat must be visible long enough for a reaction. Never react to latent casts.
function counterEinstein(g, f, o) {
  if (f.a || f.stun || f.held || f.domain || f.air || protectedNow(f)) return false;
  const r = Math.abs(o.x - f.x),
    lane = Math.abs(o.y - f.y);
  const side = f.y < field.top + 78 ? 1 : f.y > field.bottom - 78 ? -1 : f.y >= o.y ? 1 : -1;
  if (o.domain) {
    // The body is invulnerable. Vary the lane without using the avatar's position.
    if (g.t >= (f.weaveAt ?? 0)) {
      f.weaveAt = g.t + g.level.delay + 0.25;
      f.dx = r < 520 ? Math.sign(f.x - o.x) || 1 : 0;
      f.dy = f.y > 540 ? -1 : 1;
    }
    return true;
  }
  if (o.down || o.held) return false;
  // Dodge an actual exposed strike, never track the hidden avatar.
  if (
    o.a?.k === 'travel' &&
    o.a.open &&
    lane < 98 &&
    r < 175 &&
    g.difficulty >= 2 &&
    o.a.t >= 0.28 + g.level.delay &&
    !o.a.struck &&
    !(f.g && !f.cd[0]) &&
    !(f.space && !f.cd[0])
  ) {
    f.dy = side;
    f.dx = 0;
    if (!f.cd[2]) g.botAction(f, 'dodge');
    return true;
  }
  const rush = o.young;
  const ray = o.rays?.find(
    (v) => v.delay <= 0 && (f.x - v.x) * v.d > 0 && Math.abs(v.x - f.x) < 385 && Math.abs(v.y - f.y) < 64,
  );
  const inbound =
    rush &&
    !rush.touched &&
    Math.abs(rush.y - f.y) < 76 &&
    Math.abs(rush.x - f.x) < 322 &&
    (rush.back ? (f.x - rush.x) * (o.x - rush.x) > 0 : (f.x - rush.x) * rush.d > 0);
  const fold = o.a?.k === 'metric' && !o.a.done && (f.x - o.x) * o.d > 0 && lane < 90 && r < 360;
  const danger = ray || (inbound && rush) || (fold && o.a);
  if (danger) {
    if (f.relRisk?.source !== danger || f.relRisk.back !== danger.back)
      f.relRisk = {
        source: danger,
        back: danger.back,
        at: g.t + g.level.delay,
        react: abilityRoll(g.level.defend),
      };
    const risk = f.relRisk;
    if (risk.react && g.t >= risk.at) {
      f.dx = 0;
      f.dy = side;
      if (!f.cd[2] && (fold || Math.abs(danger.x - f.x) < 160) && !risk.tried) {
        risk.tried = true;
        g.botAction(f, 'dodge');
      }
      return true;
    }
  }
  if (g.difficulty < 2 || !o.gates?.length) return false;
  const entrance = o.gates.find(
    (m) =>
      (f.x - m.x) * m.d > 0 && (f.x - m.x) * m.d < 128 && (o.x - m.x) * m.d < 0 && Math.abs(f.y - m.y) < 62,
  );
  if (entrance && o.gates.length === 2 && r > 180 && !f.gateBlock) {
    f.dx = 0;
    f.dy = entrance.y > 540 ? -1 : 1;
    return true;
  }
  return false;
}
module.exports = { observe, tactics, counterEinstein };
