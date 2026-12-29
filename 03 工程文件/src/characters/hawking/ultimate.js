'use strict';
const { ultimate } = require('./config.js');
const { lens } = require('./optics.js');
function evaporation(t) {
  const a = game.f.find((f) => f.a?.k === 'silence')?.a;
  const q = (a?.m || 0) / 100;
  const capture = out(progress(t, 0, 0.81)), heat = progress(t, 0.86, 1.03);
  const snap = progress(t, ultimate.shatter, 0.62);
  const collapse = Math.pow(1 - heat, 0.56);
  const radius = (47 + (61 + 53 * q) * capture) * collapse;
  const kick = snap ? 13 * Math.pow(1 - snap, 3) : 3 * heat * collapse;
  rect(0, 0, 1280, 720, grad(0, 720, '#01020b', '#160f30'));
  c.save();
  c.translate(640 + Math.sin(t * 120) * kick, 344 + Math.cos(t * 93) * kick);
  c.rotate(-0.13);
  if (!snap) {
    const spin = t * 0.47 + heat * heat * 2;
    glow(0, 0, 640, '#4338cb', 0.55 * collapse, 0.69);
    for (let i = 0; i < 240; i++) {
      const u = (hash(i + 48) + 3 - capture * 0.53 - t * 0.22) % 1;
      const angle = hash(i + 271) * tau + spin / (0.5 + u);
      const dist = radius + 850 * u;
      const x = dist * Math.cos(angle), y = dist * Math.sin(angle) * 0.68;
      path([[x, y], [x - 12 * (1 - u) * Math.sin(angle), y + 8 * (1 - u) * Math.cos(angle)]],
        null, i % 3 ? '#99cfff99' : '#fff6e0', 0.8 + i % 3);
    }
    if (radius > 1) lens(0, 0, radius, t + heat * heat * 0.72, q * 100, '#7476ff');
    if (heat) {
      for (let i = 0; i < 120 * heat; i++) {
        const u = (hash(i + 37) + heat * heat * 2) % 1;
        const a = i * 2.4, dx = Math.cos(a), dy = Math.sin(a), d = radius + u * u * 750;
        path([[dx * d, dy * d], [dx * (d + 26 * u), dy * (d + 26 * u)]], null,
          i % 3 ? '#78d7ff' : '#ffda9f', 2 * (1 - u) + 0.5);
      }
      glow(0, 0, 290 * heat, '#81caff', heat * heat, 0.16);
      glow(0, 0, 70, '#fff9ec', heat ** 4);
      if (t >= 1.89) {
        rect(-900, -600, 1800, 1200, '#010107');
        star(0, 0, 8);
      }
    }
  } else {
    const shock = out(snap);
    for (let i = 0; i < 135; i++) {
      const a = i * 2.4, d = shock * (265 + hash(i + 49) * 800);
      const dx = d * Math.cos(a), dy = d * Math.sin(a);
      path([[dx * snap, dy * snap], [dx, dy]], null, i % 3 ? '#649ffa' : '#fff6d4', 1 + i % 4);
    }
    for (let i = 1; i <= 4; i++) {
      const r = shock * (470 + i * 128);
      ring(0, 0, r, r * (0.36 + i * 0.12), i % 2 ? white : '#fabb67', 13 * (1 - shock) + 1);
    }
    glow(0, 0, 945, '#60baff', 1 - snap);
    glow(0, 0, 1200, '#fff2b4', 1 - snap, 0.13);
    if (snap < 0.19) rect(-900, -600, 1800, 1200, 'rgba(255,250,232,' + (1 - snap / 0.19) + ')');
  }
  c.restore();
}
module.exports = {
  cutscene: evaporation,
  finish(art, t) {
    illustratedFinish(images.singularity, t, '黑 洞 蒸 发',
      '最后一缕辐射，就是你的终点。', '#cac0ff',
      'The last flash of radiation is where your journey ends.');
  },
};
