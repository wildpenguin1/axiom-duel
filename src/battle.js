'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), abs=Math.abs;
const form=f=>f.g?'万有引力':'经典力学';
const change=f=>!f.g&&f.hp<5000;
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
const interruptible=a=>a.k==='atk'||skills.includes(a.k);
const labels={dash:'惯性冲撞',charge:'蓄力',smash:'动量爆发',press:'重力压制',drop:'重力坠落',lift:'失重',rise:'升空',spin:'引力弹弓',shift:'苹果落下之时',grab:'擒抱',rush:'绝对作用力',meteor:'天体坠落',escape:'脱身',dodge:'闪避'};
const titles=['力能改变物体的状态，这在你身上得到了很好的印证','你看，苹果已经落下了'];
function fighter(id){
 return {id,x:id?854:426,y:530,z:0,d:id?-1:1,g:false,air:0,hp:10000,mp:0,cd:[0,0,0],a:null,practiceArmor:Armor.NONE,armorFlash:0,walk:0,moving:false,
 stun:0,down:0,rising:0,wake:0,bounce:0,hang:0,forced:false,juggled:false,chase:0,ascent:0,recoil:0,
 vx:0,vz:0,safe:0,held:false,combo:0,damage:0,grace:0,wall:false,seq:0,chain:0,flash:0,dx:0,dy:0,auto:false,hold:0,q:'',queue:0,think:0};
}
class Battle{
 constructor(train=false,fx=()=>{}){
 this.f=[fighter(0),fighter(1)];this.train=train;this.bot=!train;this.free=false;this.fx=fx;this.time=90;this.t=0;this.stop=0;this.end=null;
 }
 emit(k,f,v=0){this.fx(k,f,v)}
 act(f,k,len,at=0,data={}){
 f.armorFlash=0;
 f.a={k,len,at,armor:moveArmor[k]||Armor.NONE,t:0,done:false,hit:false,...data};
 if(k!=='atk'){f.chain=0;f.seq=0}
 f.moving=false;
 if(labels[k])this.emit(k,f);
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
 if(f.g){f.x=clamp(o.x-o.d*122,62,1218);f.y=o.y;f.d=o.d}
 else if(abs(f.x-o.x)<240&&abs(f.y-o.y)<100&&!protectedNow(o)&&!resists(o,{skill:true})){o.vx=(o.x>=f.x?1:-1)*640}
 this.act(f,'escape',.26);f.safe=1.6;
 }else{
 this.act(f,'dodge',.31,0,{x:f.dx||(!f.dy?-f.d:0),y:f.dy});f.safe=.33;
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
 f.d=o.x>=f.x?1:-1;
 if(key==='ult'){
 if(change(f)){
 if(f.mp<2)return false;
 f.mp-=2;f.cd[0]/=2;f.cd[1]/=2;f.safe=2.21;this.act(f,'shift',2.2);return true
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
 this.act(f,'atk',n===(f.g?6:5)?.54:.32,n>=4?.15:.105,{n,pursue:!!(f.chase&&o.grace&&!f.air)});f.chase=0;return true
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
 input(f,key){
 if(this.start(f,key)){f.queue=0;return}
 if(f.a&&interruptible(f.a)&&key!=='dodge'){f.q=key;f.queue=key==='atk'?.34:.26}
 }
 up(f){
 if(!f.air){f.ascent=0;this.emit('takeoff',f)}
 f.air=1.5;f.seq=3;f.vz=0
 }
 win(f,ult=false){if(!this.end)this.end={id:f?.id??-1,art:ult?+f.g:-1}}
 hurt(f,o,dmg,opts={}){
 if(this.end||protectedNow(o)||o.held&&!opts.lock||o.down&&!opts.sweep||o.air&&!opts.high)return false;
 f.wake=0;
 const a=f.a,armored=resists(o,opts);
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
 attack(f,o,dt){
 const a=f.a;if(!a)return;
 a.t+=dt;const {k,t,len,n}=a,dx=(o.x-f.x)*f.d,dy=abs(f.y-o.y);
 const near=(w,h,all=false)=>dy<=h&&abs(dx)<=w&&(all||dx>=-34);
 const hit=(d,opt={})=>this.hurt(f,o,d,{skill:k!=='atk'&&!['rush','meteor'].includes(k),...opt});
 if(k==='charge'){
 if(f.hold&&t<len)return;
 f.cd[1]=f.g?13:12;
 if(!f.g)this.act(f,'smash',.65,.16,{power:Math.min(1,t/len)});
 else if(t<len)this.act(f,'lift',.62,.17);
 else {this.up(f);if(near(228,98,true))this.act(f,'spin',1.07,.13,{auto:true});else this.act(f,'rise',.26)}
 return
 }
 if(k==='dodge'){f.x+=a.x*725*dt;f.y+=a.y*388*dt}
 if(k==='dash'&&t>.065&&t<.36&&!a.hit){
 if(t>=(a.trail||0)){this.emit('skid',f);a.trail=t+.06}
 f.x+=f.d*1460*dt;
 if(near(116,55)&&hit(600,{vz:635,push:158}))a.hit=true
 }
 if(k==='drop')f.z=a.height*Math.max(0,1-(t/a.at)**2);
 if(k==='grab'&&t<=.36){
 // The throw is a direct lock, so check armor before spending meter.
 if(t>=a.at&&near(166,68)&&!protectedNow(o)&&!o.air&&!o.held&&!o.down&&o.z<=220&&!resists(o,{grab:true})){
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
 case 'smash':this.emit('wave',f,155+140*a.power);
 if(near(155+140*a.power,68+45*a.power,true))hit(450+450*a.power,{sweep:true,vz:551+151*a.power,push:60});break;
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
 if(k==='spin'||k==='rise')this.up(f);
 if(k==='meteor')f.z=f.air=0;
 f.a=null;
 }
 }
 ai(f,o,dt){
 f.think-=dt;if(f.think>0)return;
 f.think=.12+Math.random()*.14;
 const x=o.x-f.x,y=o.y-f.y,r=abs(x);
 f.dx=r>106?Math.sign(x):0;f.dy=abs(y)>29?Math.sign(y):0;
 if(f.stun||f.held){if(Math.random()<.14)this.start(f,'dodge');return}
 if(f.a?.k==='charge'){if(Math.random()<.4)f.hold=0;return}
 if(f.a)return;
 if(change(f)&&f.mp>=2||f.mp>=4&&(f.g||r<143))this.start(f,'ult');
 else if(abs(y)<65){
 if(!f.cd[0]&&r<470&&(r>180||Math.random()<.23))this.start(f,'one');
 else if(!f.cd[1]&&r<(f.g?435:200)&&Math.random()<.48){f.hold=Math.random()<.56;this.start(f,'two')}
 else if(r<(f.air?700:f.g?230:150))this.start(f,'atk')
 }
 }
 tick(dt){
 if(this.end)return;
 if(this.stop>0){this.stop-=dt;return}
 this.t+=dt;if(!this.train&&!this.f.some(f=>f.a?.lethal)&&(this.time-=dt)<=0){let [p,b]=this.f;this.win(p.hp===b.hp?null:p.hp>b.hp?p:b);return}
 for(const f of this.f){
 const o=this.f[1-f.id];
 if(this.bot&&f.id&&!f.down&&!f.rising)this.ai(f,o,dt);
 for(let j=0;j<3;j++)f.cd[j]=this.free&&j<2?0:Math.max(0,f.cd[j]-dt);
 for(let name of ['armorFlash','flash','stun','safe','wake','grace','chain','queue','chase'])f[name]=Math.max(0,f[name]-dt);
 f.recoil+=dt;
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
 if(!f.a)f.d=o.x>=f.x?1:-1;
 if(f.queue&&this.start(f,f.q))f.queue=0;
 if((!f.a||f.a.k==='rise')&&f.auto)this.start(f,'atk');
 if((!f.a||f.air&&['atk','spin','rise','meteor'].includes(f.a.k))&&(f.dx||f.dy)){
 const speed=dt*(f.air?.85:1)/Math.max(1,Math.hypot(f.dx,f.dy));
 f.x+=f.dx*377*speed;f.y+=f.dy*216*speed;f.walk+=dt;f.moving=true;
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
