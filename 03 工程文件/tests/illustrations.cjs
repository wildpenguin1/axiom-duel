'use strict';
const assert = require('node:assert/strict'),
  test = require('node:test'),
  fs = require('node:fs'),
  path = require('node:path'),
  vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const { characters } = require('../src/characters/index.js');
const files = Object.assign({}, ...characters.map((ch) => ch.images));
const ids = Object.keys(files)
  .filter((k) => k.endsWith('Stage') && files[k].startsWith('portraits/'))
  .map((k) => k.slice(0, -5));
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const portraitData = require('../src/portrait-bind.cjs').bake();
function stage(inspectTrain, inspectTile) {
  let events = [],
    stack = 0,
    change,
    clock = 0;
  const images = {};
  for (const key of Object.keys(files)) images[key] = { name: key, naturalWidth: 1672 };
  for (let i = 0; i < 6; i++) images['stageParts' + i] = { name: 'sheet' + i, naturalWidth: 1024 };
  const grad = () => ({ addColorStop() {} });
  const ctx = new Proxy(
    {
      save() {
        stack++;
      },
      restore() {
        assert.ok(stack-- > 0);
      },
      globalAlpha: 1,
      createLinearGradient: grad,
      createRadialGradient: grad,
      drawImage(img, ...data) {
        assert.ok(img);
        assert.ok(data.every(Number.isFinite));
        events.push([img.name, ...data]);
      },
    },
    {
      get(o, k) {
        return o[k] ?? (() => {});
      },
    },
  );
  if (inspectTrain || inspectTile) {
    let m = [1, 0, 0, 1, 0, 0];
    const history = [];
    const point = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    const save = ctx.save,
      restore = ctx.restore,
      draw = ctx.drawImage;
    ctx.save = () => {
      history.push(m);
      save();
    };
    ctx.restore = () => {
      m = history.pop();
      restore();
    };
    ctx.transform = (a, b, d, e, x, y) => {
      m = [
        m[0] * a + m[2] * b,
        m[1] * a + m[3] * b,
        m[0] * d + m[2] * e,
        m[1] * d + m[3] * e,
        ...point(x, y),
      ];
    };
    ctx.translate = (x, y) => ctx.transform(1, 0, 0, 1, x, y);
    if (inspectTile) {
      ctx.scale = (w, h) => ctx.transform(w, 0, 0, h, 0, 0);
      ctx.rotate = (a) => ctx.transform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0);
    }
    ctx.drawImage = (img, ...data) => {
      inspectTile?.(img.name, data, m.slice());
      if (img.name === 'sheet4' && data[1] < 300) inspectTrain?.(data, point);
      draw(img, ...data);
    };
  }
  const calls = {
    portraitData,
    c: ctx,
    images,
    hash: (x) => Math.sin(x) ** 2,
    btn(...args) {
      change = args[5];
    },
    get time() {
      return clock;
    },
  };
  const lib = vm.runInNewContext(read('src/joints.js') + '\n' + read('src/live.js') + '\n motionArt', calls);
  return {
    render(id, t, h = 720) {
      clock = t;
      events.length = 0;
      lib.draw(id, 0, 0, 1280, 720, h);
      assert.equal(stack, 0);
      return events.slice();
    },
    toggle() {
      lib.button(0, 0);
      change();
    },
  };
}
test('All 12 portraits have distinct background and transparent actor assets', () => {
  assert.deepEqual(ids.sort(), [
    'atCandy',
    'atSplash',
    'cosmos',
    'daHero',
    'gaPortrait',
    'impact',
    'mePortrait',
    'relativity',
    'scholar',
    'skPortrait',
    'teCover',
    'vnPortrait',
  ]);
  for (const k of ids) {
    const list = [k, k + 'Stage', k + 'Actor'].map((s) => files[s]);
    assert.equal(new Set(list).size, 3);
    for (const f of list) assert.ok(fs.statSync(path.join(root, 'assets', f)).size > 1000);
  }
  assert.equal(files.atVerdict, 'at-verdict.webp');
  assert.doesNotMatch(read('src/finish.js'), /motionArt/);
});
test('Each dynamic portrait uses exactly one actor and one empty stage without the static composite', () => {
  const s = stage();
  for (const k of ids)
    for (let n = 0; n < 136; n++) {
      const events = s.render(k, n / 10);
      assert.deepEqual(
        events.filter(([src]) => !src.startsWith('sheet')).map((row) => row[0]),
        [k + 'Stage', k + 'Actor'],
      );
    }
});
test('Static mode and thumbnails use only the original art', () => {
  const s = stage();
  for (const k of ids) assert.deepEqual(s.render(k, 3, 180), [[k, 0, 0, 1280, 720]]);
  s.toggle();
  for (const k of ids) assert.deepEqual(s.render(k, 1), [[k, 0, 0, 1280, 720]]);
  s.toggle();
  assert.equal(s.render('atCandy', 2)[0][0], 'atCandyStage');
});

// Inspect attachment transforms on the real draw path, including nested wrist
// rotation. Compare the tips in parent coordinates to exclude whole-arm motion.
function tileTransforms(key, sheet, left) {
  const frames = [];
  const art = stage(null, (id, box, m) => {
    if (id === sheet && box[0] === left) frames.push(m);
  });
  return (t) => {
    frames.length = 0;
    art.render(key, t);
    return frames.slice();
  };
}
const span = (values) => Math.max(...values) - Math.min(...values);
const rotation = (m) => Math.atan2(m[1], m[0]);
const xy = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
test('Mendel keeps the stem cut below the viewport while the flower and pod lag separately', () => {
  const render = tileTransforms('mePortrait', 'sheet2', 1072);
  const base = [],
    flower = [],
    fruit = [];
  for (let n = 0; n < 730; n++) {
    const [vine, petal, pod] = render(n / 60);
    const [x, y] = xy(vine, 141, 483);
    assert(y > 760 && xy(vine, 144, 473)[1] > 745);
    base.push(x);
    flower.push(rotation(petal) - rotation(vine));
    fruit.push(rotation(pod) - rotation(petal));
  }
  assert(span(base) < 1e-6 && span(flower) > 0.08 && span(fruit) > 0.1);
});
test('Darwin eagle has a powered stroke, wrist delay, a stable glide, and independent tail trim', () => {
  const render = tileTransforms('daHero', 'sheet2', 6);
  const wing = [],
    tips = [],
    trim = [],
    head = [],
    glide = [];
  for (let i = 0; i < 191; i++) {
    const s = -0.49 + i / 60,
      tiles = render(s + 5.45 + 1.4 * 0.29 - 1.4);
    assert.equal(tiles.length, 7);
    const [far, farTip, tail, body, near, tip, eye] = tiles;
    for (const m of tiles) assert(m[0] * m[3] - m[1] * m[2] > 0.015);
    for (const [proximal, distal, x] of [
      [far, farTip, 674],
      [near, tip, 209],
    ]) {
      for (const y of [157, 272]) {
        const [a, b] = xy(proximal, x, y),
          [c, d] = xy(distal, x, y);
        assert(Math.hypot(a - c, b - d) < 0.001);
      }
    }
    wing.push(rotation(near));
    tips.push(rotation(tip) - rotation(near));
    head.push(rotation(eye));
    trim.push(rotation(tail) - rotation(body));
    if (s > 1.12 && s < 1.38) glide.push(rotation(near));
  }
  assert(span(wing) > 0.85 && span(tips) > 0.38 && span(trim) > 0.09);
  assert(span(head) < 0.18 && span(glide) < 0.16);
  assert.equal(render(0).length, 0);
});
test('Neumann middle finger flexes at two joints without detaching from the hand', () => {
  const render = tileTransforms('vnPortrait', 'sheet5', 146);
  const bending = [],
    curl = [],
    indexMotion = [];
  for (let n = 0; n < 180; n++) {
    const [index, palm, base, middle, tip] = render(n / 60);
    const delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    for (const [parent, child, x, y] of [
      [palm, base, 83, 250],
      [base, middle, 207, 177],
      [middle, tip, 288, 158],
    ]) {
      const [a, b] = xy(parent, x, y),
        [c, d] = xy(child, x, y);
      assert(Math.hypot(a - c, b - d) < 0.001);
    }
    bending.push(delta(rotation(middle), rotation(base)));
    curl.push(delta(rotation(tip), rotation(middle)));
    indexMotion.push(delta(rotation(index), rotation(palm)));
  }
  assert(span(bending) > 0.83 && span(curl) > 0.39 && span(indexMotion) > 0.14);
  assert(bending[65] < 0.1 && bending[77] > 0.83 && bending[90] > 0.83 && bending[156] < 0.01);
});
function rigFixture() {
  return vm.runInNewContext(
    read('src/joints.js') + '\n' + read('src/live.js') + '\n;[portraitRig,motionArt.performanceAt]',
    { portraitData, atob },
  );
}

test('Each idle sequence has an articulated gesture, a second reaction and follow-through in both cloth zones', () => {
  const [rig, at] = rigFixture();
  for (const key of ids) {
    const start = at(key, 0).q,
      cycle = 9.4 + start * 0.51,
      offset = cycle - start;
    const frames = [
      0,
      0.75,
      1.4,
      1.65,
      2.33,
      3.65,
      5.95 + 0.29 * start,
      6.65 + 0.29 * start,
      8.4 + 0.29 * start,
    ].map((t) => at(key, offset + t));
    const poses = frames.map((f) => rig.pose(key, f));
    assert.ok(frames[3].beat > 0.9 && frames[6].look > 0.9 && frames[7].follow > 0.85, key);
    assert.ok(frames[0].beat === 0 && frames[8].look === 0 && frames[8].follow === 0, key);
    for (const [child, parent] of [
      [1, 0],
      [2, 1],
      [3, 1],
      [4, 3],
      [9, 1],
      [10, 1],
    ]) {
      const angle = (m) => Math.atan2(m[1], m[0]);
      const arc = poses.map((m) => angle(m[child]) - angle(m[parent]));
      assert.ok(Math.max(...arc) - Math.min(...arc) > 0.008, key + ' joint locked: ' + child);
    }
    const before = rig.pose(key, at(key, offset + cycle - 0.0001));
    const after = rig.pose(key, at(key, offset + cycle + 0.0001));
    for (let i = 0; i < 12; i++)
      for (let k = 0; k < 6; k++)
        assert.ok(Math.abs(before[i][k] - after[i][k]) < 0.035, key + ' crossed the loop with a jump');
  }
});
test('Decoded portrait meshes preserve orientation, keep cuffs on hands and leave the reel grounded', () => {
  const [rig, at] = rigFixture();
  const { cols, rows, stride, box, patterns } = portraitData;
  const w = cols + 1,
    n = w * (rows + 1),
    out = new Float32Array(n * 2);
  const cellArea = (box[2] * box[3]) / (cols * rows);
  function area(a, b, c) {
    return (out[b] - out[a]) * (out[c + 1] - out[a + 1]) - (out[b + 1] - out[a + 1]) * (out[c] - out[a]);
  }
  function checkPin(key, x, y, transform) {
    const i = Math.round(((x - box[0]) * cols) / box[2]),
      j = Math.round(((y - box[1]) * rows) / box[3]);
    const k = (j * w + i) * 2;
    const [tx, ty] = rig.point(transform, box[0] + (i * box[2]) / cols, box[1] + (j * box[3]) / rows);
    assert.ok(Math.hypot(tx - out[k], ty - out[k + 1]) < 0.06, key + ' separated from socket');
  }
  for (const key of ids) {
    const v = rig.mesh(key);
    assert.equal(v.length, n * stride);
    const { arm, bone } = patterns[key];
    for (let j = 0; j < v.length; j += stride) {
      let sum = 0;
      for (let k = 2; k < stride; k++) sum += v[j + k];
      assert.ok(Math.abs(sum - 1) < 1e-5);
    }
    let smallest = Infinity,
      largest = 0;
    for (let frame = 0; frame < 77; frame++) {
      const m = rig.pose(key, at(key, frame * 0.17));
      for (let j = 0, a = 0; j < v.length; j += stride) {
        const x = v[j],
          y = v[j + 1];
        let u = 0,
          r = 0;
        for (let k = 0; k < 12; k++) {
          const weight = v[j + 2 + k];
          if (!weight) continue;
          const mat = m[k];
          u += weight * (mat[0] * x + mat[2] * y + mat[4]);
          r += weight * (mat[1] * x + mat[3] * y + mat[5]);
        }
        out[a++] = u;
        out[a++] = r;
      }
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < cols; k++) {
          const a = (j * w + k) * 2,
            b = a + 2 * w;
          const s = area(a, a + 2, b),
            t = area(b + 2, b, a + 2);
          smallest = Math.min(smallest, s, t);
          largest = Math.max(largest, s, t);
        }
      checkPin(key, bone[4], bone[5], m[2]);
      if (['teCover', 'mePortrait', 'vnPortrait', 'relativity'].includes(key))
        checkPin(key, arm[4], arm[5], m[4]);
      if (key === 'atSplash') {
        checkPin(key, 64, 177, m[0]);
        for (const [x, y] of [
          [172, 56],
          [196, 61],
          [181, 88],
          [166, 39],
          [213, 63],
        ])
          checkPin(key, x, y, m[2]);
        for (const [x, y] of [
          [188, 102],
          [199, 102],
          [209, 109],
          [209, 129],
          [161, 158],
          [196, 157],
          [214, 147],
          [230, 147],
          [218, 176],
        ])
          checkPin(key, x, y, m[1]);
        for (const [x, y] of [
          [309, 113],
          [336, 126],
        ])
          checkPin(key, x, y, m[11]);
      }
    }
    assert.ok(smallest > 0.13 * cellArea && largest < 2.1 * cellArea, key + ' fold or extreme strain');
  }
});

test('Joints remain connected through gestures and planted hands reach their targets without scaling', () => {
  const [rig, at] = rigFixture();
  const same = (a, b, key) =>
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6, key + ' lost joint contact');
  for (const key of ids) {
    const { arm, other, bone } = portraitData.patterns[key];
    for (let sample = 0; sample < 680; sample++) {
      const m = rig.pose(key, at(key, sample / 24));
      for (const [a, b, c, d] of m) {
        assert.ok(
          Math.abs(a * d - b * c - 1) < 1e-8 &&
            Math.abs(a * a + b * b - 1) < 1e-8 &&
            Math.abs(a * c + b * d) < 1e-8,
          key + ' scaled a rigid part',
        );
      }
      const lock = (i, j, x, y) => same(rig.point(m[i], x, y), rig.point(m[j], x, y), key);
      lock(1, 2, bone[2], bone[3]);
      for (const [i, [a, b, e, f, x, y]] of [
        [3, arm],
        [6, other],
      ]) {
        lock(1, i, a, b);
        lock(i, i + 1, e, f);
        lock(i + 1, i + 2, x, y);
        const p = rig.point(m[i], a, b),
          q = rig.point(m[i + 1], e, f),
          r = rig.point(m[i + 2], x, y);
        const bend = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
        assert.equal(
          Math.sign(bend),
          Math.sign((e - a) * (y - b) - (f - b) * (x - a)),
          key + ' elbow inverted',
        );
      }
      if (key === 'scholar' || key === 'atSplash' || key === 'vnPortrait') lock(8, 0, other[4], other[5]);
      if (key === 'teCover') lock(8, 4, other[4], other[5]);
      if (key === 'atSplash') {
        lock(11, 0, 138, 175);
        lock(11, 5, arm[4], arm[5]);
      }
      if (key === 'impact') {
        lock(11, 8, other[4], other[5]);
        lock(11, 5, arm[4], arm[5]);
      }
    }
  }
});

// Check actual decoded geometry too. A triangle can retain its winding
// while stretching a metal bracer, a fist or a row of punched tape.
test('Rigid landmarks in all 12 skins retain their distance within 0.1 percent', () => {
  const pairs = {
    impact: [
      [77, 120, 211, 119],
      [163, 36, 194, 50],
    ],
    cosmos: [
      [85, 121, 86, 176],
      [149, 49, 166, 45],
    ],
    scholar: [
      [75, 42, 75, 138],
      [220, 50, 219, 90],
      [128, 71, 193, 40],
    ],
    relativity: [
      [152, 80, 197, 107],
      [48, 177, 71, 159],
    ],
    gaPortrait: [
      [142, 71, 194, 103],
      [124, 45, 208, 25],
    ],
    mePortrait: [
      [157, 31, 183, 27],
      [177, 109, 177, 122],
    ],
    daHero: [
      [111, 134, 148, 120],
      [135, 139, 151, 176],
    ],
    teCover: [
      [122, 74, 113, 102],
      [157, 114, 175, 122],
    ],
    skPortrait: [
      [79, 40, 288, 43],
      [16, 150, 73, 100],
      [289, 148, 338, 106],
    ],
    vnPortrait: [
      [111, 70, 109, 108],
      [165, 25, 194, 49],
    ],
    atSplash: [
      [22, 162, 140, 184],
      [161, 158, 231, 138],
      [204, 126, 217, 187],
      [318, 112, 337, 104],
      [164, 55, 212, 61],
      [168, 28, 183, 90],
      [172, 56, 195, 61],
      [186, 103, 210, 107],
      [198, 102, 210, 129],
    ],
    atCandy: [
      [290, 69, 321, 52],
      [199, 68, 229, 85],
      [177, 179, 209, 156],
    ],
  };

  const [rig, at] = rigFixture(),
    { cols, rows, box, stride } = portraitData;
  const index = (x, y) =>
    stride *
    (Math.round(((x - box[0]) * cols) / box[2]) + (cols + 1) * Math.round(((y - box[1]) * rows) / box[3]));
  for (const key of ids) {
    const v = rig.mesh(key);
    function skin(i, m) {
      let x = 0,
        y = 0;
      for (let n = 0; n < 12; n++) {
        const w = v[i + n + 2];
        if (!w) continue;
        const [px, py] = rig.point(m[n], v[i], v[i + 1]);
        x += px * w;
        y += py * w;
      }
      return [x, y];
    }
    for (let k = 0; k < 320; k++) {
      const m = rig.pose(key, at(key, k / 12));
      for (const [x, y, a, b] of pairs[key]) {
        const i = index(x, y),
          j = index(a, b),
          p = skin(i, m),
          q = skin(j, m);
        const ref = Math.hypot(v[i] - v[j], v[i + 1] - v[j + 1]);
        const delta = Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) / ref - 1);
        assert.ok(delta < 0.001, key + ' distorts ' + [x, y, a, b] + ' by ' + delta);
      }
    }
  }
});

test('Props and gestures have distinct anticipation, contact and release timing', () => {
  const [, at] = rigFixture();
  function act(key, q) {
    const phase = at(key, 0).q;
    return at(key, 9.4 + phase * 0.51 - phase + q).action;
  }
  const pea = (t) => act('mePortrait', t);
  assert.ok(pea(1.555).drive > 0.99 && pea(1.555).reach > 0.99);
  assert.equal(pea(2.1).drive, 0);
  assert.equal(pea(2.1).reach, 0);
  assert.ok(act('teCover', 0.96).drive > 0.8 && act('teCover', 1.5).drive < -0.7);
  assert.ok(act('vnPortrait', 1.23).reach > 0.8 && act('vnPortrait', 1.5).reach < -0.3);
  assert.ok(act('atCandy', 1.04).drive < -0.9 && act('atCandy', 1.45).drive > 0.9);
  const tape = (t) => act('atSplash', t).feed;
  assert.equal(tape(1.44), tape(1.89));
  assert.ok(tape(1.89) < tape(2.3) && tape(2.3) < tape(2.8));
  assert.equal(tape(3), 1);
  assert.equal(tape(10.4), 3);
  for (const key of ids) {
    const period = 9.4 + at(key, 0).q * 0.51;
    const before = act(key, period - 0.001),
      after = act(key, 0.001);
    for (const name of Object.keys(before)) {
      const delta = before[name] - after[name];
      assert.ok(
        Math.abs(delta - (key === 'atSplash' && name === 'feed' ? 3 : 0)) < 0.001,
        key + ' loop: ' + name,
      );
    }
  }
});

// Measure the actual canvas transforms against independent rail highlights
// from the station image. Working in logical stage units keeps the fixture
// independent of viewport and device resolution.
test('Locomotive spans both rails, follows the bend, and leaves with its last coach', () => {
  const near = [
    [239, 116.8],
    [240, 118],
    [244, 120.8],
    [248, 122.9],
    [252, 124.7],
    [260, 128],
    [275, 133.7],
    [285, 137.3],
    [295, 140.9],
    [310, 146.3],
    [325, 151.6],
    [345, 158.8],
    [355, 162.5],
    [359.8, 164.3],
  ];
  const far = [
    [250, 116.1],
    [252, 117.4],
    [255, 118.5],
    [265, 121.6],
    [275, 124.1],
    [285, 126.6],
    [295, 128.9],
    [310, 132.5],
    [325, 135.9],
    [345, 140.4],
    [355, 142.8],
    [359.8, 143.8],
  ];
  let contacts = 0,
    last = -1,
    head = 0,
    coaches = 0;
  function onTrack([x, y], rail) {
    if (x < rail[0][0] || x > rail.at(-1)[0]) return;
    const i = rail.findIndex(([end], i) => i && end >= x);
    const [a, b] = rail[i - 1],
      [u, v] = rail[i];
    const distance = y - (b + ((v - b) * (x - a)) / (u - a));
    assert.ok(Math.abs(distance) < 0.58, 'off rail at ' + [x, y, distance]);
    contacts++;
  }
  const screen = stage((data, point) => {
    const x = data[4];
    if (x === 458) {
      const front = point(879, 715);
      assert.ok(front[0] > last);
      last = front[0];
      onTrack(front, near);
      onTrack(point(462, 602), near);
      head++;
    } else if (x === 878) {
      onTrack(point(1228, 712), far);
    } else if (x === 319) {
      onTrack(point(320, 566), near);
      onTrack(point(462, 602), near);
      coaches++;
    }
  });
  for (let f = 0; f < 586; f++) {
    const q = f / 60;
    const n = head + coaches;
    screen.render('relativity', q - 0.7);
    if (q < 4.14 || q > 8.6) assert.equal(n, head + coaches);
  }
  assert.ok(head > 120 && coaches > 400 && contacts > 700, JSON.stringify({ head, coaches, contacts }));
});

test('Turing holds one strip with the reader at rest during the jam', () => {
  const [, at] = rigFixture();
  const screen = stage();
  const sample = (q) => at('atSplash', q + 10.471 - 2.1).action;
  assert.equal(sample(1.49).drive, sample(1.81).drive);
  for (const q of [0.7, 1.45, 1.68, 2.14, 2.52, 6.74, 7.92]) {
    const log = screen.render('atSplash', q + 10.471 - 2.1);
    assert.ok(!log.some(([asset]) => asset === 'sheet4'), 'loose duplicate tape');
  }
  assert.doesNotMatch(read('src/joints.js'), /uniform float feed|rowY\(/);
});

test('Turing portrait uses the tailored collar on every frame and keeps the original source outside combat', () => {
  assert.equal(files.atIntro, 'at-splash.webp');
  assert.equal(files.atSplashActor, 'portraits/atSplash-body.webp');
  assert.equal(files.atSplash, 'portraits/atSplash-strip-still.webp');
  assert.doesNotMatch(
    read('src/characters/turing/cutscene.js'),
    /images\.(atIntro|atCandy|atEnd|atVerdict)|测试未通过/,
  );
  assert.doesNotMatch(
    read('src/characters/neumann/cutscene.js'),
    /images\.(vnPortrait|vnVictory)|极 小 极 大/,
  );
  assert.match(read('src/characters/neumann/cutscene.js'), /images\.vnCloud/);
  const s = stage();
  for (let frame = 0; frame < 629; frame++) {
    const log = s.render('atSplash', frame / 60);
    assert.ok(!log.some(([asset]) => asset.startsWith('sheet')), 'detached overlay at ' + frame);
  }
  s.toggle();
  assert.deepEqual(s.render('atSplash', 0.1), [['atSplash', 0, 0, 1280, 720]]);
});

// Freeze every other input (breathing, pose and gaze). Compare two actual
// poses with a different hand target, including cloth hidden by the tape.
test('Pulling the strip never pulls the waistcoat, silk or shirt front', () => {
  const [rig, at] = rigFixture(),
    key = 'atSplash';
  const vertices = rig.mesh(key),
    { stride } = portraitData,
    probes = [];
  for (let i = 0; i < vertices.length; i += stride) {
    const x = vertices[i],
      y = vertices[i + 1];
    if (
      (x >= 163 && x <= 245 && y >= 134 && y <= 171) ||
      (x >= 183 && x <= 219 && y >= 107 && y <= 149) ||
      (x >= 197 && x <= 236 && y >= 170 && y <= 191)
    )
      probes.push(i);
  }
  assert.ok(probes.length > 700);
  function position(i, bones) {
    const x = vertices[i],
      y = vertices[i + 1];
    let a = 0,
      b = 0;
    for (let j = 0; j < 12; j++) {
      const w = vertices[i + j + 2];
      if (!w) continue;
      const [u, v] = rig.point(bones[j], x, y);
      a += w * u;
      b += w * v;
    }
    return [a, b];
  }
  for (let i = 0; i < 24; i++) {
    const f = at(key, i * 0.43);
    const pose = (drive) => rig.pose(key, { ...f, action: { ...f.action, drive } });
    const rest = pose(0),
      pull = pose(-3);
    const gap = ([x, y], [a, b]) => Math.hypot(x - a, y - b);
    for (const v of probes) {
      const drift = gap(position(v, rest), position(v, pull));
      assert.ok(
        drift < 1e-5,
        'fabric followed the strip at ' + [vertices[v], vertices[v + 1]] + ' by ' + drift,
      );
    }
    assert.ok(gap(rig.point(rest[11], 308, 111), rig.point(pull[11], 308, 111)) > 9);
    assert.ok(gap(rig.point(pull[11], 308, 111), rig.point(pull[5], 308, 111)) < 1e-6);
    assert.ok(gap(rig.point(pull[11], 138, 175), [138, 175]) < 1e-6);
  }
});
