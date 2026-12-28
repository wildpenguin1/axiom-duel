'use strict';
const { field, protectedNow, clamp, resists } = require('../../core/rules.js');
const { mark, pos, near, place, grab, lock, unlock } = require('./common.js');
function fold(g, f, o, a) {
  const dx = (o.x - f.x) * f.d,
    dy = o.y - f.y;
  mark(f, 'pull', f, { x: f.x + 360 * f.d, y: f.y }, 0.38);
  g.strikeProps(f, (p) => (p.x - f.x) * f.d >= 0 && near(f, p, 360, 90), 800);
  if (dx < 0 || protectedNow(o) || o.held || o.forced || o.down) return;
  if (dx <= 360 && Math.abs(dy) <= 90) {
    if (grab(g, f, o, 800, a)) {
      place(o, f.x + 90 * f.d, f.y);
      lock(o, 0.36, 'pull', f);
    }
  } else if (!resists(o, { grab: true })) {
    const k = Math.min(0.65, 70 / Math.hypot(dx, dy));
    place(o, o.x - dx * f.d * k, o.y - dy * k);
  }
}
// Normal passage keeps the traveller's facing. Only the long-press attack uses the gate's facing.
function transfer(owner, f, entrance, exit) {
  place(f, exit.x, exit.y);
  f.gateBlock = { remaining: 0.25 };
  mark(owner, 'portal', entrance);
  mark(owner, 'portal', exit);
}
function deploy(g, f) {
  const m = pos(f);
  if (f.gates.length === 2) f.gates.shift();
  f.gates.push(m);
  if (f.gates.length === 2) transfer(f, f, m, f.gates[0]);
  f.cd[1] = 1;
}
// A timeout alone would send a stationary player straight back. Re-arm only
// after clearing the doorway, including overlapping exits in a mirror match.
function updateGateBlock(g, f, dt) {
  if (!f.gateBlock) return;
  f.gateBlock.remaining = Math.max(0, f.gateBlock.remaining - dt);
  if (f.gateBlock.remaining > 1e-8) return;
  const inside = g.f.some(
    (owner) => owner.gates?.length === 2 && owner.gates.some((m) => near(f, m, 42, 64)),
  );
  if (!inside) f.gateBlock = null;
}
function interrupt(f) {
  const a = f.a;
  if (a?.k === 'travel' && a.open) f.gates.shift();
  f.phased = false;
}
function travel(g, f, o, a) {
  // The temporary entry is visual only. Consume a real gate when diving back in.
  const m = f.gates[0];
  if (!m) {
    f.phased = false;
    f.a = null;
    return;
  }
  if (!a.entered && a.t > 0.13) {
    a.entered = true;
    f.phased = true;
    mark(f, 'portal', f);
  }
  if (!a.open && a.t >= 0.28) {
    a.open = true;
    f.phased = false;
    place(f, m.x, m.y);
    f.d = m.d;
    if (a.carry && o.locked?.kind === 'carry') place(o, f.x + 96 * f.d, f.y);
  }
  if (a.t >= 0.45 && !a.struck) {
    a.struck = true;
    if (o.locked?.kind === 'carry') unlock(o);
    g.strikeProps(f, (p) => near(f, p, 175, 99), f.gates.length > 1 ? 550 : 750);
    if (near(f, o, 175, 99)) {
      if (
        grab(g, f, o, f.gates.length > 1 ? 550 : 750, a, { vz: f.gates.length === 1 ? 430 : 0 }) &&
        f.gates.length > 1
      ) {
        lock(o, 0.8, 'carry', f);
        a.carry = true;
      }
    }
    mark(f, 'rift', f, { x: f.x + f.d * 160, y: f.y });
  }
  if (a.t >= 0.64) {
    f.gates.shift();
    if (!f.gates.length) {
      f.a = null;
      f.phased = false;
      return;
    }
    a.t = 0.14;
    a.open = a.struck = false;
    f.phased = true;
  }
}
function passage(g, owner) {
  const gates = owner.gates;
  if (gates.length !== 2 || owner.a?.k === 'travel') return;
  for (const f of g.f) {
    if (f.gateBlock || f.domain || f.held || f.down || f.phased) continue;
    const thrown = f.juggled && !f.forced;
    const radius = thrown ? 39 : 24;
    for (const m of gates) {
      if (!near(f, m, radius, 58)) continue;
      const exit = gates.find((v) => v !== m);
      transfer(owner, f, m, exit);
      if (thrown) {
        f.z = 0;
        lock(f, 0.6, 'gate', owner);
      }
      break;
    }
  }
}
function worldTick(g, dt) {
  for (const f of g.f) updateGateBlock(g, f, dt);
  const master = g.f.find((v) => v.domain?.space);
  for (const f of g.f) {
    if (f.locked && (f.held !== 'metric' || (f.locked.t -= dt) <= 0)) unlock(f);
    if (f.gates) {
      f.travelCD = g.free ? 0 : Math.max(0, f.travelCD - dt);
      passage(g, f);
      if (f.a?.k === 'travel' && f.held) {
        interrupt(f);
        f.a = null;
      }
    }
    if (f.dragTime > 0) f.dragTime -= dt;
    f.strideFactor = f.dragTime > 0 ? f.dragScale : 1;
    if (master && master !== f) {
      const dx = f.x - master.x,
        dy = f.y - master.y,
        r = Math.hypot(dx, dy);
      const approach = dx * f.dx + dy * f.dy < 0;
      f.strideFactor *= approach ? clamp((r - 110) / 900, 0.02, 0.6) : 0.6;
      if (r < 120 && !f.held) {
        const dir = Math.sign(dx) || master.d;
        let x = master.x + dir * Math.sqrt(14400 - dy * dy);
        if (x < field.left || x > field.right) x = master.x - dir * 120;
        place(f, x, f.y);
      }
    }
  }
}
module.exports = { deploy, fold, interrupt, travel, worldTick };
