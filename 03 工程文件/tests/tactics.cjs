const assert=require('node:assert/strict');
const {Battle}=require('../src/battle.js');
let checks=0;
function scenario(name,fn){
 const g=new Battle(true,undefined,[],3),[p,b]=g.f;
 p.x=520;b.x=635;
 const run=s=>{for(let i=0;i<Math.round(s*120);i++)g.tick(1/120)};
 const decide=()=>{b.think=0;g.ai(b,p,1/120)};
 try{fn({g,p,b,run,decide});checks++}catch(e){console.error(name);throw e}
}
for(const gravity of [true,false]){
 for(const side of [0,1])scenario('escape locks attacks, not movement '+side,({g,run})=>{
  const f=g.f[side];f.g=gravity;f.stun=.45;f.mp=4;
  assert(g.start(f,'dodge'));const origin=f.x;f.dy=1;f.dx=side?-1:1;
  run(.25);assert.equal(f.x,origin);
  run(.19);assert.notEqual(f.x,origin);assert(f.safe>0);
  for(const button of ['atk','one','two','ult','dodge']){
   g.input(f,button);assert.equal(f.a.k,'escape');assert.equal(f.queue,0)
  }
  run(.16);assert(!f.a&&f.wake>.71);
  assert(!g.start(f,'atk'));run(.2);assert(g.start(f,'atk'));assert.equal(f.safe,0);assert(!f.escapeSafe&&!f.wake);
 });
 scenario('holding attack through escape respects lock',({g,p,run})=>{
  p.g=gravity;p.stun=.25;p.auto=true;g.start(p,'dodge');
  run(.56);assert.equal(p.a.k,'escape');run(.05);assert(!p.a&&p.escapeLag);run(.2);assert.equal(p.a.k,'atk');assert(!p.safe)
 });
 scenario('bot respects wake-up and down',({p,b,decide})=>{
  b.g=gravity;b.mp=4;p.down=.32;decide();assert(!b.a&&b.dx>0);
  p.down=0;p.wake=1;decide();assert(!b.a&&b.dy);
  p.wake=0;p.safe=.7;decide();assert(!b.a&&b.dx>0)
 });
}
scenario('escape into shift retains transformation protection',({g,p,run})=>{
 p.hp=3760;p.mp=3;p.stun=.55;g.start(p,'dodge');run(.6);assert(!g.start(p,'ult'));run(.2);assert(g.start(p,'ult'));assert(p.safe>2)
});
scenario('hold escape for a string',({b,decide})=>{
 b.stun=.4;b.combo=1;b.damage=90;decide();assert(!b.a&&b.mp===2);
 b.combo=3;decide();assert.equal(b.a.k,'escape');assert.equal(b.mp,1)
});
scenario('attack super armor with press',({p,b,g,decide})=>{
 b.g=true;b.x=p.x+404;g.start(p,'one');decide();assert.equal(b.a.k,'press')
});
scenario('sidestep a charge without a grab',({p,b,g,decide})=>{
 b.x=860;g.start(p,'one');decide();assert(!b.a&&b.dy)
});
scenario('punish a whiffed punch with a grab',({p,b,g,decide})=>{
 b.mp=4;g.start(p,'atk');p.a.t=.2;p.a.done=true;decide();assert.equal(b.a.k,'grab')
});
scenario('save long cooldown against an available escape',({p,b,g,decide})=>{
 p.stun=.35;decide();assert.equal(b.a.k,'atk')
});
scenario('break pressure when cornered',({p,b,decide})=>{
 p.x=1570;b.x=1738;p.safe=1;decide();assert(b.dy);b.y=618;decide();assert(b.dx<0)
});
scenario('air spacing',({p,b,g,decide})=>{
 g.up(b);b.g=true;b.x=840;decide();assert(b.dx<0&&b.a.k==='atk')
});
scenario('opening choices vary',({p,b,decide})=>{
 b.x=940;const plans=[];
 for(const roll of [.02,.36,.92]){
  Math.random=()=>roll;b.mind=null;b.a=null;decide();plans.push(b.mind.plan)
 }
 assert.deepEqual(plans,['bait','flank','close'])
});
console.log(checks,'tactical and recovery checks passed');
