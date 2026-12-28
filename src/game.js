'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), abs=Math.abs;
const form=f=>f.g?'万有引力':'经典力学';
const change=f=>!f.g&&f.hp<5000;
const moveSpeed={x:490,y:280};
const escapeRecovery=f=>f.a?.k==='escape'&&f.a.t>=f.a.at;
const moveScale=f=>(escapeRecovery(f)?.7:f.air?.85:1)/Math.max(1,Math.hypot(f.dx,f.dy));
const protectedNow=f=>f.safe>0||f.wake>0||f.rising>0||f.forced;
const weight=f=>f.damage>=3500?2.28:f.damage>=2500?1.48:f.damage>=1500?1.18:1;
const skills=['dash','smash','press','drop','lift','spin'];
// Armor belongs to the current move; chaining into a new move replaces it immediately.
const Armor=Object.freeze({NONE:'',HARD:'硬体',SUPER:'霸体',DIAMOND:'金刚体'});
const moveArmor=Object.freeze({
 ...Object.fromEntries([...skills,'charge','rise'].map(k=>[k,Armor.HARD])),
 dash:Armor.SUPER,
 grab:Armor.DIAMOND,rush:Armor.DIAMOND,meteor:Armor.DIAMOND,shift:Armor.DIAMOND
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
const windup=a=>!!a&&!a.done&&!a.hit&&(a.k==='charge'||skills.includes(a.k)&&a.t<a.at);
const precision=f=>f.a?.k==='dodge'&&f.a.eligible&&!f.a.perfect&&f.a.t<=perfectWindow+1e-8&&!f.wake&&!f.forced;
const orient=f=>{if(abs(f.dx)>Math.max(.18,.42*abs(f.dy)))f.d=Math.sign(f.dx)};
function dodgeVector(x,y,d){
 if(Math.hypot(x,y)<.15)return {x:-d,y:0};
 if(abs(x)<=.42*abs(y))return {x:0,y:Math.sign(y)};
 if(abs(y)<=.42*abs(x))return {x:Math.sign(x),y:0};
 return {x:Math.sign(x)*Math.SQRT1_2,y:Math.sign(y)*Math.SQRT1_2}
}
const interruptible=a=>a.k==='atk'||skills.includes(a.k);
const labels={dash:'惯性冲撞',charge:'蓄力',smash:'动量爆发',press:'重力压制',drop:'重力坠落',lift:'失重',rise:'升空',spin:'引力弹弓',shift:'苹果落下之时',grab:'擒抱',rush:'绝对作用力',meteor:'天体坠落',escape:'脱身',dodge:'闪避'};
const titles=['力能改变物体的状态，这在你身上得到了很好的印证','你看，苹果已经落下了'];
function fighter(id){
 return {id,x:id?854:426,y:530,z:0,d:id?-1:1,g:false,air:0,hp:10000,mp:2,cd:[0,0,0],a:null,practiceArmor:Armor.NONE,armorFlash:0,walk:0,moving:false,
 stun:0,down:0,rising:0,wake:0,bounce:0,hang:0,forced:false,juggled:false,chase:0,ascent:0,recoil:0,
 vx:0,vz:0,safe:0,escapeSafe:false,held:false,combo:0,damage:0,grace:0,wall:false,seq:0,chain:0,flash:0,dx:0,dy:0,auto:false,hold:0,q:'',queue:0,think:0};
}
class Battle{
 constructor(train=false,fx=()=>{}){
 this.slow=0;this.waves=[];this.f=[fighter(0),fighter(1)];this.train=train;this.bot=!train;this.free=false;this.fx=fx;this.time=90;this.t=0;this.stop=0;this.end=null;
 }
 emit(k,f,v=0){this.fx(k,f,v)}
 act(f,k,len,at=0,data={}){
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
 const target=clamp(o.x-o.d*118,62,1218);
 this.emit('blink',f,target);
 if((o.x-target)*o.d<89)o.x=target+o.d*89;
 f.x=target;f.y=o.y;f.d=o.d;
 return true
 }
 start(f,key){
 if(this.end||!f.hp||f.rising||f.forced||f.down)return false;
 const o=this.f[1-f.id],a=f.a;
 if(key==='dodge'){
 if(f.cd[2]>0||f.held==='rush'||a||f.down>0)return false;
 const hurt=f.held||f.stun>0;
 if(hurt&&f.mp<1)return false;
 if(hurt){
 f.mp--;f.stun=0;f.held=false;f.vz=f.vx=f.z=f.air=f.hang=f.bounce=0;f.grace=0;f.wall=f.juggled=false;
 if(o.a?.k==='spin')o.a.detached=true;
 this.behind(f);
 f.queue=0;f.q='';this.act(f,'escape',.58,.26);f.safe=.6;f.escapeSafe=true;
 }else{
 const dir=dodgeVector(f.dx,f.dy,f.d);
 if(dir.x&&abs(f.dx)>.15)f.d=Math.sign(dir.x);
 this.act(f,'dodge',.31,0,{...dir,ox:f.x,oy:f.y,eligible:!protectedNow(f)});f.safe=.33;
 }
 f.cd[2]=15;return true
 }
 if(f.stun||f.held||f.down)return false;
 if(a&&!(a.k==='rise'&&key==='atk')){
 // Only another skill can cut a confirmed hit's recovery. Complete grabs first.
 if(!interruptible(a)||!a.hit||a.t<(a.confirm??a.at)+.055||o.held||!['one','two','ult'].includes(key)||key==='ult'&&change(f))return false;
 if(key==='one'&&f.cd[0]||key==='two'&&f.cd[1]||key==='ult'&&f.mp<4)return false;
 if(a.k==='spin')this.up(f);
 if(a.k==='atk'&&a.n===6)f.air=f.z=0
 }
 if(this.bot&&f.id)f.d=Math.sign(o.x-f.x)||f.d;
 else orient(f);
 if(key==='ult'){
 if(change(f)){
 if(f.mp<2)return false;
 f.mp-=2;f.cd[0]/=2;f.cd[1]/=2;this.act(f,'shift',2.2);f.safe=2.21;return true
 }
 if(f.mp<4)return false;
 if(f.g){f.mp-=4;this.act(f,'meteor',4.25,.85,{n:0,fly:!!f.air})}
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
 win(f,ult=false){if(!this.end)this.end={id:f?.id??-1,art:ult?+f.g:-1}}
 perfect(o){
 if(!precision(o))return false;
 o.a.perfect=true;o.a.crossed=this.behind(o,o.a.ox,o.a.oy);o.wake=1.5;o.mp=Math.min(4,o.mp+1);
 o.cd[0]*=.5;o.cd[1]*=.5;o.cd[2]=0;
 this.slow=.43;this.emit('perfect',o);return true
 }
 hurt(f,o,dmg,opts={},a=f.a){
 if(this.end||o.held&&!opts.lock||o.down&&!opts.sweep||o.air&&!opts.high)return false;
 if(this.perfect(o)||protectedNow(o))return false;
 f.wake=0;
 const counter=a?.k==='atk'&&!opts.skill&&!opts.ult&&!opts.grab&&windup(o.a)&&armorOf(o)!==Armor.DIAMOND;
 if(counter){
  if(o.a.k==='charge'&&!this.free)o.cd[1]=o.g?13:12;
  f.mp=Math.min(4,f.mp+1);f.cd.fill(0);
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
 o.a=null;o.q='';o.queue=o.chain=o.down=o.air=o.chase=o.hang=0;o.wall=false;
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
 attack(f,o,dt){
 const a=f.a;if(!a)return;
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
 const toX=clamp(a.ox+a.x*225,62,1218),toY=clamp(a.oy+a.y*142,461,621);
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
 // The throw is a direct lock, so check armor before spending meter.
 if(t>=a.at&&near(166,68)&&!o.air&&!o.held&&!o.down&&o.z<=220&&!resists(o,{grab:true})&&!this.perfect(o)&&!protectedNow(o)){
 f.mp-=4;f.wake=0;o.held='rush';o.a=null;o.queue=o.chain=o.air=0;o.z=o.vz=o.vx=o.bounce=o.hang=0;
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
 if(!a.final){o.x=clamp(f.x+f.d*110,62,1218);o.y=f.y}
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
 let far=f.g&&n>3,reach=far?810:f.g?256:155;
 if(n===3&&f.g)this.up(f);
 if(!far&&dx>85)f.x+=f.d*Math.min(32,dx-82);
 if(far)this.emit('star',f,n);else this.emit('swing',f,n);
 if(near(reach,far?90:57)){
 const launch=f.g?[0,0,635,375,365,-1180]:[0,0,0,618,-1450];
 const v=launch[n-1];
 hit((f.g?[90,100,110,130,160,210]:[90,100,110,150,200])[n-1],
 {high:far||n===4||(n===3&&f.g),vz:v,push:f.g&&n===2?-200:79,stun:.54,
 bounce:v<0?(f.g?490:134):0});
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
 let r=(t-a.at)/.81*Math.PI*2;
 o.x=clamp(f.x+Math.cos(r)*170*f.d,62,1218);o.y=f.y+Math.sin(r)*60;o.z=Math.max(0,f.z+Math.sin(r)*48);
 if(t>=.94){o.held=false;o.vx=1620*f.d;o.vz=255;o.stun=.83;o.wall=o.juggled=true;o.grace=1.25}
 }
 if(t>=len){
 if(k==='atk'){
 f.chain=(!f.g&&n===4) ? .23 : .51;
 if(f.g&&n===6){f.air=f.z=0;this.emit('skid',f)}else if(f.air)f.air=1.5
 }
 if(k==='escape'){f.safe=0;f.escapeSafe=false;f.wake=1.5}
 if(k==='spin'||k==='rise')this.up(f);
 if(k==='meteor')f.z=f.air=0;
 f.a=null;
 }
 }
 ai(f,o,dt){
 // Commit to a short footwork plan. Decisions read visible actions, never buffered inputs.
 const mind=f.mind??={until:0,plan:'',side:1};
 const dx=o.x-f.x,dy=o.y-f.y,r=abs(dx),lane=abs(dy),toward=Math.sign(dx)||f.d;
 const gap=f.g?212:123,wall=f.x<152&&toward>0||f.x>1128&&toward<0;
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
 f.think-=dt;if(f.think>0)return;
 f.think=.105+Math.random()*.085;
 walk(0);
 const active=o.a,move=active?.k;
 const canBreak=!o.cd[2]&&o.mp>0;
 const canEvade=!f.cd[2]&&f.mp>0;
 const winning=f.hp>o.hp+700,urgent=!this.train&&this.time<12&&!winning;
 const go=key=>{if(!this.start(f,key))return false;mind.until=0;return true};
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
 if(f.a){walk(r<355?-toward:r>665?toward:0,o.y);return}
 if(change(f)&&f.mp>=2){go('ult');return}
 // Avoid trading into invulnerability or a live ultimate, and don't spend on a knockdown.
 if(protectedFoe||armor===Armor.DIAMOND){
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
  walk(r<380&&!wall?-toward:r>650?toward:0,o.y);
  if(lane<=75&&r<770)go('atk');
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
 if(stance==='return'){walk(toward,530);return}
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
 const lead=o.moving?moveScale(o)*.22:0;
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
 this.t+=dt;if(!this.train&&!this.f.some(f=>f.a?.lethal)&&(this.time-=dt)<=0){let [p,b]=this.f;this.win(p.hp===b.hp?null:p.hp>b.hp?p:b);return}
 if(this.waves.length){
 for(const wave of this.waves){this.advanceWave(wave,dt);if(this.end)return}
 this.waves=this.waves.filter(w=>w.t<1.03)
 }
 for(const f of this.f){
 const o=this.f[1-f.id];
 if(this.bot&&f.id&&!f.down&&!f.rising)this.ai(f,o,dt);
 for(let j=0;j<3;j++)f.cd[j]=this.free&&j<2?0:Math.max(0,f.cd[j]-dt);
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
 if(!f.rising)f.wake=1.5;
 continue
 }
 if(f.air){
 f.ascent+=dt;
 const a=f.a,landing=a?.k==='meteor'||a?.k==='atk'&&a.n===6;
 if(!a)f.air=Math.max(0,f.air-dt);
 const u=clamp(f.ascent/.38,0,1),v=clamp((landing?a.len-a.t:a?1:f.air)/.31,0,1);
 if(a?.k!=='drop')f.z=(174+5*Math.sin(5.5*(f.ascent-.38)))*u*u*(3-2*u)*v*v*(3-2*v);
 if(!f.air){f.seq=0;this.emit('skid',f)}
 }else if(f.z||f.vz){
 const w=f.juggled?weight(f):1;
 if(f.hang>0)f.hang=Math.max(0,f.hang-dt);
 else{
 const old=f.vz;
 f.vz-=dt*(f.juggled?1180*w:1810);f.z+=f.vz*dt;
 if(old>0&&f.vz<=0&&f.juggled&&f.z>28){f.hang=.115/w;f.vz=0}
 }
 if(f.z>0)f.stun=Math.max(f.stun,.02);
 if(f.z<=0){
 f.z=f.vz=0;f.wall=false;
 if(f.bounce){
 this.emit('slam',f,1);f.vz=f.bounce;f.bounce=0;f.stun=.4
 }else if(f.juggled&&o.a?.k!=='meteor'&&o.a?.k!=='rush'){
 this.emit('land',f,1);f.down=1.5;f.stun=f.vx=f.hang=0;f.juggled=false;
 f.safe=f.forced?1.5:0;f.forced=false;continue
 }else{f.juggled=false;if(!f.grace)f.stun=0}
 }
 }
 if(f.vx){f.x+=f.vx*dt;f.vx*=Math.exp(-dt*(f.wall?.44:5));
 if(f.wall&&(f.x<=62||f.x>=1218)){f.x=clamp(f.x,62,1218);f.vx*=-.71;f.vz=245;f.wall=false;this.emit('wall',f,1)}}
 f.moving=false;
 if(!f.stun&&!f.down&&!f.held){
 const recovering=escapeRecovery(f);
 if(!f.a||recovering)orient(f);
 if(f.queue&&this.start(f,f.q))f.queue=0;
 if((!f.a||f.a.k==='rise')&&f.auto)this.start(f,'atk');
 if((!f.a||recovering||f.air&&['atk','spin','rise','meteor'].includes(f.a.k))&&(f.dx||f.dy)){
 const stride=dt*moveScale(f);
 f.x+=f.dx*moveSpeed.x*stride;f.y+=f.dy*moveSpeed.y*stride;
 // One eight-frame run cycle covers about 188 horizontal units at full stride.
 f.walk+=Math.hypot(f.dx,f.dy)*moveSpeed.x*stride/188;f.moving=true;
 }
 }
 this.attack(f,o,dt);
 f.x=clamp(f.x,62,1218);f.y=clamp(f.y,461,621);
 if(this.end)return;
 }
 const [p,b]=this.f;
 if(!p.held&&!b.held&&abs(p.y-b.y)<41&&abs(p.z-b.z)<72&&abs(p.x-b.x)<89){
 let n=(89-abs(p.x-b.x))*(p.x>b.x?1:-1)/2;p.x=clamp(p.x+n,62,1218);b.x=clamp(b.x-n,62,1218)
 }
 }
}
if(typeof module!=='undefined')module.exports={Battle,change,Armor,armorOf,resists};

const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
'use strict';
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),pi=Math.PI,tau=pi*2;
const ink='#101c34',gold='#fbd484',paper='#fff3d1',white='#fff',blue='#42cfff',red='#ff674e';
const images={},pointers=new Map(),keys=new Set(),joy={x:144,y:559};
let scene='menu',game,flash=0,shake=0,cam=640,zoom=1,fx=[],hot=[],sound=true,audio,time=0,last=0,freeze=0,intro=0;
const controls=[['atk',1162,602,77,'J'],['one',990,609,57,'K'],['two',1042,473,56,'L'],['ult',1183,419,62,'U'],['dodge',864,610,51,'I']];
const bind={j:'atk',k:'one',l:'two',u:'ult',i:'dodge'};
// One shared mix bus. Control stacked transients during hit stop.
let bus;
function mixer(){
 if(bus)return bus;
 bus=audio.createGain();bus.gain.value=.88;
 const low=audio.createBiquadFilter(),lim=audio.createDynamicsCompressor();
 low.type='lowpass';low.frequency.value=6600;
 lim.threshold.value=-15;lim.knee.value=9;lim.ratio.value=5;lim.attack.value=.002;lim.release.value=.105;
 bus.connect(low);low.connect(lim);lim.connect(audio.destination);
 // Short, progressively darker early reflections, parallel to dry impacts.
 for(const [ms,gain,cut] of [[19,.29,3100],[37,.22,1900],[71,.16,1350],[113,.12,890]]){
 const d=audio.createDelay(),wet=audio.createGain(),eq=audio.createBiquadFilter();
 d.delayTime.value=ms/1000;wet.gain.value=gain;eq.type='lowpass';eq.frequency.value=cut;
 bus.connect(d);d.connect(eq);eq.connect(wet);wet.connect(lim);
 }
 return bus
}
function tone(hz=160,dur=.16,loud=.08){
 if(!sound||!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 const high=hz>300;
 osc.type='sine';osc.frequency.setValueAtTime(hz*(.958+Math.random()*.08),t);
 osc.frequency.exponentialRampToValueAtTime(hz*(high?.99:.42),t+dur*(high?.95:.32));
 gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(loud*(high?.36:1),t+(high?.039:.003));
 gain.gain.exponentialRampToValueAtTime(.0001,t+dur);osc.connect(gain);gain.connect(mixer());osc.start(t);osc.stop(t+dur)
}
function unlock(){try{if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();if(audio.state!=='running')audio.resume()}catch{}}
function event(k,f,v){
 combatFeedback(k,f,v);
 if(k==='fracture')return;
 if(k==='hit'||k==='impact'){
 shake=Math.max(shake,k==='impact'?13:v>370?8:3);
 if(v>900)flash=.035;
 }
 if(k==='hit')tone(94+(f.combo%4)*11+Math.random()*26,v>=380?.36:.115,v>=380?.29:.12);
 if(k==='shift'||k==='meteor')noiseBurst(k==='meteor'?1.82:1.38,k==='meteor'?680:2380,.48,.54);
 if(k==='star'||k==='takeoff'||k==='lift'||k==='spin'||k==='drop'||k==='press')noiseBurst(.49,k==='takeoff'?960:2090,.24,.096);
 if(k==='dodge'||k==='grab'||k==='escape')noiseBurst(.26,1140,.32,.063);
 const target=game.f[1-f.id],src=k==='hit'?target:f;
 if(k==='counter'){noiseBurst(.16,1860,.25);tone(245,.18,.26);tone(607,.17,.23)}
 if(k==='perfect'){noiseBurst(.45,2920,.16);tone(618,.38,.23);tone(930,.5,.17)}
 const life=({blink:.34,counter:.8,perfect:.94,hit:.46,swing:.24,wave:.88,impact:.7,star:.29,pressWave:.8,miss:.65,escape:.46,takeoff:.65,slam:.48,land:.41,wall:.43,skid:.2})[k];
 if(life)fx.push({k,x:f.x,y:f.y,z:f.z,d:src.d,v,t:0,id:f.id,serial:f.combo,g:src.g,skill:src.a?.k,life,tx:target.x,ty:target.y-target.z-112});
}
function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function path(points,fill,stroke,width=1){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function ring(x,y,r,h,color,width=2,fill=null,angle=0,end=tau){
 c.beginPath();c.ellipse(x,y,r,h,angle,0,end);
 if(fill){c.fillStyle=fill;c.fill()}if(color){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
}
function txt(s,x,y,size=20,color=white,align='center',serif=false,weight=700){
 c.fillStyle=color;c.textBaseline='middle';c.textAlign=align;c.font=weight+' '+size+'px '+(serif?'Georgia,STKaiti,KaiTi,SimSun,serif':'Arial,"Microsoft YaHei",sans-serif');c.fillText(s,x,y)
}
function grad(y,end,a,b){let g=c.createLinearGradient(0,y,0,end);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function btn(s,x,y,w,h,fn,primary=false,size=21){
 let a=x-w/2,b=y-h/2;
 path([[a+12,b],[a+w,b],[a+w-12,b+h],[a,b+h]],primary?gold:'#0a1730ed',gold,1.6);
 txt(s,x,y+1,size,primary?ink:paper);hot.push({x,y,w,h,fn})
}
function opening(){
 for(let i=0;i<2;i++){
 c.save();path(i?[[700,0],[1280,0],[1280,720],[508,720]]:[[0,0],[700,0],[508,720],[0,720]],ink);c.clip();
 backdrop(i);
 if(i)c.drawImage(images.cosmos,410,9,940,627);
 else c.drawImage(images.impact,-349,14,983,655);
 c.restore()
 }
 path([[700,0],[508,720]],null,gold,4);
 rect(0,0,1280,720,grad(170,666,'#09132900','#081327ff'));rect(0,0,1280,720,grad(0,145,'#071631a0','#07163100'));
 for(let i of [-1,1]){
 const x=640+i*430;
 txt(i<0?'Ⅰ    经 典 力 学':'Ⅱ    万 有 引 力',x,438,24,white,'center',true);
 txt(i<0?'F = ma':'F = Gm₁m₂ / r²',x,474,20,gold,'center',true)
 }
 c.save();c.shadowColor='#030918';c.shadowBlur=14;c.shadowOffsetY=6;
 c.drawImage(images.wordmark,356,335,568,187);c.restore();
 for(const side of [-1,1]){
 const x=640+side*174;
 path([[x,547],[x+side*103,547]],null,'#f6cd8277');
 star(x,547,4)
 }
 txt('牛顿    /    I S A A C   N E W T O N',640,547,17,gold,'center',true);
 btn('人机对战',504,624,252,74,()=>start(false),true,26);btn('自由训练',776,624,252,74,()=>start(true),false,25);
 txt(touch?'左手移动　·　右手出招　·　长按普攻连击　·　长按二技能蓄力':'横屏触控    /    WASD 移动    J 普攻    K、L 技能    U 奥义    I 闪避    Esc 暂停',640,694,touch?21:16,'#c2d1e4')
}
function apple(x,y){
 c.save();c.translate(x,y);ring(0,0,32,32,'#ffe389',2,'#ffdb762b');
 ring(-6,0,14,17,null,1,'#cf2832',-.38);ring(6,0,14,17,null,1,'#ed3435',.38);
 ring(-8,-6,3,6,null,1,'#fff5ce',.42);path([[0,-10],[3,-26]],null,'#543431',3);ring(10,-22,9,4,null,1,'#72ad49',-.48);c.restore()
}
const armorColors={[Armor.HARD]:'#81e4ff',[Armor.SUPER]:'#ff9a79',[Armor.DIAMOND]:'#ffda74'};
function armorBadge(f){
 const type=armorOf(f);
 if(!type)return;
 const color=armorColors[type],w=type.length===3?44:35;
 c.save();c.translate(f.id?969:311,36);
 if(f.armorFlash>0){c.shadowColor=color;c.shadowBlur=16*f.armorFlash/.17}
 path([[-w+6,-13],[w,-13],[w-6,13],[-w,13]],f.armorFlash>.09?white:color);
 txt(type,0,1,20,ink);c.restore()
}
function hud(f){
 const b=f.id?red:blue;
 c.save();c.translate(f.id?1280:0,0);if(f.id)c.scale(-1,1);
 path([[19,18],[553,18],[524,88],[20,88]],'#0a182ee8',gold,1.4);
 rect(37,54,481,18,'#4b4651');rect(37,54,481*f.hp/10000,18,b);
 rect(37,54,481*f.hp/10000,4,'#ffffff66');
 for(let i=0;i<4;i++){let x=43+34*i;path([[x,82],[x+12,94],[x,106],[x-12,94]],i<f.mp?gold:ink,paper,1.5)}
 c.restore();
 let x=f.id?1238:42,align=f.id?'right':'left';
 txt((f.id?'P2':'P1')+'    牛顿   /   '+form(f),x,37,21,white,align);
 txt(f.hp+'   /   10000',f.id?773:507,37,18,paper,f.id?'left':'right');
 armorBadge(f);
 const name=f.a?.k==='escape'&&f.a.t>=f.a.at?'脱身收招 '+(f.a.len-f.a.t).toFixed(1):f.escapeSafe&&!f.a?'脱身保护 '+f.safe.toFixed(1):f.rising?'起身':f.wake?'无敌 '+f.wake.toFixed(1):f.down?'倒地':labels[f.a?.k];
 if(name){const w=name.length*20+28,center=f.id?867:413;rect(center-w/2,94,w,32,ink);txt(name,center,110,18,gold)}
 if(f.grace&&f.combo>1){txt(f.combo+' HIT',f.id?138:1142,198,43,ink,'center',true,900);txt('连伤  '+f.damage,f.id?138:1142,235,19,ink)}
}
function controller(){
 let f=game.f[0];
 ring(joy.x,joy.y,94,94,'#fff8db',2,'#08173368');ring(joy.x,joy.y,77,77,'#fff9',1);
 ring(joy.x+f.dx*55,joy.y+f.dy*55,39,39,gold,3,'#122442cc');
 let names=['普攻',f.g?f.air?'坠落':'压制':'突进',f.g?f.air?'弹弓':'失重':'猛砸',change(f)?'变身':f.g?'陨石':'奥义',f.stun||f.held?'脱身':'闪避'];
 controls.forEach(([key,x,y,r,k],i)=>{
 const cd=f.cd[[3,0,1,3,2][i]]||0,ult=i===3,ready=ult&&f.mp>=(change(f)?2:4);
 skillButton(f,i,x,y,r,k,names[i],cd,ready)
 })
}
// Local camera. Exponential damping makes a direction tap harmless even at 30 Hz.
let look=1,panY=-20,viewTime=0,viewHeading=1,turnTime=0;
function followPlayer(p,b,rush,met){
 const dt=clamp(time-viewTime,0,.06);viewTime=time;
 const ease=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k));
 if(p.d!==viewHeading){viewHeading=p.d;turnTime=0}
 turnTime+=dt;
 if(turnTime>.085)look=ease(look,viewHeading,5.7);
 const special=rush&&!game.f.some(f=>f.a?.final);
 const target=met?1.04:special?1.38:1.275-.105*progress(p.z,92,102);
 zoom=ease(zoom,target,4.2);
 const edge=640/zoom-151;
 const focus=special?(p.x+b.x)/2:p.x+look*174;
 const goal=clamp(focus,edge,1280-edge);
 const error=goal-cam;
 const shift=Math.sign(error)*Math.max(0,abs(error)-9);
 cam+=clamp(ease(0,shift,7.3),-880*dt,880*dt);
 // Keep the controlled fighter inside the frame after a fast throw or cross-up.
 cam=clamp(cam,p.x-496/zoom,p.x+496/zoom);
 cam=clamp(cam,edge,1280-edge);
 const top=445+(p.y-p.z-249-445)*zoom;
 const rise=clamp(119-top,-22,176);
 panY=ease(panY,rise,9);
}
function offscreen(b){
 const x=640+(b.x-cam)*zoom;
 if(x>=-12&&x<=1292)return;
 const dir=x<0?-1:1;
 c.save();c.translate(dir>0?1261:19,312);c.scale(dir,1);
 path([[-19,-20],[4,0],[-19,20],[-12,0]],red,ink,3);
 c.restore()
}
function arena(){
 const [p,b]=game.f,rush=game.f.some(f=>f.a?.k==='rush'),met=game.f.find(f=>f.a?.k==='meteor');
 followPlayer(p,b,rush,met);
 c.save();c.translate(640+(Math.random()-.5)*shake*.68,445+panY+(Math.random()-.5)*shake*.52);c.scale(zoom,zoom);c.translate(-cam,-445);
 rect(-360,-360,2000,1280,'#a7dfff');
 c.drawImage(images.arena,-205,-164,1690,950);
 if(met){c.save();c.setTransform(1,0,0,1,0,0);meteor(met.a);c.restore()}
 if(rush)rect(-300,-300,1900,1400,'#0509229a');
 sceneFX(false);drawDebris(false);
 for(let f of [...game.f].sort((a,b)=>a.y-b.y))drawF(f);
 drawDebris(true);
 sceneFX(true);c.restore();
 skillNotices();
 if(flash>0)rect(0,0,1280,720,'#ffffffe0');
 offscreen(b);hud(p);hud(b);
 path([[559,8],[721,8],[697,84],[583,84]],ink,gold,2);
 txt(game.train?'∞':Math.ceil(game.time),640,43,49,paper,'center',true);
 btn('Ⅱ',640,109,70,37,pause,false,17);
 if(game.train){
 btn('训练设置',258,119,135,39,pause,false,17);
 btn('重置',1022,119,103,39,()=>start(true,true),false,17);
 if(!intro)txt(game.bot?'人机':'木桩',640,145,16,ink)
 }
 controller();
 if(game.drill==='near'&&game.t<1.34&&!p.a){
 rect(398,165,484,45,'#0a1930dc');
 txt('对方抬手下压时闪避，或挨打后脱身',640,188,22,paper)
 }
 if(game.drill&&game.drill!=='near'&&!fx.some(e=>e.k==='counter'||e.k==='perfect')&&(b.a?.k==='charge'||b.a?.k==='smash'&&!b.a.hit&&b.a.t<.39)){
  const counter=game.drill==='counter';
  const ready=counter||b.a.k==='smash'||b.a.t>=1.37;
  rect(400,165,480,45,'#0a1930dc');
  txt(counter?'现在普攻，打断蓄力':ready?'等地震波抵达脚下时闪避':'观察对手蓄力，准备闪避',640,188,22,ready?gold:white)
 }
 if(game.drill&&game.t>(game.drill==='counter'?.64:1.91)&&!b.a){
  btn('再练一次',640,188,162,45,()=>preset(game.drill),false,19)
 }
 if(intro>0)openingCue(3.5-intro);
}
function pause(){scene=scene==='pause'?'fight':'pause';clearInput()}
function panel(){
 rect(0,0,1280,720,'#061027bc');
 const train=game.train;
 rect(208,73,864,576,'#0a1930f7');c.strokeStyle=gold;c.lineWidth=1;c.strokeRect(217,82,846,558);
 txt(train?'训练设置':'对战暂停',640,136,36,paper,'center',true);
 if(train){
 const p=game.f[0],o=game.f[1];
 const options=[
 ['自身血量 45%',()=>p.hp=4500],['补满奥义点',()=>p.mp=4],['对手血量 10%',()=>o.hp=1000],
 ['经典终结练习',()=>preset('classic')],['变身练习',()=>preset('shift')],['陨石终结练习',()=>preset('gravity')],
 [game.bot?'对手 · 人机':'对手 · 木桩',()=>{game.bot=!game.bot;o.practiceArmor=Armor.NONE;o.mind=null;o.dx=o.dy=o.hold=o.think=0}],
 [game.free?'技能 · 无冷却':'技能 · 正常冷却',()=>game.free=!game.free],['练习躲陨石',()=>preset('escape')]];
 options.forEach(([s,fn],i)=>btn(s,403+i%3*237,218+Math.floor(i/3)*72,225,57,fn,false,20))
 if(!game.bot){
 const modes=Object.values(Armor);
 btn('木桩抗打断 · '+(o.practiceArmor||'无'),425,431,266,48,()=>{
 o.practiceArmor=modes[(modes.indexOf(o.practiceArmor)+1)%modes.length];o.armorFlash=0
 },false,20);
 const help=['点按切换硬体、霸体、金刚体','普攻无法打断，技能和抓取可打断','只有抓取可以打断','任何攻击都无法打断，仍会扣血'];
 txt(help[modes.indexOf(o.practiceArmor)],800,431,21,armorColors[o.practiceArmor]||paper);
 }
 }else{
 txt(touch?'左侧摇杆移动　·　右侧按钮出招　·　按住普攻连续攻击':'W A S D   移动     ·     J   普攻     ·     K   一技能     ·     L   二技能',640,232,23);
 txt(touch?'闪避和受击脱身共用冷却，脱身消耗 1 点奥义':'U   奥义 / 变身     ·     I   闪避 / 脱身',640,287,22);
 txt('摇杆选方向后闪避，或直接上下滑动闪避键',640,351,21,gold);
 }
 if(!train||game.bot)txt('普攻打断技能前摇可破招　·　命中前一瞬闪避可触发完美闪避',640,431,19,paper);
 if(train){btn('破招练习',333,490,150,42,()=>preset('counter'),false,18);btn('近身绕背',498,490,156,42,()=>preset('near'),false,18);btn('完美闪避练习',925,490,194,42,()=>preset('perfect'),false,18)}
 btn(sound?'音效开启':'音效关闭',train?700:640,490,182,42,()=>{sound=!sound;if(bus)bus.gain.value=sound?.88:0},false,18);
 btn('返回首页',400,573,207,56,()=>scene='menu');btn('重新开始',640,573,207,56,()=>start(train,train));btn('继续游戏',880,573,207,56,pause,true)
}
function preset(mode){
 start(true,true);const [p,o]=game.f;p.mp=4;p.x=580;o.x=700;
 if(mode==='near'){p.mp=o.mp=2;o.x=p.x+197;o.g=true;game.drill=mode;return}
 if(mode==='counter'||mode==='perfect'){
 p.mp=2;p.cd=[8,12,mode==='counter'?12:0];o.mp=2;o.hold=true;
 o.x=mode==='counter'?712:952;game.drill=mode;game.start(o,'two');return
 }
 if(mode==='shift')p.hp=4500;
 if(mode==='gravity'){p.g=true;o.hp=1000}
 if(mode==='classic')o.hp=1000;
 if(mode==='escape'){o.g=true;o.mp=4;o.x=1060;game.start(o,'ult')}
}
function result(){
 const {id,art}=game.end;
 if(art>=0){finishCard(art,freeze,id);return}
 arena();rect(0,0,1280,720,'#07162c80')
 rect(0,0,1280,720,grad(270,715,'#06112600','#060e21'));
 txt(id===-1?'平 局':id===0?'P1    胜 利':'P2    胜 利',640,art>=0?450:367,54,paper,'center',true);
 if(art>=0)txt('「'+titles[art]+'」',640,526,35,white,'center',true);
 btn('再来一局',517,633,222,59,()=>start(game.train),true);btn('返回首页',763,633,222,59,()=>scene='menu')
}
function clearInput(){
 keys.clear();pointers.clear();if(game){let p=game.f[0];p.auto=false;p.hold=p.dx=p.dy=p.queue=0}
}
function start(train,reset=false){
 intro=train&&reset?0:3.5;debris.length=0;
 game=new Battle(train,event);scene='fight';fx=[];cam=600;zoom=1.275;look=viewHeading=1;viewTime=time;panY=-20;turnTime=0;shake=flash=freeze=0;clearInput();tone(580)
}
function move(){
 let f=game.f[0],x=+keys.has('d')-keys.has('a'),y=+keys.has('s')-keys.has('w');
 for(let v of pointers.values())if(v.key==='joy'){x=(v.x-joy.x)/62;y=(v.y-joy.y)/62}
 let len=Math.max(1,Math.hypot(x,y));f.dx=x/len;f.dy=y/len
}
function action(key,on){
 if(scene!=='fight'||intro)return;
 const f=game.f[0];
 if(key==='atk')f.auto=on;if(key==='two')f.hold=on;
 if(on)game.input(f,key)
}
function point(e){let r=canvas.getBoundingClientRect();if(rotated)return {x:(e.clientY-r.top)*1280/r.height,y:(r.right-e.clientX)*720/r.width};return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*720/r.height}}
canvas.onpointerdown=e=>{
 unlock();const {x,y}=point(e);
 let h=hot.find(h=>abs(x-h.x)<=h.w/2+(touch?9:0)&&abs(y-h.y)<=h.h/2+(touch?11:0));
 if(h){hot=[];h.fn();return}
 if(scene!=='fight'||intro)return;
 let key=x<382&&y>350?'joy':controls.find(([,a,b,r])=>Math.hypot(x-a,y-b)<r+9)?.[0];
 if(!key)return;
 const v={x,y,key},f=game.f[0],before=f.a;
 try{canvas.setPointerCapture(e.pointerId)}catch{}pointers.set(e.pointerId,v);move();if(key!=='joy')action(key,true);
 if(key==='dodge'&&f.a!==before&&f.a?.k==='dodge'){
  v.slide=f.a;
  f.a.awaitSwipe=Math.hypot(f.dx,f.dy)<.15
 }
};
function steerSwipe(v,pos){
 const f=game.f[0];
 if(v.slide&&f.a===v.slide&&Math.hypot(pos.x-v.x,pos.y-v.y)>22)game.steerDodge(f,pos.x-v.x,pos.y-v.y)
}
canvas.onpointermove=e=>{
 const v=pointers.get(e.pointerId);if(!v||scene!=='fight')return;
 const pos=point(e);
 if(v.key==='joy'){Object.assign(v,pos);move()}
 if(v.slide)steerSwipe(v,pos)
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 const v=pointers.get(e.pointerId);if(!v)return;
 if(v.slide){
  if(e.type==='pointerup')steerSwipe(v,point(e));
  v.slide.awaitSwipe=false
 }
 pointers.delete(e.pointerId);move();action(v.key,false)
};
window.onkeydown=e=>{
 if(e.repeat)return;unlock();let k=e.key.toLowerCase();
 if(scene==='menu'){if(k==='enter'||k==='t')start(k==='t');return}
 if(scene==='end'){if(k==='enter')start(game.train);else if(k==='r'&&game.end.art>=0)replayFinish();return}
 if(scene==='finishing')return;
 if(k==='escape'||k==='p'){pause();return}
 if(scene!=='fight')return;
 if(game.train&&k==='r'){start(true,true);return}
 if(intro)return;
 keys.add(k);move();if(bind[k])action(bind[k],true);
};
window.onkeyup=e=>{let k=e.key.toLowerCase();keys.delete(k);if(game){move();if(bind[k])action(bind[k],false)}};
window.onblur=()=>{if(scene==='fight'&&!game.end)pause()};
function loop(now){
 const dt=Math.min(.06,(now-last)/1000);last=now;time+=dt;hot=[];
 if(scene==='fight'){
 if(intro>0){
 const before=intro;intro=Math.max(0,intro-dt);
 if(before>2.5&&intro<=2.5){tone(143,.55,.28);noiseBurst(.19,550,.22)}
 if(before>1&&intro<=1){tone(97,.52,.36);tone(755,.34,.13);noiseBurst(.36,1640,.21)}
 }else if(game.end){if(game.end.art>=0)replayFinish();else{freeze+=dt;if(freeze>.4)scene='end'}}
 else{if(game.drill==='near'&&game.t>=1.12&&!game.sent){game.sent=true;game.start(game.f[1],'one')}
 for(let t=0;t<dt;t+=1/120)game.tick(Math.min(1/120,dt-t))}
 fx=fx.filter(e=>(e.t+=dt)<e.life);shake*=Math.exp(-dt*9);flash-=dt
 stepDebris(dt)
 }
 if(scene==='finishing'||scene==='end'&&game.end.art>=0){
 const before=freeze;freeze+=dt;finishSound(before,freeze,game.end.art);
 if(freeze>=3.45)scene='end'
 }
 if(scene==='menu')opening();else if(scene==='end'||scene==='finishing')result();else{arena();if(scene==='pause'){hot=[];panel()}}
 requestAnimationFrame(loop)
}

// Finisher timeline. All distances are expressed in the 1280 × 720 battle viewport.
const progress=(t,start,duration)=>clamp((t-start)/duration,0,1);
const out=p=>1-(1-p)**3;
const hash=n=>{let x=Math.sin(n*172.48+3.8)*48892;return x-Math.floor(x)};
const plates=[];
function replayFinish(){
 clearInput();hot=[];scene='finishing';freeze=0;shake=flash=0;fx=[];
 tone(game.end.art?124:72,.58,.3)
}
function finishSound(from,to,g){
 const cues=g?[[.36,622,.95],[.49,932,1],[.64,1244,.95],[1.14,115,.45],[1.87,831,1],[2.22,1244,1]]:
 [[.2,98,.25],[.52,72,.66],[.54,142,.25],[1.02,92,.42],[1.24,145,.16],[1.76,86,.45]];
 for(const [at,hz,len] of cues)if(from<at&&to>=at)tone(hz,len,g?.09:.2)
}
function backdrop(g){
 if(plates[g]){c.drawImage(plates[g],0,0);return}
 const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=720;
 const b=sheet.getContext('2d'),r=b.createRadialGradient(833,224,30,716,314,832);
 const colors=g?['#fff1b1','#4f84b6','#1b386b','#101637','#030919']:['#fff4bb','#ffb039','#d13519','#661229','#250d23'];
 colors.forEach((v,i)=>r.addColorStop(i/4,v));b.fillStyle=r;b.fillRect(0,0,1280,720);
 if(!g){
 b.save();b.translate(880,328);
 for(let i=0;i<205;i++){
 b.rotate(.031);b.fillStyle=i%2?'#ffce6966':'#3d092666';
 b.beginPath();b.moveTo(150+hash(i)*620,0);b.lineTo(1230,hash(271+i)*66);b.lineTo(1260,-1);b.fill()
 }
 b.restore()
 }
 for(let i=0;i<11000;i++){
 b.fillStyle=i%2?'#fcdfac27':'#13122730';b.fillRect(hash(i)*1280,hash(i+17003)*720,1+hash(i+3)*4,1)
 }
 if(g)for(let i=0;i<560;i++){
 b.fillStyle=i%4?'#fff8d876':'#fff8d8';let size=hash(i+834)*2.6;
 b.fillRect(hash(i)*1280,hash(i*2+721)*720,size,size)
 }
 plates[g]=sheet;c.drawImage(sheet,0,0)
}
function brushBand(x,y,w,h,color,tilt=0){
 c.save();c.translate(x,y);c.rotate(tilt);
 let pts=[[0,0],[w*.85,-h*.07]];
 for(let i=0;i<=28;i++)pts.push([w*(.89+.13*hash(i+42)),h*i/28]);
 pts.push([0,h]);path(pts,color);
 for(let i=0;i<45;i++){
 let yy=(i%2?1:0)*h+(hash(i+73)-.6)*.23*h;
 path([[0,yy],[w*hash(i)*1.12,yy-h*.05],[0,yy+hash(i+20)*6]],color)
 }
 c.restore()
}
function star(x,y,r){
 path([[x-r,y],[x-2,y-2],[x,y-r*1.65],[x+2,y-2],[x+r,y],[x+2,y+2],[x,y+r*1.65],[x-2,y+2]],'#fff8da')
}
function skyTrails(g,t){
 if(g){
 for(let i=0;i<5;i++){
 let a=-.38+i*.14+t*.014;
 ring(746,279,580+i*58,220+i*20,'#ffe293ac',i===2?3:1,null,a);
 }
 for(let i=0;i<21;i++){
 let p=(i*.327+t*.39)%1,x=hash(i+466)*1820-680*p,y=-200+p*1050;
 path([[x+175,y-218],[x-3,y],[x+5,y-2]],'#ffdc8977');star(x,y,3+9*hash(i))
 }
 }else{
 const u=out(progress(t,.22,.72));
 for(let i=0;i<42;i++){
 let y=hash(i+50)*860-80,x=hash(i+84)*1880-760*u;
 path([[x,y],[x+240,y-103],[x+10,y+hash(i)*15]],i%3?'#ffe899b8':'#151120bc')
 }
 }
}
function scatter(g,t){
 for(let i=1;i<76;i++){
 let h=hash(i),angle=hash(i+80)*tau,dist=80+h*730+out(progress(t,.43,.77))*236;
 let x=g?(hash(i+80)*1480-32*t+150)%1480:600+dist*Math.cos(angle);
 let y=g?720-((h*720+t*(28+h*18))%800):406+dist*Math.sin(angle)*.66+t*7;
 if(g)star(x,y,1+hash(i+65)*(5+Math.sin(i+4*t)*3));
 else{c.save();c.translate(x,y);c.rotate(angle+.35*t);let s=3+hash(i+65)*16;path([[-s,0],[0,-s*.36],[s,0],[-s*.53,s*.28]],i%3?'#ffe196':'#191422');c.restore()}
 }
}
function seal(x,y,text){
 c.save();c.translate(x,y);c.rotate(-.09);
 rect(-24,-46,48,92,'#b4271e');c.lineWidth=1.7;c.strokeStyle='#ffe8ba';c.strokeRect(-20,-42,40,84);
 txt(text[0],0,-19,33,'#fff3d2','center',true);txt(text[1],0,18,33,'#fff3d2','center',true);c.restore()
}
function lettering(g,t){
 let reveal=out(progress(t,.83,.46));if(!reveal)return;
 c.save();c.translate(0,0);c.rotate(-.065);
 c.beginPath();c.rect(-50,0,820*reveal,800);c.clip();
 brushBand(-35,159,746,232,g?'#87dafa':'#db241b',-.04);
 brushBand(-35,133,723,229,'#fff0cd',-.026);
 c.drawImage(images.brush,0,g?512:0,1536,512,14,128,619,215);
 c.restore();
 c.save();c.globalAlpha=out(progress(t,1.08,.27));
 brushBand(-8,68,351,51,'#0b0c19',-.046);
 txt('牛顿',86,89,33,paper,'center',true);
 txt(g?'万 有 引 力':'经 典 力 学',215,83,21,gold);
 seal(638,249,'奥义');c.restore();
 const cut=titles[0].indexOf('，')+1;
 const lines=g?[titles[1]]:[titles[0].slice(0,cut),titles[0].slice(cut)];
 c.save();c.translate(-15,379);c.rotate(-.052);
 for(let i=0;i<lines.length;i++){
 const p=out(progress(t,1.29+i*.27,.46));
 if(!p)continue;
 c.save();c.translate(i*35,63*i);c.beginPath();c.rect(0,-21,615*p,109);c.clip();
 brushBand(-38,-5,g?577:i?647:541,68,'#0a0c19');txt(lines[i],60,28,g?40:35,white,'left',true);c.restore()
 }
 c.restore()
}
function fallenApple(t){
 const p=progress(t,.76,1.47);
 if(!p)return;
 c.save();c.translate(506+64*p,609+46*p*p);c.rotate(.35-p*1.13);
 c.globalAlpha=out(progress(t,.76,.31));let s=.35+.52*p;c.scale(s,s);
 c.shadowColor='#ffbb4b';c.shadowBlur=28;
 const a=c.createRadialGradient(-20,-18,1,2,9,66);
 a.addColorStop(0,'#ff8752');a.addColorStop(.5,'#e42819');a.addColorStop(1,'#5b0311');
 c.beginPath();c.moveTo(0,-39);c.bezierCurveTo(-69,-68,-70,10,-32,45);c.bezierCurveTo(-15,60,-6,43,11,50);c.bezierCurveTo(55,63,83,-72,0,-39);c.fillStyle=a;c.fill();c.shadowBlur=0;c.strokeStyle='#ffce64';c.lineWidth=2;c.stroke();
 path([[-3,-32],[3,-66],[10,-68],[1,-31]],'#542119');
 path([[2,-50],[18,-70],[53,-71],[32,-51]],'#74932a','#e6da73');
 ring(-27,-20,7,14,null,1,'#fff3ccbb',.62);c.restore()
}
function finishCard(g,t,id){
 if(t<.27){
 arena();hot=[];
 const x=(game.f[1-id].x-cam)*zoom+640,y=396;
 c.save();c.translate(x,y);
 for(let i=0;i<65;i++){
 c.rotate(.097);const r=hash(i)*141+990*t;
 path([[r*.14,0],[r*3,hash(i)*64],[r*4,-7]],i%3?'#fff3cecc':'#0b0b20eb')
 }
 c.restore();return
 }
 backdrop(g);skyTrails(g,t);
 if(g)ring(913,246,679,324,'#ffda8299',2,null,-.42);
 let u=out(progress(t,.27,g?.72:.37));
 c.save();
 if(!g)c.translate((1-u)*398+Math.sin(103*t)*12*(1-progress(t,.5,.31)),(u-1)*166);
 else c.translate(0,-127*(1-u));
 if(g)c.drawImage(images.cosmos,314,4,1098,732);
 else c.drawImage(images.impact,121,8,1170,780);
 c.restore();
 if(!g){
 let p=progress(t,.4,.57);
 for(let i=0;i<4;i++)ring(381,490,124+498*p+17*i,100+393*p+13*i,'rgba(255,226,141,'+(1-p)+')',i===0?14:3,null,-.5)
 }else{
 fallenApple(t)
 }
 scatter(g,t);lettering(g,t);
 if(t<.45)rect(0,0,1280,720,'rgba(255,242,202,'+(1-progress(t,.27,.18))+')');
 if(t<3.45)return;
 c.save();c.globalAlpha=out(progress(t,3.45,.25));rect(0,602,1280,118,grad(602,720,'#06112600','#060e21e0'));
 txt('P'+(id+1)+'  胜利',93,666,30,paper,'center',true);
 btn('重看奥义',795,663,155,49,replayFinish,false,19);
 btn('再来一局',966,663,160,49,()=>start(game.train),true,19);
 btn('返回首页',1137,663,158,49,()=>scene='menu',false,19);
 c.restore()
}

// World-space impacts. Height, ground plane and screen shake are independent.
const debris=[];
let grit;
function noiseBurst(seconds,frequency,level,rise=.001){
 if(!sound||!audio)return;
 if(!grit){
 grit=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
 const d=grit.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 }
 const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime;
 n.buffer=grit;n.loop=true;f.type='bandpass';f.frequency.setValueAtTime(frequency,t);
 f.frequency.exponentialRampToValueAtTime(frequency*.23,t+seconds);f.Q.value=.72;
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+rise);
 g.gain.exponentialRampToValueAtTime(level*.2,t+rise+.33*(seconds-rise));
 g.gain.exponentialRampToValueAtTime(.0001,t+seconds);
 n.connect(f);f.connect(g);g.connect(mixer());n.start(t,Math.random()*.3,seconds)
}
function particle(k,x,y,z,vx,vz,r,life,front,extra={}){
 if(debris.length>=320)debris.shift();
 debris.push({k,x,y,z,vx,vz,r,life,front,t:0,a:Math.random()*6,...extra})
}
function breakGround(x,y,p,drift=0,z=0){
 const rand=Math.random;
 for(let i=0;i<Math.ceil(14*p);i++){
 const sign=drift||((i%2)?1:-1);
 const vx=sign*(78+rand()*365)*p;
 particle('rock',x+sign*rand()*44,y+rand()*29-13,z+6,vx,160+rand()*520*p,(4+rand()*12)*p,.77+rand()*.41,i%3!==0)
 }
 for(let i=0;i<Math.ceil(14*p);i++){
 const sign=drift||(i%2?1:-1);
 particle('dust',x+sign*rand()*38,y+rand()*24-10,z+rand()*15,sign*(80+rand()*324)*p,10+rand()*58,(20+rand()*32)*p,.43+rand()*.41,i%4===0)
 }
 for(let i=0;i<Math.ceil(25*p);i++){
 const sign=drift||(i%2?1:-1);
 particle('grit',x,y,z+5,sign*(122+rand()*570)*p,rand()*440*p,1+rand()*3,.21+rand()*.42,true)
 }
}
function combatFeedback(k,f,v){
 const {x,y,z,d}=f;
 if(k==='quake'){
 breakGround(x+62*d,y,.92+v*.3);shake=Math.max(shake,9+v*4);
 tone(87,.41,.24);noiseBurst(.51,435,.51)
 }else if(k==='fracture'){
 breakGround(x+d*(f.front-22),y,.36+.1*f.p,d);
 shake=Math.max(shake,3+f.p*2);noiseBurst(.19,510-v*37,.21)
 }else if(k==='hit'){
 const src=game.f[1-f.id],heavy=v>=380;
 const dir=x>=src.x?1:-1;
 const h=z+(f.down?58:f.z>20?85:136);
 for(let i=0;i<(heavy?22:10);i++){
 const a=(Math.random()-.5)*4.1,s=(250+Math.random()*750)*(heavy?1:.7);
 particle('spark',x,y,h,dir*s*Math.cos(a),s*Math.sin(a),2+Math.random()*2,.14+.18*Math.random(),true)
 }
 if(heavy&&z<32&&!['smash','drop','meteor'].includes(src.a?.k))breakGround(x,y,.55,dir);
 if(!z&&src.a?.k==='atk'&&src.seq<4)breakGround(x,y,.28,dir);
 noiseBurst(heavy?.34:.12,(heavy?480:640+f.combo%4*340)*(.78+Math.random()*.5),heavy?.67:.32+Math.random()*.23)
 }else if(k==='swing'){
 noiseBurst(.21,1270,.16,.025)
 }else if(k==='skid'||k==='dash'){
 breakGround(x-32*d,y,k==='dash'?.62:.38,-d);if(k==='dash')noiseBurst(.42,1020,.43,.086)
 }else if(k==='wave'&&f.a?.k==='lift'){
 for(let i=0;i<29;i++)particle('float',x+(Math.random()-.5)*850,y+Math.random()*80-40,0,0,0,5+Math.random()*8,.59+Math.random()*.38,true)
 }else if(k==='pressWave'){
 breakGround(x+210*d,y,.94);noiseBurst(.35,670,.46)
 }else if(['land','slam','wave','impact','wall'].includes(k)){
 const power=k==='land'?.78:k==='wave'?clamp(v/225,.95,1.32):k==='wall'?1:1.18;
 breakGround(x,y,power,k==='wall'?(x>640?-1:1):0,k==='wall'?z+88:0);
 shake=Math.max(shake,11*power);
 const meteor=k==='impact'&&game.f[1-f.id].a?.k==='meteor';
 tone(meteor?76:104,meteor?.7:.37,.24);
 noiseBurst(meteor?1.15:.55,340+Math.random()*170,meteor?.92:.66);
 noiseBurst(.26,2370,.16,.058)
 }else if(k==='guard'){
 particle('protect',x,y,165,0,0,0,.8,true)
 }
}
function stepDebris(dt){
 for(let i=debris.length-1;i>=0;i--){
 const p=debris[i];p.t+=dt;
 if(p.t>=p.life){debris.splice(i,1);continue}
 p.x+=dt*p.vx;
 if(p.k==='float'){p.z=165*Math.sin(pi*p.t/p.life);continue}
 if(p.k==='dust'){p.vx*=Math.exp(-dt*1.7);p.z+=dt*p.vz;continue}
 if(!['rock','grit','spark'].includes(p.k))continue;
 p.vz-=dt*(p.k==='spark'?590:1560);p.z+=p.vz*dt;
 if(p.z<=0){
 if(p.k==='rock'&&!p.bounced){p.vz*=-.36;p.vx*=.63;p.z=1;p.bounced=true}
 else{p.z=0;p.vx=p.vz=0;p.life=Math.min(p.life,p.t+.12)}
 }
 }
}
function drawDebris(front){
 for(let p of debris){
 if(front!==p.front)continue;
 const u=p.t/p.life,r=p.r;
 c.save();c.translate(p.x,p.y-p.z);
 c.globalAlpha=Math.min(1,(1-u)*3);
 switch(p.k){
 case 'rock':case 'float':{
 if(p.z>5)ring(0,p.z,r*.8,r*.22,null,0,'#342e413f');
 c.rotate(p.a+p.t*(p.vx<0?-9:9));c.scale(r,r);
 path([[-1,-.33],[-.28,-.96],[.84,-.6],[1,.22],[.22,.81],[-.68,.55]],'#826253','#402f34',.115);
 path([[-1,-.33],[-.28,-.96],[.84,-.6],[.21,.1]],'#ffe2ad');
 path([[.21,.1],[.84,-.6],[1,.22],[.22,.81]],'#b7957b');break
 }
 case 'dust':{
 const s=(.27+u*1.17)*r;
 c.globalAlpha=(front?.44:.67)*(1-u**1.5);
 ring(0,0,s*1.25,s*.50,null,0,'#a37a5f');
 ring(-s*.3,-s*.28,s*.91,s*.59,null,0,'#debd93');
 ring(s*.36,-s*.31,s*.68,s*.70,null,0,'#efd1a8');
 ring(-s*.18,-s*.71,s*.48,s*.44,null,0,'#fff0cb');
 break
 }
 case 'grit':ring(0,0,r,r*.83,null,0,'#8e5732');break;
 case 'spark':{
 c.rotate(Math.atan2(-p.vz,p.vx));const l=r*11*(1-u);
 path([[0,0],[-l*.29,-r],[-l,0],[-l*.28,r]],'#f6fcff','#6095b9',1);break
 }
 case 'protect':txt('连击保护',0,-u*60,26,'#671f12');break
 }
 c.restore()
 }
}
function openingCue(t){
 if(t<1)return;
 const second=t>=2.5,local=second?t-2.5:t-1;
 const u=out(progress(local,0,.19)),fade=1-progress(local,second?.81:1.32,.17);
 c.save();c.globalAlpha=fade;
 rect(0,0,1280,720,'#05142a32');c.translate(640,207);
 const s=.78*(second?1+(1-u)*.27:.86+u*.14);
 c.scale(s,s);c.rotate(-.045);
 const w=second?665:446;
 brushBand(-w*.6,-73,w*1.19,140,second?'#be4020':'#ac792b',-.018);
 brushBand(-w*.58,-85,w*1.16,146,'#07162ef5');
 c.globalAlpha=fade*u;
 const words=second?'开始证明':'准备';
 for(let i=0;i<words.length;i++){
 const x=(i-(words.length-1)/2)*(second?116:143);
 txt(words[i],x+3,1,104,'#7f3d1b','center',true,900);
 txt(words[i],x,-5,104,second?'#ffe19b':'#fff7da','center',true,900)
 }
 if(second)for(let i=0;i<28;i++){
 const a=tau*i/28,h=(.51+hash(i)*.38)*local;
 c.globalAlpha=fade*(1-local);c.save();c.rotate(a);c.translate(330+590*h,0);
 path([[0,0],[85,-4],[160,0],[90,3]],gold);c.restore()
 }
 c.restore()
}

// Pose clips sampled in simulation time. Contact keys stay pinned through hit stop.
function pose(f){
 const a=f.a,k=a?.k,t=a?.t||0,u=a?t/a.len:0;
 const sample=(sheet,list,p=u)=>[sheet,list[clamp(Math.floor(p*list.length),0,list.length-1)]];
 const strike=(sheet,pre,post)=>t<a.at?sample(sheet,pre,t/a.at):sample(sheet,post,(t-a.at)/(a.len-a.at));
 const fall=f.g?'tumble':'crash',run=f.g?'coatRun':'run';
 if(f.down)return sample(fall,[9,10,11,12],(1.5-f.down)/.27);
 if(f.rising)return sample(fall,[12,13,14,15],1-f.rising/.4);
 if(f.held==='spin')return sample(fall,[4,5,6,8,6,5],(game.f[1-f.id].a.t-.13)/.81);
 if(f.juggled||f.z&&!f.air){
 const i=f.vz<-800?8:f.vz>365?3:f.vz>90?4:f.hang||f.vz>=0?5:f.z>88?6:f.z>35?8:10;
 return [fall,f.recoil<.06?2:i]
 }
 if(f.held||f.stun||!f.hp){
 if(f.held)return [fall,[0,1,2,1][game.f[1-f.id].a.n%4]];
 return sample(fall,f.combo%2?[1,0,2,0,15]:[2,3,0,1,15],1-f.stun/.55)
 }
 if(k==='escape'&&t>=a.at){
 if(f.moving)return [run,Math.floor(f.walk*8)%8];
 return sample(run,[11,11,15,15],(t-a.at)/(a.len-a.at))
 }
 if(k==='dodge'&&a.y&&!a.crossed)return sample(run,[8,0,2,3,5,6,7,11]);
 if(k==='dodge'||k==='escape')return sample(run,[8,9,10,10,9,11],k==='escape'?t/a.at:u);
 if(k==='rush'){
 if(t<.2)return sample('power',[13,14,15],t/.2);
 if(t<2.42)return a.n%2?sample('boxing',[4,6,7,3],(t-.2)% .091/.091):sample('hooks',[2,1,0,1],(t-.2)% .091/.091);
 if(t<3.12)return sample('boxing',[7,1,2,2,2,3],(t-2.42)/.7);
 return sample('boxing',[4,5,5,5,6,7,8],(t-3.12)/.46)
 }
 if(k==='grab')return sample('power',[12,13,13,13,14,12,8]);
 if(k==='dash')return sample('power',[8,9,9,10,10,11,11,7],a.hit?.42+.58*progress(t,a.confirm,a.len-a.confirm):u);
 if(k==='charge')return f.g?sample('arcana',[8,9,10]):sample('power',[0,1,2],t/.42);
 if(k==='smash')return strike('power',a.power>.25?[2,3,4]:[1,2,3,4],[5,5,6,6,7,0]);
 if(k==='shift')return f.g?sample('arcana',[11,10,9,8,0],(t-1.28)/.92):sample('run',[12,13,14,13],t/1.28);
 if(k==='drop')return strike('arcana',[12,13,14,15],[14,7,6,8,0]);
 if(k==='spin')return sample('arcana',[12,13,14,13,12,11,10,12,13,14,12]);
 if(k==='meteor')return a.fly?sample('aerial',[6,7,10,10,11,11,12,7,6,7,13,14]):sample('arcana',[1,9,10,11,11,5,6,7,7,6,8,0]);
 if(k==='press')return strike('arcana',[1,2,4,5],[6,7,7,8,0]);
 if(k==='lift')return strike('arcana',[7,8,9],[10,11,4,9,8,0]);
 if(k==='atk'&&t<a.approach)return sample(run,[0,1,2,3],t/a.approach);
 if(k==='atk'&&!f.g){
 switch(a.n){
 case 1:return strike('hooks',[0,1],[2,2,1,3]);
 case 2:return strike('boxing',[1,2,3],[4,5,6,7,8]);
 case 3:return strike('hooks',[4,5],[6,6,5,7]);
 case 4:return strike('hooks',[8,9,9,10],[11,11,10,8]);
 case 5:return strike('hooks',[8,12,12,13],[14,14,14,15,15,8]);
 }
 }
 if(k==='atk'&&a.n<=2)return a.n===1?strike('arcana',[0,1,2],[3,3,2,1]):strike('arcana',[1,9,10],[11,4,10,9]);
 if(k==='atk'&&a.n===3&&!f.air)return sample('aerial',[0,1,2],t/a.at);
 if(f.air){
 if(k==='atk'&&a.n>=4){
 if(a.n===6)return strike('aerial',[7,10,12],[11,11,13,13,14,14,15]);
 return strike('aerial',a.n===4?[5,6,8]:[7,12,8],a.n===4?[9,9,8,7]:[10,10,12,7])
 }
 if(!a&&f.air<.31)return sample('aerial',[12,13,14,15],1-f.air/.31);
 if(f.ascent<.38)return sample('aerial',[2,3,4,5,6,7],f.ascent/.38);
 return sample('aerial',[6,7,12,7],(game.t*1.35)%1)
 }
 if(f.moving)return [run,Math.floor(f.walk*8)%8];
 return f.g?['aerial',0]:['hooks',0]
}
const scales={aerial:.834,arcana:.834,crash:.84,tumble:.84,run:.81,coatRun:.83,hooks:.82,boxing:.61,power:.938};
const pivots={
 hooks:[.48,.44,.36,.47,.48,.48,.47,.48,.48,.47,.47,.48,.49,.48,.49,.48],
 boxing:[.49,.49,.49,.47,.39,.39,.46,.49,.49],
 aerial:[.54,.61,.65,.42,.47,.44,.51,.51,.55,.41,.44,.51,.51,.53,.64,.52],
 arcana:[.56,.55,.34,.33,.5,.35,.4,.44,.41,.44,.42,.42,.51,.51,.51,.47]
};
function drawF(f){
 const [sheet,i]=pose(f),[sx,sy,w,h]=bounds[sheet][i],s=scales[sheet]*1254/images[sheet].naturalWidth;
 const a=f.a,k=a?.k,t=a?.t||0,x=f.x,y=f.y-f.z,b=f.id?red:blue;
 const pivot=pivots[sheet]?.[i]??.5;
 const breath=!f.stun&&!a&&!f.moving&&!f.air&&!f.down&&!f.rising?2*Math.sin(game.t*4+f.id):0;
 const after=fx.find(e=>e.k==='perfect'&&e.id===f.id);
 if(after){
  const history=after.frames??=[];
  if(a?.perfect&&(!history.length||game.t-history.at(-1).t>.023)){
   history.push({t:game.t,x,y,pivot,sheet,sx,sy,w,h,s,d:f.d});
   if(history.length>7)history.shift()
  }
  for(const ghost of history){
   const life=1-(game.t-ghost.t)/.32;
   if(life<=0||life>.99)continue;
   const {x,y,d,sheet,sx,sy,w,h,s,pivot}=ghost;
   c.save();c.translate(x,y);c.scale(d,1);c.globalAlpha=.44*life;
   c.shadowColor='#43e5ff';c.shadowBlur=9;
   c.drawImage(images[sheet],sx,sy,w,h,-w*s*pivot,-h*s,w*s,h*s);c.restore()
  }
 }
 ring(x,f.y,65-f.z*.075,10,b,1.5,'#080f2266');
 c.save();c.translate(x,y);c.scale(f.d,1);
 if(f.rising||f.wake||f.escapeSafe)c.globalAlpha=.42+.09*Math.sin(game.t*17);
 const transfer=k==='atk'&&!f.air?Math.sin(pi*t/a.len)*10:k==='rush'&&t>3?18*Math.sin(pi*progress(t,3,.58)):0;
 c.drawImage(images[sheet],sx-1,sy-1,w+2,h+2,-w*s*pivot+transfer,-h*s+breath,(w+2)*s,(h+2)*s);
 if(after&&after.t<.27){
  c.shadowBlur=24;c.shadowColor='#69f7ff';c.globalCompositeOperation='lighter';
  c.globalAlpha=.83*(1-after.t/.27);
  c.drawImage(images[sheet],sx,sy,w,h,-w*s*pivot,-h*s,w*s,h*s)
 }
 c.restore();
 if(k==='shift')apple(x+f.d*66,y-21-out(progress(t,0,1.17))*142+12*Math.sin(t*5));
 if(!f.down&&!f.rising){
 const top=Math.max(103,y-h*s-13);
 path([[x-10*f.d,top-8],[x+11*f.d,top],[x-10*f.d,top+8],[x-6*f.d,top]],b,ink,2)
 }
}
function skillIcon(f,i){
 const hurt=f.stun||f.held;
 if(!f.g)return ['laws',[0,1,2,change(f)?6:3,hurt?5:4][i]];
 return ['orbits',[f.air?4:0,f.air?5:1,f.air?6:2,3,hurt?8:7][i]]
}
function skillButton(f,i,x,y,r,key,label,cd,ready){
 const [sheet,j]=skillIcon(f,i),[sx,sy,w,h]=bounds[sheet][j];
 const edge=ready?'#ffdf75':'#f3d6a0',a=i===3;
 c.save();c.translate(x,y);
 if(ready){c.shadowBlur=15+7*Math.sin(time*7);c.shadowColor='#ff9300'}
 ring(0,0,r,r,edge,2,'#0a1431');c.shadowBlur=0;
 c.save();ring(0,0,r-2,r-2);c.clip();
 c.drawImage(images[sheet],sx,sy,w,h,-r,-r,2*r,2*r);
 if(cd||a&&!ready)rect(-r,-r,r*2,r*2,cd?'#061332c9':'#0a112559');
 rect(-r,r*.38,2*r,r*.62,grad(r*.38,r*.94,'#06132700','#010820'));
 c.restore();
 if(cd){
 ring(0,0,r-3,r-3,'#78ddff',5,null,-pi/2,Math.min(1,cd/[1,f.g?10:8,f.g?13:12,1,15][i])*tau);
 txt(cd.toFixed(1),0,-3,28)
 }
 if(ready)ring(0,0,r+5,r+5,'#fff4a4',3,null,time*4,pi*1.25);
 c.shadowColor='black';c.shadowBlur=4;
 txt(label,0,r*.69,i===0?24:21,white,'center',true);
 if(touch&&!a){c.restore();return}const badge=a?46:26;
 rect(-r*.74-badge/2,-r*.74-11,badge,22,'#081730ed');
 txt(touch?(change(f)?'2 点':'4 点'):key+(a?' · '+(change(f)?2:4):''),-r*.74,-r*.74,15,edge);
 c.restore()
}

// Continuous trajectories rendered in world space. No VFX textures.
const steel='#739dbc',ice='#5eedff',violet='#7953ff';
function glow(x,y,r,color,intensity=1,aspect=1){
 if(r<=0||intensity<=0)return;
 c.save();c.translate(x,y);c.scale(1,aspect);c.globalAlpha*=Math.min(1,intensity);
 const g=c.createRadialGradient(0,0,0,0,0,r);
 g.addColorStop(0,'#fffbe2');g.addColorStop(.24,color);g.addColorStop(1,color+'00');
 rect(-r,-r,2*r,2*r,g);c.restore()
}
// Variable width, tapered ribbon around a parametric curve, using the local normal.
function ribbon(fn,lo,hi,w,color,N=18){
 if(hi<=lo)return;
 const left=[],right=[];let prev=fn(lo-.005);
 for(let j=0;j<=N;j++){
 const q=j/N,[x,y]=fn(lo+(hi-lo)*q),dx=x-prev[0],dy=y-prev[1];
 const width=w*Math.sin(q*pi)**.72*(.38+q)/Math.max(.001,Math.hypot(dx,dy));
 left.push([x-dy*width,y+dx*width]);right.push([x+dy*width,y-dx*width]);prev=[x,y]
 }
 path(left.concat(right.reverse()),color)
}
function current(fn,lo,hi,w,color){
 if(color===steel)return pressureStroke(fn,lo,hi,w);
 ribbon(fn,lo,hi,w,color);ribbon(fn,lo,hi,w*.42,'#fff3ab');ribbon(fn,lo,hi,w*.15,white)
}
function orbit(x,y,r,h,tilt,phase,front,color,width){
 c.save();c.translate(x,y);c.rotate(tilt);
 const curve=a=>[Math.cos(a)*r,Math.sin(a)*h];
 const offset=front?0:pi;
 ribbon(curve,offset,offset+pi,width*.45,color);
 for(let j=0;j<2;j++){
 const theta=((phase+j*pi)%tau+tau)%tau;
 if(theta>=offset&&theta<=offset+pi){
 const [px,py]=curve(theta);
 current(curve,Math.max(offset,theta-1.65),theta,width,color);glow(px,py,13,color);star(px,py,5)
 }
 }
 c.restore()
}
function rupture(x,y,r,u,g){
 const color=g?ice:steel;
 c.save();c.translate(x,y);c.scale(1,.32);
 const p=out(progress(u,0,.58));
 for(let i=0;i<13;i++){
 c.rotate(2.4);
 const a=r*(.4+.65*hash(i+5)),pts=[[0,0]];
 for(let j=1;j<=7;j++){
 const v=clamp(p*7-j+1,0,1);
 if(!v)break;
 const z=a*(j-1+v)/7,h=(hash(j*25+i)-.5)*a*.2;
 pts.push([z,h]);
 if(j===4&&p>.65)path([[z,h],[z+25,h+31],[z+67,h+27]],null,'#291e2b',5)
 }
 path(pts,null,'#211626',11*(1-u)+2);
 path(pts,null,color,6*(1-u)+1);
 if(u<.33)path(pts,null,white,3)
 }
 c.restore();
 glow(x,y,r*.85,color,.76*(1-u),.25)
}
function shock(x,y,r,u,g){
 const p=out(u),color=g?ice:'#739dbc';
 if(u>=1||u<=0)return;
 c.save();c.translate(x,y);c.globalAlpha*=(1-u)**.65;
 for(let j=0;j<3;j++){
 const q=clamp(p-j*.08,0,1);
 const fn=a=>[Math.cos(a)*r*q,Math.sin(a)*r*.231*q-18*j*p];
 for(let i=0;i<4;i++){let th=i*pi*.5+u*1.6+j;current(fn,th,th+1.48,12*(1-u)/(j+1),j===1?paper:color)}
 }
 c.restore()
}
function converge(r,t,p,g){
 for(let i=0;i<26;i++){
 const a=i*2.4,v=(t*2.6+hash(i))%1,l=r*(1-v);
 c.save();c.rotate(a);c.translate(l,0);c.rotate(.43);
 path([[0,0],[r*.15,-2*p],[r*.24,0],[r*.15,2*p]],i%2?white:g?ice:steel);c.restore()
 }
}
// A shoulder drives an air front. The displaced air peels off and dissipates after braking.
function pressureStroke(fn,lo,hi,width,alpha=1){
 c.save();c.globalAlpha*=alpha;
 ribbon(fn,lo,hi,width*1.32,'#163458b0');
 ribbon(fn,lo,hi,width,'#a9d9ed');
 ribbon(fn,lo,hi,width*.55,'#ffffff');
 c.restore()
}
function inertia(a,front){
 const t=a.t,stop=a.hit?a.confirm:.36,travel=clamp(t-a.at,0,stop-a.at);
 const brake=progress(t,stop,.19);
 if(brake>=1)return;
 const build=out(progress(t,0,a.at)),drive=out(progress(travel,0,.075));
 const push=build*(1-brake),span=80+drive*295;
 c.save();c.globalAlpha*=push;
 if(!front){
  // Linear streaks follow the moving fighter, curving around his silhouette.
  for(let i=0;i<19;i++){
   const j=hash(i+71),b=(i%2?1:-1)*(16+78*j);
   const p=(t*4.2+hash(3*i+7))%1;
   const flow=s=>[68-span*s-120*brake,-102+b*(1+.31*Math.sin(pi*s))-(12+13*j)*s];
   const lo=.13+p*.69;
   pressureStroke(flow,lo,lo+.21+.47*j,1.4+(i%4===1?6:1.2)*drive,Math.sin(p*pi)*.91)
  }
  // Wake hoops are left at the distance traveled, rather than attached to the shoulder.
  for(let i=0;i<3;i++){
   const age=t-a.at-.082*i;
   if(age<=0||age>.24||travel<i*.082)continue;
   const q=age/.24,h=49+103*out(q),x=30-(travel-.082*i)*1460;
   for(const sign of [-1,1]){
    const arc=s=>[x+Math.cos(s)*h*.31+12*Math.sin(s),-93+sign*Math.sin(s)*h*.83];
    pressureStroke(arc,.15,2.52,6*(1-q),1-q)
   }
  }
 }else{
  const nose=64+drive*37+brake*68;
  const bow=s=>[nose-(78+46*drive)*s*s,-95+(54+60*drive+25*brake)*s];
  pressureStroke(bow,-1.05,1.01,8+drive*4);
  for(const sign of [-1,1]){
   const lip=s=>[nose+10-146*s*s,-95+sign*(77+54*drive)*s];
   pressureStroke(lip,.13,.96,3.4);
   const edge=s=>[84-285*s,-96+sign*(85*Math.sin(s*2.2)+16*s)];
   pressureStroke(edge,.16,.88,4*drive,.85)
  }
 }
 c.restore()
}
function transferImpulse(u){
 const p=out(progress(u,0,.73));
 c.save();c.globalAlpha*=(1-u)**1.5;
 for(let j=0;j<2;j++){
  const radius=27+(125-36*j)*p;
  const arc=s=>[p*(124-j*95)+Math.cos(s)*radius*.32,Math.sin(s)*radius];
  pressureStroke(arc,-2.25,2.25,(j?6:12)*(1-u))
 }
 for(let i=0;i<10;i++){
  const j=hash(41+i),y=(i%2?1:-1)*(.18+.72*j);
  const beam=s=>[s*259*(1.1-j*.34),y*151*s];
  pressureStroke(beam,u,p,2+j*6)
 }
 c.restore()
}
function stream(f,front){
 const {x,y,z,d,a,air}=f,k=a?.k,t=a?.t||0,u=a?t/a.len:0;
 c.save();c.translate(x,y-z);c.scale(d,1);
 if(air){
 const p=Math.min(1,z/120);
 orbit(0,-13,95*p,17*p,-.09,game.t*5,front,ice,4);
 if(!front)glow(0,-103,141,'#267ffe',.37*p)
 }
 if(k==='dash')inertia(a,front);
 if(k==='dodge'&&a.y&&!a.crossed){
 const dx=(a.ox-x)*d,dy=a.oy-y;
 const q=Math.sin(u*pi);
 if(!front){
  for(let j=-5;j<=5;j++){
   const offset=j*13;
   const curve=s=>[offset+dx*s+Math.sin(s*pi)*j*3,-95+dy*s+Math.sign(dy)*99*(s-.5)];
   pressureStroke(curve,0,1,1.6+3.9*q,q*(j%2?.77:.37))
  }
  shock(dx,dy,82,u,f.g)
 }else{
  const crest=s=>[Math.sin(s)*92,-32+Math.cos(s)*26*Math.sign(a.y)];
  pressureStroke(crest,-1.47,1.47,5*q,q)
 }
 }
 if(k==='dodge'&&!a.y&&!a.crossed&&(!a.awaitSwipe||t>=.10)||k==='escape'&&t<a.at){
 const q=Math.sin((k==='escape'?t/a.at:u)*pi),dir=k==='dodge'&&a.x*d<0?-1:1;
 c.scale(dir,1);
 if(!front){
 for(let i=0;i<16;i++){
 const h=-21-hash(i)*160,p=(u*3+hash(i+31))%1,w=q*(260+180*hash(i));
 const fn=v=>[65-w*v,h-(h+103)*.45*v+12*Math.sin(v*6+i+u*15)];
 ribbon(fn,p*.8,p*.8+.42,(i%3?5:17)*q,i%3===0?f.g?violet:steel:i%2?white:'#d6eef6')
 }

 }
 }
 if(k==='charge'||k==='shift'||k==='grab'){
 const g=f.g||k==='shift',p=k==='grab'?Math.sin(u*pi):Math.min(1,.32+u);
 const cx=k==='grab'?88:g?59:0,cy=k==='grab'?-132:g?-143:-204;
 if(!front){
 if(k==='charge'&&!g)for(let j=0;j<20;j++){
 const q=(hash(j)+t*1.3)%1;
 const dx=(j%2?1:-1)*(54+(1-q)*136);
 const dy=-q*q*115;
 ring(dx,dy,q*4+1,3,null,0,j%2?'#804a35':'#ffe9ad',q*4)
 }
 glow(cx,cy,68+122*p,g?'#3982ff':steel,p*.88);
 c.save();c.translate(cx,cy);converge(110+p*120,t,p,g);c.restore()
 }
 if(k==='grab'){
 for(let sign of [-1,1])current(v=>[119+Math.cos(v)*112,-123+sign*Math.sin(v)*96],pi*(1-p),pi,8*p,steel)
 }else{
 for(let j=0;j<2;j++)orbit(cx,cy,(78+46*p)*(1-j*.2),27,j?.57:-.57,t*9+j,front,g?ice:steel,5);
 if(front&&k==='charge')ring(0,-5,104,24,g?gold:white,5,null,-pi*.5,u*tau)
 }
 }
 if(k==='smash'||k==='drop'){
 const p=progress(t,0,a.at);
 if(!front&&k==='drop'){
 for(let j=-3;j<=3;j++)current(v=>[j*28+Math.sin(v*4+j)*13,-33-520*v],0,(1-u)*p,12,ice)
 }
 if(front&&k==='smash'&&t<a.at+.13){
 const fn=v=>[120*Math.sin(v*pi*.81),-217+218*v*v];
 current(fn,Math.max(0,(t-a.at)*7),p,24,steel)
 }
 }
 if(k==='press'||k==='lift'||k==='rise'){
 const down=k==='press',p=out(progress(t,0,a.at||.18)),r=down?226:488;
 c.globalAlpha*=1-u**3;
 for(let j=0;j<3;j++)orbit(down?217:0,down?-290+265*p+j*16:-25-j*86*p,r*(1-j*.14)*p,44*p,0,t*8+j*2,front,j===1?gold:ice,6);
 if(!front){
 for(let i=0;i<21;i++){
 const tx=(down?218:0)+r*(hash(i)*2-1),v=(u*2+hash(i+2))%1;
 const fn=s=>[tx+Math.sin(i+s*5)*17,down?-382+394*s:10-340*s];
 ribbon(fn,Math.max(0,v-.45),v,8,i%2?'#ddfeff':'#5555fc')
 }
 }
 }
 if(k==='spin'){
 const o=game.f[1-f.id],theta=(t-a.at)*tau/.81;
 for(let j=0;j<3;j++)orbit(0,-100,182+j*23,75+j*14,.12*(j-1),theta+j*2,front,j===1?ice:gold,7);
 if(a.hit&&o.held==='spin'&&front){
 const tx=d*(o.x-x),ty=o.y-o.z-y+z-94;
 current(s=>[tx*s,-115+(ty+115)*s+Math.sin(pi*s)*32],0,1,7,violet);
 glow(tx,ty,88,'#544cff',.59)
 }
 }
 if(k==='rush'){
 const wind=progress(t,2.4,.72);
 if(!front){
 for(let i=0;i<52;i++){
 const h=-420+hash(i)*560,v=(t*3+i*.216)%1;
 const dx=660*v;
 path([[-dx,h],[-dx-320,h+hash(i)*13],[-dx+212,h-3]],i%2?'#8ab2d677':'#fafcff99')
 }
 if(t>2.4&&t<3.12){c.save();c.translate(39,-160);converge(400,t,1,false);glow(0,0,170*wind,steel);c.restore()}
 }else if(t>.17&&t<2.42){
 for(let i=0;i<6;i++){
 let v=(t*7+i*.36)%1,ty=-189+i*21;
 current(s=>[-116+272*s,ty+Math.sin(pi*s)*(i%2?36:-36)],v*.6,.55+v*.45,7,steel)
 }
 }else if(t>3.09){
 const p=out(progress(t,3.09,.44));
 current(s=>[92+590*s,-169-160*s],0,p,68*(1-p),steel)
 }
 }
 c.restore()
}
function trail(e){
 const {x,y,z,k,d,t,v,g}=e,u=t/e.life,col=g?ice:steel;
 c.save();c.translate(x,y-z);c.scale(d,1);
 if(k==='blink'){
  const dist=(v-x)*d,dy=game.f[e.id].y-y+z;
  c.globalAlpha*=1-u;
  for(let i=0;i<7;i++){
   const sign=i%2?1:-1,offset=(i-3)*23;
   const arc=s=>[dist*s,-114+offset+dy*s+sign*43*Math.sin(pi*s)];
   pressureStroke(arc,u*.96,Math.min(1,.64+u*3),i%2?3:6,.8)
  }
  glow(0,-119,95,ice,.53*(1-u),1.4);
 }
 if(k==='swing'){
 const fn=s=>v===4?[24+84*Math.sin(s*2.24),-62-s*192]:v===5?[99*Math.sin(s*pi*.78),-240+219*s]:[s*(g?229:149),-(v===3?102:162)+Math.sin(pi*s)*(v===2?-20:15)];
 current(fn,Math.max(0,u*1.44-.44),.74+.26*out(u),13*(1-u),col)
 }
 if(k==='star'){
 const dx=(e.tx-x)*d,dy=e.ty-y+z;
 const reach=Math.max(90,Math.min(810,dx)),targetY=dx>810||abs(e.ty+112-y)>380?-110:dy;
 for(let j=0;j<v-3;j++){
 const fn=s=>[62+(reach-62)*s,-158+(158+targetY)*s+(j-1)*86*Math.sin(s*pi)];
 const p=out(clamp(u*2.3+.25,0,1));
 current(fn,Math.max(0,u*1.52-.52),p,13*(1-u),'#226bff');
 const [tx,ty]=fn(p);glow(tx,ty,42*(1-u),ice);star(tx,ty,12*(1-u))
 }
 }
 if(k==='hit'){
 c.translate(0,-118);if(e.skill==='dash')transferImpulse(u);
 c.rotate(hash(x+v)*pi);
 const big=v>=380,p=out(progress(u,0,.48)),r=big?166:82;
 glow(0,0,r*(1-u),col,1-u);
 for(let i=0;i<(big?25:14);i++){
 c.rotate(2.4);
 const l=r*(.3+hash(i)*1.05),w=(1-u)**3*(i%2?11:5);
 path([[l*u,0],[l*(p*.38+u*.62),-w],[l*p,0],[l*(p*.38+u*.62),w]],i%3?i%2?white:g?gold:"#ccedff":col)
 }
 }
 if(k==='escape'||k==='takeoff'){
 shock(0,0,261,u,g);
 for(let j=0;j<8;j++){
 const fn=s=>[Math.sin(j+s*4+u*4)*(100-55*s),-310*s];
 current(fn,u,Math.min(1,.19+2*u),6*(1-u),j%2?g?gold:steel:g?ice:white)
 }
 }
 if(k==='wall')shock(0,-75,192,u,g);
 c.restore();
 if(k==='hit'&&e.skill==='rush'&&v===55&&e.serial%4!==0)return;
 if(k==='hit'||k==='miss'){
 c.save();c.globalAlpha=1-u**3;
 const sx=x+d*(24+(e.serial%3)*16),sy=Math.max(130,y-z-192-58*u);
 c.lineWidth=4;c.strokeStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='bold 24px Arial';
 if(k==='hit')c.strokeText('−'+v,sx,sy);
 else rect(sx-94,sy-17,188,34,'#101c34da');
 txt(k==='hit'?'−'+v:'擒抱落空 · 未消耗',sx,sy,k==='hit'?24:17,k==='hit'?white:gold);
 c.restore()
 }
}
// Render the same front and simulation clock used for damage, including during hit stop.
function groundWave(w,front){
 const {p,t,range,depth}=w,head=w.front;
 const travel=(range-150)/1330;
 const fade=1-progress(t,travel+.23,.45);
 if(fade<=0)return;
 c.save();c.translate(w.x,w.y);c.scale(w.d,1);c.globalAlpha*=fade;
 if(!front){
  rupture(57,0,124+22*p,progress(t,0,.76),false);
  // A branching seam opens along the floor; each branch grows after the crest passes.
  for(let i=0;i<3;i++){
   const line=[],y=(i-1)*depth*.32;
   for(let n=0;n<=32;n++){
    const x=Math.min(54+22*n,head);
    const z=y+(hash(n+13*i)-.5)*29;
    line.push([x,z]);
    if(n%3===0&&i!==1){
     const q=clamp((head-x)/70,0,1),h=(i-1)*q*depth*(.26+.29*hash(n*7+i));
     path([[x,z],[x-23*q,z+h*.55],[x-14*q,z+h]],null,'#313341',3)
    }
    if(x===head)break
   }
   path(line,null,'#25283a',i===1?12:5);
   path(line,null,'#939cb0',i===1?5:2)
  }
 }else{
  if(t<.34)shock(60,0,152,t/.34,false);
  // Staggered plates buckle upward, then break and fall back in the order they rose.
  for(let row=-1;row<=1;row++){
   for(let i=0;i<15;i++){
    const n=31*(row+1)+i,x=78+i*39+hash(n+53)*23;
    if(x>head-4)break;
    const age=t-Math.max(0,(x-150)/1330);
    const v=progress(age,.015*hash(n+5),.27+.16*hash(n+14));
    if(v<=0||v>=1)continue;
    const lift=out(progress(v,0,.24))*(1-progress(v,.22,.78)**1.45);
    const h=(15+66*hash(n+7))*(1+.36*p)*(row===0?1:.54)*lift;
    const b=9+hash(n)*18;
    c.save();c.translate(x-12*v,row*depth*.33+19*(hash(n+9)-.5));
    c.globalAlpha*=1-progress(v,.58,.42);
    const tilt=(hash(n+22)-.62)*.94;
    const top=h*tilt,edge=(hash(3*n+17)-.5)*h*.54;
    const left=[top-b*.87,-h+edge],peak=[top+b*.19,-h-9*lift],right=[top+b,-h-edge];
    const lip=[top+b*.55,-.67*h],notch=[top-b*.38,-.76*h];
    path([[-b,2],left,peak,right,[b*.83,-h*.25],[b*.56,4]],'#554e51','#37313d',1.8);
    path([[-b,2],left,notch,lip,[b*.12,-h*.15]],n%2?'#b49f86':'#8e817b');
    path([left,peak,right,lip,notch],n%2?'#f6e1bc':'#ecd2b5','#655954',1.3);
    path([right,[b*.83,-h*.25],lip],'#827571');
    path([left,peak,right],null,'#fff2db',2);
    if(v<.74){
     const s=4+hash(4*n+15)*6;
     c.translate(top+(hash(n+33)-.5)*v*112,-h-(12+hash(n+21)*48)*Math.sin(v*4.2));
     c.rotate(tilt+v*4);
     path([[-s,0],[-.31*s,-s],[s,-.42*s],[.53*s,.74*s],[-.29*s,s]],'#877970','#50434a',1);
     path([[-s,0],[-.31*s,-s],[s,-.42*s],[0,.27*s]],'#e4c7a5')
    }
    c.restore()
   }
  }
  const q=1-progress(t,travel,.21);
  if(q>0){
   const crest=s=>[head-82*s*s,-10+(82+p*34)*s];
   pressureStroke(crest,-1.24,.46,10*q,q);
   for(let i=0;i<7;i++){
    const v=(t*5+hash(i+6))%1;
    const line=s=>[head-9-(75+105*hash(i+7))*s,6-(32+86*hash(i+36))*Math.sin(s*2.25)];
    pressureStroke(line,v*.64,.5+.5*v,4*q,Math.sin(v*pi)*q)
   }
  }
 }
 c.restore()
}
function sceneFX(front){
 for(const w of game.waves)groundWave(w,front);
 for(const f of game.f)if(f.a||f.air)stream(f,front);
 for(const e of fx){
 const {k,x,y,d,t,g,v}=e,u=t/e.life;
 if(['impact','wave','pressWave','land','slam'].includes(k)){
 const press=k==='pressWave',cx=x+(press?215*d:0),r=v>5?v:press?229:k==='impact'?365:132;
 if(!front&&press)gravityWell(cx,y,u);
 if(!front&&e.skill!=='lift'){
 c.save();c.globalAlpha=1-u;rupture(cx,y,r,u,g);c.restore()
 }
 if(front){
 if((k==='wave'&&e.skill!=='lift'||press)&&u<.54)upheaval(cx,y,r,u*1.45,g);
 shock(cx,y,r,u,g)
 }
 }else if(front)trail(e)
 }
}
// Slabs hinge up at the fault, lift, then crumble as the wave passes.
function upheaval(x,y,r,u,g){
 c.save();c.translate(x,y);
 for(let i=0;i<18;i++){
 const side=i%2?1:-1,dist=.23+.74*hash(i*3);
 const v=progress(u,.07*dist,.59+.2*hash(i+93));
 if(v<=0||v>=1)continue;
 const arc=4*v*(1-v),l=(r*.49+55)*(1-dist*.53)*(.43+hash(i+21)*.56);
 c.save();c.scale(side,1);c.translate(dist*r*(.59+.44*v),hash(i+44)*36-11);
 c.globalAlpha*=1-progress(v,.6,.4);
 c.rotate(.18+.75*dist+.39*v);
 const h=arc*l,w=(.19+hash(i+14)*.13)*h;
 const p=[[-w,0],[-.8*w,-h*.68],[.22*w,-h],[w,-h*.91],[w*1.34,-h*.32],[w,0]];
 path(p,g?'#1b2952':'#424659','#281323',2);
 path([p[1],p[2],p[3],[w*.19,-h*.62]],g?'#dffaff':'#e8ddd0');
 path([p[0],p[1],[w*.19,-h*.62],[w*.49,-h*.13]],g?'#4778ad':'#9a9186');
 path([[0,0],[-w,0],p[1],p[2],[-w*.58,-h*.62]],g?ice:'#a4c7d7');
 if(v<.52){
 const tip=1.64*h*(1-v);
 path([[0,-h*.6],[w,-h*.76],[w*1.2,-tip*1.6]],g?'#99f2ffac':'#e0f4ffc9')
 }
 c.restore()
 }
 c.restore()
}
function gravityWell(x,y,u){
 c.save();c.translate(x,y);c.globalAlpha*=Math.sin(pi*u)**.6;
 for(let i=-5;i<=5;i++)for(let side of [-1,1]){
 const fn=s=>{
 const dx=s*.8+side*i*.11,dz=i*.16-side*s*.57;
 const fall=Math.exp(-4.7*(dx*dx+dz*dz));
 return [dx*187,dz*60+fall*136*Math.sin(pi*u)-126*(1-u)**2]
 };
 ribbon(fn,-1,1,3,i%2?'#2186ff':'#17dafa')
 }
 glow(0,0,112,'#086cff',.68,.63);
 c.restore()
}

// Notices use screen coordinates so the player can read them near a stage edge.
function skillNotices(){
 for(const e of fx){
  const counter=e.k==='counter';
  if(!counter&&e.k!=='perfect')continue;
  const t=e.t,u=t/e.life,p=out(progress(t,0,.15));
  const subject=game.f[e.id];
  const x=clamp(640+(subject.x-cam)*zoom,157,1123);
  const y=clamp(445+panY+(subject.y-subject.z-265-445)*zoom,197,381);
  c.save();c.globalAlpha=1-progress(u,.63,.37);
  if(!counter&&t<.45){
   c.save();c.translate(640+(e.x-cam)*zoom,445+panY+(e.y-e.z-118-445)*zoom);
   c.globalAlpha*=1-t/.45;
   for(let i=0;i<12;i++){
    c.rotate(tau/12);
    const r=(46+83*out(t/.45))*(i%2?1:.78);
    path([[r-13,0],[r,-3],[r+55,0],[r,3]],'#cdffff','#2986bc',1)
   }
   c.restore()
  }
  c.translate(x,y-24*p-11*u);c.rotate(-.07);
  const w=counter?71:115;
  const color=counter?'#ffcd66':'#99fbff';
  c.scale(.72+.28*p+.16*Math.sin(p*pi),.65+.35*p);
  brushBand(-w,-22,2*w,46,'#091529ee',0);
  path([[-w-13,20],[w+33,15],[w-8,22],[-w,24]],counter?'#ff562c':'#4ee8ff');
  txt(counter?'破招':'完美闪避',0,-2,39,color,'center',true,900);
  rect(-111,26,222,25,'#08172de6');
  txt(counter?'奥义 +1   冷却重置':'奥义 +1  技能减半  瞬移就绪',0,39,16,white);
  c.restore()
 }
}

// Analytic sphere in camera space. The fragment shader samples rotating molten strata
// in 3D; the shock front and ejecta have their own ground-space timelines.
let renderCore;
function makeCore(){
 const layer=document.createElement('canvas');layer.width=960;layer.height=540;
 const gl=layer.getContext('webgl',{alpha:true,depth:false,antialias:false,premultipliedAlpha:false});
 if(!gl)return null;
 const prog=gl.createProgram();
 function add(type,source){
 const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
 if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
 gl.attachShader(prog,sh)
 }
 add(gl.VERTEX_SHADER,'attribute vec2 xy;void main(){gl_Position=vec4(xy,0.,1.);}');
 add(gl.FRAGMENT_SHADER,`precision highp float;
 uniform vec3 info;
 float h(vec3 p){
 p=fract(p*.1031);p+=dot(p,p.zyx+33.33);return fract((p.x+p.y)*p.z);
 }
 float n(vec3 p){
 vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 vec3 d=vec3(0.,1.,0.);
 return mix(mix(mix(h(i),h(i+d.yxx),u.x),mix(h(i+d.xyx),h(i+d.yyx),u.x),u.y),
 mix(mix(h(i+d.xxy),h(i+d.yxy),u.x),mix(h(i+d.xyy),h(i+d.yyy),u.x),u.y),u.z);
 }
 float rock(vec3 p){
 return .51*n(p)+.26*n(p*2.15)+.14*n(p*4.3)+.065*n(p*9.)+.035*n(p*21.);
 }
 void main(){
 float t=info.x;
 vec2 q=(vec2(gl_FragCoord.x,540.-gl_FragCoord.y)/.75-vec2(640.,info.y))/info.z;
 float l=length(q);
 if(l>1.26)discard;
 float vapor=n(vec3(q*vec2(28.,6.),t*2.1)+vec3(0.,t*4.,0.));
 float edge=l+.017*(n(vec3(q*30.,t*.34))-.5);
 if(edge>=1.){
 float f=(edge-1.)*(8.+vapor*13.);
 gl_FragColor=vec4(1.,.13+.76*exp(-f*4.),.027+exp(-f*7.),max(0.,1.-f*.64));return;
 }
 vec3 norm=vec3(q,sqrt(max(0.,1.-l*l)));
 float a=t*.28+.2;vec3 p=norm;p.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.yz;p.x+=t*.04;
 float cr=rock(p*4.);
 float v=rock(p*11.+cr*.94);
 float fiss=abs(cr-.53+.14*(v-.5));
 float lava=(.015+.007*sin(t*6.+v*14.))/(.005+fiss);
 lava+=.32*pow(v,3.)+.85*pow(l,8.);
 float shine=pow(l,14.)*(1.1+vapor)+pow(l,3.)*.22;
 vec3 basalt=vec3(.105,.061,.093)*(.4+v*1.44)+vec3(.13,.10,.11)*floor(v*5.)*.21;
 vec3 heat=vec3(1.28,.22,.016)*lava*lava+vec3(.64,.11,.01)*lava;
 vec3 col=basalt+heat+vec3(1.,.39,.048)*shine+vec3(.1,.23,.42)*max(0.,lava-1.48);
 gl_FragColor=vec4(col,1.);
 }`);
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('meteor shader');
 gl.useProgram(prog);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(prog,'xy'),info=gl.getUniformLocation(prog,'info');
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 return (t,y,r)=>{
 if(gl.isContextLost())return false;
 gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform3f(info,t,y,r);gl.drawArrays(gl.TRIANGLES,0,3);
 c.drawImage(layer,0,0,1280,720);return true
 }
}
function fallbackCore(t,y,r){
 c.save();c.translate(640,y);c.rotate(t*.16);
 const gr=c.createRadialGradient(0,0,r*.12,0,0,r);
 ['#1d1021','#55172a','#9c2816','#ff5216','#ffe481'].forEach((v,i)=>gr.addColorStop([0,.6,.87,.97,1][i],v));
 ring(0,0,r,r,'#fff2b8',6,gr);c.clip();
 for(let j=0;j<156;j++){
 const a=hash(j)*tau,l=r*Math.sqrt(hash(j+96)),x=Math.cos(a)*l,h=Math.sin(a)*l;
 const s=r*(.035+hash(j+55)*.15)*(1-.5*l/r);
 const p=Array.from({length:7},(_,k)=>[x+s*Math.cos(k*.91),h+s*Math.sin(k*.91)*(.54+hash(j+k)*.52)]);
 path(p,['#3d1f26','#611c20','#271629','#49202a'][j%4],'#f84a13',3);
 if(j%4===0)path(p.slice(2,5),null,gold,1.8+Math.sin(t*5+j))
 }
 c.restore()
}
function meteor(a){
 const t=a.t,arrival=progress(t,0,.86),collision=progress(t,.84,1.38),burn=progress(t,.87,2.53);
 const alpha=progress(t,0,.18)*(1-progress(t,3.54,.7));
 c.save();c.globalAlpha=alpha*.93;
 rect(0,0,1280,720,grad(0,670,'#020321','#480f28'));
 for(let i=0;i<98;i++){
 const d=hash(i+126)*6.28,p=(hash(i)+t*.19)%1;
 const x=640+Math.cos(d)*820*p,y=218+Math.sin(d)*560*p;
 path([[x,y],[x+1,y+1],[x-Math.cos(d)*19,y-Math.sin(d)*13]],i%2?gold:white)
 }
 const r=80+684*arrival**2+182*collision;
 const y=-175+arrival*653-r+collision*194;
 glow(640,y,r*1.38,'#ff5414',.94);
 if(renderCore===undefined){try{renderCore=makeCore()}catch{renderCore=null}}
 c.save();c.globalAlpha*=1-progress(t,2.19,1.15);
 if(t<3.34){
 if(!renderCore||!renderCore(t,y,r))fallbackCore(t,y,r);
 for(let i=0;i<78;i++){
 const phase=i*2.4,base=phase+.22*t,w=(hash(i+5)+t*1.8)%1;
 const fn=s=>{
 const theta=base+.06*Math.sin(phase+s*5+t*7);
 return [640+Math.cos(theta)*r*(.986+.14*s),y+Math.sin(theta)*r*(.98+.027*s)-s*r*.41]
 };
 ribbon(fn,.01,w,18*(1-w),i%3?'#ffcb5188':'#ff351ac9',8)
 }
 }
 c.restore();
 if(t>.81){
 const pulse=1-((t-.81)%.6)/.6;
 glow(640,515,955,'#ff5d13',.92,.29);
 glow(640,486,901,'#ffca5b',.85*pulse,.065);
 for(let j=0;j<34;j++){
 const x=1280*hash(j+2),l=clamp((t-.81-abs(x-640)/1650)*2,0,1);
 const h=(127+hash(j+1)*315)*l*(.63+.24*Math.sin(j+8*t)+.25*pulse);
 const fn=s=>[x+(x-640)*.29*s+32*Math.sin(9*s+j+9*t)*s,582-h*s];
 ribbon(fn,0,l,46,'#ff461cb0',11);ribbon(fn,0,l*.8,21,'#ffd966eb',10)
 }
 for(let i=0;i<124;i++){
 const p=(t*(.34+hash(i)*.55)+hash(i+7))%1,x=hash(i+194)*1380-50+(p-.5)*(i%2?-152:152),h=594-p*632;
 const w=2+hash(i+15)*9;
 path([[x,h],[x+w*.71,h-4],[x+w,h+2],[x+13,h+w*3]],i%4?'#ffc266':'#201429')
 }
 for(let j=0;j<4;j++)shock(640,516,1010,progress(t,.84+j*.6,.87),false);
 rect(0,541,1280,179,grad(541,720,'#fd592700','#5a1b2c'));
 if(burn>.6)glow(640,565,730,'#ff5a1c',.55*(1-burn),.12)
 }
 c.restore()
}

const view=document.querySelector('main'),gate=document.querySelector('#gate'),statusText=document.querySelector('#status'),enter=document.querySelector('#enter');
let ready=false,manual=false,rotated=false;
function fitScreen(){
 const width=view.clientWidth,height=view.clientHeight,vertical=width<height;
 if(!vertical)manual=false;
 rotated=vertical&&manual;
 const w=Math.min(rotated?height:width,(rotated?width:height)*16/9);
 canvas.style.width=w+'px';canvas.style.height=w*9/16+'px';
 view.classList.toggle('turn',rotated);
 if(!ready)return;
 gate.hidden=!vertical||manual;
 if(!gate.hidden){
 if(scene==='fight'&&!game.end)pause();
 statusText.textContent='请将手机横过来';
 enter.hidden=false;document.querySelector('#hint').hidden=false
 }
}
enter.onclick=()=>{manual=true;unlock();fitScreen()};
document.querySelector('#again').onclick=()=>location.reload();
window.addEventListener('resize',fitScreen);
if(window.ResizeObserver)new ResizeObserver(fitScreen).observe(view);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(scene==='fight'&&!game.end)pause();clearInput()}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
fitScreen();
const files=Object.keys(art);
let loaded=0;
function loadArt(k){
 return new Promise((ok,fail)=>{
 const img=images[k]=new Image();
 const timeout=setTimeout(()=>fail(k),35000);
 img.onerror=()=>{clearTimeout(timeout);fail(k)};
 img.onload=()=>{
 clearTimeout(timeout);loaded++;
 document.querySelector('#fill').style.width=100*loaded/files.length+'%';
 statusText.textContent='准备对战　'+Math.floor(100*loaded/files.length)+'%';ok()
 };
 img.src=art[k]
 })
}
Promise.allSettled(files.map(loadArt)).then(results=>{
 document.querySelector('#bar').hidden=true;
 if(results.some(r=>r.status==='rejected')){
 statusText.textContent='部分素材加载失败，请检查网络';
 document.querySelector('#again').hidden=false;return
 }
 ready=true;fitScreen();requestAnimationFrame(loop)
});
