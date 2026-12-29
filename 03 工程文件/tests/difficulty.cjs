'use strict';
const assert=require('node:assert/strict');
const {Battle,difficulties,maxHp}=require('../src/battle.js');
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
   p.x=175; // Keep both roles outside opening attack range for the dodge roll.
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
    if(hero==='hawking')assert(f.mass>=0&&f.mass<=100);
    else assert.equal(f.orb,undefined)
   }
  }
 }
 Math.random=()=>.5;
 // Independent orbs and cooldowns in a mirror.
 const g=new Battle(true,undefined,['hawking','hawking'],3),[p,b]=g.f;
 assert(g.start(p,'one')&&g.start(b,'one'));
 for(let i=0;i<22;i++)g.tick(1/120);
 assert(p.orb&&b.orb&&p.orb!==b.orb);
 assert(!g.start(b,'one'));
 assert(g.start(b,'two'));
 assert(b.disk.remote && p.orb && !p.disk);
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
