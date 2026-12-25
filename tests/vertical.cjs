const assert=require('node:assert/strict'),{Battle}=require('../src/battle.js');
let n=0;
for(const id of [0,1])for(const gravity of [true,false])for(const sign of [-1,1]){
 for(const mode of ['stick','drift','swipe','diagonal','edge','perfect','near','fallback']){
 const g=new Battle(true),f=g.f[id],o=g.f[1-id],x=f.x,d=f.d;
 const tick=k=>{for(let j=0;j<k;j++)g.tick(1/120)};
 f.g=gravity;
 f.y=sign<0?610:470;if(mode==='edge')f.y=sign<0?430:650;
 if(mode==='near')o.x=x+d*110;
 f.dx=mode==='drift'?-.3:mode==='diagonal'?1:0;
 f.dy=['swipe','fallback'].includes(mode)?0:sign;
 assert(g.start(f,'dodge'));
 if(mode==='swipe'){
 f.a.awaitSwipe=true;tick(9);assert.equal(f.x,x);assert(f.safe>0);g.steerDodge(f,0,sign*47)
 }
 if(mode==='near'||mode==='perfect'){
 g.hurt(o,f,100,{skill:true});assert.equal(f.cd[2],0);
 assert.equal(f.a.crossed,mode==='near');assert.equal(f.mp,3);
 g.steerDodge(f,0,-sign*80)
 }else assert(Math.abs(f.cd[2]-(mode==='swipe'?9.925:10))<1e-6);
 f.dx=f.dy=0;tick(115);
 if(mode==='near')assert((f.x-o.x)*o.d<0);
 else if(mode==='fallback'){assert.equal(f.x,x-d*225);assert.equal(f.y,sign<0?610:470)}
 else if(mode==='diagonal'){assert(f.x>x+150);assert.equal(f.d,1);assert(Math.abs(f.y-(sign<0?510:570))<1)}
 else{assert.equal(f.x,x);assert.equal(f.d,d);assert.equal(f.y,mode==='edge'?sign<0?430:650:sign<0?468:612)}
 n++
 }
}
console.log(n,'vertical dodge and input checks passed')
