'use strict';
const assert=require('node:assert/strict');
const {Battle,difficulties,maxHp,addWell}=require('../src/battle.js');
assert.deepEqual(difficulties.map(d=>d.name),['简单','中等','困难','噩梦']);
assert.equal(new Battle().difficulty,1);
assert.equal(new Battle(false,undefined,[],99).difficulty,1);
const random=Math.random;
try{
 for(const hero of ['newton','hawking']){
  let previous=Infinity;
  for(let level=0;level<4;level++){
   Math.random=()=>.5;
   const g=new Battle(false,undefined,[hero,hero],level),[p,b]=g.f;
   assert.equal(g.level,difficulties[level]);
   assert.equal(p.hp,maxHp);assert.equal(b.hp,maxHp);
   assert.equal(b.mp,2);
   g.ai(b,p,1/120);
   assert(b.think<previous);previous=b.think;
   assert.equal(g.botAction(b,'dodge'),level>=2);
   assert.equal(b.cd[2],level>=2?10:0);
   const spar=new Battle(false,undefined,[hero,hero],level);
   let seed=9173;
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   for(let n=0;n<120*24&&!spar.end;n++)spar.tick(1/120);
   assert(spar.f[0].hp<maxHp,hero+' '+level);
   for(const f of spar.f){
    assert(Number.isFinite(f.x)&&Number.isFinite(f.y));
    assert(f.mp>=0&&f.mp<=4)
    if(hero==='hawking')assert(f.wells.length<=2);
    else assert.equal(f.wells,undefined)
   }
  }
 }
 Math.random=()=>.5;
 // The two casters have independent wells in a mirror match.
 const g=new Battle(false,undefined,['hawking','hawking'],3),[p,b]=g.f;
 addWell(g,p,620);addWell(g,b,920);
 p.x=1110;b.x=1300;
 g.ai(b,p,1/120);assert.equal(b.a.k,'seed');assert.equal(b.oneHeld,false);
 for(let i=0;i<120&&!b.a?.done;i++)g.tick(1/120);
 assert.equal(p.wells.length,1);assert.equal(b.wells.length,2);
 for(let i=0;i<180&&b.wells.length===2;i++)g.tick(1/120);
 assert.equal(b.wells.length,1);assert(p.hp<maxHp);
 // A failed input costs nothing. A launched throw spends four even if blocked.
 const match=new Battle(true),[f,o]=match.f;
 f.mp=3;assert(!match.start(f,'ult'));assert.equal(f.mp,3);
 f.mp=4;o.x=f.x+115;o.practiceArmor='金刚体';
 assert(match.start(f,'ult'));assert.equal(f.mp,0);
 for(let i=0;i<160;i++){match.input(f,'ult');match.tick(1/120)}
 assert.equal(f.a,null);assert.equal(o.hp,maxHp);assert.equal(f.mp,0);
 f.hp=maxHp/2-1;f.mp=2;assert(match.start(f,'ult'));assert.equal(f.a.k,'shift');assert.equal(f.mp,0)
}finally{Math.random=random}
console.log('Four bot tiers, mirror matches, trap setup and meter checks passed');
