// Portrait stage, in a 360 x 202.5 coordinate frame. Every moving element
// has one owner. Never draw the old composite under an animated portrait.
const motionArt = (() => {
  const WIDTH = 360,
    HEIGHT = 202.5,
    PI = Math.PI;
  const { cos, sin, abs } = Math;
  let enabled = true;
  try {
    enabled = localStorage.getItem('axiom-motion') !== 'off';
  } catch {}
  function toggle() {
    enabled = !enabled;
    try {
      localStorage.setItem('axiom-motion', enabled ? 'on' : 'off');
    } catch {}
  }
  function button(x, y) {
    btn(enabled ? '动态立绘  开' : '动态立绘  关', x, y, 166, 46, toggle, false, 18);
  }
  // Registration of the new art relative to each static portrait.
  // Centre of rotation, optional pair of eyelid paths.
  const poses = {
    impact: {
      root: [177, 204],
      tempo: 1.63,
      phase: 0,
      eyes: [
        [176.498, 22.33, 4.378, 1.095, 0.09, '#a46343', '#ecac76'],
        [193.353, 27.585, 3.065, 0.876, 0.44, '#884f37', '#c78863'],
      ],
    },
    cosmos: {
      root: [97, 97],
      tempo: 1.76,
      phase: 1.9,
      eyes: [
        [94.629, 13.571, 1.532, 0.438, 0.22, '#c99577', '#eec6a5'],
        [100.758, 15.104, 1.094, 0.394, 0.34, '#af775c', '#eabf92'],
      ],
    },
    scholar: {
      root: [129, 185],
      tempo: 1.27,
      phase: 3.8,
      eyes: [
        [151.762, 55.832, 6.129, 1.883, -0.46, '#7a4d60', '#da9884'],
        [179.562, 43.132, 5.691, 1.949, -0.39, '#a65f54', '#f0ad8e'],
      ],
    },
    relativity: {
      root: [179, 208],
      tempo: 1.59,
      phase: 0.7,
      eyes: [
        [181.094, 64.372, 6.567, 1.971, -0.095, '#8c492c', '#df9867'],
        [205.83, 64.153, 5.472, 1.971, 0.02, '#673725', '#c17855'],
      ],
    },
    gaPortrait: {
      root: [177, 197],
      tempo: 1.36,
      phase: 2.6,
      eyes: [
        [171.901, 63.277, 5.472, 2.124, -0.08, '#af582f', '#fba576'],
        [196.417, 62.62, 5.472, 2.08, -0.03, '#9f4d29', '#e79c6c'],
      ],
    },
    mePortrait: { root: [172, 204], tempo: 1.8, phase: 4.5, eyes: [] },
    daHero: {
      root: [150, 191],
      tempo: 1.31,
      phase: 1.4,
      eyes: [
        [173.214, 27.366, 3.721, 0.876, -0.1, '#62371d', '#be7347'],
        [189.632, 29.775, 2.627, 0.766, 0.28, '#60341b', '#a35b39'],
      ],
    },
    teCover: {
      root: [186, 174],
      tempo: 1.88,
      phase: 3.3,
      eyes: [
        [171.244, 33.497, 2.846, 0.876, 0.01, '#8e4637', '#df8e73'],
        [185.254, 29.994, 3.721, 1.007, -0.16, '#9b5244', '#ebb196'],
      ],
    },
    skPortrait: {
      root: [183, 186],
      tempo: 1.68,
      phase: 0.58,
      eyes: [
        [158.0, 39.48, 2.92, 0.96, 0.08, '#703518', '#df8857'],
        [171.52, 40.31, 3.91, 1.05, 0.02, '#72341d', '#c57649'],
      ],
    },
    vnPortrait: {
      root: [177, 201],
      tempo: 1.68,
      phase: 0.2,
      eyes: [
        [168.398, 35.687, 3.502, 1.27, -0.21, '#793e23', '#d78b5f'],
        [183.94, 31.526, 3.721, 1.314, -0.3, '#71351b', '#e08e5b'],
      ],
    },
    atSplash: {
      root: [64, 177],
      tempo: 1.96,
      phase: 2.1,
      eyes: [
        [172.14, 56.34, 5.04, 1.5, 0.316, '#311413', '#945535'],
        [195.08, 61.54, 6.05, 1.65, 0.158, '#40201a', '#a36247'],
      ],
    },
    atCandy: {
      root: [196, 110],
      tempo: 2.33,
      phase: 4,
      eyes: [
        [208.238, 69.408, 7.443, 4.095, 0.06, '#b83d66', '#ffadac'],
        [234.506, 62.401, 6.348, 3.941, -0.58, '#ca5181', '#f5b5ba'],
      ],
    },
  };
  const parts = {
    apple: [0, 225, 19, 616, 443],
    moon: [0, 963, 3, 1425, 466],
    hole: [0, 35, 523, 761, 905],
    clock: [0, 966, 469, 1416, 976],
    silver: [1, 0, 0, 787, 491],
    redTie: [1, 815, 103, 1583, 421],
    coat: [1, 3, 530, 780, 982],
    dial: [2, 26, 39, 870, 469],
    vine: [2, 1072, 3, 1403, 501],
    eagle: [2, 6, 475, 860, 992],
    fist: [2, 912, 488, 1586, 992],
    pink: [3, 0, 0, 787, 507],
    cyan: [3, 822, 0, 1586, 472],
    card: [3, 19, 523, 809, 989],
    leaf: [3, 880, 475, 1544, 970],
    snap: [5, 146, 31, 515, 606],
    pea: [5, 752, 42, 1113, 606],
    glove: [5, 157, 653, 530, 1212],
    watch: [5, 687, 648, 1204, 1241],
    train: [4, 4, 6, 802, 475],
    pod: [4, 810, 0, 1586, 496],
    tape: [4, 0, 500, 795, 992],
    fern: [4, 798, 499, 1586, 992],
  };
  const unit = (x) => Math.max(0, Math.min(1, x));
  function pulse(x) {
    x = unit(x);
    return x * x * (3 - 2 * x);
  }
  function cue(t, from, hold, end, d = 0.52) {
    return pulse((t - from) / d) * (1 - pulse((t - hold) / (end - hold)));
  }
  function group(x, y, a, fn) {
    c.save();
    c.translate(x, y);
    if (a) c.rotate(a);
    fn();
    c.restore();
  }
  function piece(name, x, y, w, h, rotation = 0, ax = 0.5, ay = 0.5, alpha = 1) {
    const [index, l, t, r, b] = parts[name],
      sheet = images['stageParts' + index];
    group(x, y, rotation, () => {
      c.globalAlpha *= alpha;
      c.drawImage(sheet, l, t, r - l, b - t, -ax * w, -ay * h, w, h);
    });
  }
  // Separate, long costume pieces use successive hinge angles. Propagate
  // impulses from the collar outwards. Each cross-section is shared by its
  // neighbours so a pin never opens up when the tip changes direction.
  function stream(name, x, y, w, h, rotation, ax, ay, t, force, wind) {
    const [index, l, top, r, b] = parts[name],
      sheet = images['stageParts' + index];
    const direction = ax > 0.5 ? -1 : 1;
    const start = direction === 1 ? ax : 1 - ax;
    const knots = 16,
      len = (w * (1 - start)) / knots,
      sw = ((r - l) * (1 - start)) / knots;
    group(x, y, rotation, () => {
      const tailWidth = w * start;
      c.drawImage(
        sheet,
        direction === 1 ? l : r - start * (r - l),
        top,
        start * (r - l),
        b - top,
        direction === 1 ? -tailWidth : 0,
        -ay * h,
        tailWidth,
        h,
      );
      let px = 0,
        py = 0;
      for (let j = 0; j < knots; j++) {
        const u = (j + 0.5) / knots;
        const wave = sin(t * 3.9 - 5.4 * u) + 0.4 * sin(t * 5.1 - 8 * u);
        const angle = (wind * wave + force * (u - 0.48)) * pulse(u * 1.6);
        const dx = len * cos(angle),
          dy = len * sin(angle);
        c.save();
        c.transform(dx / len, (direction * dy) / len, 0, 1, px, py);
        // Canvas antialiases transformed image edges. Bleed into the preceding
        // section by just over one screen pixel to keep the joint opaque.
        const bleed = 0.47,
          extra = (bleed * sw) / len;
        const sx = direction === 1 ? r - (knots - j) * sw - extra : l + (knots - j - 1) * sw;
        c.drawImage(
          sheet,
          sx,
          top,
          sw + extra,
          b - top,
          direction === 1 ? -bleed : -len,
          -ay * h,
          len + bleed,
          h,
        );
        c.restore();
        px += direction * dx;
        py += dy;
      }
    });
  }
  function stroke(pts, color, width, alpha = 1) {
    c.save();
    c.strokeStyle = color;
    c.globalAlpha *= alpha;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    for (const [x, y] of pts) c.lineTo(x, y);
    c.stroke();
    c.restore();
  }
  function glint(x, y, r, color, alpha) {
    if (alpha < 0.008) return;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha *= alpha;
    const glow = c.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(0.3, color + '78');
    glow.addColorStop(1, color + '00');
    c.fillStyle = glow;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    c.restore();
  }
  function shine(x, y, r, color, a, angle = -0.27) {
    if (a < 0.02) return;
    glint(x, y, r, color, a * 0.68);
    group(x, y, angle, () => {
      for (const d of [1, 0.5]) {
        c.rotate(PI * 0.5);
        c.beginPath();
        c.moveTo(-r * d, 0);
        c.lineTo(0, -0.64);
        c.lineTo(r * d, 0);
        c.lineTo(0, 0.64);
        c.closePath();
        c.fillStyle = '#fffde8';
        c.globalAlpha = a;
        c.fill();
      }
    });
  }
  function particle(x, y, size, tint, a) {
    c.save();
    c.globalAlpha *= a;
    c.fillStyle = tint;
    c.beginPath();
    c.arc(x, y, size, 0, PI * 2);
    c.fill();
    c.restore();
  }
  function orbit(x, y, rx, ry, a, t, tint, opacity = 1) {
    group(x, y, a, () => {
      c.globalAlpha *= opacity;
      for (let j = 0; j < 13; j++) {
        const phase = t - j * 0.085;
        stroke(
          [
            [rx * cos(phase), ry * sin(phase)],
            [rx * cos(phase - 0.088), ry * sin(phase - 0.088)],
          ],
          tint,
          0.5,
          0.73 - j * 0.052,
        );
      }
      glint(rx * cos(t), ry * sin(t), 3.5, tint, 0.9);
    });
  }
  function electric(x, y, x2, y2, t, seed, level) {
    if (level < 0.025) return;
    const k = Math.floor(t * 10) * 71 + seed * 193;
    // Displace the midpoint across the current, reducing amplitude at each
    // subdivision so that the corona follows the main plasma channel.
    function arc(a, b, depth, s) {
      const pts = [a];
      function bisect(u, v, d, n) {
        if (!d) {
          pts.push(v);
          return;
        }
        const r = (hash(k + n) - 0.5) * 0.47;
        const m = [(u[0] + v[0]) * 0.5 + (v[1] - u[1]) * r, (u[1] + v[1]) * 0.5 - (v[0] - u[0]) * r];
        bisect(u, m, d - 1, n * 2);
        bisect(m, v, d - 1, n * 2 + 1);
      }
      bisect(a, b, depth, s);
      return pts;
    }
    const points = arc([x, y], [x2, y2], 6, 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const [w, color, a] of [
      [9, '#0c2ddf', 0.16],
      [4, '#0a54ff', 0.42],
      [1.32, '#499aff', 0.92],
      [0.49, '#ffffff', 1],
    ])
      stroke(points, color, w, a * level);
    for (const j of [9, 23, 37, 52]) {
      const [px, py] = points[j],
        a = hash(k + j) * PI * 2,
        r = 8 + 19 * hash(j + k + 126);
      const v = arc([px, py], [px + cos(a) * r, py + sin(a) * r], 4, 121 + j);
      stroke(v, '#176aff', 1.19, level * 0.53);
      stroke(v, '#a1ceff', 0.31, level);
    }
    c.restore();
  }
  // Local atlas coordinates. Each moving silhouette has a single owner.
  // Two values trace a straight edge; four or six trace quadratic / cubic curves.
  function edge([start, ...points]) {
    c.moveTo(...start);
    for (const p of points) {
      if (p.length === 2) c.lineTo(...p);
      else if (p.length === 4) c.quadraticCurveTo(...p);
      else c.bezierCurveTo(...p);
    }
    c.closePath();
  }
  function cutout(name, originX, originY, mask, holes = []) {
    const [id, l, top, r, b] = parts[name];
    c.save();
    c.beginPath();
    edge(mask);
    for (const hole of holes) edge(hole);
    c.clip('evenodd');
    c.drawImage(
      images['stageParts' + id],
      l,
      top,
      r - l,
      b - top,
      l - originX,
      top - originY,
      r - l,
      b - top,
    );
    c.restore();
  }
  function pivot(x, y, a, fn) {
    group(x, y, a, () => {
      c.translate(-x, -y);
      fn();
    });
  }
  const flowerEdge = [
    [181, 86],
    [178, 58],
    [165, 35],
    [173, 10],
    [294, 4],
    [334, 86],
    [285, 97],
    [213, 103],
    [190, 98],
    [183, 92],
  ];
  const podEdge = [
    [209, 136],
    [245, 149],
    [276, 194],
    [281, 259],
    [252, 252],
    [224, 222],
    [209, 187],
    [199, 179],
    [198, 143],
  ];
  const vineEdge = [
    [0, 0],
    [342, 0],
    [342, 498],
    [0, 498],
  ];
  // Pin the stem BELOW the frame. The heavy fruit follows the petiole
  // with a short lag while the flower tilts into the wind.
  function peaVine(t, breeze, trail) {
    const stem = 0.032 * breeze - 0.013 * trail;
    const fruit = 0.066 * sin(t * 1.67 - 0.89) + 0.034 * sin(t * 2.97 - 1.3) + 0.038 * trail;
    const flower = 0.051 * sin(t * 2.44 + 0.6) + 0.029 * sin(t * 3.68) + 0.032 * trail;
    group(29, 225, stem, () => {
      c.scale(0.328, 0.447);
      c.translate(-141, -483);
      const paint = (shape, holes) => cutout('vine', 1066, 4, shape, holes);
      paint(vineEdge, [flowerEdge, podEdge]);
      stroke(
        [
          [176, 100],
          [184, 89],
          [192, 81],
        ],
        '#3b4c0e',
        5,
      );
      stroke(
        [
          [204, 142],
          [211, 141],
          [218, 146],
        ],
        '#63781d',
        6,
      );
      pivot(181, 87, flower, () => paint(flowerEdge));
      pivot(211, 140, fruit, () => paint(podEdge));
    });
  }

  // The source eagle was braking with feet forward. Give the flying bird a
  // horizontal keel, tucked feet and a level gaze, with the far wing behind it.
  const raptor = {
    far: [
      [425, 309],
      [505, 317],
      [544, 276],
      [563, 253],
      [758, 145],
      [852, 123],
      [859, 425],
      [440, 422],
      [413, 380],
    ],
    near: [
      [11, 1],
      [353, 2],
      [365, 208],
      [390, 233],
      [412, 250],
      [437, 275],
      [409, 320],
      [345, 350],
      [285, 347],
      [239, 352],
      [99, 328],
      [11, 260],
    ],
    body: [
      [265, 366],
      [323, 349],
      [354, 311],
      [390, 255],
      [465, 221],
      [532, 228],
      [522, 283],
      [511, 316],
      [490, 350],
      [458, 372],
      [429, 391],
      [384, 414],
      [361, 420],
      [327, 409],
      [283, 414],
    ],
    head: [
      [388, 231],
      [416, 203],
      [465, 176],
      [615, 139],
      [618, 250],
      [554, 266],
      [530, 268],
      [518, 298],
      [510, 318],
      [505, 302],
      [493, 324],
      [489, 297],
      [475, 306],
      [472, 280],
      [456, 286],
      [458, 269],
      [434, 265],
      [440, 254],
      [412, 248],
      [421, 242],
    ],
    tail: [
      [144, 369],
      [235, 356],
      [300, 354],
      [366, 394],
      [361, 428],
      [339, 472],
      [302, 510],
      [144, 510],
    ],
  };
  function flightPose(second) {
    const f = unit((second + 0.54) / 3.32);
    const strokeAt = (v) => {
      // Drive on the downstroke. Let the primaries lag on recovery, then
      // hold extension through the bank instead of constantly beating.
      const flap = (start, amp) =>
        amp *
        (0.61 * pulse((v - start) / 0.3) -
          1.16 * pulse((v - start - 0.3) / 0.29) +
          0.55 * pulse((v - start - 0.59) / 0.47));
      return flap(0.5, 0.931) + flap(1.925, 0.815);
    };
    const s = second + 0.54;
    const beat = strokeAt(s);
    return {
      f,
      x: -90 + 538 * f,
      y: 53 + 6 * sin(f * PI * 2 - 0.32) - 4 * sin(f * PI) + 7 * strokeAt(s - 0.095),
      bank: 0.17 * cos(2 * PI * f + 0.21) - 0.094 * sin(PI * 3 * f),
      beat,
      tip: strokeAt(s - 0.105),
      tail: strokeAt(s - 0.18),
      glide: sin(f * PI * 3),
    };
  }
  function soaringEagle(second) {
    const { f, x, y, bank, beat, tip, tail, glide } = flightPose(second);
    if (f <= 0 || f >= 1) return;
    const paint = (id) => cutout('eagle', 0, 476, raptor[id]);
    function wing(side) {
      const near = side < 0;
      const sx = near ? 409 : 480,
        sy = near ? 270 : 330;
      const hinge = near ? 209 : 674;
      const lift = 0.09 + beat + side * bank;
      const sweep = (near ? 1.035 : 0.965) * cos(lift);
      const natural = near ? 0.373 : -0.173;
      const chord = (near ? 0.7 : 0.91) * (0.43 + 0.57 * cos(lift));
      const back = (near ? -0.3 : -0.22) + side * 0.65 * sin(lift);
      c.save();
      c.translate(near ? -8 : -50, near ? -18 : -19);
      // Project two spanwise segments into the viewer's plane. The distal
      // joint shares the whole wrist seam and changes pitch after the elbow.
      c.transform(sweep - back * natural, -side * sin(lift) - natural * chord, back, chord, 0, 0);
      c.translate(-sx, -sy);
      for (const outer of [false, true]) {
        c.save();
        c.translate(hinge, 0);
        const right = outer === !near;
        c.beginPath();
        c.rect(right ? -2 : -522, -250, 524, 1100);
        c.clip();
        if (outer) {
          const bend = -side * (0.15 + 1.46 * (tip - beat) + 0.065 * glide);
          c.transform(1 - 0.09 * abs(tip), bend, 0, 1, 0, 0);
        }
        c.translate(-hinge, 0);
        paint(near ? 'near' : 'far');
        c.restore();
      }
      c.restore();
    }
    group(x, y, 0, () => {
      const size = 0.115 + 0.026 * f;
      c.scale(size, size);
      wing(1);
      const pitch = 0.427 + 0.064 * glide + 0.062 * tail;
      group(0, 0, pitch, () => {
        c.translate(-431, -287);
        pivot(343, 387, 0.051 + tail * 0.18 + 0.17 * bank, () => {
          c.translate(343, 387);
          c.rotate(-0.44);
          c.scale(1.17, 0.54 + 0.29 * abs(bank) + 0.1 * tail);
          c.rotate(0.44);
          c.translate(-343, -387);
          paint('tail');
        });
        paint('body');
      });
      wing(-1);
      group(0, 0, pitch, () => {
        c.translate(-431, -287);
        pivot(486, 261, -pitch + 0.09 + 0.073 * glide, () => paint('head'));
      });
    });
  }

  // Coordinates below refer to the unscaled snap tile (120,12 on sheet 5).
  // The middle finger is in front of the thumb. It lands on the thenar pad.
  const handCuts = {
    index: [
      [55, 213],
      [112, 42],
      [293, 26],
      [297, 93],
      [165, 154],
      [156, 172],
      [75, 221],
    ],
    palm: [
      [36, 267],
      [45, 249],
      [55, 232],
      [114, 242],
      [157, 240],
      [218, 215],
      [248, 204],
      [263, 210],
      [307, 278],
      [319, 331],
      [231, 511],
      [259, 591],
      [29, 596],
    ],
    proximal: [
      [50, 259],
      [49, 239, 60, 226, 78, 215],
      [174, 166],
      [199, 144, 216, 143, 227, 145],
      [234, 188],
      [229, 202],
      [170, 236, 151, 243, 112, 242],
      [92, 248, 89, 268],
      [72, 269],
      [54, 263],
    ],
    middle: [
      [194, 157],
      [197, 151, 202, 146, 216, 144],
      [282, 129],
      [306, 131],
      [309, 182],
      [293, 183],
      [279, 189, 266, 202, 220, 202],
      [208, 210],
      [186, 200],
      [185, 175],
    ],
    end: [
      [267, 137],
      [297, 125],
      [370, 118],
      [387, 155],
      [364, 182],
      [322, 185],
      [294, 189, 278, 183, 265, 189],
    ],
  };
  function snapPose(q, second) {
    const tension = cue(q, 0.51, 1.3, 1.49, 0.5);
    const slip = cue(q, 1.307, 1.8, 2.42, 0.104);
    const curl = cue(q, 1.335, 1.78, 2.37, 0.113);
    const contact = cue(q, 1.36, 1.41, 1.72, 0.044);
    const recoil = cue(q, 1.38, 1.48, 1.86, 0.093);
    const deal = cue(second, 0.09, 0.83, 1.19, 0.46);
    return {
      base: 0.024 * tension + 0.53 * slip + 0.027 * deal,
      knuckle: 0.063 * tension + 0.89 * curl,
      tip: 0.04 * tension + 0.42 * cue(q, 1.36, 1.83, 2.3, 0.11),
      thumb: -0.032 * tension + 0.244 * slip + 0.04 * recoil,
      index: -0.06 * tension - 0.175 * slip + 0.26 * deal,
      contact,
      recoil,
      slip,
    };
  }
  function snapThumb() {
    // The pad used to be occluded by the extended middle finger.
    // Paint the revealed skin on the thumb itself, not on the palm.
    c.beginPath();
    c.moveTo(189, 302);
    c.bezierCurveTo(203, 261, 253, 194, 273, 167);
    c.bezierCurveTo(296, 139, 304, 124, 322, 124);
    c.bezierCurveTo(345, 123, 356, 153, 341, 182);
    c.bezierCurveTo(334, 206, 299, 228, 290, 271);
    c.lineTo(267, 352);
    c.closePath();
    const shade = c.createLinearGradient(260, 178, 327, 217);
    for (const [t, s] of [
      [0, '#ffc480'],
      [0.2, '#ed9456'],
      [0.47, '#c96739'],
      [0.8, '#904224'],
      [1, '#431e17'],
    ])
      shade.addColorStop(t, s);
    c.fillStyle = shade;
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#281313';
    c.stroke();
    c.save();
    c.clip();
    const tip = c.createRadialGradient(311, 140, 5, 314, 146, 53);
    tip.addColorStop(0, '#ffcea0');
    tip.addColorStop(0.61, '#f69559');
    tip.addColorStop(1, '#e2703600');
    c.fillStyle = tip;
    c.fillRect(246, 112, 109, 100);
    stroke(
      [
        [278, 163],
        [304, 132],
        [318, 127],
      ],
      '#ffea99',
      4,
      0.95,
    );
    stroke(
      [
        [279, 177],
        [297, 185],
        [311, 187],
      ],
      '#7a301a',
      3,
      0.7,
    );
    stroke(
      [
        [287, 182],
        [303, 190],
        [315, 192],
      ],
      '#ffd586',
      2,
      0.66,
    );
    for (let n = 0; n < 13; n++) {
      const x = 304 + (n % 3) * 5 + 6 * sin(n * 11),
        y = 144 + n * 2.1;
      stroke(
        [
          [x, y],
          [x + 9, y - 4],
          [x + 18, y - 5],
        ],
        '#ffedcd',
        1.1,
        0.4,
      );
    }
    stroke(
      [
        [330, 131],
        [341, 145],
        [340, 164],
      ],
      '#ad5027',
      3,
      0.6,
    );
    stroke(
      [
        [275, 190],
        [290, 198],
        [315, 202],
      ],
      '#701d0f',
      2,
      0.44,
    );
    c.restore();
  }
  function snapHand(state) {
    const { base, knuckle, tip, thumb, index } = state;
    const paint = (id) => cutout('snap', 120, 12, handCuts[id]);
    c.save();
    c.scale(35 / 369, 54 / 575);
    c.translate(-156.626, -507.75);
    pivot(245, 282, thumb, snapThumb);
    // Padding behind the curled finger is hidden at rest.
    c.beginPath();
    c.moveTo(64, 267);
    c.lineTo(85, 204);
    c.lineTo(147, 171);
    c.bezierCurveTo(164, 219, 173, 235, 212, 238);
    c.lineTo(244, 256);
    c.lineTo(100, 383);
    c.closePath();
    const skin = c.createLinearGradient(62, 236, 202, 274);
    skin.addColorStop(0, '#ffb854');
    skin.addColorStop(0.24, '#e58950');
    skin.addColorStop(1, '#72311f');
    c.fillStyle = skin;
    c.fill();
    c.strokeStyle = '#381f15';
    c.lineWidth = 4;
    c.stroke();
    pivot(111, 211, index, () => paint('index'));
    stroke(
      [
        [130, 201],
        [135, 206],
        [147, 210],
      ],
      '#ffd291',
      1.8,
      0.36,
    );
    paint('palm');
    pivot(83, 250, base, () => {
      c.save();
      c.beginPath();
      c.moveTo(50, 255);
      c.bezierCurveTo(48, 232, 70, 222, 99, 207);
      c.lineTo(202, 148);
      c.quadraticCurveTo(239, 139, 237, 195);
      c.lineTo(136, 260);
      c.lineTo(83, 266);
      c.quadraticCurveTo(52, 265, 50, 255);
      c.closePath();
      c.clip();
      paint('proximal');
      c.restore();
      pivot(207, 177, knuckle, () => {
        // Soft knuckle cover between the two opposing skin folds.
        c.save();
        c.beginPath();
        c.ellipse(210, 179, 31, 30, -0.42, 0, 2 * PI);
        const under = c.createLinearGradient(210, 149, 210, 209);
        under.addColorStop(0, '#fcbe8a');
        under.addColorStop(0.48, '#e89765');
        under.addColorStop(1, '#b65531');
        c.fillStyle = under;
        c.fill();
        c.restore();
        paint('middle');
        pivot(288, 158, tip, () => paint('end'));
      });
    });
    c.restore();
  }

  // The hand atlas has transparent space between the digits. Give each
  // moving digit its own contour and pivot. Exclude it from the palm before
  // drawing it at its new angle. All coordinates refer to the 830-unit atlas.
  const digits = {
    glove: {
      name: 'glove',
      w: 37,
      h: 53,
      ax: 0.282,
      ay: 0.834,
      pivot: [180, 487],
      outline: [157, 468, 210, 436, 289, 435, 284, 491, 231, 490, 193, 508, 172, 496],
    },
    pea: {
      name: 'pea',
      w: 40,
      h: 59,
      ax: 0.54,
      ay: 0.85,
      pivot: [633, 85],
      outline: [574, 29, 618, 35, 656, 55, 646, 88, 627, 102, 607, 96, 572, 86, 554, 74, 547, 49],
    },
  };
  function handPoint(name, x, y, rotation = 0) {
    const {
      w,
      h,
      ax,
      ay,
      pivot: [px, py],
    } = digits[name];
    const [, l, t, r, b] = parts[name],
      k = 1254 / 830;
    const a = x - px,
      d = y - py;
    return [
      ((k * (px + a * cos(rotation) - d * sin(rotation)) - l) / (r - l) - ax) * w,
      ((k * (py + a * sin(rotation) + d * cos(rotation)) - t) / (b - t) - ay) * h,
    ];
  }
  function finger(name, rotation, flight = 0) {
    const {
      w,
      h,
      ax,
      ay,
      pivot: [px, py],
      outline,
    } = digits[name];
    const [i, l, t, r, b] = parts[name],
      k = 1254 / 830;
    c.save();
    c.translate(-ax * w, -ay * h);
    c.scale((w * k) / (r - l), (h * k) / (b - t));
    c.translate(-l / k, -t / k);
    const tile = () =>
      c.drawImage(images['stageParts' + i], l, t, r - l, b - t, l / k, t / k, (r - l) / k, (b - t) / k);
    function contour() {
      c.moveTo(outline[0], outline[1]);
      for (let n = 2; n < outline.length; n += 2) c.lineTo(outline[n], outline[n + 1]);
      c.closePath();
    }
    c.save();
    c.beginPath();
    c.rect(0, 0, 830, 830);
    contour();
    c.clip('evenodd');
    if (name === 'pea') {
      c.beginPath();
      c.rect(0, 0, 830, 830);
      c.moveTo(565, 83);
      c.arc(545, 83, 19.9, 0, PI * 2);
      c.clip('evenodd');
    }
    tile();
    c.restore();
    c.save();
    c.translate(px, py);
    c.rotate(rotation);
    c.translate(-px, -py);
    c.beginPath();
    contour();
    c.clip();
    tile();
    c.restore();
    if (name === 'pea') {
      const x = 545 - 38 * flight,
        y = 83 - 156 * flight;
      c.save();
      c.translate(x, y);
      c.rotate(1.8 * flight);
      c.beginPath();
      c.arc(0, 0, 19.5, 0, 2 * PI);
      c.clip();
      c.translate(-545, -83);
      tile();
      c.restore();
    }
    c.restore();
  }
  function cuff(x, y, tilt, r, depth, fn) {
    // The moving wrist passes into the near lip of a moving sleeve.
    group(x, y, tilt, () => {
      c.beginPath();
      c.moveTo(-90, -110);
      c.lineTo(90, -110);
      c.lineTo(90, 50);
      c.lineTo(r + 1, 50);
      c.lineTo(r, 0);
      c.quadraticCurveTo(0, depth * 2, -r, 0);
      c.lineTo(-90, 0);
      c.closePath();
      c.clip();
      c.rotate(-tilt);
      fn();
    });
  }
  // Eyelid paths follow local eye tilt. They follow the skull transform.
  // Three small mechanisms are drawn at their physical pivots. A brass
  // compass has two fixed-length legs and a tracked pen, the moth has
  // four independently foreshortened wings, and the terminal traces a
  // response to Hawking's gaze before the accretion disk brightens.
  function compass(t) {
    if (t < -0.61 || t > 2.53) return;
    const enter = pulse((t + 0.61) / 0.61),
      leave = pulse((t - 1.77) / 0.76);
    const x = 70 - 102 * (1 - enter + leave),
      y = 54 - 12 * (1 - enter + leave);
    const open = pulse((t + 0.45) / 0.52) * (1 - pulse((t - 1.22) / 0.64));
    const angle = 0.87 + PI * 2 * pulse((t - 0.08) / 1.04),
      dx = 62 * open * cos(angle),
      dy = 62 * open * sin(angle);
    const h = Math.sqrt(61 * 61 - 31 * 31 * open * open);
    const jointX = x + dx * 0.5 - h * 0.34,
      jointY = y + dy * 0.5 - h * 0.54;
    for (const [tx, ty, pen] of [
      [x, y, false],
      [x + dx, y + dy, true],
    ]) {
      const length = Math.hypot(tx - jointX, ty - jointY);
      group(jointX, jointY, Math.atan2(ty - jointY, tx - jointX) - PI * 0.5, () => {
        const metal = c.createLinearGradient(-2, 0, 2, 0);
        for (const [u, color] of [
          [0, '#4c270d'],
          [0.23, '#f3b34f'],
          [0.43, '#fff0a3'],
          [0.71, '#b47220'],
          [1, '#422411'],
        ])
          metal.addColorStop(u, color);
        stroke(
          [
            [0, 0],
            [0, length - 5],
            [0, length],
          ],
          '#341900',
          1.12,
        );
        c.beginPath();
        c.moveTo(-2.4, 0);
        c.lineTo(2.4, 0);
        c.lineTo(1.12, length - 6);
        c.lineTo(0, length);
        c.lineTo(-1.2, length - 6);
        c.closePath();
        c.fillStyle = metal;
        c.fill();
        c.strokeStyle = '#542509';
        c.lineWidth = 0.34;
        c.stroke();
        c.fillStyle = pen ? '#571514' : '#221e20';
        c.fillRect(-1.75, length - 13, 3.5, 6);
        c.fillStyle = metal;
        c.fillRect(-2, length - 9, 4, 1.25);
      });
      if (pen) glint(tx, ty, 6, '#ffdc87', open * 0.9);
    }
    particle(jointX, jointY, 4.6, '#452305', 1);
    particle(jointX, jointY, 3.9, '#f6c46a', 1);
    particle(jointX, jointY, 2.75, '#8e4a1a', 1);
    shine(jointX - 1, jointY - 1, 5, '#fff1af', 0.88);
  }
  function butterfly(x, y, size, angle, t, alpha) {
    group(x, y, angle, () => {
      c.globalAlpha *= alpha;
      c.scale(size, size);
      for (const sign of [-1, 1]) {
        group(0, 0, 0.21 * sin(7 * t), () => {
          c.scale(sign * (0.19 + 0.81 * Math.abs(cos(18 * t + 0.18 * sign))), 1);
          function wing(top) {
            c.beginPath();
            c.moveTo(0, 1);
            if (top) {
              c.bezierCurveTo(5, -12, 16, -14, 16, -11);
              c.bezierCurveTo(17, -4, 13, 3, 1, 2);
            } else {
              c.bezierCurveTo(18, -2, 14, 10, 7, 9);
              c.bezierCurveTo(4, 11, 1, 6, 0, 1);
            }
            c.closePath();
            const g = c.createLinearGradient(1, 2, 14, -4);
            g.addColorStop(0, '#fff9ac');
            g.addColorStop(0.45, '#fb9e28');
            g.addColorStop(1, '#8b310b');
            c.fillStyle = g;
            c.fill();
            c.lineWidth = 1.1;
            c.strokeStyle = '#341c16';
            c.stroke();
            c.lineWidth = 0.35;
            c.strokeStyle = '#ffd369';
            c.stroke();
          }
          wing(false);
          wing(true);
          for (const [x, y] of [
            [14, -10],
            [15, -6],
            [13, -3],
            [11, 0],
            [11, 5],
            [7, 8],
          ]) {
            stroke(
              [
                [0.4, 1],
                [x * 0.68, y * 0.5],
                [x, y],
              ],
              '#572214',
              0.42,
            );
            particle(x, y, 0.74, '#fff6b5', 0.97);
          }
          stroke(
            [
              [0, -2],
              [1, -6],
              [4, -8],
            ],
            '#39211a',
            0.39,
          );
        });
      }
      stroke(
        [
          [0, -3],
          [0, 6],
        ],
        '#51230c',
        1.36,
      );
      particle(0, -3, 1.1, '#ffe872', 1);
    });
  }
  function terminal(q, second) {
    const response = cue(q, 0.82, 2.35, 3.01, 0.22) + cue(second, -0.46, 1.02, 1.51, 0.21);
    if (response < 0.01) return;
    const phase = q < 4 ? q - 0.82 : second + 0.46;
    group(307, 111, -0.16, () => {
      c.globalAlpha *= response;
      const lines = [];
      for (let i = 0; i <= 80; i++) {
        const k = i / 80;
        const v = Math.max(0, 1 - (abs(phase * 1.42 - 1.6 * k - 0.25) % 1));
        const height = (0.55 + 0.45 * cos(i * 0.14 + phase * 6)) * v * v;
        const y = sin(k * 41 + phase * 11) * 9 * height;
        lines.push([-63 + k * 63, y]);
        if (i % 2 === 0)
          stroke(
            [
              [-63 + k * 63, -0.92 - 8.2 * height],
              [-63 + k * 63, 0.92 + 8.2 * height],
            ],
            '#4aceff',
            0.52,
            0.58,
          );
      }
      stroke(lines, '#cefaff', 0.72);
      stroke(
        [
          [0, 0],
          [8, 5],
          [11, 4],
        ],
        '#89ceff',
        0.5,
      );
      glint(8, 5, 11, '#6cf6ff', 0.82);
      glint(-32, 0, 34, '#2a96ff', 0.41);
    });
  }
  function eyelid(t, phase, action) {
    const close = (x) => cue(x, -0.088, 0.025, 0.164, 0.081);
    return Math.max(action.lids, close(t - action.blink), close(t - 7.9 - phase * 0.24));
  }
  function blinkEyes(data, t, key, action) {
    if (key === 'atSplash') return;
    const amount = eyelid(t, data.phase, action);
    let wink =
      key === 'atCandy' ? Math.max(cue(t, 2.58, 2.83, 3.04, 0.14), cue(t, 6.94, 7.16, 7.36, 0.13)) : 0;
    if (!amount && !wink) return;
    data.eyes.forEach(([x, y, w, h, a, dark, light], i) => {
      const p = Math.max(amount, i ? wink : 0);
      if (!p) return;
      group(x, y, a, () => {
        const v = h * (2.18 * p - 1.29);
        c.globalAlpha *= Math.min(1, p * 4);
        const g = c.createLinearGradient(0, -1.55 * h, 0, h);
        g.addColorStop(0, dark);
        g.addColorStop(0.85, light);
        g.addColorStop(1, dark);
        c.fillStyle = g;
        if (p > 0.68) {
          c.save();
          c.globalAlpha *= unit((p - 0.68) / 0.27);
          c.beginPath();
          c.ellipse(0, 0.04 * h, w * 1.02, 1.19 * h, 0, 0, PI * 2);
          c.fill();
          c.restore();
        }
        c.beginPath();
        c.moveTo(-w, 0);
        c.bezierCurveTo(-w * 0.63, -h * 1.9, w * 0.65, -h * 1.94, w, 0);
        c.bezierCurveTo(w * 0.46, v * 1.46, -w * 0.52, v * 1.46, -w, 0);
        c.fill();
        c.beginPath();
        c.moveTo(-w, 0);
        c.bezierCurveTo(-w * 0.52, v * 1.42, w * 0.48, v * 1.42, w, 0);
        c.lineWidth = Math.max(0.31, 0.38 * h);
        c.strokeStyle = '#2b1318';
        c.stroke();
      });
    });
  }

  function draw(key, x, y, w, h, frameHeight) {
    const img = images[key],
      data = poses[key];
    if (
      !enabled ||
      !data ||
      frameHeight < 340 ||
      !images[key + 'Stage']?.naturalWidth ||
      !images[key + 'Actor']?.naturalWidth
    ) {
      c.drawImage(img, x, y, w, h);
      return;
    }
    c.save();
    c.translate(x, y);
    c.scale(w / WIDTH, h / HEIGHT);
    c.beginPath();
    c.rect(0, 0, WIDTH, HEIGHT);
    c.clip();
    paint(key, data, time);
    c.restore();
  }

  // Each gesture has a glance, an intentional action and an independent
  // release. The first pair is a focus target, not a rotation of the skull.
  // On this particular station plate the near rail leaves the bend at
  // (238,116). Project each coupling onto that rail, in the same depth
  // coordinate as the wheels. A coach enters only once its axle has
  // cleared the bend. The last one leaves before the portrait loops.
  // Samples of the bright rail heads in relativity-stage.webp, measured in
  // stage units. Around the bend they do not converge on the same straight line.
  const nearRail = [
    [238.3, 115.7],
    [239, 116.8],
    [240, 118],
    [242, 119.6],
    [244, 120.8],
    [246, 121.9],
    [248, 122.9],
    [250, 123.8],
    [255, 125.9],
    [260, 128],
    [265, 130],
    [270, 131.9],
    [280, 135.5],
    [300, 142.6],
    [320, 149.7],
    [340, 157],
    [360, 164.35],
  ];
  const farRail = [
    [247.8, 114.6],
    [250, 116.1],
    [252, 117.4],
    [255, 118.5],
    [260, 120.2],
    [265, 121.6],
    [270, 122.9],
    [280, 125.3],
    [300, 130.1],
    [320, 134.8],
    [340, 139.3],
    [360, 143.85],
  ];
  function onRail(points, x) {
    let i = 1;
    while (i < points.length - 1 && x > points[i][0]) i++;
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i];
    return ay + (by - ay) * ((x - ax) / (bx - ax));
  }
  function railY(depth) {
    return onRail(nearRail, Math.max(238.3, 228 + depth));
  }
  function crossTrack(x) {
    // Intersect the projected axle with the far rail, using the actual
    // gauge to set the width of the locomotive in screen space.
    const y = onRail(nearRail, x);
    let a = x,
      b = x + 130;
    for (let i = 0; i < 12; i++) {
      const z = 0.5 * (a + b);
      if (onRail(farRail, z) + 0.064 * (z - x) < y) a = z;
      else b = z;
    }
    return (a + b) * 0.5;
  }
  function enginePose(axle, back) {
    const right = crossTrack(228 + axle) - 228;
    const y = railY(axle) + 0.24;
    const faceX = (right - axle) / 349;
    const sy = 0.55 * faceX + (0.45 * axle) / 803;
    return {
      y,
      sy,
      sideX: (axle - back) / 417,
      sideSlope: (y - railY(back) - 0.24 - 113 * sy) / 417,
      faceX,
      faceSlope: (onRail(farRail, 228 + right) + 0.24 - y + 3 * sy) / 349,
    };
  }
  function trainAt(q) {
    const age = q - 4.15;
    if (age < 0 || age > 4.45) return null;
    const axle = 10.4 * Math.exp(age * 1.26),
      couplings = [(axle * 382) / 788];
    for (let i = 0; i < 4; i++) couplings.push(couplings[i] * 0.616);
    return { axle, couplings, visibility: pulse(age / 0.56) };
  }
  function express(q) {
    const trip = trainAt(q);
    if (!trip) return;
    const { axle, couplings, visibility } = trip;
    const [sheet, left, top, right, bottom] = parts.train;
    // Atlas coordinates expressed on the train drawing's 1280 x 752 grid.
    const sw = (right - left) / 1280,
      sh = (bottom - top) / 752;
    const sprite = (x, end, y = 0) =>
      c.drawImage(
        images['stageParts' + sheet],
        left + x * sw,
        top + y * sh,
        (end - x) * sw,
        (752 - y) * sh,
        x,
        y,
        end - x,
        752 - y,
      );
    // The original cutout includes a curved tail. Only the engine and the
    // straight coach are used. Never translate that bend across the platform.
    const rear = couplings[4];
    if (rear > 134) return;
    group(228, 0, 0, () => {
      c.globalAlpha *= visibility;
      const far = Math.max(10, rear),
        near = Math.min(144, axle * 1.58);
      if (near > far) {
        c.fillStyle = 'rgba(8,8,20,.64)';
        c.beginPath();
        for (let j = 0; j <= 12; j++) {
          let z = far + ((near - far) * j) / 12;
          c.lineTo(z, railY(z) + z * 0.021);
        }
        c.lineTo(near, railY(near) - near * 0.135);
        c.lineTo(far, railY(far) - far * 0.135);
        c.closePath();
        c.fill();
      }
      for (let i = 3; i >= 0; i--) {
        const a = couplings[i + 1],
          b = couplings[i];
        if (a >= 134 || b <= 10.3) continue;
        // Contact points on a coach are (320,566) and (462,602).
        const sx = (b - a) / 142,
          sy = (b / 382) * 1.16,
          skew = (railY(b) - railY(a) - 36 * sy) / 142;
        c.save();
        c.globalAlpha *= pulse((b - 10.3) / 8);
        c.translate(b, railY(b) + 0.24);
        c.transform(sx, skew, 0, sy, 0, 0);
        c.translate(-462, -602);
        // The return bend in the atlas clips the far corner of this carriage.
        c.beginPath();
        c.moveTo(318, 380);
        c.lineTo(466, 310);
        c.lineTo(466, 625);
        c.lineTo(318, 625);
        c.closePath();
        c.clip();
        sprite(319, 465, 310);
        // Roof join, rubber bellows and the rear marker on the final coach.
        stroke(
          [
            [319, 406],
            [322, 402],
            [331, 397],
          ],
          '#172238',
          5,
        );
        stroke(
          [
            [323, 404],
            [330, 399],
          ],
          '#dabb8e',
          1.8,
        );
        stroke(
          [
            [324, 406],
            [324, 551],
          ],
          '#121023',
          5,
          0.85,
        );
        if (i === 3) {
          stroke(
            [
              [322, 409],
              [322, 543],
            ],
            '#131222',
            9,
          );
          stroke(
            [
              [323, 414],
              [323, 532],
            ],
            '#c59251',
            2.2,
          );
          particle(328, 515, 7.5, '#160f1d', 1);
          particle(328, 515, 5.6, '#b8472f', 1);
          particle(328, 515, 3.5, '#ffb06e', 1);
          glint(328, 515, 23, '#ff4e24', 0.83);
        }
        c.restore();
        if (b > 23 && a < 132) {
          glint((a + b) * 0.5, railY((a + b) * 0.5) + 2, b * 0.082, '#ff9429', 0.16);
        }
      }
      if (couplings[0] > 134) return;
      const { y, sy, sideX, sideSlope, faceX, faceSlope } = enginePose(axle, couplings[0]);
      // Wheel on the near rail at (879,715), rear truck at (462,602).
      // The nose reaches the other rail at (1228,712). The two planes
      // meet at the front wheel, so neither the cab nor the tail can drift.
      c.save();
      c.translate(axle, y);
      c.save();
      c.transform(sideX, sideSlope, 0, sy, 0, 0);
      c.translate(-879, -715);
      sprite(458, 880);
      c.restore();
      c.transform(faceX, faceSlope, 0, sy, 0, 0);
      c.translate(-879, -715);
      sprite(878, 1280);
      c.restore();
      const lampX = axle + (1086 - 879) * faceX;
      const lampY = y + (265 - 715) * sy + (1086 - 879) * faceSlope;
      glint(lampX, lampY, 168 * sy, '#ffc056', 0.56);
      glint(lampX, lampY, 56 * sy, '#fff7cc', 0.67);
      group(lampX + axle * 0.21, railY(lampX + axle * 0.21) - axle * 0.05, 0.31, () => {
        c.scale(1, 0.22);
        glint(0, 0, axle * 0.51, '#ffb242', 0.4);
      });
    });
  }
  // This is a hand-held strip, gripped at both ends. Keep the holes in the
  // paper. The ratchet, indicator and rack respond in discrete reader steps.
  // The continuous strip is painted once in spool coordinates. It has no
  // vertices in the jacket mesh: the reader and the opposing fingers mask its ends.
  let tapeLayer;
  function paintPaper(ctx) {
    // Taper the stock with perspective. The edge disappears beneath the thumb.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(134, 168.42);
    ctx.quadraticCurveTo(220.052, 148.697, 299.58, 110.18);
    ctx.bezierCurveTo(301.64, 112.55, 304.86, 111.34, 307.76, 106.87);
    ctx.quadraticCurveTo(307.18, 112.32, 309.69, 116.92);
    ctx.quadraticCurveTo(232.1, 157.23, 142, 181.58);
    ctx.closePath();
    const paper = ctx.createLinearGradient(138, 175, 308, 111);
    for (const [pos, color] of [
      [0, '#ae7544'],
      [0.032, '#f1c998'],
      [0.22, '#ffe4b7'],
      [0.5, '#ffe8c5'],
      [0.74, '#f7d6a9'],
      [0.91, '#edc48a'],
      [0.974, '#d29b5b'],
      [1, '#82532f'],
    ])
      paper.addColorStop(pos, color);
    ctx.fillStyle = paper;
    ctx.strokeStyle = '#321c16';
    ctx.lineWidth = 0.74;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fill();
    ctx.clip();
    const edge = (u, side) => {
      const v = 1 - u;
      if (side < 0)
        return [
          134 * v * v + 2 * 224.4 * u * v + 307.6 * u * u,
          168.42 * v * v + 2 * 147.7 * u * v + 106.24 * u * u,
        ];
      return [
        142 * v * v + 2 * 232.1 * u * v + 309.69 * u * u,
        181.58 * v * v + 2 * 157.23 * u * v + 116.92 * u * u,
      ];
    };
    const point = (u, f) => {
      // Same curve on both edges. The last few mm sit in the closed hand.
      const a = edge(u, -1),
        b = edge(u, 1);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    // Irregular short fibres and a polished cut edge.
    ctx.globalAlpha = 0.115;
    for (let i = 0; i < 1800; i++) {
      const [x, y] = point(hash(31 + i * 7), hash(279 + i * 11));
      ctx.fillStyle = i % 3 ? '#80421f' : '#fff9dc';
      ctx.fillRect(x, y, 0.125 + 0.29 * hash(i + 20), 0.13);
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) ctx.lineTo(...point(i / 48, 0.035));
    ctx.lineWidth = 0.23;
    ctx.strokeStyle = '#fff1cd';
    ctx.stroke();
    // Register holes with the paper, not the actor UVs. A tiny bright lip
    // above the dark cores gives the perforations thickness at close range.
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i < 70; i++) {
        const u = (i + 0.58) / 70;
        const advance = u * (1.12 - 0.12 * u);
        const bits = [19, 1, 12, 1, 14, 0, 20, 21, 18, 9, 14, 7, 0, 20, 5, 19, 20, 0][i % 18];
        for (let row = 0; row < 6; row++) {
          const sprocket = row === 2;
          if (!sprocket && !(bits & (1 << (row > 2 ? row - 1 : row)))) continue;
          const [x, y] = point(advance, [0.142, 0.295, 0.432, 0.558, 0.709, 0.858][row]);
          const r = (sprocket ? 0.33 : 0.602) * (1 - 0.24 * u);
          const h = y + (pass ? 0 : -0.21);
          ctx.moveTo(x + r * 0.92 * cos(0.47), h + r * 0.92 * sin(0.47));
          ctx.ellipse(x, h, r * 0.92, r * 1.07, 0.47, 0, 2 * PI);
        }
      }
      ctx.fillStyle = pass ? '#261914' : '#fff7df';
      ctx.fill();
    }
    ctx.restore();
  }
  function punchedStrip() {
    if (typeof document === 'undefined') {
      paintPaper(c);
      return;
    }
    if (!tapeLayer) {
      const surface = document.createElement('canvas');
      surface.width = 900;
      surface.height = 400;
      const brush = surface.getContext('2d');
      if (!brush) {
        paintPaper(c);
        return;
      }
      brush.setTransform(5, 0, 0, 5, -132 * 5, -104 * 5);
      paintPaper(brush);
      tapeLayer = surface;
    }
    c.drawImage(tapeLayer, 132, 104, 180, 80);
  }
  function readHead(action) {
    const step = action.feed * 5,
      travel = step - Math.floor(step);
    const press = pulse(travel / 0.61) * (1 - pulse((travel - 0.61) / 0.39));
    const lamp = pulse((travel - 0.29) / 0.32) * (1 - pulse((travel - 0.72) / 0.28));
    group(138, 175, -0.32, () => {
      // Bronze throat fixed at the reel, clear of the actor's thumb.
      const metal = (x, y, w, h, colors) => {
        const g = c.createLinearGradient(x, y, x + w, y);
        colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
        c.fillStyle = g;
        c.fillRect(x, y, w, h);
      };
      const brass = ['#3d190d', '#915524', '#fbc160', '#ffefb5', '#b97530', '#50230e'];
      c.transform(1, 0, 0.39, 0.89, 0, 0);
      c.fillStyle = '#23160e';
      c.fillRect(-3.9, -10.75, 8.6, 21.5);
      metal(-3.5, -10.4, 7.4, 20.8, brass);
      c.fillStyle = '#25140f';
      c.fillRect(-2.95, -8.9, 5.5, 17.8);
      metal(-2.6, -8.35, 4.8, 16.7, ['#301917', '#846143', '#e7bf83', '#93522a', '#3b1609']);
      for (let j = 0; j < 7; j++) {
        c.fillStyle = '#3a1c0d';
        c.fillRect(-2.6, -7.33 + 2.15 * j, 4.9, 0.31);
      }
      // A spring-loaded pawl advances, holds and returns. No light is
      // painted on the tie, the moving fist or the paper itself.
      group(-0.75 + press * 1.35, 0, 0, () => {
        c.fillStyle = '#25150b';
        c.fillRect(-1, -8.66, 2.1, 17.32);
        metal(-0.7, -8.3, 1.52, 16.6, brass);
      });
      for (const y of [-10, 10]) {
        c.fillStyle = '#271710';
        c.fillRect(-4.2, y - 1.73, 8.9, 3.46);
        metal(-3.9, y - 1.4, 8.1, 2.8, brass);
        particle(0, y, 1.36, '#24150d', 1);
        particle(0, y, 0.87, y < 0 ? '#72eabc' : '#d4aa66', 0.91);
        if (y < 0) glint(0, y, 5.8, '#5cffb9', 0.66 * lamp);
      }
    });
  }
  function relayBank(action) {
    const step = action.feed * 5;
    // A travelling highlight on the existing trace, plus sequential tube filaments.
    if (step <= 0 || step >= 15) return;
    const progress = step / 15;
    const envelope = pulse(progress * 34) * (1 - pulse((progress - 0.962) * 27));
    const px = 43 + 34 * ((step % 5) / 5);
    const py = 53.6 + (px - 43) * 0.14;
    glint(px, py, 5, '#63ffbb', envelope * 0.61 * sin((PI * (step % 5)) / 5));
    for (let j = 0; j < 5; j++) {
      const d = (step - j + 5) % 5;
      const glow = pulse(d / 0.28) * (1 - pulse((d - 0.29) / 1.32));
      const x = 279.2 + 7.23 * j;
      glint(x, 38.6 - j * 0.97, 7.4, '#ffad30', glow * envelope * 0.86);
    }
  }
  function acting(key, q, s) {
    const hold = (start, peak, rest, stop) =>
      pulse((q - start) / (peak - start)) * (1 - pulse((q - rest) / (stop - rest)));
    const later = (start, peak, rest, stop) =>
      pulse((s - start) / (peak - start)) * (1 - pulse((s - rest) / (stop - rest)));
    const a = {
      gazeX: 0,
      gazeY: 0,
      lids: 0,
      nod: 0,
      lean: 0,
      lift: 0,
      turn: 0,
      wrist: 0,
      drive: 0,
      feed: 0,
      blink: 4.3,
      reach: 0,
    };
    switch (key) {
      case 'impact': {
        const spot = hold(0.61, 0.74, 2.45, 2.92),
          brace = hold(1.02, 1.36, 1.76, 2.09);
        const toss = hold(1.8, 2.04, 2.25, 2.92),
          glance = later(0.03, 0.22, 1.02, 1.58);
        a.gazeX = 0.95 * spot - 0.8 * glance;
        a.gazeY = 0.48 * brace - 0.86 * toss;
        a.lids = 0.38 * brace + 0.22 * glance;
        a.nod = 2.4 * brace - 6.7 * toss;
        a.drive = 2.4 * brace - 1.65 * toss;
        a.blink = 3.18;
        break;
      }
      case 'cosmos': {
        const cradle = hold(0.48, 0.95, 1.13, 1.46),
          send = hold(1.12, 1.4, 1.74, 2.28);
        const pull = later(-0.35, -0.05, 0.62, 1.4),
          catchIt = later(1.48, 1.74, 1.91, 2.17);
        a.gazeX = 0.82 * (send + pull);
        a.gazeY = 0.6 * (cradle + catchIt) - 0.54 * send;
        a.nod = 5 * cradle + 4.7 * catchIt - 3 * send;
        a.turn = 5 * cradle - 2 * send + 6 * catchIt - 4 * pull;
        a.wrist = 11 * cradle - 7 * send + 9 * catchIt;
        a.blink = 3.77;
        break;
      }
      case 'scholar': {
        const read = hold(0.64, 0.8, 2.18, 2.48),
          focus = later(-0.54, -0.3, 1.2, 1.89);
        const yes = hold(2, 2.21, 2.23, 2.67) + 0.51 * hold(2.6, 2.78, 2.83, 3.22);
        a.gazeX = 0.96 * read + 0.81 * focus;
        a.gazeY = 0.62 * read - 0.55 * focus;
        a.lids = 0.26 * read + 0.32 * yes;
        a.nod = 2.25 * yes - 1.9 * focus;
        a.drive = read;
        a.blink = 2.62;
        break;
      }
      case 'relativity': {
        const inspect = hold(0.45, 1.13, 2.46, 3.26),
          click = hold(1.39, 1.51, 1.54, 1.79),
          train = later(-1.39, -0.98, 1.32, 1.96);
        a.gazeX = -0.84 * hold(0.32, 0.46, 2.25, 2.49) + train;
        a.gazeY = 0.67 * inspect + 0.32 * train;
        a.nod = -7 * inspect - 2 * click + 5 * train;
        a.lean = -0.75 * inspect;
        a.turn = -4.5 * inspect + 5 * click;
        a.wrist = 0.56 * inspect - 0.32 * click - 0.22 * train;
        a.lids = 0.26 * inspect;
        a.blink = 2.6;
        break;
      }
      case 'gaPortrait': {
        // Three fixations follow the vertices, with a short acknowledgement.
        const trace = later(-0.82, -0.7, 0.94, 1.36),
          corner = later(-0.27, -0.12, 0.34, 0.49);
        const agree = later(0.74, 1.07, 1.14, 1.51);
        a.gazeX = 0.72 * hold(0.41, 0.56, 1.86, 2.47) - trace;
        a.gazeY = 0.52 * trace - 0.9 * corner;
        a.nod = -3.5 * trace + 2.8 * corner - 3.1 * agree;
        a.lids = 0.34 * agree;
        a.blink = 3.49;
        break;
      }
      case 'mePortrait': {
        const toss = hold(0.84, 1.12, 1.24, 1.72),
          catchIt = hold(1.81, 2.07, 2.16, 2.58);
        const launch = unit((q - 1.1) / 0.91);
        a.drive = 4 * launch * (1 - launch);
        a.reach = hold(1.02, 1.15, 1.91, 2.03);
        a.nod = -4.2 * a.drive + 4 * catchIt;
        a.turn = 3.5 * toss - 3.1 * catchIt;
        a.wrist = 0.2 * toss - 0.14 * catchIt;
        break;
      }
      case 'daHero': {
        const check = hold(0.69, 1.17, 1.76, 2.23),
          track = hold(1.8, 2.15, 3.91, 4.38);
        const bird = later(-0.26, 0.1, 2.25, 2.5);
        a.gazeX =
          -0.92 * check +
          track * (2 * pulse((q - 2.15) / 1.6) - 1) +
          bird * (2 * pulse((s - 0.31) / 1.43) - 1);
        a.gazeY = 0.72 * check - 0.68 * (track + bird);
        a.nod = -4 * check + 4.3 * track - 2 * bird;
        a.turn = -2.15 * check;
        a.lids = 0.27 * check;
        a.blink = 4.57;
        break;
      }
      case 'teCover': {
        const lock = hold(0.44, 0.83, 1.15, 1.46),
          fire = hold(1.22, 1.44, 1.66, 2.08);
        const arc = later(-0.17, 0.14, 1.21, 1.88);
        a.drive = lock - 0.85 * fire + 0.78 * arc;
        a.gazeX = -0.91 * hold(0.38, 0.5, 1.97, 2.4) + 0.9 * arc;
        a.gazeY = 0.66 * lock - 0.67 * fire - 0.48 * arc;
        a.lids = 0.4 * lock + 0.32 * fire;
        a.nod = 3.4 * lock - 2.8 * fire + 2.5 * arc;
        a.wrist = 0.29 * lock - 0.24 * fire;
        a.blink = 2.13;
        break;
      }
      case 'vnPortrait': {
        const aim = hold(0.45, 0.88, 1.29, 1.49),
          flick = hold(1.27, 1.43, 1.51, 1.98),
          deal = later(0.11, 0.54, 0.88, 1.24);
        a.reach = aim - 0.41 * flick + 0.88 * deal;
        a.wrist = -0.26 * aim + 0.15 * flick + 0.42 * deal;
        a.gazeX = -0.75 * aim + 0.95 * hold(1.29, 1.48, 2.41, 2.92) - 0.83 * deal;
        a.nod = -2.2 * aim + 3.2 * flick - 4.6 * deal;
        a.lids = 0.21 * flick;
        a.blink = 3.29;
        break;
      }
      case 'atSplash': {
        // A steady pull, a jam, two short tugs, then a longer read.
        const jam = hold(1.18, 1.37, 1.83, 2.16),
          tug = hold(1.95, 2.13, 2.16, 2.4) + 0.77 * hold(2.39, 2.54, 2.61, 3.02);
        const run = later(0.05, 0.33, 1.54, 2.09);
        const pull = hold(0.49, 1.32, 2.67, 3.48);
        a.drive = -1.36 * pull + 0.46 * jam - 1.63 * tug - 1.97 * run;
        a.feed =
          pulse((q - 0.52) / 0.85) * 0.4 +
          pulse((q - 1.99) / 0.23) * 0.25 +
          pulse((q - 2.41) / 0.33) * 0.35 +
          2 * pulse((s - 0.04) / 1.74);
        a.gazeX = 0.85 * hold(0.69, 0.88, 1.49, 1.73) - 0.46 * hold(1.73, 1.96, 2.85, 3.21) - 0.36 * run;
        a.gazeY = 0.46 * hold(0.69, 0.88, 2.85, 3.21) + 0.37 * run;
        a.nod = 2.8 * jam - 3.2 * tug + 2.8 * run;
        a.lids = 0.22 * jam;
        a.blink = 3.07;
        break;
      }
      case 'atCandy': {
        const wind = hold(0.38, 0.91, 1.18, 1.41),
          jab = hold(1.17, 1.4, 1.5, 1.82),
          recover = hold(1.55, 1.85, 1.89, 2.44);
        const skip = later(-0.18, 0.13, 0.24, 0.54),
          second = later(0.31, 0.52, 0.58, 0.97);
        a.drive = -wind + jab - 0.36 * recover - 0.63 * skip + 0.82 * second;
        a.lids = 0.24 * wind;
        a.gazeX = 0.7 * wind + 0.6 * skip;
        a.gazeY = 0.32 * wind - 0.38 * jab;
        a.nod = 4 * wind - 4.5 * jab - 3 * second;
        a.blink = 4.37;
        break;
      }
    }
    return a;
  }
  function performanceAt(key, t) {
    const { tempo, phase } = poses[key];
    const breath = sin(t * tempo + phase),
      breeze = sin(t * 2.44 + phase) * 0.56 + sin(t * 1.42) * 0.44;
    const q = (t + phase) % (9.4 + phase * 0.51);
    // Secondary business happens well after the main gesture. Vary its onset by role.
    const second = q - 5.45 - phase * 0.29;
    const look = cue(second, 0, 0.94, 1.82, 0.36),
      follow = cue(second, 0.26, 1.04, 2.28, 0.44);
    const quick = key === 'vnPortrait' || key === 'atCandy' || key === 'teCover';
    const prepare = cue(q, 0.48, 0.94, 1.42, 0.43);
    const beat = cue(q, quick ? 1.07 : 0.91, quick ? 1.67 : 1.98, quick ? 2.87 : 3.26, quick ? 0.33 : 0.65);
    const trail = cue(q, 1.3, 2.31, 3.7),
      spark = cue(q, 1.38, 1.63, 2.09, 0.19);
    const recoil = cue(q, 1.42, 1.61, 2.1, 0.16);
    return {
      t,
      breath,
      breeze,
      q,
      beat,
      trail,
      spark,
      prepare,
      accent: spark,
      recoil,
      look,
      follow,
      second,
      action: acting(key, q, second),
      eyes: poses[key].eyes,
    };
  }
  // The cut edges of these source drawings run through a moving garment.
  // Constant framing leaves room for its full sweep, without pinning or
  // stretching the fabric at the bottom of the screen.
  const overscan = { impact: 1.019, relativity: 1.078, gaPortrait: 1.031, daHero: 1.031, vnPortrait: 1.022 };
  function paint(key, data, t) {
    const {
      root: [ax, ay],
    } = data;
    const fx = performanceAt(key, t);
    if (key === 'atSplash') fx.lid = eyelid(fx.q, data.phase, fx.action);
    const rig = portraitRig.stage(key, images[key + 'Actor'], fx);
    const { attach, at } = rig;
    const { dx = 0, dy = 0, tilt = 0, back, behind, over, front } = staging[key]({ ...fx, attach, at });
    c.drawImage(images[key + 'Stage'], 0, 0, WIDTH, HEIGHT);
    back?.();
    const float = key === 'cosmos' || key === 'atCandy';
    group(ax + (float ? dx : 0), ay + (float ? dy : 0), float ? tilt : 0, () => {
      const cover = overscan[key];
      if (cover) {
        c.translate(180 - ax, -ay);
        c.scale(cover, cover);
        c.translate(ax - 180, ay);
      }
      // Give the crown and the cropped elbow room throughout the pull.
      if (key === 'atSplash') c.translate(0, 5.25);
      if (key === 'cosmos') {
        c.translate(0, 6.9);
        c.scale(0.916, 0.916);
      }
      if (key === 'atCandy') {
        c.translate(-4, 7.7);
        c.scale(0.948, 0.948);
      }
      c.translate(-ax, -ay);
      attach(key === 'teCover' ? 1 : 2, behind);
      rig.draw();
      attach(2, () => blinkEyes(data, fx.q, key, fx.action));
      over?.();
    });
    front?.();
  }
  // All offsets within a character's pose are relative to its contact point.
  // Secondary motion lags the gesture; scenery is drawn outside these pivots.
  const staging = {
    skPortrait({ t, beat, trail, spark, follow, attach }) {
      return {
        back() {
          // The river and the geese remain in world space as he lifts the brush.
          for (let i = 0; i < 21; i++) {
            const x = 29 + 14 * sin(i * 14.81) + 2 * sin(t + i);
            const y = 124 + (i * 7.73) % 19;
            stroke([[x, y], [x + 2.4 + 2 * sin(t * 2 + i), y]], '#fff6c9', 0.36, 0.42 + 0.34 * sin(i + t * 3));
          }
          for (let i = 0; i < 6; i++) {
            const x = ((t * 11 + 35) % 434) - 8.7 * i;
            const y = 32 - 8 * sin(t * 0.24) + i * 2.4 * (i % 2 ? -1 : 1);
            const lift = 1.45 * sin(t * 4.7 - i * 1.4) - 0.4;
            stroke([[x - 3, y + lift], [x - 1, y - 0.64], [x, y], [x + 1, y - 0.66], [x + 2.6, y + lift]], '#493a36', 0.38, 0.75);
          }
          shine(335, 44, 6, '#ffe8ac', 0.52 * follow);
        },
        over() {
          attach(5, () => {
            glint(13.4, 151.5, 6, '#ffbd54', beat * 0.57);
            shine(25.1, 140.1, 3.7, '#fff1af', spark);
          });
          attach(8, () => {
            const route = [[219, 153], [235, 151], [244, 153], [254, 148], [267, 147], [264, 143], [283, 138], [300, 125], [304, 118], [319, 110]];
            const p = Math.min(8.999, 9 * trail);
            const j = Math.floor(p);
            const tip = route[j].map((v, i) => v + (route[j + 1][i] - v) * (p - j));
            stroke([...route.slice(0, j + 1), tip], '#fffdb3', 0.72, 0.95 * trail);
            glint(...tip, 5.1, '#ffbc35', trail);
          });
        },
      };
    },
    impact({ t, breath, breeze, beat, trail, spark, q, attach, at, look, follow, second, action }) {
      return {
        back() {
          // Trailing curls disappear behind the sculpted curls at the temple.
          for (let j = 0; j < 8; j++) {
            let x = [13, 42, 105, 201, 246, 281, 329, 347][j],
              y = [14, 9, 2, 1, 6, 4, 14, 24][j];
            piece('apple', x, y, 11 + (j % 3) * 2, 12 + (j % 3) * 2, 0.15 * sin(t * 1.47 + j), 0.5, 0.1);
          }
          glint(293, 26, 48, '#ffbd59', 0.16 + 0.05 * breath);
        },
        behind() {
          stream(
            'silver',
            154,
            24,
            137,
            69,
            -0.23 + 0.044 * breeze - 0.071 * trail,
            0.95,
            0.41,
            t + 0,
            0.48 * (beat - trail) + 0.37 * (look - follow),
            0.069,
          );
        },
        front() {
          // The apple almost falls. Tension builds in the folded arms, then
          // gravity reverses briefly, taking a scattering of leaves with it.
          const age = q;
          const drop = unit((age - 0.43) / 0.96),
            release = unit((age - 1.89) / 0.54);
          const caught = cue(age, 1.25, 1.98, 2.37, 0.18);

          const x = 324 - 39 * caught + 43 * release,
            y = -38 + 107 * drop * drop - 14 * cue(age, 1.32, 1.61, 1.96, 0.32) - 113 * release * release;
          const f = drop * 0.47 + release * 1.9;
          if (release > 0 && release < 1) {
            for (let j = 0; j < 8; j++) {
              const u = release * (1 - 0.093 * j);
              stroke(
                [
                  [x + j * 2 - 11, y + 90 * (release * release - u * u)],
                  [x + j * 2 - 14, y + 18 + 90 * (release * release - u * u)],
                ],
                '#fff4a1',
                0.7,
                Math.sin(PI * release) * 0.75,
              );
            }
          }

          if (caught) {
            glint(x, y + 9, 31, '#fff292', caught * 0.7);
            for (let j = 0; j < 3; j++)
              orbit(x, y + 6 * j - 4, 21 + j * 3, 4 + j * 0.65, -0.21, age * 6 + j * 2, '#fff4c0', caught);
          }
          piece('apple', x, y, 37, 40, -0.43 + f * 1.8);
          shine(x - 7, y - 7, 8, '#fff1af', spark);
          const gust = unit((second + 0.23) / 2.27);
          if (gust > 0 && gust < 1)
            for (let j = 0; j < 5; j++) {
              const step = unit(gust * 1.6 - j * 0.15);
              piece(
                'leaf',
                342 - 309 * step,
                174 - 129 * sin(step * PI * 0.87) - j * 7,
                14,
                11,
                step * 7 + j,
                0.5,
                0.5,
                sin(step * PI),
              );
            }
          piece('leaf', 21 + 14 * sin(t), ((t * 16) % 256) - 22, 17, 14, t * 0.6);
        },
      };
    },
    cosmos({ t, breath, breeze, beat, trail, spark, attach, at, look, follow, second, action }) {
      const rise = -1.42 * breath - 2.84 * beat;
      return {
        dy: rise,
        dx: 0.9 * breeze,
        tilt: 0.01 * breath - 0.019 * beat,
        back() {
          group(95, 192, 0, () => {
            c.fillStyle = '#17283570';
            c.beginPath();
            c.ellipse(0, 0, 27 + rise * 0.8, 2.9, 0, 0, PI * 2);
            c.fill();
          });
          piece('moon', 275, 51 + 1.8 * sin(0.75 * t), 95, 95, 0.08 * sin(0.43 * t) + 0.045 * trail);
          orbit(268, 54, 80, 17, -0.37, t * 0.94, '#eafaff');
        },
        over() {
          const [palmX, palm] = at(5, 161, 45),
            loop = pulse((second + 0.09) / 1.91) * PI * 2;
          const x = palmX + 52 * (1 - cos(loop)),
            y = palm - 16 + 1.35 * breeze - 4 * beat - 13 * sin(loop) + 6 * (1 - cos(loop));
          glint(palmX, palm - 4, 12, '#d6efff', 0.45 + 0.3 * beat);
          piece('apple', x, y, 16, 17, 0.26 * sin(t) + 0.47 * beat);
          orbit(x, y + 2, 13, 4, -0.32, t * 2.6, '#deffff');
        },
      };
    },
    scholar({ t, q, breath, beat, trail, spark, attach, at, look, follow, second, action }) {
      return {
        back() {
          const cy = 41 + sin(0.59 * t) * 1.7 + 5 * follow;
          glint(300, cy, 68, '#4d85ed', 0.44 + 0.2 * trail);
          for (let i = 0; i < 63; i++)
            particle(
              87 + hash(i + 54) * 280,
              hash(i + 20) * 98,
              0.22 + hash(i) * 0.36,
              '#c5ecff',
              0.4 + 0.32 * sin(t * 1.8 + i),
            );
          piece('hole', 292, cy, 142 + 24 * look, 77 + 11 * look, 0.127 + 0.043 * breath - 0.08 * beat);
          orbit(294, cy, 53, 11, -0.34, 2 * t + 0.68 * beat, '#88dcff');
          if (look + follow > 0) {
            for (let i = 0; i < 23; i++) {
              const v = unit((second + 0.19 - hash(i + 2) * 0.81) / 1.36);
              const a = i * 2.4 + v * v * 4.1,
                d = 115 - 102 * v;
              const X = 292 + cos(a) * d,
                Y = cy + sin(a) * d * 0.55;
              stroke(
                [
                  [X, Y],
                  [X + sin(a) * v * 9, Y - cos(a) * v * 4],
                ],
                '#c2ebff',
                0.61,
                sin(PI * v) * 0.9,
              );
            }
            shine(332, cy - 13, 16, '#9bc9ff', follow * 0.81);
          }
        },
        over() {
          terminal(q, second);
          attach(2, () => {
            shine(166, 54, 12, '#84cfff', spark * 0.84, -0.48);
            for (const [x, y] of [
              [150, 54],
              [181, 41],
            ])
              group(x, y, -0.4, () => {
                c.beginPath();
                c.ellipse(0, 0, 10, 6.8, 0, 0, 2 * PI);
                c.clip();
                glint(3, 1, 12, '#65ccff', action.drive * 0.35);
                for (let i = 0; i < 8; i++) {
                  const h = 1.6 + 1.42 * sin(q * 12 + i * 1.1);
                  stroke(
                    [
                      [i * 1.24 - 5, 3],
                      [i * 1.24 - 5, 3 - h],
                    ],
                    '#7eeeff',
                    0.48,
                    action.drive * 0.76,
                  );
                }
              });
          });
        },
      };
    },
    relativity({ t, breath, breeze, beat, trail, spark, q, attach, at, look, follow, second, action }) {
      return {
        back() {
          stroke(
            [
              [58, 0],
              [58, 20],
            ],
            '#493424',
            1.7,
          );
          piece('clock', 58, 43, 60, 65, -0.035 + 0.02 * breeze);
          group(58, 43.8, 0, () => {
            for (const [k, l] of [
              [t * 0.43 + PI * 2 * pulse((q - 1.15) / 1.65), 17],
              [t * 0.036 + 1.18 + PI * 2 * pulse((q - 1.42) / 2), 11],
            ]) {
              stroke(
                [
                  [0, 0],
                  [sin(k) * l, -cos(k) * l],
                ],
                '#281a11',
                1.25,
              );
            }
            particle(0, 0, 1.35, '#663b10', 1);
          });
          express(q);
          for (let j = 0; j < 5; j++)
            piece(
              'leaf',
              9 + hash(j + 3) * 99 + 13 * sin(t + j),
              ((t * (11 + j) + 70 * j) % 234) - 15,
              9,
              8,
              t + j,
            );
        },
        over() {
          attach(1, () =>
            stream(
              'redTie',
              190,
              117,
              109,
              37,
              -0.06 + 0.12 * breeze - 0.19 * trail + 0.21 * follow,
              0.085,
              0.31,
              t + 0.9,
              0.48 * (beat - trail) + 0.37 * (look - follow),
              0.164,
            ),
          );
          attach(4, () => {
            cuff(60.6, 165.9, -0.52, 13, 4.75, () =>
              group(0, 0, 0.26 + 0.04 * breath - 0.155 * beat + 0.17 * look + action.wrist, () => {
                piece('watch', 0, 0, 61, 71, 0, 0.378, 0.84);
                const hand =
                  -0.72 +
                  q * 0.26 -
                  PI * 4 * pulse((q - 1.49) / 1.04) +
                  0.26 * (9.4 + 0.7 * 0.51) * -pulse((q - 7.8) / 1.7);
                stroke(
                  [
                    [14.3, -31.5],
                    [14.3 + sin(hand) * 9.35, -31.5 - cos(hand) * 9.35],
                  ],
                  '#802719',
                  0.45,
                );
                particle(14.3, -31.5, 0.68, '#fce46a', 1);
                shine(16, -31, 16, '#ffd470', 0.3 + 0.5 * trail);
              }),
            );
          });
        },
        front() {
          orbit(120, 121, 113, 19, 0.21, 1.6 * t, '#ffcf7c');
        },
      };
    },
    gaPortrait({ t, breath, beat, trail, spark, attach, at, look, follow, second, action }) {
      return {
        back() {
          piece('dial', 181, 116, 300, 151, 0.027 * sin(t * 0.78) + 0.09 * trail - 0.2 * follow, 0.5, 0.95);
          const pts = [
            [28, 108],
            [70, 54],
            [106, 103],
            [28, 108],
          ];
          for (let i = 0; i < 3; i++) {
            const [x, y] = pts[i],
              [u, v] = pts[i + 1],
              prog = pulse(3 * unit((second + 0.67) / 1.54) - i);
            const end = [x + prog * (u - x), y + prog * (v - y)];
            stroke(
              [[x, y], end],
              '#ffe099',
              0.65,
              (0.9 - 0.38 * follow) * (1 - pulse((second - 1.9) / 0.73)),
            );
            glint(...end, 4, '#ffbd61', prog * 0.85 * (1 - pulse((second - 1.9) / 0.73)));
          }

          if (look + follow > 0) {
            // Compass arc and construction lines meet at the apex.
            group(70, 54, 0, () => {
              c.globalAlpha *= follow;
              c.beginPath();
              c.arc(0, 0, 62, 0.87, 0.87 + PI * 2 * pulse((second - 0.08) / 1.04));
              c.strokeStyle = '#ffe1a1';
              c.lineWidth = 0.44;
              c.stroke();
              stroke(
                [
                  [0, 0],
                  [0, 54],
                ],
                '#ffdc78',
                0.56,
              );
              shine(0, 0, 11, '#fff1c0', look * follow);
            });
          }
          compass(second);
          orbit(181, 109, 115, 99, 0, -t * 0.91, '#ffd478');
          group(290, 130, -0.17, () => {
            c.font = 'italic 9px Georgia';
            c.fillStyle = '#ffdd99';
            c.globalAlpha = 0.45 + 0.2 * breath;
            c.fillText('n(n + 1)', -15, -5);
            stroke(
              [
                [-16, 0],
                [16, 0],
              ],
              '#ffdc9a',
              0.64,
            );
            c.fillText('2', -2, 10);
          });
        },
        over() {
          attach(1, () => shine(222, 148, 12, '#ffe2a4', spark));
        },
      };
    },
    mePortrait({ t, breath, breeze, beat, trail, spark, q, attach, at, look, follow, second, action }) {
      return {
        back() {
          peaVine(t, breeze, trail);

          glint(283, 37, 46, '#f4cf6c', 0.18 + 0.08 * breath);
        },
        over() {
          attach(4, () => {
            cuff(255.2, 83.1, -0.39, 12, 3.4, () =>
              group(0, 0, -0.22 + 0.067 * breath - 0.18 * beat + 0.19 * follow + action.wrist, () => {
                finger('pea', 0.32 * action.reach, action.drive);
                const [seedX, seedY] = handPoint('pea', 545 - 38 * action.drive, 83 - 156 * action.drive);
                glint(seedX, seedY, 9, '#aff64b', 0.17 + 0.48 * action.drive);
                if (q >= 2.02 && q < 3.95)
                  group(seedX, seedY, 0, () => {
                    const grow = pulse((q - 2.02) / 0.75);
                    const trail = cue(q, 2.02, 3.24, 3.95, 0.2);
                    c.globalAlpha *= trail;
                    c.lineCap = 'round';
                    for (let i = 0; i < 2; i++) {
                      const sign = i ? 1 : -1,
                        k = i ? 1 : 0.66;
                      const path = [[0, 0]];
                      for (let n = 1; n <= 20; n++) {
                        const v = (grow * n) / 20;
                        const x = k * sign * (22 * v - 5 * sin(v * 4)),
                          y = -k * (19 * v + 3 * sin(v * 4));
                        path.push([x, y]);
                        if (n % 6 === 0)
                          group(x, y, -0.8 * sign + sin(n) * 0.8, () => {
                            c.fillStyle = n === 12 ? '#ccff82' : '#daffae';
                            c.beginPath();
                            c.ellipse(0, -3 * v, 1.5 * v, 4 * v, 0, 0, 2 * PI);
                            c.fill();
                          });
                      }
                      stroke(path, '#dcffb0', 0.47);
                    }
                  });
              }),
            );
          });
          attach(2, () => shine(178, 29, 11, '#c8ff95', spark, -0.39));
        },
        front() {
          piece('pod', 361, 121, 83, 52, -0.44 + 0.1 * breeze - 0.11 * trail + 0.22 * follow, 0.89, 0.12);
          for (let j = 0; j < 8; j++)
            glint(
              10 + hash(j + 53) * 336 + 5 * cos(t + j),
              199 - ((j * 103 + t * 8) % 218),
              1.5,
              '#f6ff97',
              0.49 + 0.4 * sin(t * 1.9 + j),
            );
        },
      };
    },
    daHero({ t, breath, breeze, beat, trail, spark, q, attach, at, look, follow, second, action }) {
      return {
        back() {
          soaringEagle(second);
          glint(95, 45, 53, '#ffce68', 0.16 + 0.1 * breath);
          for (let i = 0; i < 19; i++)
            particle(
              hash(i + 5) * 358 + 3 * cos(t + i),
              205 - ((t * 6 + i * 11) % 211),
              0.57,
              '#ffdb86',
              0.54 + 0.38 * cos(t * 1.21 + i),
            );
        },
        over() {
          const fly = unit((q - 1.54) / 3.13);
          if (fly > 0 && fly < 1) {
            const [bx, by] = at(11, 134, 144);
            const lift = pulse(fly / 0.64),
              drift = pulse((fly - 0.24) / 0.75);
            const x = bx - 71 * sin(PI * lift) + 201 * drift;
            const y = by - lift * 106 - 59 * drift + 5 * sin(22 * fly);
            const a = pulse(fly * 8) * (1 - pulse((fly - 0.84) * 6.25));
            glint(x, y, 14, '#ffb344', a * 0.37);
            butterfly(x, y, 0.28 + 0.62 * sin(PI * fly), -0.71 + 1.43 * drift + 0.21 * sin(t * 6), t, a);
          }
          attach(11, () => {
            shine(135, 144, 10, '#ffe382', spark * 0.75);
            for (let i = 0; i < 16 && trail > 0; i++) {
              const v = unit((q - 1.45 - hash(i + 1) * 0.72) / 1.49);
              const x = 135 + sin(i * 2) * v * (22 + v * 19),
                y = 144 - v * (28 + 24 * hash(i));
              glint(x, y, 2.1, '#ffbf41', sin(PI * v) * trail);
              particle(x, y, 0.51, '#fff4ae', sin(PI * v) * trail);
            }
          });
        },
        front() {
          piece('fern', 365, 201, 113, 120, 0.05 * breeze - 0.071 * trail, 0.98, 0.96);
          piece('leaf', 12 + 9 * cos(t), 146 + 8 * sin(t * 1.26), 14, 11, t * 0.32);
        },
      };
    },
    teCover({ t, breath, breeze, beat, trail, spark, attach, at, look, follow, second, action }) {
      const charge = 0.69 + 0.18 * sin(t * 3.5) + beat * 0.12;
      return {
        back() {
          const flicker = charge * (0.65 + 0.35 * hash(Math.floor(t * 12)));
          for (const [x, y, side] of [
            [46, 32, 1],
            [313, 46, -1],
          ]) {
            glint(x, y, 38, '#4392ff', charge);
            glint(x, y, 19, '#e4f5ff', flicker);
            electric(x, y, x + 112 * side, -3, t, side + 16, flicker);
            electric(x, y, x - 63 * side, 69, t, side + 8, charge);
            electric(x, y, x + 63 * side, 4, t, side + 17, charge * 0.84);
            orbit(x, y, 32, 10, 0, t * 3.2, '#78b6ff');
          }
        },
        behind() {
          stream(
            'coat',
            186,
            139,
            169,
            83,
            0.045 * breeze + 0.12 * trail,
            0.03,
            0.12,
            t + 2.4,
            0.48 * (beat - trail) + 0.37 * (look - follow),
            0.129,
          );
          c.save();
          c.translate(167, 136);
          c.scale(-1, 1);
          stream(
            'coat',
            0,
            0,
            163,
            94,
            -0.08 - 0.06 * breeze - 0.11 * trail,
            0.03,
            0.12,
            t + 2.4,
            0.48 * (beat - trail) + 0.37 * (look - follow),
            0.129,
          );
          c.restore();
        },
        over() {
          const angle = 0.23 + 0.049 * breeze + 0.28 * beat - 0.19 * look + action.wrist;
          const curl = 0.29 * action.drive;
          const [x, y] = handPoint('glove', 266, 461, curl);
          const [tipX, tipY] = at(
            4,
            122.7 + x * cos(angle) - y * sin(angle),
            76.8 + x * sin(angle) + y * cos(angle),
          );
          attach(4, () =>
            cuff(122.7, 76.8, 0.32, 8, 1.1, () =>
              group(0, 0, angle, () => {
                finger('glove', curl);
                if (action.drive > 0.04) electric(x, y, 18.9, -30.4, t, 15, action.drive);
              }),
            ),
          );
          electric(46, 32, tipX, tipY, t, 9, charge * (1 - follow * 0.76));
          if (follow > 0.02) {
            electric(tipX, tipY, 149, 3, t, 21, follow * 0.88);
            electric(149, 3, 233, -2, t, 20, follow * 0.9);
            electric(233, -2, 313, 46, t, 22, follow * 0.91);
          }
          if (beat > 0.02) electric(tipX, tipY, 173, 0, t, 38, beat * 0.89);
          glint(tipX, tipY, 17, '#59b4ff', charge * 0.83);
          shine(tipX, tipY, 14, '#c3efff', spark);
        },
      };
    },
    vnPortrait({ t, breath, beat, trail, spark, q, attach, at, look, follow, second, action }) {
      return {
        back() {
          const f = 0.1 * sin(t * 1.1),
            w = 97 + cue(q, 1.39, 1.8, 2.98, 0.23) * 32 + spark * 7 - 8 * look;
          piece(
            'fist',
            282 + 9 * f - 9 * trail - 8 * spark,
            52 + 2.9 * breath + 6 * trail,
            w,
            w * 0.74,
            -0.08 + 0.082 * trail - 0.15 * follow,
          );
          for (let j = 0; j < 5; j++) {
            const u = (j / 5 + t * 0.091) % 1;
            piece(
              'card',
              u * 455 - 45,
              109 - 83 * sin(u * PI) - 18 * cos(t * 0.83 + j),
              21 + j * 3,
              12 + j * 2,
              -u + j * 2.3,
            );
          }
          const pts = [];
          for (let j = 0; j < 25; j++) pts.push([313 + j * 1.15, 102 + 6 * sin(j * 0.55 - t * 5)]);
          stroke(pts, '#4dfbab', 0.69, 0.91);
        },
        over() {
          const hand = snapPose(q, second);
          const grip =
            0.09 + 0.037 * breath - 0.09 * beat + 0.19 * hand.recoil - 0.14 * look + action.wrist * 0.8;
          const [fx, fy] = at(
            4,
            113 + 14 * cos(grip) + 36 * sin(grip),
            68.5 + 14 * sin(grip) - 36 * cos(grip),
          );
          const grab = pulse((second + 0.11) / 0.76),
            throwCard = unit((second - 0.82) / 0.68);
          if (grab > 0 && throwCard < 1) {
            const x = 19 + (fx - 19) * grab + 271 * throwCard;
            const y =
              185 + (fy - 185) * grab - 30 * sin(PI * grab) + 48 * throwCard - 29 * sin(PI * throwCard);
            piece(
              'card',
              x,
              y,
              44,
              26,
              -0.67 * (1 - grab) + 5.4 * throwCard + grip,
              0.12,
              0.55,
              unit(grab * 6),
            );
          }
          attach(4, () => {
            cuff(113, 68.5, 0.18, 9, 2.7, () =>
              group(0, 0, grip, () => {
                snapHand(hand);
                shine(16, -32, 10, '#ffd374', hand.contact);
              }),
            );
          });
          attach(2, () => shine(167, 14, 9, '#fff0be', cue(q, 2.21, 2.37, 2.84, 0.16), -0.38));
        },
        front() {
          const vanish = pulse((second + 0.28) / 0.29),
            reveal = pulse((second - 1.63) / 0.67);
          piece(
            'card',
            35 + 12 * sin(t * 0.7),
            179 + 7 * breath,
            69,
            35,
            -0.27 + 0.1 * breath,
            0.5,
            0.5,
            1 - vanish + reveal,
          );
        },
      };
    },
    atSplash({ breath, action, attach }) {
      return {
        back() {
          relayBank(action);
          glint(244, 17, 37, '#ffab4d', 0.21 + 0.05 * breath);
        },
        over() {
          attach(11, punchedStrip);
          readHead(action);
        },
      };
    },
    atCandy({ t, breath, breeze, beat, trail, spark, q, attach, at, look, follow, second, action }) {
      return {
        dx: 0.58 * breath + 12.7 * action.drive - 1.7 * beat,
        dy: -0.61 * breath - 4.1 * action.drive,
        tilt: 0.009 * breeze - 0.046 * action.drive,
        back() {
          for (let j = 0; j < 10; j++) {
            const f = (hash(j + 20) + t * 0.71) % 1;
            const x = 222 - f * 293,
              y = 92 + f * (158 * hash(j) - 68);
            stroke(
              [
                [x, y],
                [x - 26 * f, y + 7 * f],
              ],
              j % 2 ? '#69f6ff' : '#ff77df',
              0.39 + (j % 3) * 0.26,
              0.73 * sin(f * PI),
            );
          }
          piece('tape', 62, 148 + 6 * breath, 184, 95, 0.39 + 0.085 * breeze);
        },
        behind() {
          stream(
            'pink',
            184,
            52,
            163,
            86,
            0.05 + 0.098 * breeze + 0.16 * trail,
            0.935,
            0.47,
            t + 0.76,
            0.48 * (beat - trail) + 0.37 * (look - follow),
            0.086,
          );
          stream(
            'cyan',
            238,
            38,
            103,
            65,
            -0.23 - 0.117 * breath - 0.19 * trail,
            0.054,
            0.43,
            t + 1.7,
            0.48 * (beat - trail) + 0.37 * (look - follow),
            0.142,
          );
        },
        over() {
          attach(2, () => glint(182, 22, 13, '#fd44dc', 0.26 + 0.16 * breath));
          attach(2, () => glint(237, 17, 14, '#46d4ff', 0.26 - 0.16 * breath));

          attach(5, () => {
            const step = q < 4 ? q - 1.33 : second - 0.44;
            if (step > 0 && step < 0.39) {
              const k = step / 0.39,
                fade = 1 - pulse(k);
              group(311, 59, -0.68, () => {
                for (let i = 0; i < 2; i++) {
                  c.beginPath();
                  c.ellipse(0, 0, 9 + 17 * k + i * 3, 20 + 29 * k + i * 8, 0, 0, 2 * PI);
                  c.strokeStyle = i ? '#ffcefb' : '#abffff';
                  c.lineWidth = 1.3 * (1 - k);
                  c.globalAlpha = fade;
                  c.stroke();
                }
              });
            }
            shine(310, 54, 17, '#ffe4ff', Math.max(spark, cue(second, 0.43, 0.59, 0.86, 0.12)));
            const u = q < 4 ? unit((q - 1.32) / 0.65) : unit((second - 0.43) / 0.53);
            for (let i = 0; i < 13 && u > 0 && u < 1; i++) {
              const d = 26 + u * (21 + 13 * hash(i + 1)),
                a = i * 2.4;
              shine(
                312 + d * cos(a),
                55 + d * sin(a),
                4 + 3 * hash(i),
                i % 2 ? '#fd75f9' : '#72f8ff',
                sin(PI * u),
                u * 3,
              );
            }
          });
          attach(2, () => shine(246, 57, 9, '#fe87da', cue(second, 0.39, 0.61, 0.96, 0.11)));
        },
        front() {
          piece('tape', 301, 206 + 5 * sin(t * 1.9), 172, 70, -0.35 + 0.14 * trail);
          for (let j = 0; j < 6; j++)
            shine(
              24 + hash(j + 1) * 296,
              21 + hash(j + 8) * 170,
              4 + (j % 4),
              j % 2 ? '#79eeff' : '#ff9ae3',
              Math.max(0, cos(2.6 * t + j)) ** 9,
            );
        },
      };
    },
  };
  return { draw, button, performanceAt };
})();
