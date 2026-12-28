const assert=require('node:assert/strict');
const {Battle}=require('../src/battle.js');
let g,p,b,checks=0;
function init(){g=new Battle(true);[p,b]=g.f;p.x=500;b.x=610}
function run(sec){for(let i=0;i<Math.round(sec*120);i++)g.tick(1/120)}
function test(name,fn){init();try{fn();checks++;console.log('PASS',name)}catch(e){console.error('FAIL',name,e.message);process.exitCode=1}}
for(const train of [true,false])for(const side of [0,1]){
 test('opening escape, training='+train+', side='+side,()=>{
  g=new Battle(train);g.bot=false;
  assert.deepEqual(g.f.map(f=>f.mp),[2,2]);
  const player=g.f[side],enemy=g.f[1-side];player.x=enemy.x+(side?110:-110);
  assert(!g.start(player,'ult'));assert(g.start(enemy,'atk'));run(.15);
  assert(player.stun>0);g.input(player,'dodge');
  assert.equal(player.a?.k,'escape');assert.equal(player.mp,1);assert.equal(enemy.mp,2);
  assert.equal(player.cd[2],10);assert(player.safe>0)
 });
}
test('6500 is still physical, grab cannot be escaped',()=>{
 p.hp=6500;p.mp=b.mp=4;g.start(p,'ult');run(.5);assert.equal(b.held,'rush');assert(!g.start(b,'dodge'));run(4.6);assert.equal(b.hp,10500);assert.equal(b.held,false);assert(b.x>750)
});
test('6499 voluntary shift halves active skill cooldowns only',()=>{
 p.hp=6499;p.mp=1;assert(!g.start(p,'ult'));p.mp=3;p.stun=.2;assert(!g.start(p,'ult'));p.stun=0;p.cd=[6,10,13];assert(g.start(p,'ult'));assert.deepEqual(p.cd,[3,5,13]);assert.equal(p.mp,1);
 assert(!g.hurt(b,p,999));run(2.3);assert(p.g);assert.equal(p.hp,6499)
});
test('meter and dodge share',()=>{assert(g.start(p,'one'));run(.83);assert.equal(p.mp,3);assert(g.start(p,'dodge'));run(.5);p.stun=.4;assert(!g.start(p,'dodge'));assert.equal(p.mp,3)});
test('centered ground and aerial meteor covers every lane',()=>{
 for(let fly of [false,true]){init();p.x=900;p.y=430;b.x=1738;b.y=650;p.g=true;p.mp=4;if(fly)g.up(p);g.start(p,'ult');assert.equal(p.a.fly,fly);run(5);assert.equal(b.hp,10000);assert.equal(p.z,0)}
});
test('meteor follows the caster and stops at half-field range',()=>{
 for(const dir of [-1,1]){
  init();p.x=dir===1?62:1738;b.x=p.x+901*dir;p.g=true;p.mp=4;
  g.start(p,'ult');run(1);assert.equal(b.hp,13000);p.x+=dir;run(.65);assert.equal(b.hp,12500)
 }
});
test('meteor can escape only part of six pulses',()=>{
 p.g=true;p.mp=4;b.mp=1;g.start(p,'ult');run(1);assert(g.start(b,'dodge'));assert.equal(b.mp,0);run(1.2);assert.equal(b.hp,12500);run(3);assert.equal(b.hp,11000)
});
test('ground long near triggers one sling, wall bounce, 4A',()=>{
 p.x=1380;b.x=1490;p.g=true;p.hold=true;g.start(p,'two');run(p.character.longPress+.3);assert.equal(b.held,'spin');assert.equal(p.mp,3);run(.98);assert(b.vx<0);assert(p.air);assert(!g.start(p,'two'));g.start(p,'atk');assert.equal(p.a.n,4)
});
test('long far triggers flight, drop inherits shared cooldown',()=>{
 p.g=true;p.hold=true;b.x=950;g.start(p,'two');run(.85);assert(p.air);assert.equal(p.mp,2);assert(g.start(p,'one'));run(.7);assert(!p.air);assert(!g.start(p,'one'))
});
test('flight timeout and anti-air',()=>{
 p.g=true;g.up(p);run(.5);assert(!g.hurt(b,p,200));assert(g.hurt(b,p,200,{high:true}));assert(!p.air);init();p.g=true;g.up(p);run(2);assert(!p.air);assert.equal(p.z,0)
});
test('six attacks and landing',()=>{p.g=true;p.auto=true;run(2.04);assert.equal(p.seq,6);p.auto=false;run(.5);assert.equal(p.z,0);assert.equal(b.combo,6)});
test('five physical attacks',()=>{p.auto=true;run(1.81);assert.equal(p.seq,5);assert.equal(b.combo,5)});
test('whiff must recover, hit may cancel',()=>{b.x=1040;g.start(p,'atk');run(.22);assert(!g.start(p,'one'));run(.14);b.x=597;g.start(p,'atk');run(.23);assert(g.start(p,'one'))});
test('charge armor versus punch and grab',()=>{p.hold=true;g.start(p,'two');run(.5);g.hurt(b,p,150);assert.equal(p.a.k,'charge');g.hurt(b,p,700,{grab:true});assert.equal(p.a,null)});
test('AI session and timeout',()=>{g=new Battle(false);run(100);assert(g.end);assert.equal(g.end.id,1);g=new Battle(false);g.bot=false;run(91);assert.equal(g.end.id,-1)});
test('lethal flurry plays through to its heavy impact even at timeout',()=>{
 p.mp=b.mp=4;b.hp=45;g.train=false;g.time=1;
 g.start(p,'ult');run(1.2);assert.equal(b.hp,0);assert(!g.end);assert(!g.start(b,'dodge'));
 run(4);assert.equal(p.a.n,24);assert.equal(p.a.final,true);assert.deepEqual(g.end,{id:0,art:0})
});
console.log(checks+' checks passed');
