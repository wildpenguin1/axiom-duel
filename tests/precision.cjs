const assert=require('node:assert/strict'),{Battle,Armor}=require('../src/battle.js');
let count=0;
function scenario(name,id,fn){
 const log=[],g=new Battle(true,(k,f)=>log.push(k),[],3);
 const p=g.f[id],o=g.f[1-id];g.f[0].x=519;g.f[1].x=645;
 const frames=n=>{for(let i=0;i<n;i++)g.tick(1/120)};
 try{fn({g,p,o,log,frames});count++}catch(e){console.error(name,id);throw e}
}
for(let id of [0,1]){
 for(let n=1;n<=5;n++)scenario('break with normal '+n,id,({g,p,o,log,frames})=>{
  p.cd=[7,12,6];o.hold=1;g.start(o,'two');p.seq=n-1;p.chain=.4;g.start(p,'atk');
  frames(20);assert(log.includes('counter'));assert(!o.a&&o.stun);
  assert.equal(o.hp,13000-[90,100,110,150,200][n-1]);assert.equal(p.mp,3);assert.equal(o.mp,2);
  assert.deepEqual(p.cd,[0,0,0]);assert(o.cd[1]>11);assert.equal(o.juggled,n>=4);
  if(n===5)assert(o.bounce>0||o.vz>0)
 });
 for(const k of ['dash','smash','press','lift','spin','drop'])for(const launching of [true,false]){
  scenario('windup only '+k,id,({g,p,o,log})=>{
   g.act(o,k,.7,.19);o.a.t=launching?.18:.19;g.start(p,'atk');p.mp=4;
   g.hurt(p,o,100,{high:true});assert.equal(log.includes('counter'),launching);
   assert.equal(!!o.a,!launching);assert.equal(p.mp,4);assert.equal(o.hp,12900)
  })
 }
 scenario('break dash in play',id,({g,p,o,log,frames})=>{
  g.start(p,'atk');frames(8);g.start(o,'one');frames(7);assert(log.includes('counter'));assert(!o.a&&o.stun)
 });
 scenario('no break through ult',id,({g,p,o,log,frames})=>{
  o.mp=4;o.g=true;g.start(o,'ult');g.start(p,'atk');frames(21);
  assert(!log.includes('counter'));assert.equal(o.a.k,'meteor');assert.equal(p.mp,2)
 });
 scenario('skill never breaks for reward',id,({g,p,o,log,frames})=>{
  o.hold=true;g.start(o,'two');g.start(p,'one');frames(16);assert(!log.includes('counter'));assert(p.cd[0]>7)
 });
 scenario('perfect dodge exactly once',id,({g,p,o,log,frames})=>{
  p.cd=[8,12,0];g.start(o,'one');g.start(p,'dodge');frames(11);
  assert(log.includes('perfect'));assert(p.a.perfect&&p.wake>.69&&g.slow>0);assert.equal(p.hp,13000);
  assert.equal(p.mp,3);assert.equal(o.mp,2);assert.deepEqual(p.cd.map(Math.round),[4,6,0]);
  frames(85);assert.equal(log.filter(k=>k==='perfect').length,1);assert(!p.a&&p.wake>0&&!g.slow);
  p.x=o.x-p.d*117;p.y=o.y;g.start(p,'atk');frames(20);assert.equal(p.wake,0)
 });
 scenario('perfect grab',id,({g,p,o,log,frames})=>{
  o.mp=4;g.start(o,'ult');frames(5);g.start(p,'dodge');frames(20);assert(log.includes('perfect'));assert(!p.held);assert.equal(o.mp,0)
 });
 scenario('early dodge no refund',id,({g,p,o,log,frames})=>{
  p.dx=p.d;g.start(p,'dodge');frames(15);g.start(o,'atk');frames(17);
  assert(!log.includes('perfect'));assert.equal(p.mp,2);assert.equal(p.hp,13000);assert(p.cd[2]>9)
 });
 scenario('cannot farm during wake immunity',id,({g,p,o,log,frames})=>{
  p.wake=.42;g.start(o,'one');g.start(p,'dodge');frames(14);assert(!log.includes('perfect'));assert.equal(p.mp,2)
 });
 scenario('wave edge dodge',id,({g,p,o,frames,log})=>{
  p.x=o.x+o.d*380;g.start(o,'two');frames(34);g.start(p,'dodge');frames(22);
  assert(log.includes('perfect'));assert.equal(o.mp,2);assert.equal(p.mp,3);assert.equal(p.hp,13000)
 });
 scenario('escape is not perfect',id,({g,p,o,frames,log})=>{
  p.stun=.4;g.start(p,'dodge');assert.equal(p.a.k,'escape');assert(!g.hurt(o,p,80));assert.equal(p.mp,1);assert(!log.includes('perfect'))
 });
 scenario('face away on release and keep attack heading',id,({g,p,o,frames})=>{
  const d=-p.d;p.dx=d;frames(2);p.dx=0;p.dy=.8;frames(4);assert.equal(p.d,d);p.dy=0;
  g.start(p,'atk');frames(45);assert.equal(o.hp,13000);assert.equal(p.d,d);
  g.start(p,'one');p.dx=-d;frames(26);assert.equal(p.d,d);assert.equal(o.hp,13000);frames(62);assert.equal(p.d,-d)
 });
 scenario('no turn on tiny stick input',id,({p,frames})=>{
  const d=p.d;p.dx=-.04*d;p.dy=1;frames(15);assert.equal(p.d,d)
 })
}
scenario('Nightmare AI can counter a long charge',0,({g,p,o,frames,log})=>{
 p.hold=1;g.start(p,'two');frames(21);g.bot=true;frames(22);assert(log.includes('counter'));assert.equal(o.mp,3)
});
console.log(count,'precision and facing checks passed')
