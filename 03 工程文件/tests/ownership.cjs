'use strict';
const assert = require('node:assert/strict');
const { Battle, maxHp } = require('../src/battle.js');
const shots = require('../src/core/projectiles.js');
const { seed } = require('../src/characters/mendel/garden.js');
const { fire } = require('../src/characters/hawking/blackhole.js');
const { assist, summon } = require('../src/characters/einstein/time.js');
function test(id, side = 0, m = 0) {
  const g = new Battle(true, undefined, side ? [id, 'hawking'] : ['hawking', id]);
  const f = g.f[side], o = g.f[1 - side];
  o.x = f.x + f.d * 280;
  f.mass = m;
  f.hold = true;
  const run = n => { for (let i = 0; i < n; i++) g.tick(1 / 120); };
  return {g,f,o,run};
}
for (const side of [0, 1]) {
  for (const id of ['hawking','gauss','newton','einstein','mendel','flick','pulse']) {
    const {g,f,o,run} = test(id === 'flick' ? 'mendel' : id === 'pulse' ? 'hawking' : id, side);
    assert(g.start(f, 'two'));
    if (id === 'hawking') {
      fire(g, o);
      run(1);
      assert(!o.orb);
    } else if (id === 'gauss') {
      assert(g.start(o, 'two'));
      run(34);
      assert(!o.wave && !o.count);
    } else if (id === 'newton') {
      o.g = true;
      g.up(o);
      assert(g.start(o, 'atk'));
      run(32);
      assert(!g.shots.length);
    } else if (id === 'einstein') {
      summon(o, true);
      assist(o, 1);
      run(28);
      assert(!o.rays.length);
    } else if (id === 'mendel') {
      o.plants = [{ ...seed(o, 0), t: 3 }];
      run(59);
      assert(!o.plants.length);
    } else {
      assert(g.start(o,'atk'));
      run(30);
    }
    assert.equal(f.hp, maxHp, id);
    assert.equal(f.disk?.gained, 3, id);
    assert.equal(o.mp, id === 'gauss' ? 0 : 2);
    assert(!f.stun && !f.held);
    assert(f.mass >= 3 && f.mass < 5);
  }
  for (const m of [0, 74, 75, 100]) {
    const {g,f,o,run} = test('hawking', side, m);
    o.x = f.x + 190 * f.d;
    assert(g.start(o,'atk'));
    run(20);
    assert.equal(maxHp - f.hp, m >= 75 ? 55 : 110);
    assert(f.stun);
  }
  {
    const {g,f,o,run} = test('newton',side,100);
    assert(g.hurt(o,f,200,{skill:true}));
    assert.equal(f.hp,maxHp - 200);
    run(92);
    assert(g.start(f,'two'));
    const kind = shots.define('test.'+side);
    const own = shots.launch(f, kind);
    assert(shots.advance(g,own,o.x));
    const behind = shots.launch(o,kind,{}, {x:f.x-f.d*150,y:f.y});
    assert(shots.advance(g,behind,f.x-f.d*40));
    for (let i=0;i<9;i++) {
      const p = shots.launch(o, kind);
      assert(!shots.advance(g,p,f.x-f.d*200));
      assert(!shots.advance(g,p,f.x));
      assert(!g.hurt(o,f,200,{projectile:p}));
    }
    assert.equal(f.disk.gained,15);
  }
}
{
  const {g,f,o,run} = test('gauss');
  o.hold = true;
  assert(g.start(f,'two') && g.start(o,'two'));
  run(25);
  assert(o.wave?.ride);
  assert.equal(f.disk.gained,0);
}
{
  const {g,f,o,run} = test('hawking');
  f.mass=40;
  o.x=f.x+750;
  assert(g.start(f,'two'));
  run(60);
  for(let i=0;i<5;i++){fire(g,o);o.orb.x=f.x+240;run(1);}
  assert.equal(f.disk.gained,15);
  run(185);
  assert(f.disk && f.disk.used<1);
  while(f.disk)run(1);
  assert(Math.abs(f.cd[1]-10)<0.01);
}
console.log('Shared projectile interception, identity, reduction, active mass growth and ridden wave passed');
