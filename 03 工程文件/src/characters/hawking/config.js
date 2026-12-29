'use strict';
module.exports = {
  pulse: {
    moveScale: 0.6,
    damage: [110, 118, 142, 204],
    range: [244, 258, 280, 317],
    depth: 26,
    duration: [0.31, 0.32, 0.36, 0.49],
    start: [0.1, 0.12, 0.14, 0.18],
    launch: [0, 0, 440, 540],
    stun: 0.55,
  },
  shot: { cd: 7, range: 850, bodyRadius: 26, windup: 0.1, duration: 0.28 },
  disk: { min: 0.3, baseCD: 2, extraCD: 8, core: 80, depth: 1.38, cap: 15 },
  comboLimits: { normal: 4500, ultimate: 6000 },
  ultimate: { cost: 4, duration: 1.32, start: 0.46, comboStart: 0.25, depth: 78, silence: 2.64, shatter: 2.02 },
};
