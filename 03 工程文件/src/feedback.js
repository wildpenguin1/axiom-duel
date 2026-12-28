// World-space impacts. Height, ground plane and screen shake are independent.
const debris = [];
let grit;
function noiseBurst(seconds, frequency, level, rise = 0.001) {
  if (!sound || !audio) return;
  if (!grit) {
    grit = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const d = grit.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const n = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain(),
    t = audio.currentTime;
  n.buffer = grit;
  n.loop = true;
  f.type = 'bandpass';
  f.frequency.setValueAtTime(frequency, t);
  f.frequency.exponentialRampToValueAtTime(frequency * 0.23, t + seconds);
  f.Q.value = 0.72;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(level, t + rise);
  g.gain.exponentialRampToValueAtTime(level * 0.2, t + rise + 0.33 * (seconds - rise));
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  n.connect(f);
  f.connect(g);
  g.connect(mixer());
  n.start(t, Math.random() * 0.3, seconds);
}
function particle(k, x, y, z, vx, vz, r, life, front, extra = {}) {
  if (debris.length >= 320) debris.shift();
  debris.push({ k, x, y, z, vx, vz, r, life, front, t: 0, a: Math.random() * 6, ...extra });
}
function breakGround(x, y, p, drift = 0, z = 0) {
  const rand = Math.random;
  for (let i = 0; i < Math.ceil(14 * p); i++) {
    const sign = drift || (i % 2 ? 1 : -1);
    const vx = sign * (78 + rand() * 365) * p;
    particle(
      'rock',
      x + sign * rand() * 44,
      y + rand() * 29 - 13,
      z + 6,
      vx,
      160 + rand() * 520 * p,
      (4 + rand() * 12) * p,
      0.77 + rand() * 0.41,
      i % 3 !== 0,
    );
  }
  for (let i = 0; i < Math.ceil(14 * p); i++) {
    const sign = drift || (i % 2 ? 1 : -1);
    particle(
      'dust',
      x + sign * rand() * 38,
      y + rand() * 24 - 10,
      z + rand() * 15,
      sign * (80 + rand() * 324) * p,
      10 + rand() * 58,
      (20 + rand() * 32) * p,
      0.43 + rand() * 0.41,
      i % 4 === 0,
    );
  }
  for (let i = 0; i < Math.ceil(25 * p); i++) {
    const sign = drift || (i % 2 ? 1 : -1);
    particle(
      'grit',
      x,
      y,
      z + 5,
      sign * (122 + rand() * 570) * p,
      rand() * 440 * p,
      1 + rand() * 3,
      0.21 + rand() * 0.42,
      true,
    );
  }
}
function combatFeedback(k, f, v) {
  const { x, y, z, d } = f;
  if (views.some((view) => view.combat?.(k, f, v))) return;
  if (k === 'hit') {
    const src = game.f[1 - f.id],
      heavy = v >= 380;
    const dir = x >= src.x ? 1 : -1;
    const h = z + (f.down ? 58 : f.z > 20 ? 85 : 136);
    for (let i = 0; i < (heavy ? 22 : 10); i++) {
      const a = (Math.random() - 0.5) * 4.1,
        s = (250 + Math.random() * 750) * (heavy ? 1 : 0.7);
      particle(
        'spark',
        x,
        y,
        h,
        dir * s * Math.cos(a),
        s * Math.sin(a),
        2 + Math.random() * 2,
        0.14 + 0.18 * Math.random(),
        true,
      );
    }
    if (heavy && z < 32 && !viewFor(src).skipDebris?.(src.a?.k)) breakGround(x, y, 0.55, dir);
    if (!z && src.a?.k === 'atk' && src.seq < 4) breakGround(x, y, 0.28, dir);
    noiseBurst(
      heavy ? 0.34 : 0.12,
      (heavy ? 480 : 640 + (f.combo % 4) * 340) * (0.78 + Math.random() * 0.5),
      heavy ? 0.67 : 0.32 + Math.random() * 0.23,
    );
  } else if (['land', 'slam', 'wave', 'impact', 'wall'].includes(k)) {
    const power = k === 'land' ? 0.78 : k === 'wave' ? clamp(v / 225, 0.95, 1.32) : k === 'wall' ? 1 : 1.18;
    breakGround(x, y, power, k === 'wall' ? (x > 640 ? -1 : 1) : 0, k === 'wall' ? z + 88 : 0);
    shake = Math.max(shake, 11 * power);
    const attacker = game.f[1 - f.id];
    const heavy = k === 'impact' && viewFor(attacker).heavyImpact?.(attacker.a?.k);
    tone(heavy ? 76 : 104, heavy ? 0.7 : 0.37, 0.24);
    noiseBurst(heavy ? 1.15 : 0.55, 340 + Math.random() * 170, heavy ? 0.92 : 0.66);
    noiseBurst(0.26, 2370, 0.16, 0.058);
  } else if (k === 'guard') {
    particle('protect', x, y, 165, 0, 0, 0, 0.8, true);
  }
}
function stepDebris(dt) {
  for (let i = debris.length - 1; i >= 0; i--) {
    const p = debris[i];
    p.t += dt;
    if (p.t >= p.life) {
      debris.splice(i, 1);
      continue;
    }
    p.x += dt * p.vx;
    if (p.k === 'float') {
      p.z = 165 * Math.sin((pi * p.t) / p.life);
      continue;
    }
    if (p.k === 'dust') {
      p.vx *= Math.exp(-dt * 1.7);
      p.z += dt * p.vz;
      continue;
    }
    if (!['rock', 'grit', 'spark'].includes(p.k)) continue;
    p.vz -= dt * (p.k === 'spark' ? 590 : 1560);
    p.z += p.vz * dt;
    if (p.z <= 0) {
      if (p.k === 'rock' && !p.bounced) {
        p.vz *= -0.36;
        p.vx *= 0.63;
        p.z = 1;
        p.bounced = true;
      } else {
        p.z = 0;
        p.vx = p.vz = 0;
        p.life = Math.min(p.life, p.t + 0.12);
      }
    }
  }
}
function drawDebris(front) {
  for (let p of debris) {
    if (front !== p.front) continue;
    const u = p.t / p.life,
      r = p.r;
    c.save();
    c.translate(p.x, p.y - p.z);
    c.globalAlpha = Math.min(1, (1 - u) * 3);
    switch (p.k) {
      case 'rock':
      case 'float': {
        if (p.z > 5) ring(0, p.z, r * 0.8, r * 0.22, null, 0, '#342e413f');
        c.rotate(p.a + p.t * (p.vx < 0 ? -9 : 9));
        c.scale(r, r);
        path(
          [
            [-1, -0.33],
            [-0.28, -0.96],
            [0.84, -0.6],
            [1, 0.22],
            [0.22, 0.81],
            [-0.68, 0.55],
          ],
          '#826253',
          '#402f34',
          0.115,
        );
        path(
          [
            [-1, -0.33],
            [-0.28, -0.96],
            [0.84, -0.6],
            [0.21, 0.1],
          ],
          '#ffe2ad',
        );
        path(
          [
            [0.21, 0.1],
            [0.84, -0.6],
            [1, 0.22],
            [0.22, 0.81],
          ],
          '#b7957b',
        );
        break;
      }
      case 'dust': {
        const s = (0.27 + u * 1.17) * r;
        c.globalAlpha = (front ? 0.44 : 0.67) * (1 - u ** 1.5);
        ring(0, 0, s * 1.25, s * 0.5, null, 0, '#a37a5f');
        ring(-s * 0.3, -s * 0.28, s * 0.91, s * 0.59, null, 0, '#debd93');
        ring(s * 0.36, -s * 0.31, s * 0.68, s * 0.7, null, 0, '#efd1a8');
        ring(-s * 0.18, -s * 0.71, s * 0.48, s * 0.44, null, 0, '#fff0cb');
        break;
      }
      case 'grit':
        ring(0, 0, r, r * 0.83, null, 0, '#8e5732');
        break;
      case 'spark': {
        c.rotate(Math.atan2(-p.vz, p.vx));
        const l = r * 11 * (1 - u);
        path(
          [
            [0, 0],
            [-l * 0.29, -r],
            [-l, 0],
            [-l * 0.28, r],
          ],
          '#f6fcff',
          '#6095b9',
          1,
        );
        break;
      }
      case 'protect':
        txt('连击保护', 0, -u * 60, 26, '#671f12');
        break;
    }
    c.restore();
  }
}
function openingCue(t) {
  if (t < 1) return;
  const second = t >= 2.5,
    local = second ? t - 2.5 : t - 1;
  const u = out(progress(local, 0, 0.19)),
    fade = 1 - progress(local, second ? 0.81 : 1.32, 0.17);
  c.save();
  c.globalAlpha = fade;
  rect(0, 0, 1280, 720, '#05142a32');
  c.translate(640, 207);
  const s = 0.78 * (second ? 1 + (1 - u) * 0.27 : 0.86 + u * 0.14);
  c.scale(s, s);
  c.rotate(-0.045);
  const w = second ? 665 : 446;
  brushBand(-w * 0.6, -73, w * 1.19, 140, second ? '#be4020' : '#ac792b', -0.018);
  brushBand(-w * 0.58, -85, w * 1.16, 146, '#07162ef5');
  c.globalAlpha = fade * u;
  const words = second ? '开始证明' : '准备';
  for (let i = 0; i < words.length; i++) {
    const x = (i - (words.length - 1) / 2) * (second ? 116 : 143);
    txt(words[i], x + 3, 1, 104, '#7f3d1b', 'center', true, 900);
    txt(words[i], x, -5, 104, second ? '#ffe19b' : '#fff7da', 'center', true, 900);
  }
  if (second)
    for (let i = 0; i < 28; i++) {
      const a = (tau * i) / 28,
        h = (0.51 + hash(i) * 0.38) * local;
      c.globalAlpha = fade * (1 - local);
      c.save();
      c.rotate(a);
      c.translate(330 + 590 * h, 0);
      path(
        [
          [0, 0],
          [85, -4],
          [160, 0],
          [90, 3],
        ],
        gold,
      );
      c.restore();
    }
  c.restore();
}
