'use strict';
const shadowDisk = require('./disk.js');
const { ultimate } = require('./config.js');
const effects = require('./effects.js');
function spaceField(t) {
  rect(0, 0, 1280, 720, grad(0, 720, '#010413', '#16234c'));
  for (let i = 0; i < 174; i++) {
    const a = hash(i) * tau,
      r = (hash(i + 201) * 870 + 95) * (1 - 0.52 * progress(t, 0.16, 1.85));
    const x = 640 + r * Math.cos(a),
      y = 316 + r * Math.sin(a);
    ring(x, y, 1 + (i % 3) * 0.4, 1 + (i % 3) * 0.4, null, 1, i % 5 ? '#c2e4ffb2' : white);
  }
  shadowDisk(
    640,
    785 - 500 * out(progress(t, 0, 1.3)),
    92 + 117 * out(progress(t, 0, 1.67)),
    t * 0.38,
    -0.17,
  );
}
let shardPlate;
function fractureScreen(t) {
  const snap = progress(t, ultimate.shatter, 0.7);
  if (!snap) {
    spaceField(t);
    const draw = progress(t, 1.33, 0.69);
    if (!draw) return;
    for (let i = 0; i < 18; i++) {
      const p = clamp(draw * 1.5 - hash(i) * 0.5, 0, 1);
      if (!p) continue;
      const a = (i * tau) / 18 + hash(i) * 0.084;
      const pts = [[640, 347]];
      for (let j = 1; j <= 9; j++) {
        const r = j * 98 * p,
          tilt = a + hash(j * 19 + i) * 0.077;
        pts.push([640 + Math.cos(tilt) * r, 347 + Math.sin(tilt) * r]);
      }
      path(pts, null, '#6479b9', 4 * p);
      path(pts, null, white, 1.6 * p);
      const [x, y] = pts[3];
      path(
        [
          [x, y],
          [x + 53 * Math.cos(a + 0.5), y + 53 * Math.sin(a + 0.5)],
          [x + 117 * Math.cos(a + 0.32), y + 117 * Math.sin(a + 0.32)],
        ],
        null,
        white,
        1,
      );
    }
    return;
  }
  if (!shardPlate) {
    shardPlate = document.createElement('canvas');
    shardPlate.width = 1280;
    shardPlate.height = 720;
    fractureScreen(2.11);
    shardPlate.getContext('2d').drawImage(canvas, 0, 0);
  }
  rect(0, 0, 1280, 720, '#01030b');
  const fly = out(snap);
  for (let i = 0; i < 18; i++) {
    const ray = (k, r) => {
      const a = (k * tau) / 18 + hash(k % 18) * 0.084;
      return [r * Math.cos(a), r * Math.sin(a)];
    };
    const a = ray(i, 260),
      b = ray(i + 1, 260),
      d = ray(i, 945),
      e = ray(i + 1, 945);
    for (const [j, pts] of [
      [[0, 0], a, b],
      [a, b, e],
      [a, d, e],
    ].entries()) {
      const [x, y] = ray(i + 0.5, fly * (280 + hash(51 * j + i) * 570));
      c.save();
      c.translate(640 + x, 347 + y + snap * snap * 275);
      c.rotate((hash(i + 29 * j) - 0.5) * fly * 0.96);
      c.scale(1 - snap * 0.54, 1 - snap * 0.27);
      path(pts, '#081631', white, 2);
      c.clip();
      c.drawImage(shardPlate, -640, -347);
      c.restore();
    }
  }
  if (snap < 0.15) rect(0, 0, 1280, 720, 'rgba(233,249,255,' + (0.83 - snap * 5) + ')');
}
function singularFinish(t, id) {
  if (t < ultimate.silence) {
    fractureScreen(t);
    return;
  }
  illustratedFinish(
    images.singularity,
    t - ultimate.silence,
    '黑 洞 物 理   /   事 件 视 界',
    '宇宙允许你逃跑。视界之内，不再有远方。',
    '#cac0ff',
    'The universe lets you run. Beyond the horizon, there’s nowhere left to go.',
  );
}
module.exports = {
  cutscene: fractureScreen,
  finish: (art, t, id) => singularFinish(t, id),
  skip: ultimate.silence,
  finishSound(from, to) {
    if (from < ultimate.shatter && to >= ultimate.shatter) effects.event('shatter');
  },
};
