'use strict';
const assert = require('node:assert/strict');
const { Battle, maxHp, Armor } = require('../src/battle.js');
const { range, release } = require('../src/characters/hawking/mass.js');
function setup(m = 0) {
  const g = new Battle(true, undefined, ['hawking','newton']), [f, o] = g.f;
  f.mp = 4; f.mass = m;
  const step = (t) => { for (let i = 0; i < Math.round(120*t); i++) g.tick(1/120); };
  return {g,f,o,step};
}
for (const m of [0,1,25,50,74,75,80.75,100]) {
  for (const offset of [0, 1]) {
    const {g,f,o,step} = setup(m);
    o.x = f.x + range(m) + offset;
    assert(g.start(f, 'ult'));
    assert.equal(f.mass + f.mp, 0);
    step(0.52);
    if (!offset) {
      assert.equal(o.held, 'void');
      assert(!g.start(o, 'dodge'));
    } else assert(f.a.missed);
    step(3.1);
    assert.equal(maxHp - o.hp, offset ? 0 : Math.round(2000 + 18*m - .01*m*m));
    assert(!o.held && !f.a && !g.end);
  }
}
for (const state of [{down: 1}, {air: 1,z: 130}, {safe: 2}, {practiceArmor: Armor.DIAMOND}]) {
  const {g,f,o,step} = setup(75);
  o.x = 650; Object.assign(o,state);
  assert(g.start(f,'ult'));
  step(3.6);
  assert.equal(maxHp - o.hp, state.safe || state.practiceArmor ? 0 : release(75));
}
for (const escape of [true,false]) {
  const {g,f,o,step} = setup();
  o.x = 684;
  assert(g.start(f, 'atk'));
  step(.24);
  assert(g.start(f, 'ult'));
  assert(f.a.follow);
  if (escape) assert(g.start(o, 'dodge'));
  step(.4);
  assert.equal(!!o.held, !escape);
}
for (const hp of [6000,6001]) {
  const { g, f, o, step } = setup(100);
  o.hp = hp; o.x = 600;
  assert(g.hurt(f, o, 3500));
  assert(g.start(f, 'ult'));
  step(3);
  assert.equal(o.hp, hp - 6000);
  if (hp === 6000) assert.deepEqual(g.end, {id:0,art:2});
  else assert(!g.end && o.forced);
}
{
  const {g,f,o,step} = setup();
  o.practiceArmor = Armor.SUPER;
  assert(g.hurt(f,o,4500));
  assert(!g.hurt(f,o,110));
  step(1.4);
  assert(g.hurt(f,o,110));
}

// Casting and moving keep the fixed seated pose. Impacts use the supported chair atlas.
{
 const vm=require('node:vm'),fs=require('node:fs'),drawn=[];
 const noop=()=>{},ctx=vm.createContext({
  c:{save:noop,restore:noop,translate:noop,scale:noop,rotate:noop,drawImage:(...p)=>drawn.push(p)},
  game:{t:.2},images:{seat:'seat',ascend:'ascend',reaction:'reaction'},ring:noop,glow:noop,path:noop,current:noop,
  hash:()=>.4,progress:(t,a,b)=>Math.max(0,Math.min(1,(t-a)/b)),out:x=>x,
  abs:Math.abs,tau:Math.PI*2,pi:Math.PI,gold:'',white:'',ink:'',red:'',
  clamp:(a,b,c)=>Math.min(c,Math.max(a,b)),field:{left:62,right:1738}
 });
 const motion=require.resolve('../src/characters/hawking/motion.js');
 ctx.require=require('node:module').createRequire(motion);
 ctx.module={exports:{}};
 vm.runInContext(fs.readFileSync(motion,'utf8'),ctx);
 const {f}=setup();
 for(const k of ['idle','moving','atk','seed','radiate','dodge','escape','wake']){
  drawn.length=0;
  const a={k,done:true,n:3,t:.05,at:.14,len:.35,ox:f.x,oy:f.y};
  ctx.module.exports.draw({...f,a,[k]:1});
  assert(drawn.length>0,k);
  for(const args of drawn)assert.deepEqual(args,['seat',-116,-212,219.1,219.1],k)
 }
 const frames=new Set();
 for(const state of [{stun:.5},{juggled:true,z:65,vz:380},{juggled:true,z:127,vz:0},{juggled:true,z:42,vz:-410},{down:1.43},{down:1.1},{rising:.2}]){
   drawn.length=0;
   ctx.module.exports.draw({...f,...state});
   assert.equal(drawn.length,1);
   assert.equal(drawn[0][0],'reaction');
   frames.add(drawn[0][1]);
 }
 assert.equal(frames.size,6);
}
console.log('Fixed casting pose and six seated reaction frames passed');
