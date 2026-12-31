'use strict';
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  abs = Math.abs;
const field = { width: 1800, left: 62, right: 1738, top: 430, bottom: 650 };
const maxHp = 13000,
  dodgeCD = 10,
  protection = 0.75,
  escapeLag = 0.2; // First part of the existing post-substitution protection.
const dodgeMotion = { length: 0.31, safe: 0.24, x: 225, y: 142 };
const moveSpeed = { x: 490, y: 280 };
const escapeRecovery = (f) => f.a?.k === 'escape' && f.a.t >= f.a.at;
const moveScale = (f, x = f.dx, y = f.dy) =>
  ((f.strideFactor ?? 1) * f.character.speed(f) * (escapeRecovery(f) ? 0.7 : 1)) / Math.max(1, Math.hypot(x, y));
const protectedNow = (f, opts = {}) =>
  f.character?.evades?.(f, opts) ||
  f.character?.untouchable?.(f) ||
  f.safe > 0 ||
  f.wake > 0 ||
  f.rising > 0 ||
  f.forced ||
  // Armor can prevent the knockdown, but never allows hits beyond the combo limit.
  (f.grace > 0 && f.comboLimit > 0 && f.damage >= f.comboLimit);
const weight = (f) => (f.damage >= 3500 ? 2.28 : f.damage >= 2500 ? 1.48 : f.damage >= 1500 ? 1.18 : 1);
// Armor belongs to the current move; chaining into a new move replaces it immediately.
const Armor = Object.freeze({ NONE: '', HARD: '硬体', SUPER: '霸体', DIAMOND: '金刚体' });
function armorOf(f) {
  if (f.a) return f.a.armor;
  return !f.stun && !f.down && !f.rising && !f.held && !f.juggled ? f.practiceArmor : Armor.NONE;
}
function resists(f, attack) {
  switch (armorOf(f)) {
    case Armor.DIAMOND:
      return true;
    case Armor.SUPER:
      return !attack.grab && !attack.breakArmor;
    case Armor.HARD:
      return !(attack.skill || attack.ult || attack.grab);
    default:
      return false;
  }
}
const holdThreshold = 0.12;
const perfectWindow = 0.1;
function windup(f) {
  const a = f.a;
  return (
    !!a &&
    !a.done &&
    !a.hit &&
    (f.character.charging?.(a) || (f.character.skills.includes(a.k) && a.t < a.at))
  );
}
const interruptible = (f) => f.a.k === 'atk' || f.character.skills.includes(f.a.k);
const change = (f) => f.character.canChange?.(f) ?? false;
const form = (f) => f.character.form(f);
const label = (f, k) => ({ escape: '替身', dodge: '闪避' })[k] || f.character.labels[k];
const precision = (f) =>
  f.a?.k === 'dodge' && f.a.eligible && !f.a.perfect && f.a.t <= perfectWindow + 1e-8 && !f.wake && !f.forced;
const orient = (f) => {
  if (abs(f.dx) > Math.max(0.18, 0.42 * abs(f.dy))) f.d = Math.sign(f.dx);
};
function dodgeVector(x, y, d) {
  if (Math.hypot(x, y) < 0.15) return { x: -d, y: 0 };
  if (abs(x) <= 0.42 * abs(y)) return { x: 0, y: Math.sign(y) };
  if (abs(y) <= 0.42 * abs(x)) return { x: Math.sign(x), y: 0 };
  return { x: Math.sign(x) * Math.SQRT1_2, y: Math.sign(y) * Math.SQRT1_2 };
}
module.exports = {
  clamp,
  abs,
  field,
  maxHp,
  dodgeCD,
  protection,
  escapeLag,
  dodgeMotion,
  moveSpeed,
  escapeRecovery,
  moveScale,
  protectedNow,
  weight,
  Armor,
  armorOf,
  resists,
  windup,
  holdThreshold,
  precision,
  orient,
  dodgeVector,
  interruptible,
  change,
  form,
  label,
};
