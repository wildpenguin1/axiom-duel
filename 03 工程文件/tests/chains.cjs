const assert=require('node:assert/strict'),{Battle}=require('../src/battle.js');
let g,p,b,events,count=0;
function init(){
 events=[];g=new Battle(true,(k,f,v)=>events.push([k,f.id,v]));[p,b]=g.f;p.x=500;b.x=610;
}
function frames(n){for(let i=0;i<n;i++)g.tick(1/120)}
function until(fn,max=2400){for(let i=0;i<max;i++){if(fn())return i/120;frames(1)}throw Error('timed out')}
function check(s,fn){init();try{fn();console.log('PASS',s);count++}catch(e){process.exitCode=1;console.error('FAIL',s,e.message,p.a,b.z,b.combo,b.down)}}
check('automatic 1.5 + 0.4 + 0.75, whiff immediately clears protection',()=>{
 b.down=1.5;b.dx=1;b.dy=1;frames(170);assert(b.down>0);assert.equal(b.x,610);assert.equal(b.y,530);
 assert(!g.start(b,'dodge'));frames(15);assert(b.rising);assert(!g.hurt(p,b,1,{sweep:true}));
 b.dx=b.dy=0;frames(48);assert(b.wake>.68);p.x=70;assert(g.start(b,'atk'));assert.equal(b.wake,0);assert(g.hurt(p,b,1))
});
check('wake expires without a hit',()=>{b.down=1.5;frames(310);assert(b.wake);frames(14);assert(!b.wake);assert(g.hurt(p,b,1))});
check('standing hits push, 4A launches, 5A bounces, no 1A reset',()=>{
 p.auto=true;until(()=>b.combo===3);assert(!b.z&&!b.vz);assert(b.x>610);
 until(()=>b.combo===4);assert(b.vz>0);until(()=>b.down);frames(65);
 assert.equal(b.combo,5);assert(events.some(e=>e[0]==='slam'));assert(events.some(e=>e[0]==='land'));
});
check('4A stop route',()=>{
 let start=0,release=-1,last;p.auto=true;
 for(let i=0;i<2600;i++){
 if(p.a?.n===4&&p.a.hit&&last!==p.a){last=p.a;p.auto=false;release=i}
 if(release>=0&&i===release+18){p.auto=true;g.input(p,'atk')}
 frames(1);
 if(!start&&b.combo)start=i;
 if(b.down){const t=(i-start)/120;console.log(t,'sec',b.combo,'hits',b.damage,'damage');assert(t>=12&&t<=18);return}
 }throw Error('infinite')
});
for(const [name,gravity,air,key,dist,dy] of [
 ['dash',false,false,'one',110,0],['dash at distance',false,false,'one',493,40],
 ['smash',false,false,'two',148,60],['press',true,false,'one',436,98],
 ['lift',true,false,'two',483,133],['drop',true,true,'one',279,103],['spin',true,true,'two',320,60]
])check(name+' hit, full recovery then buffered normal',()=>{
 p.g=gravity;b.x=p.x+dist;p.y=465;b.y=p.y+dy;if(air){g.up(p);p.z=174}
 assert(g.start(p,key));until(()=>p.a?.hit);assert(!g.start(p,'atk'));
 let a=p.a;until(()=>a.len-a.t<.205);
 g.input(p,'atk');assert.equal(p.a,a);
 until(()=>p.a?.k==='atk',90);assert(a.t>=a.len);assert(!b.down);frames(name==='spin'?46:25);assert.equal(b.combo,2);assert.equal(p.mp,3)
});
check('skill cancels skill only on contact',()=>{
 g.start(p,'one');frames(29);assert(!g.start(p,'atk'));assert(g.start(p,'two'));frames(44);assert.equal(b.combo,2);
 init();b.x=1200;g.start(p,'one');frames(49);assert(!g.start(p,'two'))
});
check('sixth gravity attack gives landing follow-up',()=>{
 p.g=true;p.auto=true;until(()=>b.combo===6);until(()=>b.combo===7,128);assert(!p.air);assert.equal(p.seq,1)
});
check('damage thresholds and forced protection',()=>{
 for(let [damage,w] of [[0,1],[1500,1.18],[2500,1.48],[3500,2.28]]){
 init();b.damage=damage;b.grace=1;b.z=30;b.vz=100;b.juggled=true;frames(1);assert(Math.abs(b.vz-(100-1180*w/120))<.01)
 }
 b.damage=4470;g.hurt(p,b,75);assert(b.forced);until(()=>b.down);assert(!g.hurt(p,b,100,{sweep:true}))
});
// Re-press with a short tap, including during recovery. Hit stop counts toward the physical gap.
for(const [role,count] of [['newton',5],['hawking',4],['einstein',5],['gauss',5],['mendel',4]]){
 for(const hz of [60,120])for(const whiff of [true,false])for(const early of [true,false]){
  for(let n=1;n<count;n++){
   g=new Battle(true,undefined,[role,'newton']);[p,b]=g.f;p.x=500;b.x=whiff?1150:585;
   const tick=()=>g.tick(1/hz);
   const wait=fn=>{for(let j=0;j<300;j++){if(fn())return;tick()}throw Error(role+' '+n)};
   p.auto=true;g.input(p,'atk');
   wait(()=>p.a?.n===n&&p.a.t+1e-8>=p.a.at);
   const active=p.a;
   p.auto=false;
   for(let j=0;j<Math.round(.15*hz)-Number(early);j++)tick();
   p.auto=true;g.input(p,'atk');p.auto=false;
   wait(()=>p.a&&p.a!==active);
   assert.equal(p.a.n,early?n+1:1,[role,hz,whiff,early,n].join('/'));
   assert(active.t>=active.len);
   if(role==='newton'&&n===4&&!whiff){wait(()=>p.a?.hit);assert.equal(b.combo,5)}
  }
 }
}
check('late release starts its own gap, not at impact',()=>{
 p.auto=true;until(()=>b.combo===4);frames(19);p.auto=false;frames(14);
 p.auto=true;g.input(p,'atk');until(()=>p.a?.n===5,60);
});
check('releasing in windup does not shorten the gap',()=>{
 p.auto=true;until(()=>p.a?.n===4);p.auto=false;until(()=>p.a.done);frames(12);
 p.auto=true;g.input(p,'atk');until(()=>p.a?.n===5,60);
});
for(const space of [false,true])for(const early of [false,true]){
 g=new Battle(true,undefined,['einstein','newton']);[p,b]=g.f;p.space=space;p.mp=4;
 assert(g.start(p,'ult'));p.auto=true;g.input(p,'atk');until(()=>p.a?.done);
 const previous=p.a;p.auto=false;frames(early?12:18);
 p.auto=true;g.input(p,'atk');p.auto=false;until(()=>p.a&&p.a!==previous);
 assert.equal(p.a.n,early?2:1);assert.equal(p.queue,0);
}
console.log('Ground attack timing passed across the roster and both Einstein domains');
console.log(count+' checks passed')
