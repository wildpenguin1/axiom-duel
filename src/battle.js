'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), abs=Math.abs;
const form=f=>f.g?'万有引力':'经典力学';
const change=f=>!f.g&&f.hp<5000;
const labels={dash:'惯性冲撞',charge:'蓄力',smash:'动量爆发',press:'重力压制',drop:'重力坠落',lift:'失重',rise:'升空',spin:'引力弹弓',shift:'苹果落下之时',grab:'擒抱',rush:'绝对作用力',meteor:'天体坠落',escape:'脱身',dodge:'闪避'};
const titles=['力能改变物体的状态，这在你身上得到了很好的印证','你看，苹果已经落下了'];
function fighter(id){
 return {id,x:id?854:426,y:530,z:0,d:id?-1:1,g:false,air:0,hp:10000,mp:0,cd:[0,0,0],a:null,walk:0,moving:false,
 stun:0,down:0,vx:0,vz:0,safe:0,held:false,combo:0,damage:0,grace:0,wall:false,seq:0,chain:0,flash:0,dx:0,dy:0,auto:false,hold:0,q:'',queue:0,think:0};
}
class Battle{
 constructor(train=false,fx=()=>{}){
 this.f=[fighter(0),fighter(1)];this.train=train;this.bot=!train;this.free=false;this.fx=fx;this.time=90;this.t=0;this.stop=0;this.end=null;
 }
 emit(k,f,v=0){this.fx(k,f,v)}
 act(f,k,len,at=0,data={}){
 f.a={k,len,at,t:0,done:false,hit:false,...data};
 if(k!=='atk'){f.chain=0;f.seq=0}
 f.moving=false;
 if(labels[k])this.emit(k,f);
 }
 start(f,key){
 if(this.end)return false;
 const o=this.f[1-f.id],a=f.a;
 if(key==='dodge'){
 if(f.cd[2]>0||f.held==='rush'||a||f.down>0)return false;
 const hurt=f.held||f.stun>0;
 if(hurt&&f.mp<1)return false;
 if(hurt){
 f.mp--;f.stun=0;f.held=false;f.vz=f.vx=f.z=f.air=0;f.grace=0;f.wall=false;
 if(o.a?.k==='spin')o.a.detached=true;
 if(f.g){f.x=clamp(o.x-o.d*122,62,1218);f.y=o.y;f.d=o.d}
 else if(abs(f.x-o.x)<240&&abs(f.y-o.y)<100&&!o.safe){o.vx=(o.x>=f.x?1:-1)*640}
 this.act(f,'escape',.26);f.safe=1.6;
 }else{
 this.act(f,'dodge',.31,0,{x:f.dx||(!f.dy?-f.d:0),y:f.dy});f.safe=.33;
 }
 f.cd[2]=15;return true
 }
 if(f.stun||f.held||f.down)return false;
 if(a&&!(a.k==='atk'&&a.hit&&a.t>=a.at+.045&&['one','two','ult'].includes(key)&&!(key==='ult'&&change(f))))return false;
 f.d=o.x>=f.x?1:-1;
 if(key==='ult'){
 if(change(f)){
 if(f.mp<2)return false;
 f.mp-=2;f.cd[0]/=2;f.cd[1]/=2;f.safe=2.21;this.act(f,'shift',2.2);return true
 }
 if(f.mp<4)return false;
 f.mp=0;
 if(f.g){this.act(f,'meteor',4.25,.85,{n:0,fly:!!f.air});f.safe=4.26}
 else this.act(f,'grab',.75,.18);
 return true
 }
 if(key==='atk'){
 let n=f.air?(f.seq===4||f.seq===5?f.seq+1:4):(f.chain?f.seq+1:1);
 if(n>(f.g?6:5))n=1;
 f.seq=n;f.chain=0;
 this.act(f,'atk',n===(f.g?6:5)?.54:.32,n>=4?.15:.105,{n});return true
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
 if(!this.start(f,key)&&f.a&&f.a.k==='atk'&&key!=='dodge'){f.q=key;f.queue=.19}
 }
 up(f){f.air=1.5;f.seq=3;f.vz=0}
 win(f,ult=false){if(!this.end)this.end={id:f?.id??-1,art:ult?+f.g:-1}}
 hurt(f,o,dmg,opts={}){
 if(this.end||o.safe>0||o.held&&!opts.lock||o.down&&!opts.sweep||o.air&&!opts.high)return false;
 const a=f.a;
 if(a){a.hit=true;if(opts.skill&&!a.award){f.mp=Math.min(4,f.mp+1);a.award=true}}
 if(!o.grace){o.combo=0;o.damage=0}
 const amount=Math.round(dmg*(opts.ult?1:Math.max(.52,1-o.combo*.043)));
 o.hp=Math.max(0,o.hp-amount);o.combo++;o.damage+=amount;o.grace=.94;o.flash=.105;
 // The grab already guarantees the KO. Let its closing blow cue the finisher.
 if(!o.hp){
 if(opts.lock&&a?.k==='rush')a.lethal=true;
 else this.win(f,opts.ult);
 }
 this.emit('hit',o,amount);this.stop=amount>=400?.053:.021;
 if(o.a?.k==='charge'&&!o.g&&!opts.grab&&!opts.ult)return true;
 o.a=null;o.q='';o.chain=0;o.down=0;o.air=0;o.wall=false;
 o.stun=opts.stun??.42;o.vx=(opts.push??55)*f.d;
 o.vz=opts.vz??(o.z>0?240:0);
 if(!opts.ult&&!opts.lock&&(o.combo>=12||o.damage>2900)){
 o.vz=-800;o.safe=.85;o.stun=.32;o.vx=f.d*370;o.grace=0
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
 f.x+=f.d*1460*dt;
 if(near(116,55)&&hit(600,{vz:725,push:410}))a.hit=true
 }
 if(k==='drop')f.z=a.height*Math.max(0,1-t/a.at);
 if(k==='shift'&&t>=1.28)f.g=true;
 if(k==='rush'){
 if(!a.final){o.x=clamp(f.x+f.d*110,62,1218);o.y=f.y}
 if(t>.2+a.n*.091&&a.n<24){a.n++;hit(55,{lock:true,ult:true,high:true,push:0})}
 if(t>=3.12&&!a.final){
 a.final=true;o.held=false;hit(1180,{ult:true,high:true,push:1300,vz:850});this.emit('impact',o)
 }
 }
 if(k==='meteor'&&a.n<6&&t>=a.at+a.n*.6){
 a.n++;hit(500,{ult:true,high:true,sweep:true,grab:true,stun:.67,vz:145,push:0});this.emit('impact',o)
 }
 if(!a.done&&t>=a.at){
 a.done=true;
 switch(k){
 case 'atk':{
 let far=f.g&&n>3,reach=far?780:f.g?248:151;
 if(n===3&&f.g)this.up(f);
 if(!far&&dx>85)f.x+=f.d*Math.min(32,dx-82);
 if(far)this.emit('star',f,n);
 if(near(reach,far?90:57)){
 const launch=f.g?[0,0,680,365,350,-830]:[0,0,0,705,-880];
 const v=launch[n-1];
 hit((f.g?[90,100,110,130,160,210]:[90,100,110,150,200])[n-1],
 {high:far||n===4||(n===3&&f.g),vz:v||(o.z>0?300:0),push:f.g&&n===2?-320:65,stun:.46});
 }
 break}
 case 'smash':this.emit('wave',f,155+140*a.power);
 if(near(155+140*a.power,68+45*a.power,true))hit(450+450*a.power,{sweep:true,vz:490+420*a.power,push:134});break;
 case 'lift':this.emit('wave',f,488);if(near(488,140,true))hit(550,{high:true,vz:1000,stun:1.08,push:0});break;
 case 'press':this.emit('pressWave',f);if(near(440,104))hit(700,{grab:true,sweep:true,high:true,vz:-840,stun:.68,push:0});break;
 case 'drop':f.z=f.air=0;this.emit('wave',f,285);if(near(285,110,true))hit(805,{sweep:true,high:true,vz:740,push:160});break;
 case 'grab':
 if(near(161,60)&&!o.safe&&!o.air&&!o.held&&!o.down&&o.z<118){
 o.held='rush';o.a=null;o.z=o.vz=o.vx=0;f.safe=3.62;this.act(f,'rush',3.58,0,{n:0});return
 }break;
 case 'spin':
 if(near(a.auto?245:375,110,true)&&hit(850,{grab:true,high:true,push:0})){o.held='spin';o.vz=0}
 break;
 }
 }
 if(k==='spin'&&a.hit&&!a.detached&&o.held==='spin'){
 let r=(t-a.at)/.81*Math.PI*2;
 o.x=clamp(f.x+Math.cos(r)*170*f.d,62,1218);o.y=f.y+Math.sin(r)*60;o.z=f.z+Math.sin(r)*48;
 if(t>=.94){o.held=false;o.vx=1620*f.d;o.vz=410;o.stun=.83;o.wall=true}
 }
 if(t>=len){
 if(k==='atk'){f.chain=.51;if(f.g&&n===6)f.air=f.z=0;else if(f.air)f.air=1.5}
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
 if(this.bot&&f.id)this.ai(f,o,dt);
 for(let j=0;j<3;j++)f.cd[j]=this.free&&j<2?0:Math.max(0,f.cd[j]-dt);
 for(let name of ['flash','stun','safe','grace','chain','queue'])f[name]=Math.max(0,f[name]-dt);
 if(f.held)continue;
 if(f.down){f.down-=dt;if(f.down<=0||f.down<.52&&(f.dx||f.dy)){
 f.down=0;f.safe=.48;f.x+=f.dx*99;f.y+=f.dy*58
 }}
 if(f.air){
 if(f.a?.k!=='drop')f.z=Math.min(174,f.z+dt*820);
 if(!f.a){f.air=Math.max(0,f.air-dt);if(!f.air){f.stun=.31;f.seq=0}}
 }else if(f.z||f.vz){
 f.vz-=dt*(1810+Math.min(f.combo,10)*66);f.z+=f.vz*dt;
 if(f.z>0)f.stun=Math.max(f.stun,.02);
 if(f.z<=0){
 f.z=f.vz=0;f.wall=false;
 if(f.grace>0&&o.a?.k!=='meteor'&&o.a?.k!=='rush'){f.down=.72;f.stun=0}
 else if(!f.grace)f.stun=0
 }
 }
 if(f.vx){f.x+=f.vx*dt;f.vx*=Math.exp(-dt*(f.wall?.44:5));
 if(f.wall&&(f.x<=62||f.x>=1218)){f.vx*=-.71;f.vz=480;f.wall=false;this.emit('hit',f,340)}}
 f.moving=false;
 if(!f.stun&&!f.down&&!f.held){
 if(!f.a)f.d=o.x>=f.x?1:-1;
 if(f.queue&&this.start(f,f.q))f.queue=0;
 if(!f.a&&f.auto)this.start(f,'atk');
 if(!f.a&&(f.dx||f.dy)){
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
if(typeof module!=='undefined')module.exports={Battle,change};
