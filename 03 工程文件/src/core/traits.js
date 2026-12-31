'use strict';
// Tags describe an effect phase, never a character. The actual projectile kind
// carries its own tags, independent of its creator's next animation.
function tags(...args) {
  return Object.freeze([
    ...new Set(args.flatMap((s) => (typeof s === 'string' ? s.split(/ +/) : s)).filter(Boolean)),
  ]);
}
function moves(table) {
  return Object.freeze(
    Object.fromEntries(Object.entries({ atk: '近身 冲击', ...table }).map(([k, v]) => [k, tags(v)])),
  );
}
const reactions = [
  ['吞吸', '可吞吸', 'remove'],
  ['点火', '可燃', 'burn'],
  ['放电', '可导电', 'charge'],
  ['声振', '可共振', 'vibrate'],
];
function contact(g, source, active, inside, token) {
  if (!active?.length || active.includes('仅演出')) return;
  const target = g.f[1 - source.id];
  if (!target?.character?.surfaces) return;
  for (const item of target.character.surfaces(target)) {
    if (!inside(item)) continue;
    for (const [effect, accept, result] of reactions) {
      if (active.includes(effect) && item.tags.includes(accept)) {
        target.character.react(g, target, source, item, result, token);
        break;
      }
    }
  }
}
// Intersect the whole step, including a one-frame trace. A screen BEHIND
// the victim must never cancel an impact already reached by a long trace.
function intercept(g, p, path) {
  const src = g.f[p.owner],
    dst = g.f[1 - p.owner];
  if (!dst.character.surfaces) return false;
  const dx = path.x - path.x0,
    dy = path.y - path.y0;
  const at = (x) => (dx ? (x - path.x0) / dx : 0);
  const items = dst.character.surfaces(dst);
  const stop = items.find(
    (m) =>
      m.tags.includes('拦截') &&
      p.projectile.tags.includes('可拦截') &&
      (dx ? at(m.x) >= 0 && at(m.x) <= 1 : Math.abs(m.x - path.x0) < 9) &&
      Math.abs(m.y - path.y0 - dy * at(m.x)) <= m.depth &&
      !(at(dst.x) >= 0 && at(dst.x) < at(m.x) && Math.abs(dst.y - path.y0 - dy * at(dst.x)) <= m.depth),
  );
  const end = stop ? at(stop.x) : 1;
  if (p.projectile.environment)
    contact(
      g,
      src,
      p.projectile.tags,
      (item) => {
        const t = Math.min(
          end,
          Math.max(0, ((item.x - path.x0) * dx + (item.y - path.y0) * dy) / (dx * dx + dy * dy || 1)),
        );
        return Math.hypot(item.x - path.x0 - t * dx, (item.y - path.y0 - t * dy) * 1.7) < (item.radius || 38);
      },
      p,
    );
  if (!stop) return false;
  p.spent = true;
  dst.character.react(g, dst, src, stop, 'block', p);
  return true;
}
function projectile(key, options) {
  const { absorbable = true, reducible = true, blockable = true, tags: more = [] } = options;
  const list = tags('飞行物', blockable && '可拦截', absorbable && '可吸收', reducible && '可减伤', more);
  return Object.freeze({
    ...options,
    key,
    absorbable: list.includes('可吸收'),
    reducible: list.includes('可减伤'),
    tags: list,
    environment: reactions.some(([effect]) => list.includes(effect)),
  });
}
module.exports = { tags, moves, projectile, contact, intercept };
