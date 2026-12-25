const {Battle,field}=require('../src/battle.js'),assert=require('node:assert/strict');
let n=0;
for(const id of [0,1])for(const auto of [false,true])for(const dist of [0,150,300,440,445,990]){
 for(const hz of [30,60,120])for(const delay of [-.15,0,.15,.26]){
  const events=[],g=new Battle(true,k=>events.push(k)),p=g.f[id],o=g.f[1-id];
  const tick=()=>g.tick(1/hz);
  p.g=true;p.x=id?field.left+dist:field.right-dist;o.x=p.x+(dist<130?-1:1)*112*p.d;
  p.y=440;o.y=500;
  if(!auto)g.up(p);p.hold=auto;assert(g.start(p,'two'));
  for(let i=0;i<2*hz&&!o.sling;i++)tick();
  assert(o.sling);assert.equal(o.combo,1);
  let origin=p.x;
  if(delay<0)g.input(p,'atk');
  while(p.a?.k==='spin')tick();
  if(delay<0)tick();else{for(let i=0;i<Math.round(hz*delay);i++)tick();assert(g.start(p,'atk'))}
  assert.equal(p.a?.n,4);assert.equal(p.x,origin);
  for(let i=0;i<hz&&o.combo===1;i++)tick();
  assert.equal(o.combo,2,JSON.stringify({id,auto,dist,hz,delay,rel:o.x-p.x,y:o.y,z:o.z}));
  assert.equal(p.x,origin);assert.equal(events.includes('wall'),dist<=444);
  assert(!o.sling);n++
 }
 const g=new Battle(true),p=g.f[id],o=g.f[1-id];p.g=true;
 o.x=p.x+p.d*160;g.up(p);g.start(p,'two');
 for(let i=0;i<180&&!o.sling;i++)g.tick(1/120);
 assert(o.sling);assert(g.start(o,'dodge'));assert(!o.sling);
 const x=o.x;for(let i=0;i<90;i++)g.tick(1/120);assert.equal(o.x,x);n++
}
console.log(n,'stationary 4A and escape checks passed')
