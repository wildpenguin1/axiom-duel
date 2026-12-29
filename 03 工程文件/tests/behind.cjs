const assert=require('node:assert/strict'),{Battle}=require('../src/battle.js');
let checks=0;
function setup(id,gravity,distance,dy=0,wall=false){
 const g=new Battle(true),f=g.f[id],o=g.f[1-id];
 f.g=gravity;f.y=461;o.y=461+dy;o.x=wall?(o.d===1?62:1738):640;f.x=o.x+distance*o.d;
 const frames=n=>{for(let i=0;i<n;i++)g.tick(1/120)};
 return {g,f,o,frames}
}
for(let id of [0,1])for(let gravity of [true,false])for(let perfect of [false,true]){
 for(const [distance,dy,wall] of [[240,100,false],[241,100,false],[240,101,false],[140,0,true],[140,0,false]]){
  const {g,f,o,frames}=setup(id,gravity,distance,dy,wall);
  const origin=f.x,near=distance<=240&&dy<=100;
  if(perfect){
   g.start(f,'dodge');assert(!g.hurt(o,f,90,{skill:true}));assert.equal(f.mp,3);
   assert.equal(f.a.crossed,near);assert.equal(f.cd[2],0);assert(!g.start(f,'dodge'));frames(70)
  }else{
   f.stun=.65;assert(g.start(f,'dodge'));assert.equal(f.mp,1);frames(72);assert(f.wake>.71)
  }
  if(near){
   assert((o.x-f.x)*o.d>=89);assert.equal(f.d,o.d);assert.equal(f.y,o.y);
   assert(f.x>=62&&f.x<=1738);assert.equal(Math.abs(o.x-f.x),wall?89:118)
  }else if(!perfect)assert.equal(f.x,origin);
  assert(!g.hurt(o,f,999,{skill:true,grab:true}));assert.equal(f.hp,13000);
  if(perfect){assert(g.start(f,'dodge'));assert.equal(f.cd[2],10)}else assert(!g.start(f,'dodge'));
  checks++
 }
}
{
 const {g,f,o,frames}=setup(0,false,130);f.stun=.8;g.start(f,'dodge');frames(70);
 assert(!f.a&&f.wake>.74);assert(!g.start(f,'atk'));frames(24);assert(g.start(f,'atk'));frames(14);assert.equal(o.hp,12910);assert.equal(f.wake,0);checks++
}
{
 const {g,f,o,frames}=setup(0,false,370);f.stun=.3;g.start(f,'dodge');frames(94);
 assert(g.start(f,'atk'));assert.equal(f.wake,0);assert(g.hurt(o,f,20));checks++
}
{
 const {g,f,o,frames}=setup(1,true,186);o.g=true;g.start(o,'one');frames(20);g.start(f,'dodge');frames(18);
 assert.equal(o.mp,2);assert.equal(f.mp,3);assert.equal(f.x,o.x-o.d*118);assert(f.a.perfect);checks++
}
console.log(checks,'cross-ups, walls and protection checks passed');
