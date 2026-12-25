'use strict';
const assert=require('node:assert/strict');
const {Battle,addWell,influence,change,armorOf,Armor}=require('../src/battle.js');
function setup(){
 const log=[],g=new Battle(true,(k,f,v)=>log.push(k),['hawking','newton']);
 const [f,o]=g.f;
 const step=t=>{for(let i=0;i<Math.round(120*t);i++)g.tick(1/120)};
 const use=(key,hold=false)=>{f.oneHeld=hold;assert(g.start(f,key),key);step(.73);f.oneHeld=false};
 return {g,f,o,step,log,use}
}
{
 const {f,g,step,use}=setup();
 f.hp=200;assert(!change(f));f.dx=1;step(.5);f.dx=0;
 assert(Math.abs(f.x-691.1)<.01);
 use('one',true);use('one');
 assert.equal(f.stock,1);
 const [a,b]=f.wells;
 assert(a.x-b.x>2*influence(1));const x=a.x;step(3);
 assert.equal(a.x,x);assert(a.m<b.m&&a.m<.65);
 step(3);assert.equal(f.stock,2);step(7);assert.equal(f.stock,3)
}
{
 const {f,g,step,log,use}=setup();f.x=1580;use('one',true);
 assert.equal(f.wells.length,1);assert.equal(f.wells[0].x,1738);assert.equal(f.stock,2);assert(!log.includes('blocked'));
 f.x=300;const first=addWell(g,f);addWell(g,f,800);addWell(g,f,1450);
 assert(!f.wells.includes(first));assert.equal(f.wells.length,2);step(.2);
 assert.equal(log.filter(k=>k==='evaporation').length,2)
}
{
 const {f,g,o,step}=setup();o.x=758;const h=addWell(g,f,644);
 step(.32);assert(o.x<758&&o.hp===13000&&f.mp===2);
 o.dx=1;step(1);assert(o.x>980&&h.m<.9)
}
{
 const {f,g,o,step,log,use}=setup();
 o.x=646;use('two');assert.equal(f.wells.length,1);assert(f.wells[0].m<.63);
 assert.equal(f.mp,2);assert.equal(o.hp,13000);
 f.cd[1]=0;use('two');assert.equal(f.wells.length,0);assert.equal(f.mp,3);
 assert(o.hp<13000);assert.equal(log.filter(k=>k==='evaporation').length,1)
}
{
 const {f,g,o,step,log,use}=setup();
 addWell(g,f,500);addWell(g,f,980);o.x=744;
 use('two');step(.6);assert.equal(f.wells.length,1);
 assert(f.wells[0].m<=1&&f.wells[0].m>.8);
 assert.equal(f.mp,3);assert.equal(log.filter(k=>k==='merger').length,1)
}
{
 const {f,g,o,step,log}=setup();
 addWell(g,f,660,.32);addWell(g,f,720,.42);o.x=778;step(.5);
 assert.equal(f.wells.length,1);assert(f.wells[0].m<.74);
 assert(f.wells[0].x>690);assert.equal(f.mp,3);
 step(8);assert.equal(f.wells.length,0);assert(log.includes('evaporation'))
}
{
 const {f,g,o,step,log}=setup();o.x=1150;o.y=640;f.mp=4;
 assert(g.start(f,'ult'));step(1.55);assert.equal(f.mp,0);
 assert(f.a.missed);assert.equal(armorOf(f),Armor.NONE);
 assert(!g.start(f,'atk'));assert(!log.includes('silenceStart'));step(.65);assert(!f.a)
}
{
 const {f,g,o,step,log}=setup();o.x=959;o.hp=3000;f.mp=4;
 assert(g.start(f,'ult'));step(1.36);assert.equal(o.held,'void');assert(!g.start(o,'dodge'));
 assert.equal(o.hp,3000);step(3);assert.equal(g.end.art,2);assert.equal(g.end.id,0);
 assert.equal(log.filter(k=>k==='shatter').length,1)
}
{
 const {f,g,o,step}=setup();o.x=670;f.mp=4;o.practiceArmor=Armor.DIAMOND;
 assert(g.start(f,'ult'));step(2.4);assert(!o.held&&o.hp===13000)
}
console.log('Horizon checks passed');
{
 const {f,o,g,step}=setup();o.x=651;
 addWell(g,f,o.x,.005);
 assert(g.start(o,'dodge'));step(.21);
 assert.equal(o.mp,3);assert.equal(f.mp,2);assert.equal(o.hp,13000)
}
{
 const {f,g,o,step}=setup();f.stock=0;f.cd[0]=6;f.cd[1]=5;
 o.x=f.x+125;assert(g.start(o,'two'));o.hold=true;
 assert(g.start(f,'atk'));step(.18);
 assert.equal(f.mp,3);assert.equal(f.stock,3);assert.equal(f.cd[1],0)
}
{
 const {f,g,step,use}=setup();
 use('one');use('one');assert.equal(f.wells.length,1);assert.equal(f.mp,2);
 step(6);assert.equal(f.stock,2);assert(f.cd[0]>0);use('one');use('one');assert.equal(f.stock,0);assert(!g.start(f,'one'))
}
{
 const {f,g,o,step}=setup();o.x=700;f.mp=4;g.start(f,'ult');step(4);
 assert.equal(o.hp,9900);assert(!o.held&&!g.end);assert.equal(f.mp,0)
}
{
 const {g,f,o,step}=setup();o.x=630;g.start(f,'one');f.oneHeld=true;
 step(.045);assert(g.start(o,'atk'));step(.32);
 assert(!f.a&&!f.wells.length);assert.equal(o.mp,3)
}
{
 const {f,g,o,step}=setup();f.mp=4;o.x=1100;g.start(f,'ult');step(.54);
 assert(g.start(o,'dodge'));o.a.y=1;o.a.x=0;step(2);
 assert.equal(o.hp,13000);assert(!f.a)
}
{
 const {g,f,o,step}=setup();
 o.x=711;g.free=true;f.x=1680;f.oneHeld=true;g.start(f,'one');step(.5);
 assert.equal(f.stock,3);assert.equal(f.wells.length,1);assert.equal(f.wells[0].x,1738)
}
console.log('Blast dodge, counter, spent stock, whiff, nonlethal cutscene and training passed');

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
  const a={k,n:3,t:.05,at:.14,len:.35,ox:f.x,oy:f.y};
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
