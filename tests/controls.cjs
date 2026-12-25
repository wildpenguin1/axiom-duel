const assert=require('node:assert/strict'),{Battle}=require('../src/battle.js');
function setup(dist=120){
 const g=new Battle(true),[p,b]=g.f;p.x=410;b.x=410+dist;p.mp=4;
 function run(s){for(let i=0;i<Math.round(s*120);i++)g.tick(1/120)}
 return {p,b,g,run}
}
{
 const {p,b,g,run}=setup(580);
 assert(g.start(p,'ult'));assert.equal(p.mp,0);run(.8);assert(!g.start(p,'ult'));assert.equal(b.hp,13000);assert.equal(p.a,null);
 p.mp=4;b.x=p.x+220;b.z=176;b.stun=.6;b.juggled=true;g.input(p,'ult');run(.33);
 assert.equal(p.mp,0);assert.equal(b.held,'rush');run(5);assert.equal(b.hp,10500)
}
for(let tag of ['down','wake','rising','safe','air']){
 const {p,b,g,run}=setup();b[tag]=1.5;g.start(p,'ult');run(.75);assert.equal(p.mp,0,tag)
}
{
 const {p,b,g,run}=setup();g.start(p,'ult');run(.04);g.hurt(b,p,200);assert.equal(p.hp,12800);assert.equal(p.a.k,'grab');run(.6);assert.equal(p.mp,0);assert.equal(b.held,'rush')
}
for(const key of ['atk','two','ult']){
 const {p,b,g,run}=setup(470);p.g=true;p.dx=1;p.dy=-.4;
 p.hold=1;g.input(p,'two');run(p.character.longPress+.02);
 assert(p.air);const x=p.x;g.input(p,'atk');run(.18);
 assert(p.x>x+40&&p.z>45&&p.z<155&&p.y<525&&p.a.n===4);
 run(.24);p.dx=-1;const pos=p.x;
 if(key==='two')p.cd[1]=0;
 g.input(p,key);run(.15);assert(p.x<pos-36);assert(p.z>160)
}
console.log('10 additional input and grab checks passed')
{
 const {p,b,g,run}=setup(440);p.g=true;b.hp=350;g.start(p,'ult');run(1.37);
 assert.equal(b.hp,0);assert(!g.end);assert(!g.start(b,'dodge'));run(1.5);assert.deepEqual(g.end,{id:0,art:1});
 console.log('Meteor KO reaches impact and aftershock before finish card')
}
