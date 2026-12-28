'use strict';
const assert=require('node:assert/strict');
const {Battle,Armor,armorOf}=require('../src/battle.js');
let g,p,b,count=0;
function run(seconds){for(let i=0;i<Math.round(seconds*120);i++)g.tick(1/120)}
function test(name,fn){
 g=new Battle(true);[p,b]=g.f;p.x=505;b.x=620;p.d=1;b.d=-1;
 try{fn();count++}catch(e){console.error(name);throw e}
}
const {NONE,HARD,SUPER,DIAMOND}=Armor;
const attacks=[{}, {skill:true}, {ult:true}, {grab:true,skill:true}];
for(const [type,blocks] of [[NONE,'0000'],[HARD,'1000'],[SUPER,'1110'],[DIAMOND,'1111']]){
 attacks.forEach((attack,index)=>test('matrix '+type+' '+index,()=>{
  g.act(p,'test',1,0,{armor:type});const move=p.a;
  assert(g.hurt(b,p,211,{...attack,high:true,vz:820,push:510,stun:1}));
  assert.equal(p.hp,12789);
  if(blocks[index]==='1'){assert.equal(p.a,move);assert.equal(p.stun+p.vx+p.vz,0)}
  else {assert(!p.a);assert(p.stun>0);assert(p.vz>0)}
 }))
}
for(const k of ['charge','smash','press','lift','rise','drop','spin']){
 test(k+' resists normals through recovery, loses to skills',()=>{
  g.act(p,k,1);p.a.t=.95;assert.equal(armorOf(p),HARD);p.grace=1;p.damage=4480;
  g.hurt(b,p,90,{vz:455});assert.equal(p.a.k,k);assert(!p.forced&&!p.stun&&!p.vz);
  g.hurt(b,p,190,{skill:true});assert.equal(p.a,null)
 })
}
for(const k of ['grab','rush','shift','meteor']){
 test(k+' resists grab, even past combo threshold',()=>{
  g.act(p,k,1);p.grace=1;p.damage=4480;assert.equal(armorOf(p),DIAMOND);
  g.hurt(b,p,220,{skill:true,grab:true,high:true,pin:true});
  assert.equal(p.hp,12780);assert.equal(p.a.k,k);assert(!p.stun&&!p.forced&&!p.held)
 })
}
test('dash survives a charging smash, including the hit reaction during recovery',()=>{
 g.start(b,'two');run(.14);g.start(p,'one');run(.23);
 assert(p.hp<13000&&!p.stun&&!p.vz);assert.equal(p.a.k,'dash');assert.equal(armorOf(p),SUPER);
 assert(b.hp<13000);run(.8);assert.equal(armorOf(p),NONE);assert(g.hurt(b,p,90));assert(p.stun)
});
for(const id of [0,1]){
 test('ground pressure catches a moving super-armored dash, player '+id,()=>{
  const user=g.f[id],target=g.f[1-id];user.g=true;b.x=p.x+414;
  g.start(user,'one');g.start(target,'one');run(.18);
  assert.equal(armorOf(user),HARD);assert.equal(armorOf(target),SUPER);
  run(.07);assert.equal(target.hp,12300);assert(!target.a&&target.stun>.9);assert.equal(user.mp,3)
 });
 test('ground pressure pins a flying fighter, player '+id,()=>{
  const user=g.f[id],target=g.f[1-id];user.g=target.g=true;g.up(target);run(.4);
  assert(target.z>150);g.start(user,'one');run(.26);
  assert(target.stun>.9&&!target.air&&!target.z&&!target.vz);assert.equal(target.hp,12300)
 });
 test('ground pressure cannot pin diamond-armored meteor, player '+id,()=>{
  const user=g.f[id],target=g.f[1-id];user.g=target.g=true;target.mp=4;g.up(target);run(.4);
  g.start(target,'ult');g.start(user,'one');run(.26);
  assert.equal(target.a.k,'meteor');assert(target.z>150&&!target.stun);assert.equal(target.hp,12300)
 })
}
test('ground pressure catches dash startup',()=>{
 p.g=true;g.start(p,'one');run(.18);g.start(b,'one');run(.09);
 assert(b.stun&&!b.a&&b.hp===12300);assert.equal(b.vz,0)
});
test('dash is caught by aerial sling',()=>{
 b.g=true;g.up(b);g.start(b,'two');run(.08);g.start(p,'one');run(.13);
 assert.equal(p.held,'spin');assert(!p.a);assert.equal(p.hp,12150)
});
test('classic ultimate catches dash',()=>{
 p.mp=4;g.start(p,'ult');g.start(b,'one');run(.23);
 assert.equal(p.a.k,'rush');assert.equal(b.held,'rush');assert.equal(p.mp,0)
});
test('colliding classic ultimates both spend meter without locking',()=>{
 b.mp=p.mp=4;g.start(p,'ult');g.start(b,'ult');run(.75);
 assert(!p.held&&!b.held&&!p.a&&!b.a);assert.equal(p.mp,0);assert.equal(b.mp,0)
});
test('slingshot cannot carry meteor caster',()=>{
 b.g=p.g=true;p.mp=4;g.up(b);g.start(b,'two');g.start(p,'ult');run(.45);
 assert.equal(p.hp,12150);assert(!p.held&&!p.vx&&!p.stun);assert.equal(p.a.k,'meteor');assert.equal(b.mp,3);
 run(5);assert.equal(b.hp,10000)
});
test('meteor wave hurts but cannot launch dash',()=>{
 b.g=true;b.mp=4;g.start(b,'ult');run(.79);g.start(p,'one');run(.15);
 assert.equal(p.hp,12500);assert.equal(p.a.k,'dash');assert(!p.vz&&!p.stun)
});
test('hard armor ends when switching to normal attack',()=>{
 p.g=true;b.x=1080;p.hold=1;g.start(p,'two');run(p.character.longPress+.22);assert.equal(p.a.k,'rise');assert.equal(armorOf(p),HARD);
 assert(g.start(p,'atk'));assert.equal(p.a.n,4);assert.equal(armorOf(p),NONE);
 assert(g.hurt(b,p,99,{high:true}));assert(!p.air&&!p.a)
});
test('dash loses armor on skill cancel',()=>{
 g.start(p,'one');run(.24);assert(g.start(p,'two'));assert.equal(armorOf(p),HARD);
 g.hurt(b,p,260,{skill:true});assert(!p.a)
});
test('practice target can demonstrate armor without changing ordinary move data',()=>{
 b.practiceArmor=DIAMOND;g.start(p,'one');run(.32);
 assert.equal(b.hp,12400);assert(!b.stun&&!b.vz);assert.equal(p.mp,3);
 g.start(b,'atk');assert.equal(armorOf(b),NONE)
});
test('armored fighters can still be knocked out',()=>{
 p.hp=5;g.start(p,'one');g.hurt(b,p,98);assert.equal(g.end.id,1)
});
console.log(count+' armor checks passed');
