'use strict';
// A projectile lives on its move's existing state object. Paths can be ballistic,
// homing, returning or instantaneous. No second simulation clock or entity list.
const traits=require('./traits.js');
const kinds = new Map();
function define(key, options = {}) {
  if (kinds.has(key)) throw Error('Duplicate projectile: ' + key);
  const kind = traits.projectile(key, options);
  kinds.set(key, kind);
  return kind;
}
function launch(f, kind, body = {}, origin = f) {
  if (kinds.get(kind.key) !== kind) throw Error('Unregistered projectile');
  return Object.assign(body, {
    projectile: kind, owner: f.id, origin: { x: origin.x, y: origin.y },
    x: body.x ?? origin.x, y: body.y ?? origin.y, d: body.d ?? f.d, spent: false,
  });
}
// Closest point on one simulation step. A fast object must not tunnel through
// a narrow capture zone. The depth scale projects arena Y onto the ground.
function closest(path, point, depth = 1) {
  const dx = path.x - path.x0, dy = (path.y - path.y0) * depth;
  const dot = (point.x - path.x0) * dx + (point.y - path.y0) * depth * dy;
  const t = Math.max(0, Math.min(1, dot / (dx * dx + dy * dy || 1)));
  return { x: path.x0 + t * dx, y: path.y0 + t * (path.y - path.y0) };
}
function advance(g, p, x, y = p.y) {
  if (p.spent) return false;
  const path = { x0: p.x, y0: p.y, x, y };
  const other = g.f[1 - p.owner];
  if (traits.intercept(g,p,path)) return false;
  const response = other.character.intercept?.(g, other, p, path);
  if (response === 'absorb' && p.projectile.absorbable) {
    p.spent = true;
    other.character.onAbsorb?.(g, other, p);
    g.emit('absorb', other, p.projectile.key);
    return false;
  }
  p.x = x;
  p.y = y;
  return true;
}
function straight(g, p, speed, dt) {
  return advance(g, p, p.x + speed * p.d * dt);
}
// A same-frame pulse keeps its original contact frame, including at point blank.
function trace(g, f, kind, to, origin = f) {
  const p = launch(f, kind, {}, origin);
  return advance(g, p, to.x, to.y) ? p : null;
}
function damageScale(target, p) {
  if (!p?.projectile?.reducible || p.spent || target.id === p.owner) return 1;
  return target.character.projectileScale?.(target, p) ?? 1;
}
module.exports = { define, launch, advance, straight, trace, closest, damageScale };
