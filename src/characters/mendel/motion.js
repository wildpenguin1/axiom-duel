'use strict';
// Anchor consecutive keyframes at the weight-bearing foot, including the
// horizontal hurt pose which spans more than one regular atlas cell.
const pivots = {
  Walk: [
    [267, 499],
    [751, 499],
    [1276, 499],
    [263, 1012],
    [739, 1012],
    [1276, 1012],
  ],
  Fight: [
    [235, 501, 0, 0, 480, 511],
    [704, 501, 490, 0, 530, 510],
    [1247, 501],
    [249, 1008, 0, 512, 480, 512],
    [715, 1008, 485, 513, 530, 510],
    [1257, 1009],
  ],
  Hurt: [
    [260, 507],
    [752, 507],
    [1274, 409],
    [249, 912, 0, 517, 484, 440],
    [773, 1003, 484, 815, 585, 207],
    [1274, 1000, 1070, 514, 465, 509],
  ],
  Cast: [
    [231, 503],
    [739, 503],
    [1253, 503],
    [230, 1015],
    [737, 1015],
    [1257, 1015],
  ],
};
function draw(f) {
  const a = f.a,
    u = a ? a.t / a.len : 0,
    phase = f.walk % 1;
  ring(f.x, f.y, 59, 11, f.id ? red : blue, 2, '#090f236b');
  function show(name, i, y = 0) {
    const [ox, oy, x = (i % 3) * 512, top = i < 3 ? 0 : 512, w = 512, h = 512] = pivots[name][i];
    const img = images['me' + name];
    c.save();
    c.translate(f.x, f.y - f.z - y);
    c.scale(f.d * 0.435, 0.435);
    if (f.escapeSafe || f.wake || f.rising) c.globalAlpha *= 0.56;
    c.drawImage(img, x, top, w, h, x - ox, top - oy, w, h);
    c.restore();
  }
  if (f.down) return show('Hurt', 4);
  if (f.rising) return f.rising > 0.13 ? show('Hurt', 5) : show('Walk', 1);
  if (f.stun || f.held || f.z > 0)
    return show('Hurt', f.z > 22 ? (f.vz >= 0 ? 2 : 3) : f.held || f.combo % 2 ? 1 : 0);
  if (f.victory != null) return show('Walk', f.victory < 0.25 ? 1 : 2);
  if (a?.k === 'cross') {
    const t = a.t;
    return show(
      'Cast',
      t < 0.15
        ? 0
        : t < 0.36
          ? 1
          : t < 0.6
            ? 2
            : t < 0.93
              ? 3
              : t < 1.55
                ? 4
                : t < 1.73
                  ? 1
                  : t < 2.32
                    ? 3
                    : t < 3.32
                      ? 4
                      : t < 3.63
                        ? 2
                        : t < 4.13
                          ? 3
                          : 5,
    );
  }
  if (a?.k === 'sow') return show('Fight', u < 0.18 ? 0 : u < 0.82 ? 5 : 4);
  if (a?.k === 'atk') {
    const seq = [
      [0, 0, 1, 1, 1, 0],
      [3, 3, 4, 4, 1, 0],
      [0, 1, 2, 2, 2, 3],
      [3, 3, 4, 4, 4, 5, 0],
    ][a.n - 1];
    return show('Fight', seq[Math.min(seq.length - 1, Math.floor(u * seq.length))]);
  }
  if (a?.k === 'escape' || a?.k === 'dodge')
    return show('Walk', u < 0.4 ? 3 : u < 0.67 ? 4 : 5, Math.sin(u * pi) * 12);
  if (f.moving) return show('Walk', [4, 3, 3, 4, 5, 5][Math.floor(phase * 6)], 3 * Math.sin(phase * tau * 2));
  const idle = (game.t + f.id) % 5.7;
  show('Walk', idle > 5.08 && idle < 5.46 ? 1 : 0);
}
module.exports = { draw };
