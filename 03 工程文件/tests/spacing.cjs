const assert=require('node:assert/strict'),{Battle,maxHp,field,airShot}=require('../src/battle.js');
let count=0;
function duel(id){
 const g=new Battle(true),p=g.f[id],o=g.f[1-id];
 const tick=n=>{for(let i=0;i<n;i++)g.tick(1/120)};
 return {p,o,g,tick}
}
for(const id of [0,1]){
 for(const mode of ['dash','quake','full','lift','press']){
  const {g,p,o,tick}=duel(id);
  assert.equal(Math.abs(p.x-o.x),800);assert.equal(p.hp,13000);
  p.g=mode==='press'||mode==='lift';p.hold=mode==='full';
  assert(g.start(p,['press','dash'].includes(mode)?'one':'two'));tick(300);
  assert.equal(o.hp,maxHp);assert.equal(p.mp,2);count++
 }
 for(const gravity of [false,true])for(const key of ['atk','one','two','ult']){
  const {g,p,o,tick}=duel(id);p.g=gravity;p.wake=.64;p.mp=4;
  p.cd=[2,2,0];assert(!g.start(p,'one'));assert.equal(p.wake,.64);
  p.cd=[0,0,0];assert(g.start(p,key));assert.equal(p.wake,0);assert.equal(p.safe,0);
  assert(g.hurt(o,p,80,{skill:true,high:true}));assert.equal(p.hp,maxHp-80);count++
 }
 for(const segment of [4,5,6])for(const [dist,y,hit] of [[-115,0,false],[160,31,false],[160,-31,false],[360,30,false],[360,22,true],[360,-23,false],[361,0,false],[700,0,false],[220,0,true]]){
  const {g,p,o,tick}=duel(id);o.x=p.x+p.d*dist;o.y+=y;p.g=true;g.up(p);p.seq=segment-1;
  assert(g.start(p,'atk'));tick(19);assert.equal(o.hp,maxHp);assert.equal(g.shots.length,1);
  const shot=g.shots[0];assert.equal(shot.action.n,segment);
  p.dy=-1;p.dx=-p.d;tick(34);
  assert.equal(o.hp<maxHp,hit,JSON.stringify([id,segment,dist,y]));assert.equal(g.shots.length,0);count++
 }
 for(const evade of ['sidestep','perfect','toward']){
  const {g,p,o,tick}=duel(id);o.x=p.x+p.d*325;p.g=true;g.up(p);g.start(p,'atk');tick(19);
  if(evade==='perfect'){tick(18);assert(g.start(o,'dodge'))}
  else if(evade==='sidestep')o.dy=1;
  else o.dx=-p.d;
  tick(35);assert.equal(o.hp===maxHp,evade!=='toward');
  if(evade==='perfect'){assert.equal(o.mp,3);assert.equal(o.cd[2],0)}count++
 }
 {
  const {g,p,o,tick}=duel(id);p.g=true;g.up(p);o.x=p.x+p.d*320;
  g.start(p,'two');tick(120);g.input(p,'atk');tick(110);assert.equal(o.combo,2);count++
 }
 {
  const {g,p,o,tick}=duel(id);assert(g.start(p,'dodge'));assert.equal(p.cd[2],10);
  tick(27);assert(!g.hurt(o,p,20));tick(3);assert(g.hurt(o,p,20));count++
 }
}
console.log(count,'opener, line-of-fire, dodge, protection and range checks passed')
