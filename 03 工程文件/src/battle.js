'use strict';
const { observe, counterEinstein } = require('./core/bot.js');
const traits = require('./core/traits.js');
const shots = require('./core/projectiles.js');
const rules = require('./core/rules.js');
const {
  clamp,
  abs,
  field,
  maxHp,
  dodgeCD,
  dodgeMotion,
  protection,
  escapeLag,
  moveSpeed,
  escapeRecovery,
  moveScale,
  protectedNow,
  weight,
  Armor,
  armorOf,
  resists,
  windup,
  precision,
  orient,
  dodgeVector,
  interruptible,
  change,
  label,
} = rules;
const { difficulties, abilityRoll } = require('./core/difficulty.js');
const { characters, characterFor } = require('./characters/index.js');

// Measure a player's release from the first active frame, including hit stop.
// A tap already in the buffer has chosen its branch even if released before recovery.
function sampleAttackGap(f, dt) {
  const restartGap = f.character.restartGap ?? 0.15;
  const a = f.a;
  if (f.air || (a ? a.k !== 'atk' || a.t + 1e-8 < a.at : !f.chain)) return;
  if (f.attackGap >= restartGap || (f.queue && f.q === 'atk')) return;
  f.attackGap = f.auto || f.character.holdingBasic?.(f) ? 0 : f.attackGap + dt;
  if (f.attackGap + 1e-8 >= restartGap) f.attackGap = restartGap;
}

function fighter(id, character) {
  const role = characterFor(character);
  return {
    character: role,
    id,
    ...role.createState?.(),
    oneHeld: false,
    x: id ? 1300 : 500,
    y: 530,
    z: 0,
    d: id ? -1 : 1,
    g: false,
    air: 0,
    hp: maxHp,
    mp: role.meter ? 0 : 2,
    cd: [0, 0, 0],
    a: null,
    practiceArmor: Armor.NONE,
    armorFlash: 0,
    walk: 0,
    moving: false,
    stun: 0,
    down: 0,
    rising: 0,
    wake: 0,
    bounce: 0,
    hang: 0,
    forced: false,
    juggled: false,
    chase: 0,
    ascent: 0,
    recoil: 0,
    apexHold: 0,
    vx: 0,
    vz: 0,
    safe: 0,
    escapeSafe: false,
    escapeLag: 0,
    held: false,
    combo: 0,
    damage: 0,
    comboLimit: 0,
    grace: 0,
    sling: null,
    seq: 0,
    attackGap: 0,
    chain: 0,
    flash: 0,
    dx: 0,
    dy: 0,
    auto: false,
    hold: 0,
    q: '',
    queue: 0,
    think: 0,
    restUntil: 0,
    lastBreak: 0,
  };
}
function canUltimate(f) {
  return f.character.ultimateReady?.(f) ?? f.mp >= f.character.cost(f);
}
class Battle {
  constructor(train = false, fx = () => {}, roster = [], difficulty = 1) {
    this.difficulty = Number.isInteger(difficulty) && difficulties[difficulty] ? difficulty : 1;
    this.level = difficulties[this.difficulty];
    this.slow = 0;
    this.f = [fighter(0, roster[0]), fighter(1, roster[1])];
    for (const f of this.f) if (f.pollen != null) f.pollen = Math.floor(Math.random() * 4294967296);
    this.train = train;
    this.bot = !train;
    this.free = false;
    this.fx = fx;
    this.time = 90;
    this.t = 0;
    this.stop = 0;
    this.end = null;
    for (const role of characters) role.setup?.(this);
  }
  // The route belongs to one fighter. Combat and the other fighter never wait for it.
  prepareChoices(network = false) {
    for (const f of this.f)
      if (f.character.choose) {
        f.selecting = network || f.id === 0;
        if (!f.selecting) f.character.choose(f, (this.relay?.round || 1) % 2 === 0 ? 'two' : 'one');
      }
  }
  opening(f, key) {
    if (key !== 'one' && key !== 'two') return false;
    f.character.choose(f, key, this);
    f.selecting = false;
    return true;
  }
  emit(k, f, v = 0) {
    this.fx(k, f, v);
  }
  // Keep the old follow-up window available to skills and motion (e.g. Gauss).
  basicStep(f, count) {
    return f.chain && f.attackGap < (f.character.restartGap ?? 0.15) && f.seq < count ? f.seq + 1 : 1;
  }
  act(f, k, len, at = 0, data = {}) {
    f.attackGap = 0;
    // Break protection on a committed attack, never on a rejected or buffered input.
    if (k !== 'escape' && k !== 'dodge') {
      f.safe = f.wake = 0;
      f.escapeSafe = false;
    }
    f.armorFlash = 0;
    f.a = { k, tags: f.character.traits?.[k], len, at, armor: f.character.armor[k] || Armor.NONE, t: 0, done: false, hit: false, ...data };
    this.lab?.action(f, f.a);
    if (k !== 'atk') {
      f.chain = 0;
      f.seq = 0;
    }
    f.moving = false;
    if (label(f, k)) this.emit(k, f);
  }
  behind(f, x = f.x, y = f.y) {
    const o = this.f[1 - f.id];
    if (abs(o.x - x) > 240 || abs(o.y - y) > 100) return false;
    // At a wall resolve only the minimum body separation. Neither fighter can leave the arena.
    const target = clamp(o.x - o.d * 118, field.left, field.right);
    this.emit('blink', f, target);
    if ((o.x - target) * o.d < 89) o.x = target + o.d * 89;
    f.x = target;
    f.y = o.y;
    f.d = o.d;
    return true;
  }
  start(f, key) {
    if (f.character.ownsInput?.(f)) return false;
    if (!this.end && f.hp && f.selecting && key !== 'dodge') return this.opening(f, key);
    if (
      this.end ||
      !f.hp ||
      this.f.some((p) => p.character.isExclusive?.(p)) ||
      (this.frozenBy && f !== this.frozenBy)
    )
      return false;
    // Check before character commands (including instant casts and held attacks).
    if (f.escapeLag > 0 || f.a?.k === 'escape') return false;
    if (key === 'one' && f.character.switchMode) return f.character.switchMode(this, f);
    if (key === 'atk' && f.character.deferBasic?.(f)) return false;
    const special = f.character.command?.(this, f, key);
    if (special != null) return special;
    if (f.rising || f.forced || f.down) return false;
    const o = this.f[1 - f.id],
      a = f.a;
    if (key === 'dodge') {
      if (
        f.cd[2] > 0 ||
        (f.held && f.held === o.character.unbreakableHold) ||
        (a && !f.character.canDodgeCancel?.(f)) ||
        f.down > 0
      )
        return false;
      const hurt = f.held || f.stun > 0;
      const fee = f.character.escapeCost ?? 1;
      if (hurt && f.mp < fee) return false;
      if (hurt) {
        f.mp -= fee;
        f.stun = 0;
        f.held = false;
        f.vz = f.vx = f.z = f.air = f.hang = f.apexHold = f.bounce = 0;
        f.grace = 0;
        f.sling = null;
        f.juggled = false;
        o.character.onEscape?.(o);
        const ox = f.x,
          oy = f.y;
        this.behind(f);
        f.queue = 0;
        f.q = '';
        this.act(f, 'escape', 0.58, 0.26, { ox, oy });
        f.safe = 0.58;
        f.escapeSafe = true;
      } else {
        const dir = dodgeVector(f.dx, f.dy, f.d);
        if (dir.x && abs(f.dx) > 0.15) f.d = Math.sign(dir.x);
        this.act(f, 'dodge', dodgeMotion.length, 0, { ...dir, ox: f.x, oy: f.y, eligible: !protectedNow(f) });
        f.safe = dodgeMotion.safe;
      }
      f.cd[2] = hurt ? (f.character.escapeCD ?? dodgeCD) : dodgeCD;
      return true;
    }
    if (f.stun || f.held || f.down) return false;
    if (a && !(key === 'atk' && f.character.autoAttack?.(a))) {
      // Only another skill can cut a confirmed hit's recovery. Complete grabs first.
      if (
        !interruptible(f) ||
        !a.hit ||
        a.t < (a.confirm ?? a.at) + 0.055 ||
        (o.held && !f.character.followHold?.(f)) ||
        !['one', 'two', 'ult'].includes(key) ||
        (key === 'ult' && change(f))
      )
        return false;
      if (
        (key === 'one' && (f.character.oneReady ? !f.character.oneReady(f) : f.cd[0])) ||
        (key === 'two' && (f.character.twoReady ? !f.character.twoReady(f) : f.cd[1])) ||
        (key === 'ult' && !canUltimate(f))
      )
        return false;
      f.character.onCancel?.(this, f, a);
    }
    if (this.bot && f.id) f.d = Math.sign(o.x - f.x) || f.d;
    else orient(f);
    return f.character.cast(this, f, key);
  }
  steerDodge(f, x, y) {
    if (f.character.ownsInput?.(f)) return;
    const a = f.a;
    if (a?.k !== 'dodge' || a.perfect || a.t > 0.15 || a.steered) return;
    const dir = dodgeVector(x, y, f.d);
    Object.assign(a, dir, { steered: true, awaitSwipe: false });
    if (dir.x) f.d = Math.sign(dir.x);
  }
  // Domains skip the regular movement and input loop.
  domainBasic(f) {
    if (!f.a && (f.auto || (f.queue && f.q === 'atk')) && this.start(f, 'atk')) f.queue = 0;
  }
  input(f, key) {
    if (f.character.filterInput?.(this, f, key)) return;
    if (!this.end) this.lab?.command(f, key);
    if (!this.end && f.hp && key === 'one' && f.character.switchMode) return f.character.switchMode(this, f);
    if (key === 'ult' && f.holding) return;
    if (f.selecting && key !== 'dodge') {
      this.start(f, key);
      return;
    }
    if (this.frozenBy && f !== this.frozenBy) return;
    if (this.start(f, key)) {
      f.queue = 0;
      return;
    }
    if (f.a && interruptible(f) && key !== 'dodge') {
      f.q = key;
      f.queuedStage = f.evo;
      f.queue = key === 'atk' ? 0.34 : (f.character.inputBuffer?.(f, key) ?? 0.26);
    }
  }
  up(f) {
    f.character.up?.(this, f);
  }
  win(f, ult = false) {
    if (this.end) return;
    for (const p of this.f) if (!p.hp) p.character.onDefeat?.(p, this.f[1 - p.id]);
    this.end = { id: f?.id ?? -1, art: ult ? f.character.art(f) : -1 };
    this.lab?.finish();
  }
  perfect(o) {
    if (!precision(o)) return false;
    o.a.perfect = true;
    o.a.crossed = this.behind(o, o.a.ox, o.a.oy);
    o.wake = protection;
    if (!o.character.meter) o.mp = Math.min(4, o.mp + 1);
    o.cd[0] *= 0.5;
    o.cd[1] *= 0.5;
    o.cd[2] = 0;
    this.slow = 0.43;
    o.character.onPerfect?.(o);
    this.emit('perfect', o);
    return true;
  }
  strikeProps(f, inside, damage, source) {
    const o = this.f[1 - f.id];
    traits.contact(this, f, source?.tags || f.a?.tags, inside, source || f.a);
    o.character.damageProps?.(this, o, inside, damage, source);
  }
  // An independently placed hazard or a projectile owns its point of origin.
  blocked(f, o, origin = f) {
    return !!o.character.blocksDamage?.(o, origin);
  }
  hurt(f, o, dmg, opts = {}, a = f.a) {
    if (
      this.end ||
      opts.projectile?.spent ||
      (o.held && !opts.lock) ||
      (o.down && !opts.sweep) ||
      (o.air && !opts.high)
    )
      return false;
    if (this.perfect(o) || protectedNow(o, opts) || this.blocked(f, o, opts.origin)) return false;
    if (o.character.parry?.(this, o, f, opts)) return false;
    const counter =
      a?.k === 'atk' && !opts.skill && !opts.ult && !opts.grab && windup(o) && armorOf(o) !== Armor.DIAMOND;
    if (counter && !opts.quiet) {
      if (!this.free) o.character.onCounter?.(o);
      if (!f.character.meter) f.mp = Math.min(4, f.mp + 1);
      f.cd.fill(0);
      f.character.recharge?.(f);
      this.emit('counter', f);
    }
    const armored = !counter && resists(o, opts);
    if (a) {
      a.hit = true;
      a.confirm = a.t;
      if (opts.skill && !a.award) {
        if (!f.character.meter) f.mp = Math.min(4, f.mp + (opts.meterGain ?? 1));
        a.award = true;
        f.chase = 1.25;
      }
    }
    const limits = f.character.comboLimits;
    if (!o.grace) {
      o.combo = 0;
      o.damage = 0;
      o.comboLimit = limits?.normal ?? 0;
    }
    // Only a connected ultimate raises the budget, including for its follow-ups.
    if (limits && opts.ult) o.comboLimit = limits.ultimate;
    const scaled = Math.round(
      dmg *
        shots.damageScale(o, opts.projectile) *
        (opts.ult || opts.exact ? 1 : Math.max(0.79, 1 - o.combo * 0.015)),
    );
    const raw = o.comboLimit ? Math.min(scaled, o.comboLimit - o.damage) : scaled;
    const amount = o.character.reduceHit?.(this, o, f, raw, opts) ?? raw;
    o.hp = Math.max(0, o.hp - amount);
    this.lab?.contact(f, o, amount, !armored && !opts.periodic &&
      (opts.grab || (!opts.quiet && ((opts.stun ?? 0.58) > 0 || opts.vz))), !!opts.vz, !!a?.machine);
    o.combo++;
    o.damage += amount;
    o.grace = opts.comboWindow ?? 1.25;
    if (!opts.periodic) o.flash = 0.14;
    f.character.onDamage?.(this, f, o, opts);
    if (o.character.onDamaged?.(this, o, f, opts)) return true;
    if (!o.hp && this.train && this.refillOpponent && o === this.f[1]) o.hp = maxHp;
    // The grab already guarantees the KO. Let its closing blow cue the finisher.
    if (!o.hp) {
      if (f.character.delayKO?.(a, opts)) a.lethal = true;
      else this.win(f, opts.ult || f.character.finishHit?.(f));
    }
    if (o.hp && !this.end && o.character.afterContact?.(this, o, f, opts, armored)) return true;
    if (opts.periodic) {
      this.emit('damageTick', o, amount);
      return true;
    }
    if (!opts.term) this.emit('hit', o, amount);
    if (opts.quiet) return true;
    this.stop = amount >= 400 ? 0.076 : amount >= 145 ? 0.052 : 0.029;
    // Contact, damage and meter are resolved even when the defender keeps acting.
    if (armored) {
      o.armorFlash = 0.17;
      return true;
    }
    o.character.onInterrupt?.(o, f, this);
    o.a = null;
    o.q = '';
    o.queue = o.chain = o.down = o.air = o.chase = o.hang = 0;
    o.sling = null;
    o.recoil = 0;
    // Only the launching hit can extend its own apex. Never carry it into the next hit.
    o.apexHold = opts.apexHold ?? 0;
    o.stun = opts.stun ?? 0.58;
    o.vx = (opts.push ?? 55) * (o.x >= (opts.fromX ?? f.x) ? 1 : -1);
    if (opts.pin) o.z = 0;
    o.bounce = opts.bounce || 0;
    o.vz = opts.vz ?? 0;
    if (!opts.ult && o.vz >= 0 && o.z > 0 && !opts.pin) {
      // Float a struck airborne target without adding unlimited height.
      o.vz = Math.min(Math.max(o.vz, 315), Math.sqrt(Math.max(0, 2 * 1180 * (170 - o.z))));
      if (o.vz === 0) {
        o.hang = (0.085 + o.apexHold) / weight(o);
        o.apexHold = 0;
      }
    }
    o.juggled = !!(o.z || o.vz);
    if (o.comboLimit ? o.damage >= o.comboLimit : !opts.ult && o.damage > 4500) {
      o.forced = o.juggled = true;
      o.z = Math.max(2, o.z);
      o.vz = -890;
      o.bounce = o.hang = o.apexHold = 0;
      o.stun = 0.4;
      o.vx = f.d * 285;
      this.emit('guard', o);
    }
    return true;
  }
  attack(f, o, dt) {
    const a = f.a;
    if (!a) return;
    if (a.k !== 'escape' && a.k !== 'dodge') return f.character.attack(this, f, o, dt);
    a.t += dt;
    const { k, t, len } = a;
    if (k === 'dodge' && !a.crossed && (!a.awaitSwipe || t >= 0.1)) {
      // Re-aim during the start of the slide without changing the invulnerability window.
      const ramp = clamp(t / len, 0, 1),
        mix = clamp((dt * (1.57 + 0.9 * ramp)) / Math.max(dt, len - t + dt), 0, 1);
      const toX = clamp(a.ox + a.x * dodgeMotion.x, field.left, field.right),
        toY = clamp(a.oy + a.y * dodgeMotion.y, field.top, field.bottom);
      f.x += clamp((toX - f.x) * mix, -1240 * dt, 1240 * dt);
      f.y += clamp((toY - f.y) * mix, -810 * dt, 810 * dt);
    }
    // Dash and escape recovery are visible to both bots at the original active frame.
    if (t >= a.at) a.done = true;
    if (t >= len) {
      if (k === 'escape') {
        f.safe = 0;
        f.escapeSafe = false;
        f.wake = protection;
        f.escapeLag = escapeLag;
      }
      f.a = null;
    }
  }
  botAction(f, key) {
    if (key === 'dodge' && !abilityRoll(this.level.defend)) return false;
    const launched = this.start(f, key);
    // Bots probe several buttons in a decision. Only a committed input can be read.
    if (launched) this.lab?.command(f, key);
    // Leave room for the opponent to act after a committed move on lower tiers.
    if (launched && key !== 'dodge' && this.level.reset) {
      f.restUntil = this.t + (f.a?.len || 0) + this.level.reset * (key === 'atk' ? 0.38 : 1);
    }
    return launched;
  }
  ai(f, opponent, dt) {
    if (f.character.ownsInput?.(f)) return;
    const o = observe(this, f, opponent);
    if (o.gates && counterEinstein(this, f, o)) return;
    if (o.character.hazard?.(this, f, o)) return;
    return f.character.ai(this, f, o, dt);
  }
  tick(dt) {
    if (this.end) return;
    this.lab?.tick(this,dt);
    for (const f of this.f) {
      // AI issues discrete moves without a physical button. Paused fighters have no input clock.
      if (!(this.bot && f.id) && (!this.frozenBy || this.frozenBy === f)) sampleAttackGap(f, dt);
    }
    if (this.slow > 0) {
      const wallTime = dt;
      dt *= 0.29 + 0.71 * (1 - this.slow / 0.43) ** 3;
      this.slow = Math.max(0, this.slow - wallTime);
    }
    if (this.stop > 0) {
      this.stop -= dt;
      return;
    }
    if (this.frozenBy) {
      const owner = this.frozenBy;
      owner.character.freezeTick(this, owner, dt);
      return;
    }
    // Preserve hit stop, exclusive cutscenes, fields, clock, projectiles and fighter order.
    const cast = this.f.find((f) => f.character.isExclusive?.(f));
    if (cast) {
      cast.character.exclusive(this, cast, dt);
      return;
    }
    // Shared slows are applied before role-specific terrain and domain modifiers.
    for (const f of this.f) {
      if (f.dragTime > 0) f.dragTime = Math.max(0, f.dragTime - dt);
      f.strideFactor = f.dragTime > 0 ? f.dragScale : 1;
    }
    for (const role of characters) role.worldTick?.(this, dt);
    if (this.end) return;
    for (const f of this.f) {
      f.character.beforeClock?.(this, f, dt);
      if (this.end) return;
    }
    this.t += dt;
    if (!this.train && !this.f.some((f) => f.a?.lethal) && (this.time -= dt) <= 0) {
      let [p, b] = this.f;
      this.time = 0;
      this.win(this.relay ? this.relay.timeWinner(this.f) : p.hp === b.hp ? null : p.hp > b.hp ? p : b);
      return;
    }
    for (const role of characters) {
      role.projectiles?.(this, dt);
      if (this.end) return;
    }
    for (const f of this.f) {
      const o = this.f[1 - f.id];
      if (this.bot && f.id && !f.down && !f.rising) this.ai(f, o, dt);
      if (this.frozenBy) return;
      for (let j = 0; j < 3; j++) f.cd[j] = this.free && j < 2 ? 0 : Math.max(0, f.cd[j] - dt);
      f.character.cooldown?.(this, f, dt);
      for (let name of ['armorFlash', 'flash', 'stun', 'safe', 'wake', 'chain', 'queue', 'chase'])
        f[name] = Math.max(0, f[name] - dt);
      // A late sweep on a helpless defender still belongs to the same capped combo.
      const keepCombo = f.comboLimit && (f.stun || f.held || f.juggled || f.down);
      if (!keepCombo || f.grace > dt) f.grace = Math.max(0, f.grace - dt);
      f.recoil += dt;
      if (!f.safe) f.escapeSafe = false;
      if (f.held || !f.hp) continue;
      if (f.character.controlTick?.(this, f, o, dt)) continue;
      if (f.down) {
        f.down = Math.max(0, f.down - dt);
        if (!f.down) {
          f.rising = 0.4;
          f.grace = 0;
          this.emit('recover', f);
        }
        continue;
      }
      if (f.rising) {
        f.rising = Math.max(0, f.rising - dt);
        if (!f.rising) f.wake = protection;
        continue;
      }
      if (f.air) {
        f.character.fly?.(this, f, dt);
      } else if (f.sling) {
        o.character.returnSling(this, f, dt);
      } else if (f.z || f.vz) {
        const w = f.juggled ? weight(f) : 1;
        if (f.hang > 0) f.hang = Math.max(0, f.hang - dt);
        else {
          const old = f.vz;
          f.vz -= dt * (f.juggled ? 1180 * w : 1810);
          f.z += f.vz * dt;
          if (old > 0 && f.vz <= 0 && f.juggled && f.z > 28) {
            f.hang = (0.115 + f.apexHold) / w;
            f.apexHold = 0;
            f.vz = 0;
          }
        }
        if (f.z > 0) f.stun = Math.max(f.stun, 0.02);
        if (f.z <= 0) {
          f.z = f.vz = f.apexHold = 0;
          if (f.bounce) {
            this.emit('slam', f, 1);
            f.vz = f.bounce;
            f.bounce = 0;
            f.stun = 0.4;
          } else if (f.juggled && !o.character.suspendLanding?.(o.a)) {
            this.emit('land', f, 1);
            f.down = 1.5;
            f.stun = f.vx = f.hang = 0;
            f.juggled = false;
            f.safe = f.forced ? 1.5 : 0;
            f.forced = false;
            continue;
          } else {
            f.juggled = false;
            if (!f.grace) f.stun = 0;
          }
        }
      }
      if (f.vx && !f.sling) {
        f.x += f.vx * dt;
        f.vx *= Math.exp(-dt * 5);
      }
      f.moving = false;
      if (!f.stun && !f.down && !f.held) {
        const recovering = escapeRecovery(f);
        const steer = f.character.steering?.(f);
        if (!f.a || recovering) {
          if (steer) {
            if (steer[0]) f.d = Math.sign(steer[0]);
          } else if (!f.character.holdFacing?.(f, o)) orient(f);
        }
        if (f.queue) {
          f.fromQueue = true;
          if (this.start(f, f.q)) f.queue = 0;
          f.fromQueue = false;
        }
        if ((!f.a || f.character.autoAttack?.(f.a)) && f.auto) this.start(f, 'atk');
        const mx = steer ? steer[0] : f.dx, my = steer ? steer[1] : f.dy;
        if ((!f.a || recovering || f.character.canMove?.(f)) && (mx || my)) {
          const stride = dt * moveScale(f, mx, my);
          const x = clamp(f.x + mx * moveSpeed.x * stride, field.left, field.right);
          const y = clamp(f.y + my * moveSpeed.y * stride, field.top, field.bottom);
          // Step cadence is independent of movement tuning. Do not cycle against a wall.
          const moved = Math.hypot((x - f.x) / moveSpeed.x, (y - f.y) / moveSpeed.y);
          f.x = x;
          f.y = y;
          f.moving = moved > 1e-8;
          if (!f.air) f.walk += 1.65 * moved;
        }
      }
      // Spend the entire landing window on movement. Held input retries next tick.
      if (f.escapeLag > 0) f.escapeLag = f.escapeLag <= dt + 1e-8 ? 0 : f.escapeLag - dt;
      this.attack(f, o, dt);
      if (this.frozenBy || f.character.isExclusive?.(f)) return;
      f.x = clamp(f.x, field.left, field.right);
      f.y = clamp(f.y, field.top, field.bottom);
      if (this.end) return;
    }
  }
}
// Keep the original headless API for the game tests and local replay tools.
module.exports = {
  Battle,
  canUltimate,
  ...require('./core/relay.js'),
  difficulties,
  characters,
  ...rules,
  ...Object.assign({}, ...characters.map((role) => role.api)),
};
