'use strict';
const assert = require('node:assert/strict');
const { Battle, maxHp } = require('../src/battle.js');
const zone = require('../src/characters/gauss/territory.js');
function match(hero, d = 120, y = 0, dir = 1, hz = 120) {
  const g = new Battle(true, undefined, [hero, 'newton']);
  g.bot = false;
  const [f, o] = g.f;
  Object.assign(f, { x: 850, y: 540, d: dir, mp: 0 });
  Object.assign(o, { x: f.x + dir * d, y: 540 + y, d: -dir });
  const run = (t) => {
    for (let j = 0; j < Math.round(t * hz); j++) g.tick(1 / hz);
  };
  const cast = (k) => assert(g.start(f, k), [hero, k, f.a?.k, f.cd]);
  return { f, g, o, run, cast };
}
// All ten route/stage pairs, including ranged finishers, at both lane edges.
for (const hz of [60, 120])
  for (const dir of [-1, 1])
    for (const flora of [true, false])
      for (let evo = 1; evo <= 5; evo++)
        for (const y of [-44, 0, 44, 45])
          for (const d of [80, 250]) {
            const { g, f, o, run } = match('darwin', d, y, dir, hz);
            Object.assign(f, { evo, flora, auto: true, dy: 1 });
            for (let j = 0; j < hz * 1.2 && !(f.a?.n === 3 && f.a.done); j++) run(1 / hz);
            assert.equal(f.y, 540);
            assert.equal(o.y, 540 + y);
            assert.equal(o.combo || 0, y > 44 ? 0 : 3, [hz, dir, flora, evo, y, d, o.combo]);
            if (y <= 44) assert((o.x - f.x) * dir >= 75);
          }
{
  const { f, cast, run } = match('darwin', 650);
  f.seq = 2;
  f.chain = 0.3;
  cast('atk');
  run(0.11);
  assert(!f.formCue);
  run(0.11);
  assert.equal(f.evo, 2);
  assert(f.formCue > 0.6);
  run(0.8);
  assert(!f.formCue);
}
for (const flora of [true, false]) {
  const { f, o, run } = match('darwin', 395, 40);
  Object.assign(f, { evo: 5, flora, auto: true, seq: 2, chain: 0.45 });
  run(0.87);
  assert(o.combo >= 2);
  assert.equal(f.y, 540);
  assert.equal(o.y, 580);
}
for (const k of ['one', 'two']) {
  const { g, f, run, cast } = match('darwin', 82);
  f.evo = 5;
  for (let i = 0; i < 3; i++) {
    cast(k);
    assert.equal(f.a.i, i);
    run(0.46);
    if (i < 2) {
      const q = f.follow[k === 'one' ? 0 : 1];
      assert(q.left > 1.83);
      run(1.74);
      assert(q.left > 0);
    }
  }
  assert(!g.start(f, k));
  assert.equal(f.mp, 1);
}
for (const flora of [true, false]) {
  const { g, f, run, cast } = match('darwin', 770);
  f.flora = flora;
  f.mp = 4;
  cast('ult');
  run(2.4);
  assert(f.follow[2]);
  cast('ult');
  run(1);
  assert.equal(f.mp, 0);
  assert(!g.start(f, 'ult'));
}
{
  const { g, f, run, cast } = match('darwin', 600);
  f.evo = 3;
  f.flora = true;
  cast('two');
  run(2.25);
  assert.equal(f.follow[1].kind, 'fall');
  cast('two');
  assert.equal(f.a.k, 'fall');
  run(0.5);
  assert(!g.start(f, 'two'));
}
{
  const { g, f, run, cast } = match('darwin', 550);
  f.evo = 4;
  cast('two');
  run(2);
  cast('two');
  assert.equal(f.a.k, 'swoop');
}
for (const hero of ['darwin', 'tesla']) {
  const { f, g, run, cast } = match(hero, 660);
  f.evo = 5;
  cast('one');
  run(2.2);
  assert(f.character.oneReady(f));
  run(0.27);
  assert(!f.character.oneReady(f));
  assert(!g.start(f, 'one'));
  assert(f.cd[0] > 3);
}
for (const key of ['one', 'atk']) {
  const { f, run, cast } = match('tesla', 730);
  f.dy = -1;
  cast(key);
  f.dy = 0;
  run(0.36);
  assert(Math.abs(f.y - 540) <= (key === 'one' ? 98 : 17));
}
{
  const { f, o, run, cast } = match('tesla', 750);
  cast('one');
  run(2.22);
  cast('one');
  run(0.34);
  assert.equal(f.x, 850);
  assert(!f.reverse);
  assert.equal(o.hp, maxHp);
}
for (const side of [-1, 1]) {
  const { g, f, o, run, cast } = match('gauss', 700);
  cast('one');
  run(0.3);
  f.x += 299;
  assert(!g.start(f, 'one'));
  assert.equal(f.stock, 2);
  assert(f.measureWarning > 1);
  run(1.4);
  assert.equal(f.measureWarning, 0);
  f.x += 21;
  cast('one');
  run(0.3);
  f.y += 99 * side;
  assert(!g.start(f, 'one'));
  assert.equal(f.stock, 1);
  assert(f.measureWarning > 1);
  assert.equal(f.fieldLife || 0, 0);
  f.y += side;
  cast('one');
  assert(zone.triangle(f));
  assert.equal(f.measureWarning, 0);
  assert(zone.outside(f, o));
  run(0.3);
  assert(g.hurt(o, f, 250, { exact: true, origin: o }));
  assert.equal(f.hp, maxHp - 250);
}
console.log(
  'Balance: 320 basic strings, horizontal pursuit, late follow-ups, expiry, surge and field thresholds OK',
);
