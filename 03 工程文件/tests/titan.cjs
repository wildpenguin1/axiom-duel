'use strict';
const assert = require('node:assert/strict');
const { frame } = require('../src/characters/newton/titan.js');
const { draw } = require('../src/characters/newton/motion.js');
const role = require('../src/characters/newton/index.js');
const sheets = ['titan', 'titanHurt', 'titanFist', 'titanRun'];
const legacy = ['hooks', 'boxing', 'power', 'crash', 'run'];
for (const key of legacy)
  for (let i = 0; i < (key === 'boxing' ? 9 : key === 'crash' ? 18 : 16); i++) {
    const {
      sheet,
      rect: [x, y, w, h],
      pivot,
      scale,
    } = frame(key, i);
    assert(sheets.includes(sheet) && role.images[sheet]);
    assert(x >= 0 && y >= 0 && x + w <= 1254 && y + h <= 1254 && w > 0 && h > 0);
    assert(pivot > 0 && pivot < 1 && scale > 0);
  }
const calls = [];
global.bounds = require('../assets/compiled/bounds.json');
global.images = Object.fromEntries([...sheets, ...Object.keys(bounds)].map((k) => [k, k]));
global.game = { t: 0, f: [{}, { a: { t: 0.25, n: 1 } }] };
global.fx = [];
global.red = global.blue = global.ink = 'black';
global.pi = Math.PI;
global.clamp = (x, l, h) => Math.max(l, Math.min(h, x));
global.progress = (t, start, len) => clamp((t - start) / len, 0, 1);
global.out = (x) => x;
global.path = global.ring = () => {};
global.c = {
  save() {},
  restore() {},
  scale() {},
  translate() {},
  drawImage(...args) {
    calls.push(args);
  },
};
const reach = new Set();
let count = 0;
function render(f) {
  calls.length = 0;
  draw({ id: 0, hp: 1000, x: 900, y: 520, z: 0, d: 1, walk: 0.4, recoil: 0.24, ...f });
  assert(calls.length);
  for (const [img, ...args] of calls) {
    assert(args.every(Number.isFinite));
    if (f.g) assert(['arcana', 'coatRun', 'aerial', 'tumble'].includes(img));
    else {
      assert(sheets.includes(img), img);
      reach.add([img, ...args.slice(0, 4)].join(':'));
    }
    count++;
  }
  return calls[0];
}
const [img, x, y, w, h, dx, dy] = render({});
assert.equal(img, 'titan');
assert.equal(dx, -202 * 0.603);
assert.equal(dy, -403 * 0.603);
for (const g of [false, true])
  for (const d of [-1, 1]) {
    const states = g
      ? ['press', 'drop', 'meteor', 'lift', 'spin']
      : ['dash', 'charge', 'smash', 'rush', 'grab'];
    for (let j = 0; j < 120; j++) {
      const u = j / 120;
      for (const k of [...states, 'dodge', 'escape', 'shift', 'atk']) {
        const a = {
          k,
          n: k === 'atk' ? 1 + Math.floor(u * (g ? 3 : 5)) : Math.floor(u * 24),
          len: k === 'rush' ? 3.58 : 1,
          at: 0.22,
          power: u,
          approach: 0,
        };
        a.t = u * a.len;
        render({ g, d, a });
      }
      for (const m of [
        { moving: true, walk: u },
        { down: 1.5 * (1 - u) },
        { rising: 0.4 * (1 - u) },
        { juggled: true, z: u * 120, vz: 600 - u * 1600 },
        { stun: 0.55 * (1 - u), combo: j % 2 },
        { held: 'rush' },
        { victory: u },
      ])
        render({ g, d, ...m });
    }
    if (!g)
      for (let n = 1; n <= 5; n++)
        for (let j = 0; j <= 64; j++)
          render({
            g,
            d,
            a: {
              k: 'atk',
              n,
              t: j / 120,
              len: n === 5 ? 0.54 : 0.32,
              at: n >= 4 ? 0.15 : 0.105,
              approach: 0,
            },
          });
  }
// First-form left jab, right cross, left hook, right uppercut, two-fist slam.
const impact = (a, d) => render({ a, d }).slice(0, 3);
const expected = [
  ['titan', -1, 404],
  ['titanFist', 964, 328],
  ['titanFist', 656, 323],
  ['titan', 830, 404],
  ['titan', 401, 818],
];
for (const d of [-1, 1]) {
  for (let n = 1; n <= 5; n++) {
    const at = n >= 4 ? 0.15 : 0.105;
    for (const t of [at, at + 0.05])
      assert.deepEqual(impact({ k: 'atk', n, at, t, len: n === 5 ? 0.54 : 0.32 }, d), expected[n - 1]);
  }
  for (let n = 1; n <= 24; n++) {
    const t = 0.2 + (n - 1) * 0.091 + 1 / 120;
    assert.deepEqual(impact({ k: 'rush', n, t, len: 3.58 }, d), expected[(n - 1) % 2]);
  }
}
assert(reach.size >= 47);
console.log(
  count +
    ' Newton draw calls, ' +
    reach.size +
    ' distinct classic poses, original idle anchor and gravity isolation OK',
);
