'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), abs=Math.abs;
const form=f=>f.hawking?'黑洞物理':f.g?'万有引力':'经典力学';
const field={width:1800,left:62,right:1738,top:430,bottom:650};
const maxHp=13000,dodgeCD=10,protection=.75;
const airShot={range:360,depth:30,speed:1500};
const change=f=>!f.hawking&&!f.g&&f.hp<maxHp/2;
const moveSpeed={x:490,y:280};
const escapeRecovery=f=>f.a?.k==='escape'&&f.a.t>=f.a.at;
const moveScale=f=>(f.hawking?.78:1)*(escapeRecovery(f)?.7:f.air?.85:1)/Math.max(1,Math.hypot(f.dx,f.dy));
const protectedNow=f=>f.safe>0||f.wake>0||f.rising>0||f.forced;
const weight=f=>f.damage>=3500?2.28:f.damage>=2500?1.48:f.damage>=1500?1.18:1;
const skills=['dash','smash','press','drop','lift','spin','seed','radiate'];
// Armor belongs to the current move; chaining into a new move replaces it immediately.
const Armor=Object.freeze({NONE:'',HARD:'硬体',SUPER:'霸体',DIAMOND:'金刚体'});
const moveArmor=Object.freeze({
 ...Object.fromEntries([...skills,'charge','rise'].map(k=>[k,Armor.HARD])),
 dash:Armor.SUPER,
 horizon:Armor.DIAMOND,silence:Armor.DIAMOND,grab:Armor.DIAMOND,rush:Armor.DIAMOND,meteor:Armor.DIAMOND,shift:Armor.DIAMOND
});
function armorOf(f){
 if(f.a)return f.a.armor;
 return !f.stun&&!f.down&&!f.rising&&!f.held&&!f.juggled?f.practiceArmor:Armor.NONE
}
function resists(f,attack){
 switch(armorOf(f)){
 case Armor.DIAMOND:return true;
 case Armor.SUPER:return !attack.grab;
 case Armor.HARD:return !(attack.skill||attack.ult||attack.grab);
 default:return false
 }
}
const perfectWindow=.10;
const windup=a=>!!a&&!a.done&&!a.hit&&(a.k==='charge'||a.k==='seed'&&!a.released||skills.includes(a.k)&&a.t<a.at);
const precision=f=>f.a?.k==='dodge'&&f.a.eligible&&!f.a.perfect&&f.a.t<=perfectWindow+1e-8&&!f.wake&&!f.forced;
const orient=f=>{if(abs(f.dx)>Math.max(.18,.42*abs(f.dy)))f.d=Math.sign(f.dx)};
function dodgeVector(x,y,d){
 if(Math.hypot(x,y)<.15)return {x:-d,y:0};
 if(abs(x)<=.42*abs(y))return {x:0,y:Math.sign(y)};
 if(abs(y)<=.42*abs(x))return {x:Math.sign(x),y:0};
 return {x:Math.sign(x)*Math.SQRT1_2,y:Math.sign(y)*Math.SQRT1_2}
}
const interruptible=a=>a.k==='atk'||skills.includes(a.k);
const labels={seed:'黑洞生成',radiate:'霍金辐射',horizon:'事件视界',silence:'无声奇点',dash:'惯性冲撞',charge:'蓄力',smash:'动量爆发',press:'重力压制',drop:'重力坠落',lift:'失重',rise:'升空',spin:'引力弹弓',shift:'苹果落下之时',grab:'擒抱',rush:'绝对作用力',meteor:'天体坠落',escape:'脱身',dodge:'闪避'};
const titles=['力能改变物体的状态，这在你身上得到了很好的印证','你看，苹果已经落下了'];
// One field per caster. Mass is expressed in units of a fresh first-skill well.
const horizon={stock:7,control:10,life:10,reach:480,hold:.38};
const influence=m=>46+162*m;
const core=m=>8+23*Math.sqrt(Math.max(0,m));
const separation=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function recharge(f){
 if(f.hawking){f.stock=2;f.cd[0]=0}
}
function castHorizon(g,f,key){
 if(key==='one'&&f.stock){
  if(f.stock===2)f.cd[0]=horizon.stock;
  f.stock--;
  g.act(f,'seed',.69,.15,{released:false});
 }else if(key==='two'&&!f.cd[1]){
  f.cd[1]=horizon.control;
  g.act(f,'radiate',.52,.19)
 }else if(key==='atk'){
  const n=f.chain&&f.seq<4?f.seq+1:1;
  f.seq=n;f.chain=0;
  g.act(f,'atk',[.31,.32,.36,.49][n-1],[.10,.12,.14,.18][n-1],{n})
 }else if(key==='ult'&&f.mp===4){
  f.mp=0;g.act(f,'horizon',1.88,.64,{travel:0})
 }else return false;
 return true
}
function addWell(g,f,x=f.x,m=1){
 if(f.wells.length===2){g.emit('vanish',f.wells.shift());f.wells[0].forced=false}
 const h={x,y:f.y,m,age:0,id:f.id};
 f.wells.push(h);g.emit('birth',h);return h
}
function detonate(g,f,h,merge=false){
 const o=g.f[1-f.id],r=merge?126+h.m*56:153;
 g.emit(merge?'merger':'evaporation',h,r);
 const inside=p=>Math.hypot(p.x-h.x,(p.y-h.y)*1.38)<=r;
 if(inside(o)||precision(o)&&inside({x:o.a.ox,y:o.a.oy})){
  // Attribute this blast independently of a concurrent normal, throw or skill.
  const blast={k:'blast',t:0};
  g.hurt(f,o,merge?Math.round(620+320*h.m):690,
   {skill:true,high:true,sweep:true,vz:556,push:0,stun:.72},blast)
 }
}
function updateWells(g,f,dt){
 const hs=f.wells,o=g.f[1-f.id];
 for(const h of [...hs]){
  h.age+=dt;
  // Forced convergence commits both masses until the collision.
  if(!h.forced)h.m-=dt/horizon.life;
  if(h.m<=1e-8){
   hs.splice(hs.indexOf(h),1);detonate(g,f,h);
   if(g.end)return
  }
 }
 if(hs.length===2){
  const [a,b]=hs,r=separation(a,b),sum=a.m+b.m;
  if(a.forced||r<=Math.min(influence(a.m),influence(b.m))){
   const contact=core(a.m)+core(b.m);
   const speed=(a.forced?820+1.75*r:0)+sum*(68+2700/(r+12));
   const k=Math.min(1,speed*dt/Math.max(.001,r)),x=(b.x-a.x)*k,y=(b.y-a.y)*k;
   a.x+=x*b.m/sum;a.y+=y*b.m/sum;b.x-=x*a.m/sum;b.y-=y*a.m/sum;
   if(r*(1-k)<=contact){
    const h={x:(a.x*a.m+b.x*b.m)/sum,y:(a.y*a.m+b.y*b.m)/sum,m:Math.min(1,sum),age:0,id:f.id};
    hs.splice(0,2,h);detonate(g,f,h,true);
    if(g.end)return
   }
  }
 }
 if(o.held||o.down||o.rising||o.sling||protectedNow(o)||armorOf(o)===Armor.DIAMOND)return;
 let x=0,y=0;
 for(const h of hs){
  const r=separation(h,o),range=influence(h.m);
  if(r>=range||!r)continue;
  const a=Math.min(1/dt,146*h.m*Math.sqrt(1-r/range)/r);
  x+=(h.x-o.x)*a;y+=(h.y-o.y)*a
 }
 // Even two overlapping fields allow walking out along the slower vertical axis.
 const scale=dt/Math.max(1,Math.hypot(x,y)/166);
 o.x=clamp(o.x+x*scale,field.left,field.right);o.y=clamp(o.y+y*scale,field.top,field.bottom)
}
function stepHorizon(g,f,o,dt){
 const a=f.a,k=a.k;
 a.t+=dt;
 if(k==='seed'&&!a.released){
  const forward=a.t>=horizon.hold;
  if(f.oneHeld&&!forward)return;
  a.released=true;
  a.x=forward?clamp(f.x+f.d*horizon.reach,field.left,field.right):f.x;
  if(forward&&abs(a.x-f.x)<=2*influence(1)){
   f.stock=Math.min(2,f.stock+1);if(f.stock===2)f.cd[0]=0;
   g.emit('blocked',f);f.a=null;return
  }
  a.at=Math.max(.15,a.t+.045);a.len=a.at+.21
 }

 if(!a.done&&a.t>=a.at){
  a.done=true;
  if(k==='seed')addWell(g,f,a.x);
  if(k==='radiate'){
   if(!f.wells.length)addWell(g,f,f.x,.62);
   else if(f.wells.length===1)detonate(g,f,f.wells.pop());
   else for(const h of f.wells)h.forced=true
  }
  if(k==='atk'){
   const n=a.n,range=[244,258,280,317][n-1];
   g.emit('pulse',f,range);
   const inside=(x,y)=>(x-f.x)*f.d>=-25&&(x-f.x)*f.d<=range&&abs(y-f.y)<=49;
   if(inside(o.x,o.y)||precision(o)&&inside(o.a.ox,o.a.oy))
    g.hurt(f,o,[110,118,142,204][n-1],{high:n>=3,vz:n===3?440:n===4?540:0,push:n===4?201:39,stun:.55})
  }
  if(k==='horizon'){a.x=f.x;a.y=f.y;a.d=f.d;g.emit('release',f)}
 }
 if(k==='horizon'&&a.done&&!a.missed){
  const old=a.travel;
  a.travel=Math.min(790,old+dt*1240);
  const inside=(x,y)=>abs(y-a.y)<=64&&(x-a.x)*a.d>=old-47&&(x-a.x)*a.d<=a.travel+32;
  if(inside(o.x,o.y)||precision(o)&&inside(o.a.ox,o.a.oy)){
   if(!o.down&&!o.held&&!resists(o,{grab:true})&&!g.perfect(o)&&!protectedNow(o)){
    o.held='void';o.a=null;o.queue=o.chain=o.air=o.vx=o.vz=o.hang=o.bounce=0;o.sling=null;
    g.act(f,'silence',2.82,2.12);g.emit('silenceStart',f);return
   }
   a.missed=true
  }
  if(a.travel>=790||(a.x+a.d*a.travel<field.left-32||a.x+a.d*a.travel>field.right+32))a.missed=true;
  if(a.missed){a.armor=Armor.NONE;g.emit('miss',f)}
 }
 if(a.t>=a.len){if(k==='atk')f.chain=.52;f.a=null}
}
function stepSilence(g,f,dt){
 const a=f.a,o=g.f[1-f.id];
 a.t+=dt;
 if(a.t>=a.at&&!a.done){
  a.done=true;g.emit('shatter',f)
 }
 if(a.t>=a.len){
  o.held=false;o.z=0;o.juggled=false;
  g.hurt(f,o,3100,{ult:true,high:true,vz:610,push:365,stun:.8},a);
  f.a=null
 }
}
// All tiers use the same fighter stats, collision windows and resource costs.
// Nightmare keeps the original decision cadence and full action repertoire.
const difficulties=[
 {name:'简单',delay:.37,jitter:.16,defend:.16,confirm:.08,hesitate:.32,lead:0,pressure:2,reset:.76},
 {name:'中等',delay:.24,jitter:.105,defend:.45,confirm:.38,hesitate:.17,lead:.38,pressure:3,reset:.48},
 {name:'困难',delay:.155,jitter:.09,defend:.76,confirm:.75,hesitate:.065,lead:.77,pressure:5,reset:.25},
 {name:'噩梦',delay:.105,jitter:.085,defend:1,confirm:1,hesitate:0,lead:1,pressure:Infinity,reset:0}
];
function abilityRoll(chance){return chance>=1||chance>0&&Math.random()<chance}
function botDecision(g,f,o,dt){
 f.think-=dt;
 if(f.think>0)return false;
 const level=g.level;
 f.think=level.delay+Math.random()*(level.jitter+(f.hawking?.01:0));
 if(!f.a){f.dx=f.dy=0}
 if(f.stun||f.held)return true;
 if(f.a)return abilityRoll(level.confirm);
 // Less experienced bots break off a successful string and leave a real opening.
 if(g.t<f.restUntil)return false;
 if(o.grace&&o.combo>=level.pressure&&f.lastBreak!==o.combo){
  f.lastBreak=o.combo;f.restUntil=g.t+level.reset;return false
 }
 if(!o.grace)f.lastBreak=0;
 return !abilityRoll(level.hesitate)
}
function planHorizon(g,f,o,dt){
 if(f.a?.k==='seed'){f.oneHeld=f.a.t<(f.longCast?.41:0);return}
 f.oneHeld=false;
 if(!botDecision(g,f,o,dt))return;
 const dx=o.x-f.x,r=abs(dx),lane=abs(f.y-o.y),d=Math.sign(dx)||f.d,hs=f.wells;
 const walk=(dir,y)=>{f.dx=dir;f.dy=abs(y-f.y)>11?Math.sign(y-f.y):0};
 const go=k=>g.botAction(f,k);
 const seed=long=>{f.oneHeld=f.longCast=long;return go('one')};
 const side=o.y<540?1:-1;
 walk(0,f.y);
 if(f.stun||f.held){if(f.held||f.combo>=3||f.damage>500||f.hp<1400)go('dodge');return}
 if(f.a){
  if(f.a.k==='atk'&&f.a.hit&&f.a.n>=3&&o.juggled&&f.mp===4&&r<285&&lane<52)go('ult');
  return
 }
 if(o.down||protectedNow(o)){walk(r<250?-d:0,o.y+side*80);return}
 const threat=o.a?.k;
 if((threat==='dash'&&lane<61&&r<360||threat==='charge'&&r<520&&lane<78||
    threat==='horizon'&&o.a.t>.2&&!o.a.missed&&lane<70&&r<770)&&abilityRoll(g.level.defend)){
  if(threat==='charge'&&r<215&&lane<45&&o.a.t>.08&&g.difficulty>=2){go('atk');return}
  walk(0,o.y+side*155);if(!f.cd[2])go('dodge');return
 }
 if(f.mp===4&&lane<54&&r<690&&!resists(o,{grab:true})&&(o.stun||o.a?.done||o.cd[2]&&r<315||r<241&&!o.moving)){go('ult');return}
 // Aim for the barycentre. A moving opponent can sidestep before the collision.
 const predict=g.level.lead*(o.moving?.20:0);
 const expected={x:o.x+o.dx*moveSpeed.x*predict,y:o.y+o.dy*moveSpeed.y*predict};
 if(hs.length&&!f.cd[1]){
  const [a,b]=hs,sum=b?a.m+b.m:a.m;
  const center=b?{x:(a.x*a.m+b.x*b.m)/sum,y:(a.y*a.m+b.y*b.m)/sum}:a;
  if(separation(center,expected)<(b?165:133)&&!a.forced){go('two');return}
  // Plant the other end of a trap instead of chasing a retreating target.
  if(!b&&f.stock&&g.difficulty>=2&&separation(a,f)>218&&r<380&&
     separation({x:(a.x*a.m+f.x)/(1+a.m),y:(a.y*a.m+f.y)/(1+a.m)},expected)<121){seed(false);return}
 }
 if(f.stock&&(!hs.length||hs.length===1&&separation(hs[0],f)<130)&&r<178&&lane<90){seed(false);return}
 if(f.stock&&hs.length<2&&r>350&&r<590&&lane<94&&(d>0?field.right-f.x:f.x-field.left)>420){seed(true);return}
 if(!hs.length&&!f.cd[1]&&r<140){go('two');return}
 if(f.stock===2&&hs.length===2&&r<145&&lane<68&&hs.every(h=>separation(h,o)>340)){seed(false);return}
 if(lane<46&&r<233&&!resists(o,{})){go('atk');return}
 if(r<138&&f.x-d*118>field.left&&f.x-d*118<field.right)walk(-d,o.y+side*95);
 else walk(r>211?d:0,o.y)
}
function fighter(id,character){
 return {id,hawking:character==='hawking',stock:2,wells:[],oneHeld:false,x:id?1300:500,y:530,z:0,d:id?-1:1,g:false,air:0,hp:maxHp,mp:2,cd:[0,0,0],a:null,practiceArmor:Armor.NONE,armorFlash:0,walk:0,moving:false,
 stun:0,down:0,rising:0,wake:0,bounce:0,hang:0,forced:false,juggled:false,chase:0,ascent:0,recoil:0,
 vx:0,vz:0,safe:0,escapeSafe:false,held:false,combo:0,damage:0,grace:0,sling:null,seq:0,chain:0,flash:0,dx:0,dy:0,auto:false,hold:0,q:'',queue:0,think:0,restUntil:0,lastBreak:0};
}
class Battle{
 constructor(train=false,fx=()=>{},roster=[],difficulty=1){
 this.difficulty=Number.isInteger(difficulty)&&difficulties[difficulty]?difficulty:1;
 this.level=difficulties[this.difficulty];
 this.slow=0;this.shots=[];this.waves=[];this.f=[fighter(0,roster[0]),fighter(1,roster[1])];this.train=train;this.bot=!train;this.free=false;this.fx=fx;this.time=90;this.t=0;this.stop=0;this.end=null;
 }
 emit(k,f,v=0){this.fx(k,f,v)}
 act(f,k,len,at=0,data={}){
 // Break protection on a committed attack, never on a rejected or buffered input.
 if(k!=='escape'&&k!=='dodge'){f.safe=f.wake=0;f.escapeSafe=false}
 f.armorFlash=0;
 f.a={k,len,at,armor:moveArmor[k]||Armor.NONE,t:0,done:false,hit:false,...data};
 if(k!=='atk'){f.chain=0;f.seq=0}
 f.moving=false;
 if(labels[k])this.emit(k,f);
 }
 behind(f,x=f.x,y=f.y){
 const o=this.f[1-f.id];
 if(abs(o.x-x)>240||abs(o.y-y)>100)return false;
 // At a wall resolve only the minimum body separation. Neither fighter can leave the arena.
 const target=clamp(o.x-o.d*118,field.left,field.right);
 this.emit('blink',f,target);
 if((o.x-target)*o.d<89)o.x=target+o.d*89;
 f.x=target;f.y=o.y;f.d=o.d;
 return true
 }
 start(f,key){
 if(this.end||f.held==='void'||!f.hp||f.rising||f.forced||f.down)return false;
 const o=this.f[1-f.id],a=f.a;
 if(key==='dodge'){
 if(f.cd[2]>0||f.held==='rush'||a||f.down>0)return false;
 const hurt=f.held||f.stun>0;
 if(hurt&&f.mp<1)return false;
 if(hurt){
 f.mp--;f.stun=0;f.held=false;f.vz=f.vx=f.z=f.air=f.hang=f.bounce=0;f.grace=0;f.sling=null;f.juggled=false;
 if(o.a?.k==='spin')o.a.detached=true;
 const ox=f.x,oy=f.y;this.behind(f);
 f.queue=0;f.q='';this.act(f,'escape',.58,.26,{ox,oy});f.safe=.58;f.escapeSafe=true;
 }else{
 const dir=dodgeVector(f.dx,f.dy,f.d);
 if(dir.x&&abs(f.dx)>.15)f.d=Math.sign(dir.x);
 this.act(f,'dodge',.31,0,{...dir,ox:f.x,oy:f.y,eligible:!protectedNow(f)});f.safe=.24;
 }
 f.cd[2]=dodgeCD;return true
 }
 if(f.stun||f.held||f.down)return false;
 if(a&&!(a.k==='rise'&&key==='atk')){
 // Only another skill can cut a confirmed hit's recovery. Complete grabs first.
 if(!interruptible(a)||!a.hit||a.t<(a.confirm??a.at)+.055||o.held||!['one','two','ult'].includes(key)||key==='ult'&&change(f))return false;
 if(key==='one'&&(f.hawking?!f.stock:f.cd[0])||key==='two'&&f.cd[1]||key==='ult'&&f.mp<4)return false;
 if(a.k==='spin')this.up(f);
 if(a.k==='atk'&&a.n===6)f.air=f.z=0
 }
 if(this.bot&&f.id)f.d=Math.sign(o.x-f.x)||f.d;
 else orient(f);
 if(f.hawking)return castHorizon(this,f,key);
 if(key==='ult'){
 if(change(f)){
 if(f.mp<2)return false;
 f.mp-=2;f.cd[0]/=2;f.cd[1]/=2;this.act(f,'shift',2.2);f.safe=2.21;return true
 }
 if(f.mp<4)return false;
 f.mp-=4;
 if(f.g)this.act(f,'meteor',4.25,.85,{n:0,fly:!!f.air});
 else this.act(f,'grab',.68,.1);
 return true
 }
 if(key==='atk'){
 let n=f.air?(f.seq===4||f.seq===5?f.seq+1:4):(f.chain?f.seq+1:1);
 if(n>(f.g?6:5))n=1;
 f.seq=n;f.chain=0;
 const pursue=!!(f.chase&&o.grace&&!f.air);
 const approach=pursue&&!f.g&&o.juggled?clamp((abs(o.x-f.x)-348)/2350,0,.125):0;
 this.act(f,'atk',(n===(f.g?6:5)?.54:.32)+approach,(n>=4?.15:.105)+approach,{n,pursue,approach});f.chase=0;return true
 }
 if(key==='one'&&!f.cd[0]){
 f.cd[0]=f.g?10:8;
 if(!f.g)this.act(f,'dash',.62,.065);
 else if(f.air)this.act(f,'drop',.53,.19,{height:f.z});
 else this.act(f,'press',.6,.22);
 return true
 }
 if(key==='two'&&!f.cd[1]){
 if(f.air){f.cd[1]=13;this.act(f,'spin',1.07,.13)}
 else this.act(f,'charge',f.g?.38:1.5);
 return true
 }
 return false
 }
 steerDodge(f,x,y){
 const a=f.a;
 if(a?.k!=='dodge'||a.perfect||a.t>.15||a.steered)return;
 const dir=dodgeVector(x,y,f.d);
 Object.assign(a,dir,{steered:true,awaitSwipe:false});
 if(dir.x)f.d=Math.sign(dir.x)
 }
 input(f,key){
 if(this.start(f,key)){f.queue=0;return}
 if(f.a&&interruptible(f.a)&&key!=='dodge'){f.q=key;f.queue=key==='atk'?.34:.26}
 }
 up(f){
 if(!f.air){f.ascent=0;this.emit('takeoff',f)}
 f.air=1.5;f.seq=3;f.vz=0
 }
 win(f,ult=false){if(!this.end)this.end={id:f?.id??-1,art:ult?(f.hawking?2:+f.g):-1}}
 perfect(o){
 if(!precision(o))return false;
 o.a.perfect=true;o.a.crossed=this.behind(o,o.a.ox,o.a.oy);o.wake=protection;o.mp=Math.min(4,o.mp+1);
 o.cd[0]*=.5;o.cd[1]*=.5;o.cd[2]=0;
 this.slow=.43;this.emit('perfect',o);return true
 }
 hurt(f,o,dmg,opts={},a=f.a){
 if(this.end||o.held&&!opts.lock||o.down&&!opts.sweep||o.air&&!opts.high)return false;
 if(this.perfect(o)||protectedNow(o))return false;
 const counter=a?.k==='atk'&&!opts.skill&&!opts.ult&&!opts.grab&&windup(o.a)&&armorOf(o)!==Armor.DIAMOND;
 if(counter){
  if(o.a.k==='charge'&&!this.free)o.cd[1]=o.g?13:12;
  f.mp=Math.min(4,f.mp+1);f.cd.fill(0);recharge(f);
  this.emit('counter',f)
 }
 const armored=!counter&&resists(o,opts);
 if(a){a.hit=true;a.confirm=a.t;if(opts.skill&&!a.award){f.mp=Math.min(4,f.mp+1);a.award=true;f.chase=1.25}}
 if(!o.grace){o.combo=0;o.damage=0}
 const amount=Math.round(dmg*(opts.ult?1:Math.max(.79,1-o.combo*.015)));
 o.hp=Math.max(0,o.hp-amount);o.combo++;o.damage+=amount;o.grace=1.25;o.flash=.14;
 // The grab already guarantees the KO. Let its closing blow cue the finisher.
 if(!o.hp){
 if(opts.lock&&a?.k==='rush'||a?.k==='meteor'&&a.t<2.28)a.lethal=true;
 else this.win(f,opts.ult);
 }
 this.emit('hit',o,amount);this.stop=amount>=400?.076:amount>=145?.052:.029;
 // Contact, damage and meter are resolved even when the defender keeps acting.
 if(armored){o.armorFlash=.17;return true}
 if(o.a?.k==='spin'&&f.held==='spin'){f.held=false;f.juggled=true;f.vz=0}
 o.a=null;o.q='';o.queue=o.chain=o.down=o.air=o.chase=o.hang=0;o.sling=null;
 o.recoil=0;o.stun=opts.stun??.58;o.vx=(opts.push??55)*(o.x>=f.x?1:-1);
 if(opts.pin)o.z=0;
 o.bounce=opts.bounce||0;
 o.vz=opts.vz??0;
 if(!opts.ult&&o.vz>=0&&o.z>0&&!opts.pin){
 // Float a struck airborne target without adding unlimited height.
 o.vz=Math.min(Math.max(o.vz,315),Math.sqrt(Math.max(0,2*1180*(170-o.z))));
 if(o.vz===0)o.hang=.085/weight(o)
 }
 o.juggled=!!(o.z||o.vz);
 if(!opts.ult&&o.damage>4500){
 o.forced=o.juggled=true;o.z=Math.max(2,o.z);o.vz=-890;o.bounce=o.hang=0;o.stun=.4;o.vx=f.d*285;
 this.emit('guard',o)
 }
 return true
 }
 quake(f,a){
 const p=a.power;
 const w={owner:f.id,action:a,x:f.x,y:f.y,d:f.d,p,t:0,front:150,range:440+150*p,depth:68+39*p,step:1};
 this.waves.push(w);
 this.emit('quake',f,p);
 this.advanceWave(w,0)
 }
 advanceWave(w,dt){
 const f=this.f[w.owner],o=this.f[1-w.owner],last=w.front;
 w.t+=dt;
 // The contact band moves with the fault. Its wake stays visible but cannot hit.
 if(last>=w.range)return;
 w.front=Math.min(w.range,150+w.t*1330);
 const inside=(x,y)=>{const dx=(x-w.x)*w.d;return dx>=(dt?last-62:-96)&&dx<=w.front&&abs(y-w.y)<=w.depth};
 if(w.front>=150+w.step*82){
  this.emit('fracture',w,w.step++);
 }
 if(!w.action.hit&&(inside(o.x,o.y)||precision(o)&&inside(o.a.ox,o.a.oy))){
  this.hurt(f,o,450+450*w.p,{skill:true,sweep:true,vz:551+151*w.p,push:60},w.action)
 }
 }
 // The projectile owns its launch lane, facing and travel clock, even if Newton moves.
 advanceShot(s,dt){
 const f=this.f[s.owner],o=this.f[1-s.owner],from=s.travel;
 s.travel=Math.min(airShot.range,from+dt*airShot.speed);
 const inside=(x,y)=>{
  const along=(x-s.x)*s.d;
  // The back of the bolt still covers a fighter stepping through its tip between ticks.
  return along>=Math.max(0,from-18)&&along<=s.travel&&abs(y-s.y)<=airShot.depth
 };
 if(inside(o.x,o.y)||precision(o)&&inside(o.a.ox,o.a.oy)){
  const i=s.action.n-4;
  this.hurt(f,o,[130,160,210][i],{high:true,vz:[375,365,-1180][i],push:79,stun:.54,bounce:i===2?490:0},s.action);
  s.spent=true
 }
 }
 // Fix the return point at release. Neither a moving caster nor the next shot can steer it.
 launchSling(f,o){
 const d=f.d,room=d>0?field.right-f.x:f.x-field.left;
 const peak=Math.min(444,room),wall=room<=444;
 const start=Math.min(170,room);
 o.sling={x:f.x,d,wall,peak,start,t:0,turn:wall?.02+.14*(peak-start)/274:.16,
  end:wall?clamp(peak*.58,98,206):210,z:o.z};
 o.held=false;o.vz=o.vx=0;o.stun=.83;o.juggled=true;o.grace=1.25;
 o.y=f.y;o.x=f.x+d*start
 }
 returnSling(f,dt){
 const s=f.sling,prior=s.t;
 s.t+=dt;
 if(s.wall&&prior<s.turn&&s.t>=s.turn)this.emit('wall',f,1);
 const u=clamp((s.t-s.turn)/(.42-s.turn),0,1);
 const reach=s.t<s.turn?s.start+(s.peak-s.start)*Math.sin(Math.PI*.5*s.t/s.turn):
  s.peak+(s.end-s.peak)*(s.wall?1-(1-u)**2:u*u*(3-2*u));
 const x=s.x+s.d*reach,p=Math.min(1,s.t/.42);
 f.vx=(x-f.x)/dt;f.x=x;f.z=s.z+(129-s.z)*p+47*Math.sin(Math.PI*p);
 if(p>=1){f.sling=null;f.vz=f.vx=0;f.hang=.075}
 }
 attack(f,o,dt){
 const a=f.a;if(!a)return;
 if(f.hawking&&!['escape','dodge'].includes(a.k))return stepHorizon(this,f,o,dt);
 a.t+=dt;const {k,t,len,n}=a,dx=(o.x-f.x)*f.d,dy=abs(f.y-o.y);
 // The short dodge window also tests the original footprint, even if the slide has left reach.
 const near=(w,h,all=false)=>{
 const inside=(x,y)=>abs(y)<=h&&abs(x)<=w&&(all||x>=-34);
 return inside(dx,dy)||precision(o)&&inside((o.a.ox-f.x)*f.d,o.a.oy-f.y)
 };
 const hit=(d,opt={})=>this.hurt(f,o,d,{skill:k!=='atk'&&!['rush','meteor'].includes(k),...opt});
 if(k==='charge'){
 if(f.hold&&t<len)return;
 f.cd[1]=f.g?13:12;
 if(!f.g)this.act(f,'smash',.65,.16,{power:clamp((t-.04)/(len-.04),0,1)});
 else if(t<len)this.act(f,'lift',.62,.17);
 else {this.up(f);if(near(228,98,true))this.act(f,'spin',1.07,.13,{auto:true});else this.act(f,'rise',.26)}
 return
 }
 if(k==='dodge'&&!a.crossed&&(!a.awaitSwipe||t>=.10)){
 // Re-aim during the start of the slide without changing the invulnerability window.
 const ramp=clamp(t/len,0,1),mix=clamp(dt*(1.57+.9*ramp)/Math.max(dt,len-t+dt),0,1);
 const toX=clamp(a.ox+a.x*225,field.left,field.right),toY=clamp(a.oy+a.y*142,field.top,field.bottom);
 f.x+=clamp((toX-f.x)*mix,-1240*dt,1240*dt);
 f.y+=clamp((toY-f.y)*mix,-810*dt,810*dt)
 }
 if(k==='dash'&&t>=a.at&&t<.36&&!a.hit){
 if(t>=(a.trail||0)){this.emit('skid',f);a.trail=t+.06}
 f.x+=f.d*1460*dt;
 if(near(116,55)&&hit(600,{vz:635,push:158}))a.hit=true
 }
 if(k==='drop')f.z=a.height*Math.max(0,1-(t/a.at)**2);
 if(k==='grab'&&t<=.36){
 // Meter was spent at startup. Armor or a dodge can still prevent the lock.
 if(t>=a.at&&near(166,68)&&!o.air&&!o.held&&!o.down&&o.z<=220&&!resists(o,{grab:true})&&!this.perfect(o)&&!protectedNow(o)){
 o.held='rush';o.a=null;o.queue=o.chain=o.air=0;o.z=o.vz=o.vx=o.bounce=o.hang=0;
 this.act(f,'rush',3.58,0,{n:0});return
 }
 if(dx>125)f.x+=f.d*Math.min(445*dt,dx-125);
 if(dx>=0&&dx<310)f.y+=clamp(o.y-f.y,-88*dt,88*dt);
 }else if(k==='grab'&&!a.missed){a.missed=true;this.emit('miss',f)}
 if(k==='atk'&&a.pursue&&t<a.at&&o.grace&&!o.down){
 const step=Math.min(2550*dt,Math.max(0,dx-(f.g?193:107)));
 f.x+=f.d*step;f.y+=clamp(o.y-f.y,-1100*dt,1100*dt)
 }
 if(k==='shift'&&t>=1.28)f.g=true;
 if(k==='rush'){
 if(!a.final){o.x=clamp(f.x+f.d*110,field.left,field.right);o.y=f.y}
 if(t>.2+a.n*.091&&a.n<24){a.n++;hit(55,{lock:true,ult:true,high:true,push:0})}
 if(t>=3.12&&!a.final){
 a.final=true;o.held=false;hit(1180,{ult:true,high:true,push:1300,vz:850});this.emit('impact',o)
 }
 }
 if(k==='meteor'&&a.lethal){
 if(t>=2.28)this.win(f,true);
 return
 }
 if(k==='meteor'&&a.n<6&&t>=a.at+a.n*.6){
 a.n++;hit(500,{ult:true,high:true,sweep:true,stun:.67,vz:145,push:0});this.emit('impact',o)
 }
 if(!a.done&&t>=a.at){
 a.done=true;
 switch(k){
 case 'atk':{
 if(f.g&&n>3){
  const shot={owner:f.id,action:a,x:f.x,y:f.y,z:f.z,d:f.d,travel:0};
  this.shots.push(shot);this.emit('star',f,n);break
 }
 if(n===3&&f.g)this.up(f);
 if(dx>85)f.x+=f.d*Math.min(32,dx-82);
 this.emit('swing',f,n);
 if(near(f.g?256:155,57)){
  const v=(f.g?[0,0,635]:[0,0,0,618,-1450])[n-1];
  hit([90,100,110,150,200][n-1],
   {high:n===4||(n===3&&f.g),vz:v,push:f.g&&n===2?-200:79,stun:.54,bounce:v<0?134:0});
 }
 break}
 case 'smash':this.quake(f,a);break;
 case 'lift':this.emit('wave',f,488);if(near(488,140,true))hit(550,{high:true,vz:705,stun:1.08,push:0});break;
 case 'press':this.emit('pressWave',f);if(near(440,104))hit(700,{grab:true,sweep:true,high:true,pin:true,stun:.98,push:0});break;
 case 'drop':f.z=f.air=0;this.emit('wave',f,285);if(near(285,110,true))hit(805,{sweep:true,high:true,vz:642,push:86});break;
 case 'spin':
 if(near(a.auto?245:375,110,true)){
 const canGrab=!resists(o,{grab:true});
 if(hit(850,{grab:true,high:true,push:0})&&canGrab&&!o.forced){o.held='spin';o.vz=0}
 }
 break;
 }
 }
 if(k==='spin'&&a.hit&&!a.detached&&o.held==='spin'){
 // Leave a landing lane even if the throw starts flush against a wall.
 if(t>.76)f.x+=clamp(clamp(f.x,field.left+124,field.right-124)-f.x,-dt*1190,dt*1190);
 let r=(t-a.at)/.81*Math.PI*2;
 o.x=clamp(f.x+Math.cos(r)*170*f.d,field.left,field.right);o.y=f.y+Math.sin(r)*60;o.z=Math.max(0,f.z+Math.sin(r)*48);
 if(t>=.94)this.launchSling(f,o)
 }
 if(t>=len){
 if(k==='atk'){
 f.chain=(!f.g&&n===4) ? .23 : .51;
 if(f.g&&n===6){f.air=f.z=0;this.emit('skid',f)}else if(f.air)f.air=1.5
 }
 if(k==='escape'){f.safe=0;f.escapeSafe=false;f.wake=protection}
 if(k==='spin'||k==='rise')this.up(f);
 if(k==='meteor')f.z=f.air=0;
 f.a=null;
 }
 }
 botAction(f,key){
 if(key==='dodge'&&!abilityRoll(this.level.defend))return false;
 const launched=this.start(f,key);
  // Leave room for the opponent to act after a committed move on lower tiers.
  if(launched&&key!=='dodge'&&this.level.reset){
   f.restUntil=this.t+f.a.len+this.level.reset*(key==='atk'?.38:1)
  }
  return launched
 }
 ai(f,o,dt){
 if(f.hawking)return planHorizon(this,f,o,dt);
 // Decide once per visible charge, without reacting to a cast behind the bot.
 if(o.hawking&&o.a?.k==='horizon'&&o.a.t>.23&&f.seenCast!==o.a){
  f.seenCast=o.a;f.slipAt=(o.x-f.x)*f.d>0&&Math.random()<.7*this.level.defend?.32+Math.random()*.32:Infinity
 }
 if(!f.a&&!f.stun&&!f.held&&o.hawking&&o.a?.k==='horizon'&&o.a.t>f.slipAt&&o.a.t<1.31&&abs(f.y-o.y)<80){
  f.dx=0;f.dy=o.y<540?1:-1;
  if(o.a.done&&!f.cd[2]&&abs(f.x-o.x)<o.a.travel+150)this.botAction(f,'dodge');return
 }
 // Commit to a short footwork plan. Decisions read visible actions, never buffered inputs.
 const mind=f.mind??={until:0,plan:'',side:1};
 const dx=o.x-f.x,dy=o.y-f.y,r=abs(dx),lane=abs(dy),toward=Math.sign(dx)||f.d;
 const gap=f.g?212:123,wall=f.x<field.left+90&&toward>0||f.x>field.right-90&&toward<0;
 const side=o.y<541?1:-1;
 const plan=(name,duration,flank=side)=>{
  mind.plan=name;mind.until=this.t+duration;mind.side=flank
 };
 const walk=(dir,targetY=f.y)=>{
  f.dx=dir;f.dy=abs(targetY-f.y)>10?Math.sign(targetY-f.y):0
 };
 const withdraw=(space)=>{
  if(wall&&r<space)walk(lane>72?toward:0,o.y+side*125);
  else walk(r<space?-toward:0,o.y+side*107)
 };
 if(f.a?.k==='charge'){
  f.hold=f.a.t<mind.release;
  return
 }
 f.hold=0;
 if(!botDecision(this,f,o,dt))return;
 walk(0);
 const active=o.a,move=active?.k;
 const canBreak=!o.cd[2]&&o.mp>0;
 const canEvade=!f.cd[2]&&f.mp>0;
 const winning=f.hp>o.hp+700,urgent=!this.train&&this.time<12&&!winning;
 const go=key=>{if(!this.botAction(f,key))return false;mind.until=0;return true};
 const second=(hold=0)=>{mind.release=hold;f.hold=hold>0;return go('two')};
 if(f.stun||f.held){
  // Keep the shared cooldown for a committed string, launcher or a dangerous low-HP hit.
  if(canEvade&&f.held!=='rush'&&
    (f.held==='spin'||move==='meteor'||f.hp<1650||f.combo>=3||f.damage>=600||f.juggled&&f.combo>=2)){
   if(go('dodge'))plan('reset',.77)
  }
  return
 }
 if(f.a?.k==='escape'){withdraw(315);return}
 if(f.a&&!f.air){
  // Commit resources only after confirming a real opening.
  if(f.a.k==='atk'&&f.a.hit&&f.a.t>=f.a.confirm+.07&&o.stun&&!protectedNow(o)&&o.cd[2]>0){
   if(f.mp===4&&!change(f)&&r<150&&lane<55){go('ult');return}
   if(!f.g&&!f.cd[1]&&f.a.n>=2&&r<400&&lane<63)second()
  }
  return
 }
 const protectedFoe=protectedNow(o)||o.down;
 const stagger=o.stun>0||o.juggled;
 const armor=armorOf(o);
 const punish=active&&!active.hit&&active.t>(move==='dash'?.36:active.at)&&
   ['atk','smash','press','lift','grab','drop','spin','dash'].includes(move);
 // Learn only from actions that were actually visible. Decay old habits over time.
 const attention=r<670&&!f.stun&&!f.held;
 const facing=(f.x-o.x)*o.d>0;
 if(attention&&active&&active!==mind.seen){
  mind.seen=active;
  if(['atk','dash','charge','dodge','escape','press','lift'].includes(move)){
   mind.aggression=.7*(mind.aggression||0)+.3*Number(move==='atk'||move==='dash');
   mind.evades=.68*(mind.evades||0)+.32*Number(move==='dodge'||move==='escape');
   mind.reserve=Math.random()<.66
  }
 }
 const threat=attention&&facing&&active&&!active.hit;
 const swing=attention&&move==='charge'&&!o.g&&r<570;
 const danger=this.waves.find(w=>w.owner===o.id&&!w.action.hit&&w.front<w.range&&
  (f.x-w.x)*w.d<=w.range&&abs(f.y-w.y)<w.depth+4&&(f.x-w.x)*w.d>w.front);
 const canJab=!o.air&&r<(f.g?245:147)&&lane<53;
 const slip=()=>{
  walk(0,o.y+side*132);
  if(go('dodge')){plan('punish',.55);return true}
  return false
 };
 if(!f.a&&!protectedFoe&&!f.air){
  // A committed charge gives enough warning to interrupt with a normal.
  if(canJab&&windup(active)&&move==='charge'&&active.t>.095&&active.len-active.t>.11){
   go('atk');return
  }
  if(danger){
   const timeToHit=((f.x-danger.x)*danger.d-danger.front)/1330;
   if(timeToHit<=.115&&!f.cd[2]&&mind.reserve&&slip())return;
   walk(0,danger.y+(danger.y<541?1:-1)*140);return
  }
  if(move==='charge'&&active.t<=.095&&!o.air){walk(0);return}
  if(swing&&active.t>.14){
   if(lane<100){withdraw(445);return}
   walk(r>165?toward:0,o.y+side*128);return
  }
  if(threat&&move==='dash'&&active.t>.08&&active.t<.32&&r<370&&lane<63&&
     !f.cd[2]&&mind.reserve&&!f.g&&slip())return;
  if(threat&&move==='press'&&active.t>.11&&active.t<.22&&r<430&&lane<97&&!f.cd[2]&&slip())return;
 }
 if(f.a){walk(r<168?-toward:r>300?toward:0,o.y);return}
 if(change(f)&&f.mp>=2){go('ult');return}
 // Avoid trading into invulnerability or a live ultimate, and don't spend on a knockdown.
 if(protectedFoe||armor===Armor.DIAMOND&&move!=='horizon'){
  if(move==='meteor'&&f.g&&f.mp===4&&!protectedFoe){go('ult');return}
  withdraw(f.g?490:380);plan('reset',.16);return
 }
 if(mind.plan==='reset'&&this.t<mind.until){withdraw(330);return}
 if(f.mp===4){
  if(f.g&&(!canBreak||stagger||o.hp<=2000||urgent||r>490)){go('ult');return}
  if(!f.g&&!o.air&&lane<59&&r<(stagger||punish?236:148)&&
     (stagger||punish||armor||o.hp<=2500||urgent)){go('ult');return}
 }
 if(f.air){
  if(!f.cd[1]&&r<335&&lane<92&&(armor||!canBreak||stagger)){second();return}
  if(!f.cd[0]&&r<238&&lane<90&&armor!==Armor.SUPER){go('one');return}
  walk(r<155&&!wall?-toward:r>300?toward:0,o.y);
  if(lane<=airShot.depth&&r<airShot.range-18)go('atk');
  return
 }
 // Grab through super armor. A classic fighter must leave the attack lane instead.
 if(armor===Armor.SUPER||o.air){
  if(f.g&&r<430&&lane<100&&!f.cd[0]&&(!facing||move!=='dash'||r>375||active.t>.30||f.wake>.25)){go('one');return}
  if(f.g&&o.air&&r<465&&lane<132&&!f.cd[1]&&!armor){second();return}
  if(lane<63&&r<435&&!f.cd[2]&&(!canEvade||f.hp<2600||wall)){
   walk(0,o.y+side*130);go('dodge');return
  }
  withdraw(285);return
 }
 // Convert real openings. Save long cooldowns when the opponent still has an escape.
 if(stagger||punish||armor===Armor.HARD){
  if(f.g&&r<424&&lane<95&&!f.cd[0]&&(armor||r>245||!canBreak)){go('one');return}
  if(!f.cd[1]&&r<(f.g?465:414)&&lane<(f.g?134:63)&&(armor||!canBreak||punish)){
   second(!f.g&&stagger&&o.stun>.43?.18:0);return
  }
  if(!f.g&&!f.cd[0]&&lane<51&&r<480&&(r>150||armor)){go('one');return}
  if(!armor&&lane<53&&r<gap+30){go('atk');return}
  if(armor){withdraw(245);return}
  walk(r>gap?toward:0,o.y);return
 }
 if(threat&&move==='atk'&&!active.done&&lane<49&&r<(o.g?266:179)&&!f.cd[0]&&active.t>.073){withdraw(265);return}
 // Pick one plan and keep it long enough to be readable. Don't roll a skill every tick.
 if(this.t>=mind.until){
  const roll=Math.random(),cautious=!urgent&&(winning||!canEvade||canBreak);
  const hunter=(mind.aggression||0)>.48;
  const patient=winning&&this.time<18&&!this.train;
  const choice=wall||urgent||!canBreak&&!winning?'close':
   patient&&r>315?'guard':r>630?'return':
   !facing&&r<315?'punish':
   (mind.evades||0)>.35&&canBreak?'feint':
   roll<(cautious?.29:.12)?'bait':roll<(cautious?.55:.33)?'flank':'close';
  const next=mind.plan==='bait'||mind.plan==='flank'||mind.plan==='feint';
  plan(next&&!patient?'close':hunter&&!urgent&&!wall?'flank':choice,.48+Math.random()*.47);
  mind.commit=!canBreak||urgent||o.cd[0]>0||!facing||roll>.81;
 }
 const stance=mind.plan;
 if(stance==='guard'){walk(r<372?-toward:0,539);return}
 if(stance==='return'&&r>540){walk(toward,o.y);return}
 if(stance==='feint'){
  if(mind.until-this.t>.31&&r>175)walk(toward,o.y);
  else withdraw(314);
  return
 }
 if(stance==='bait'){
  if(r<258)withdraw(257);else walk(r>361?toward:0,o.y+mind.side*69);
  return
 }
 if(stance==='flank'){
  // Cross the opponent's line only at the end of a sidestep.
  const end=mind.until-this.t<.23;
  walk(r>(end?gap:gap+47)?toward:0,end?o.y:o.y+mind.side*110);
  return
 }
 if(canJab){
  if(!f.cd[1]&&!canBreak&&!facing&&Math.random()<.45)second(f.g?.4:0);
  else go('atk');
  return
 }
 // Lead a moving opponent. Prefer normals when the enemy can break a long combo.
 const lead=o.moving?moveScale(o)*.22*this.level.lead:0;
 const likelyY=abs(dy+o.dy*moveSpeed.y*lead);
 const closing=r+toward*o.dx*moveSpeed.x*lead;
 const commit=mind.commit||stance==='punish'||!facing;
 if(!f.g&&closing>247&&closing<405&&likelyY<51&&!f.cd[1]&&
    (f.cd[0]||!canBreak)&&commit){second(0);return}
 if(f.g&&closing<456&&likelyY<125&&!f.cd[1]&&(likelyY>66||!canBreak)&&commit){second();return}
 if(!f.cd[0]&&closing>(f.g?232:181)&&closing<(f.g?397:471)&&likelyY<(f.g?83:37)&&commit){go('one');return}
 walk(r>gap?toward:0,o.y)
 }
 tick(dt){
 if(this.end)return;
 if(this.slow>0){const wallTime=dt;dt*=.29+.71*(1-this.slow/.43)**3;this.slow=Math.max(0,this.slow-wallTime)}
 if(this.stop>0){this.stop-=dt;return}
 const cast=this.f.find(f=>f.a?.k==='silence');
 if(cast){stepSilence(this,cast,dt);return}
 for(const f of this.f)if(f.wells.length){updateWells(this,f,dt);if(this.end)return}
 this.t+=dt;if(!this.train&&!this.f.some(f=>f.a?.lethal)&&(this.time-=dt)<=0){let [p,b]=this.f;this.win(p.hp===b.hp?null:p.hp>b.hp?p:b);return}
 if(this.shots.length){
  for(const s of this.shots){this.advanceShot(s,dt);if(this.end)return}
  this.shots=this.shots.filter(s=>!s.spent&&s.travel<airShot.range)
 }
 if(this.waves.length){
 for(const wave of this.waves){this.advanceWave(wave,dt);if(this.end)return}
 this.waves=this.waves.filter(w=>w.t<1.03)
 }
 for(const f of this.f){
 const o=this.f[1-f.id];
 if(this.bot&&f.id&&!f.down&&!f.rising)this.ai(f,o,dt);
 for(let j=0;j<3;j++)f.cd[j]=this.free&&j<2?0:Math.max(0,f.cd[j]-dt);
 if(f.hawking&&f.stock<2&&!f.cd[0]){
  if(this.free)recharge(f);
  else if(++f.stock<2)f.cd[0]=horizon.stock
 }
 for(let name of ['armorFlash','flash','stun','safe','wake','grace','chain','queue','chase'])f[name]=Math.max(0,f[name]-dt);
 f.recoil+=dt;
 if(!f.safe)f.escapeSafe=false;
 if(f.held||!f.hp)continue;
 if(f.down){
 f.down=Math.max(0,f.down-dt);
 if(!f.down){f.rising=.4;f.grace=0;this.emit('recover',f)}
 continue
 }
 if(f.rising){
 f.rising=Math.max(0,f.rising-dt);
 if(!f.rising)f.wake=protection;
 continue
 }
 if(f.air){
 f.ascent+=dt;
 const a=f.a,landing=a?.k==='meteor'||a?.k==='atk'&&a.n===6;
 if(!a)f.air=Math.max(0,f.air-dt);
 const u=clamp(f.ascent/.38,0,1),v=clamp((landing?a.len-a.t:a?1:f.air)/.31,0,1);
 if(a?.k!=='drop')f.z=(174+5*Math.sin(5.5*(f.ascent-.38)))*u*u*(3-2*u)*v*v*(3-2*v);
 if(!f.air){f.seq=0;this.emit('skid',f)}
 }else if(f.sling){this.returnSling(f,dt)}else if(f.z||f.vz){
 const w=f.juggled?weight(f):1;
 if(f.hang>0)f.hang=Math.max(0,f.hang-dt);
 else{
 const old=f.vz;
 f.vz-=dt*(f.juggled?1180*w:1810);f.z+=f.vz*dt;
 if(old>0&&f.vz<=0&&f.juggled&&f.z>28){f.hang=.115/w;f.vz=0}
 }
 if(f.z>0)f.stun=Math.max(f.stun,.02);
 if(f.z<=0){
 f.z=f.vz=0;
 if(f.bounce){
 this.emit('slam',f,1);f.vz=f.bounce;f.bounce=0;f.stun=.4
 }else if(f.juggled&&o.a?.k!=='meteor'&&o.a?.k!=='rush'){
 this.emit('land',f,1);f.down=1.5;f.stun=f.vx=f.hang=0;f.juggled=false;
 f.safe=f.forced?1.5:0;f.forced=false;continue
 }else{f.juggled=false;if(!f.grace)f.stun=0}
 }
 }
 if(f.vx&&!f.sling){f.x+=f.vx*dt;f.vx*=Math.exp(-dt*5)}
 f.moving=false;
 if(!f.stun&&!f.down&&!f.held){
 const recovering=escapeRecovery(f);
 if(!f.a||recovering)orient(f);
 if(f.queue&&this.start(f,f.q))f.queue=0;
 if((!f.a||f.a.k==='rise')&&f.auto)this.start(f,'atk');
 if((!f.a||recovering||f.air&&['atk','spin','rise','meteor'].includes(f.a.k))&&(f.dx||f.dy)){
 const stride=dt*moveScale(f);
 const x=clamp(f.x+f.dx*moveSpeed.x*stride,field.left,field.right);
 const y=clamp(f.y+f.dy*moveSpeed.y*stride,field.top,field.bottom);
 // Step cadence is independent of movement tuning. Do not cycle against a wall.
 const moved=Math.hypot((x-f.x)/moveSpeed.x,(y-f.y)/moveSpeed.y);
 f.x=x;f.y=y;f.moving=moved>1e-8;
 if(!f.air)f.walk+=1.65*moved;
 }
 }
 this.attack(f,o,dt);
 if(f.a?.k==='silence')return;
 f.x=clamp(f.x,field.left,field.right);f.y=clamp(f.y,field.top,field.bottom);
 if(this.end)return;
 }
 const [p,b]=this.f;
 if(!p.held&&!b.held&&abs(p.y-b.y)<41&&abs(p.z-b.z)<72&&abs(p.x-b.x)<89){
 let n=(89-abs(p.x-b.x))*(p.x>b.x?1:-1)/2;p.x=clamp(p.x+n,field.left,field.right);b.x=clamp(b.x-n,field.left,field.right)
 }
 }
}
if(typeof module!=='undefined')module.exports={Battle,difficulties,horizon,influence,addWell,field,maxHp,dodgeCD,protection,airShot,change,Armor,armorOf,resists};
