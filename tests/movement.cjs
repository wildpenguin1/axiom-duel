const {Battle}=require('../src/battle.js'),assert=require('node:assert/strict');
let checks=0;
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b);
for(const hz of [30,60,120])for(const id of [0,1])for(const mode of ['ground','gravity','air','escape']){
 for(const [x,y] of [[1,0],[0,1],[0,-1],[1,1],[.6,.8],[.5,0]]){
  const g=new Battle(true),f=g.f[id],dir=f.d;
  f.g=mode==='gravity'||mode==='air';
  if(mode==='air')g.up(f);
  if(mode==='escape')g.act(f,'escape',.58,.26,{t:.27});
  const m=mode==='escape'?.7:mode==='air'?.85:1;
  const scale=m/Math.max(1,Math.hypot(x,y));
  f.dx=x*dir;f.dy=y;
  const ox=f.x,oy=f.y;
  for(let j=0;j<hz/5;j++)g.tick(1/hz);
  near(f.x-ox,x*dir*490*.2*scale);near(f.y-oy,y*280*.2*scale);
  near(f.walk,mode==='air'?0:Math.hypot(x,y)*1.65*.2*scale);
  f.dx=f.dy=0;const px=f.x,py=f.y;g.tick(1/hz);
  near(f.x,px);near(f.y,py);
  f.dx=-dir;g.tick(1/hz);near(f.x,px-dir*490*m/hz);assert.equal(f.d,-dir);
  checks++
 }
}
for(const [x,y,dx,dy] of [[62,530,-1,0],[1738,530,1,0],[500,430,0,-1],[500,650,0,1]]){
 const g=new Battle(true),f=g.f[0];Object.assign(f,{x,y,dx,dy});
 for(let i=0;i<60;i++)g.tick(1/60);assert.equal(f.walk,0);assert(!f.moving);checks++
}
console.log(checks,'movement, stop and reversal checks passed')
