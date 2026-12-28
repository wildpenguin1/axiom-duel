const assert=require('node:assert/strict'),{Battle}=require('../src/battle.js');
let checks=0;
function wave(dist=385,power=0,d=1,dy=0){
 const g=new Battle(true),[f,o]=g.f;
 f.d=d;f.x=d===1?303:977;o.x=f.x+dist*d;f.y=480;o.y=480+dy;
 const tick=n=>{for(let i=0;i<n;i++)g.tick(1/120)};
 f.hold=!!power;g.start(f,'two');if(power)tick(Math.round(f.a.len*120));f.hold=false;
 tick(1);assert.equal(f.a.k,'smash');
 while(!g.waves.length)tick(1);
 assert.equal(g.waves[0].p,power);
 return {g,f,o,tick}
}
for(const dir of [1,-1])for(const power of [0,1]){
 const far=power?590:440;
 const {g,f,o,tick}=wave(far,power,dir,power?107:68);
 assert.equal(o.hp,13000);
 while(g.waves[0].front<far){assert.equal(o.hp,13000);tick(1)}
 assert.equal(o.hp,power?12100:12550);assert.equal(o.combo,1);assert.equal(f.mp,3);
 const move=f.a;assert(!g.start(f,'atk'));
 while(move.t<.51)tick(1);g.input(f,'atk');tick(56);
 assert(move.t>=move.len);assert.equal(o.combo,2);assert.equal(f.mp,3);checks++;
 for(const [r,y] of [[far+1,0],[225,power?108:69]]){
  const miss=wave(r,power,dir,y);miss.tick(132);assert.equal(miss.o.hp,13000);assert(!miss.g.waves.length);checks++
 }
}
for(const r of [100,414]){
 const {f,o,tick}=wave(r);tick(110);assert.equal(f.mp,3);assert.equal(o.combo,1);assert.equal(o.damage,450);checks++
}
{
 const {g,o,tick}=wave(405);o.dy=1;o.y+=44;tick(90);assert.equal(o.hp,13000);checks++
}
{
 const {g,o,tick}=wave(390);g.up(o);tick(50);assert.equal(o.hp,13000);checks++
}
{
 const {g,o,tick}=wave(360);o.down=1.2;tick(30);assert.equal(o.hp,12550);assert(o.juggled);checks++
}
{
 const {g,f,o,tick}=wave(395);g.hurt(o,f,100,{skill:true});assert(!f.a);tick(50);assert.equal(o.hp,12550);assert.equal(f.mp,3);checks++
}
console.log(checks,'travel, coverage, counterplay and follow-up checks passed')
