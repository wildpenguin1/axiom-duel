'use strict';
const survey = {
  capacity: 3,
  cd: 3.5,
  width: 28,
  minBase: 300,
  minArea: 16000,
  slow: 0.3,
  linger: 0.5,
  closure: 0.22,
  life: 8,
  lineRate: 5,
  lineDamage: 20,
  areaRate: 6,
  areaDamage: 25,
};
const bell = {
  cd: 10,
  reach: 420,
  pursuitSpeed: 940,
  travel: 0.86,
  width: 65,
  hits: 10,
  damage: 80,
  minLeg: 0.39,
  interval: 0.08,
  lead: 72,
  lowPeak: 129,
  peak: 196,
  lift: 326,
  push: 330,
  onHitSpeed: 0.18,
  radius: 95,
  height: 245,
};
const series = {
  max: 100,
  unit: 25,
  speed: 1.1,
  escape: 15,
  ticks: 15,
  period: 0.2,
  damage: 20,
  cd: 20,
  fullCD: 10,
  reach: 355,
  confirmReach: 570,
  depth: 80,
};
const normal = { depth: 36, rangedDepth: 22, melee: 192, ruler: 61, ranged: 478, returnReach: 284, returnGap: 108 };
const strikes = [
  { len: 0.3, hits: [0.13], power: 205 },
  { len: 0.36, hits: [0.105, 0.22], power: 124 },
  { len: 0.39, hits: [0.21], power: 285, lift: 310 },
  { len: 0.37, hits: [0.16], power: 340, lift: 375 },
  { len: 0.53, hits: [0.23], power: 475, lift: 310 },
];
const sum = (n) => (n * (n + 1)) / 2;
module.exports = { survey, bell, series, normal, strikes, sum };
