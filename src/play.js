'use strict';
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),pi=Math.PI,tau=pi*2;
const ink='#101c34',gold='#fbd484',paper='#fff3d1',white='#fff',blue='#42cfff',red='#ff674e';
const images={},pointers=new Map(),keys=new Set(),joy={x:144,y:559};
let scene='menu',game,flash=0,shake=0,cam=640,zoom=1,fx=[],hot=[],sound=true,audio,time=0,last=0,freeze=0;
const controls=[['atk',1162,602,77,'J'],['one',990,609,57,'K'],['two',1042,473,56,'L'],['ult',1183,419,62,'U'],['dodge',864,610,51,'I']];
const bind={j:'atk',k:'one',l:'two',u:'ult',i:'dodge'};
function tone(hz=160,dur=.16,loud=.08,type='triangle'){
 if(!sound||!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 osc.type=type;osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(hz*.26,t+dur);
 gain.gain.setValueAtTime(loud,t);gain.gain.exponentialRampToValueAtTime(.0001,t+dur);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(t+dur)
}
function unlock(){try{if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}}
function event(k,f,v){
 if(k==='hit'||k==='impact'){
 shake=Math.max(shake,k==='impact'?13:v>370?8:3);
 if(v>900)flash=.085;
 tone(v>370?98:194,.24,.22);tone(380,.056,.04,'square');
 }else if(k==='shift'||k==='meteor'){tone(830,1.7);tone(1244,1.6)}
 else tone(k==='star'?720:305,.2);
 fx.push({k,x:f.x,y:f.y,z:f.z,d:f.d,v,t:0,id:f.id})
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
 txt('I S A A C    N E W T O N      /      1 6 8 7',640,43,18,paper,'center',true);
 for(let i of [-1,1]){
 const x=640+i*317;
 txt(i<0?'Ⅰ    经 典 力 学':'Ⅱ    万 有 引 力',x,391,25,white,'center',true);
 txt(i<0?'F = ma':'F = Gm₁m₂ / r²',x,424,20,gold,'center',true)
 }
 ring(640,462,146,38,'#fbd48499',1,null,-.29);ring(640,462,106,106,'#fbd48466',1);
 txt('牛 顿',640,461,85,paper,'center',true,900);
 txt('双   形   态   对   战   测   试',640,542,18,gold);
 btn('人机对战   ›',504,624,252,65,()=>start(false),true,26);btn('自由训练',776,624,252,65,()=>start(true),false,25);
 txt('横屏触控    /    WASD 移动    J 普攻    K、L 技能    U 奥义    I 闪避    Esc 暂停',640,694,16,'#c2d1e4')
}
function apple(x,y){
 c.save();c.translate(x,y);ring(0,0,32,32,'#ffe389',2,'#ffdb762b');
 ring(-6,0,14,17,null,1,'#cf2832',-.38);ring(6,0,14,17,null,1,'#ed3435',.38);
 ring(-8,-6,3,6,null,1,'#fff5ce',.42);path([[0,-10],[3,-26]],null,'#543431',3);ring(10,-22,9,4,null,1,'#72ad49',-.48);c.restore()
}
function pose(f){
 const a=f.a,k=a?.k,t=a?.t||0;
 if(f.held||f.stun||f.down||!f.hp)return 8;
 if(k==='atk'){
 if(t<a.at*.48)return f.air?6:a.n===5&&!f.g?6:0;
 if(t>a.len*.83)return f.air?6:0;
 return (f.g?[3,4,5,3,7,7]:[3,4,4,5,7])[a.n-1]
 }
 if(k==='rush')return t>3?3:t>2.41?0:Math.floor(t*19)%2?3:4;
 if(k==='shift')return f.g?4:0;
 if(k==='charge')return f.g?5:6;
 if(k==='smash')return t<.14?6:7;
 if(k==='meteor')return a.fly?(t<.8?6:7):(t<.8?5:3);
 if(k==='lift')return 5;
 if(k==='press'||k==='spin')return 3;
 if(k==='escape'||k==='rise'||k==='drop')return 6;
 if(k==='dash'||k==='dodge')return 2;
 if(k==='grab')return 4;
 return f.air?6:f.moving?Math.floor(f.walk*9)%2?1:2:0
}
function drawF(f){
 const a=f.a,k=a?.k,t=a?.t||0,b=f.id?red:blue;
 let x=f.x,y=f.y-f.z,frame=pose(f);
 ring(x,f.y,70,13,b,3,'#14203b55');ring(x,f.y,57,9,null,0,'#14203b35');
 if(f.air)for(let i=0;i<2;i++)ring(x,y,79+i*9,12+i*4,gold,2,null,i?.12:-.12);
 if(f.safe)ring(x,y-111,89,131,'#ffefbbaa',2,'#fffacd22');
 if(k==='spin')ring(x,y-83,176,84,gold,4,null,.12);
 c.save();c.translate(x,y);c.scale(f.d,1);
 if(f.down){c.translate(-91,-36);c.rotate(pi/2)}
 if(k==='atk')c.translate(18*Math.sin(t/a.len*pi),0);
 if(k==='dash'||k==='dodge')for(let i=0;i<8;i++){let h=-37-i*19;path([[-42,h],[-100-i%3*43,h+3]],null,'#fff9',3)}
 let col=frame%3,row=Math.floor(frame/3),sy=[0,411,829][row],sh=[410,418,425][row];
 let bottom=(f.g?[402,401,388,820,820,824,1240,1241,1236]:[401,390,392,818,815,815,1237,1235,1234])[frame];
 const scale=.59,bob=!a&&!f.stun&&!f.down?Math.sin(time*3.9+f.id)*3:0;
 const left=-(f.g?[211,200,190,197,199,205,212,201,202]:[207,197,182,193,189,203,202,202,219])[frame]*scale;
 if(f.flash>.04)c.globalAlpha=.66;
 if(f.g)c.drawImage(images.flight,col*418+1,sy,416,sh,left,(sy-bottom)*scale+bob,416*scale,sh*scale);
 else{
 const [sx,ex,foot,pivot]=[[0,420,403,202],[420,812,402,600],[812,1254,398,1008],
 [0,433,816,187],[433,831,817,611],[831,1254,818,1033],
 [0,402,1246,207],[402,816,1246,617],[816,1254,1245,1080]][frame];
 const top=[0,405,819][row], s=.603;
 c.drawImage(images.titan,sx,top,ex-sx,foot-top,(sx-pivot)*s,(top-foot)*s+bob,(ex-sx)*s,(foot-top)*s)
 }
 if(k==='rush'&&t>.15&&t<2.42){
 for(let j=0;j<5;j++){
 let h=-178+j*20,l=64+53*Math.sin(t*51+j*2);
 path([[17,h-8],[l+27,h],[17,h+10]],'#ffe6c597');ring(l,h,14,10,'#432a39aa',1,'#ffdbb9a0')
 }
 }
 c.restore();
 if(f.air&&!a){
 ring(x,y+8,39,9,gold,3,null,0,tau*Math.min(1,f.air/1.5))
 }
 if(k==='shift'){
 apple(x+f.d*59,y-23-Math.min(1,t/.95)*129);
 if(t>1&&t<1.65)rect(-300,-300,1900,1400,'rgba(255,252,220,'+Math.sin((t-1)/.65*pi)+')')
 }
 if(k==='charge'){
 const r=45+Math.min(1,t/a.len)*74;
 ring(x,y,r,23,gold,4,'#ffe77633');ring(x,y-113,107,107,gold,4,null,-pi/2,t/a.len*tau)
 }
 if(!f.down){
 const h=Math.max(112,y-256);
 path([[x-9,h-4],[x+9,h-4],[x,h+6]],b,ink);
 }
}
function effects(){
 for(const e of fx){
 const {x,y,z,t,v,k,d}=e,p=t/.52;
 c.save();c.translate(x,y);c.globalAlpha=Math.max(0,1-p);
 if(k==='hit'){
 c.translate(0,-z-125);
 for(let i=0;i<12;i++){c.rotate(pi/6);let l=(i%2?39:75)*(1+p);path([[0,-5],[l,0],[0,6]],i%2?white:'#ffc23d')}
 txt('−'+v,0,-104-p*65,28,ink)
 }else if(k==='wave'||k==='impact'||k==='escape'){
 for(let i=0;i<3;i++)ring(0,0,Math.max(2,(v||230)*Math.sqrt(p)-i*18),Math.max(2,p*74-i*8),i===1?gold:white,6)
 }else if(k==='pressWave'){
 for(let i=1;i<12;i++)rect(d*i*37,-270,5,270,'#fff6ae');
 ring(d*219,0,219,56,gold,5,'#fff7a877')
 }else if(k==='star'){
 let o=game.f[1-e.id];for(let i=0;i<v-3;i++){
 let tx=o.x-x,ty=o.y-o.z-118-y+i*22;
 path([[45*d,-z-150],[tx,ty]],null,'#ffce4b',7);path([[45*d,-z-150],[tx,ty]],null,white,3)
 }
 }
 c.restore()
 }
}
function meteor(a){
 const t=a.t;
 rect(0,0,1280,720,'#0b133b77');
 ring(640,255,216,216,'#ffcf7880',2);ring(640,255,343,90,'#ffcf7899',2,null,-.4);
 txt('F = G m₁m₂ / r²',640,160,29,paper,'center',true);
 for(let i=0;i<18;i++){
 let p=(t*1.67+i*.168)%1,x=(i*237)%1510-200+p*235,y=-139+p*824,r=i%3?16:51;
 path([[x-r,y],[x-92,y-284],[x+r,y]],'#ff9b3677');
 ring(x,y,r,r,'#ffeb91',6,'#df5834');ring(x+3,y+4,r*.75,r*.75,null,1,'#532e39')
 }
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
 const name=labels[f.a?.k];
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
 const edge=ready?'#ffe648':i===0?paper:gold;
 ring(x,y,r,r,edge,3,ready?'#95361c':i===0?'#193860eb':'#0b1832da');
 ring(x,y,r-7,r-7,edge,1);
 if(cd)ring(x,y,r-4,r-4,'#96c9fa',5,null,-pi/2,Math.min(1,cd/([0,f.g?10:8,f.g?13:12,0,15][i]))*tau);
 txt(cd?cd.toFixed(1):names[i],x,y-4,cd?28:i===0?32:23,cd?'#abc1db':white,'center',true);
 txt(k+(ult?' · '+(change(f)?2:4):''),x,y+23,15,edge)
 })
}
function arena(){
 const [p,b]=game.f,rush=game.f.some(f=>f.a?.k==='rush'),met=game.f.find(f=>f.a?.k==='meteor');
 const target=rush?1.44:clamp(1200/(abs(p.x-b.x)+360),.87,1.065);
 zoom+=(target-zoom)*.08;cam+=(clamp((p.x+b.x)/2,640/zoom-120,1400-640/zoom)-cam)*.09;
 c.save();c.translate(640+(Math.random()-.5)*shake,445+(Math.random()-.5)*shake);c.scale(zoom,zoom);c.translate(-cam,-445);
 c.drawImage(images.arena,-165,-125,1610,906);
 if(rush)rect(-300,-300,1900,1400,'#0509229a');
 for(let f of [...game.f].sort((a,b)=>a.y-b.y))drawF(f);
 effects();c.restore();
 if(met)meteor(met.a);
 if(flash>0)rect(0,0,1280,720,'#ffffffe0');
 hud(p);hud(b);
 path([[559,8],[721,8],[697,84],[583,84]],ink,gold,2);
 txt(game.train?'∞':Math.ceil(game.time),640,43,49,paper,'center',true);
 btn('Ⅱ',640,109,70,37,pause,false,17);
 if(game.train){
 btn('训练设置',258,119,135,39,pause,false,17);
 btn('重置',1022,119,103,39,()=>start(true),false,17);
 txt(game.bot?'人机':'木桩',640,145,16,ink)
 }
 controller();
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
 [game.bot?'对手 · 人机':'对手 · 木桩',()=>{game.bot=!game.bot;o.dx=o.dy=o.hold=0}],
 [game.free?'技能 · 无冷却':'技能 · 正常冷却',()=>game.free=!game.free],['练习躲陨石',()=>preset('escape')]];
 options.forEach(([s,fn],i)=>btn(s,403+i%3*237,218+Math.floor(i/3)*72,225,57,fn,false,20))
 }else{
 txt('W A S D   移动     ·     J   普攻     ·     K   一技能     ·     L   二技能',640,232,23);
 txt('U   奥义 / 变身     ·     I   闪避 / 脱身',640,287,22);
 txt('长按二技能蓄力，生命低于一半时用 2 点奥义变身',640,351,21,gold);
 }
 txt('长按普攻连击   /   引力形态长按二技能升空   /   脱身消耗 1 点',640,431,19,paper);
 btn(sound?'音效开启':'音效关闭',640,490,182,42,()=>sound=!sound,false,18);
 btn('返回首页',400,573,207,56,()=>scene='menu');btn('重新开始',640,573,207,56,()=>start(train));btn('继续游戏',880,573,207,56,pause,true)
}
function preset(mode){
 start(true);const [p,o]=game.f;p.mp=4;p.x=580;o.x=700;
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
function start(train){
 game=new Battle(train,event);scene='fight';fx=[];cam=640;zoom=1;shake=flash=freeze=0;clearInput();tone(580)
}
function move(){
 let f=game.f[0],x=+keys.has('d')-keys.has('a'),y=+keys.has('s')-keys.has('w');
 for(let v of pointers.values())if(v.key==='joy'){x=(v.x-joy.x)/62;y=(v.y-joy.y)/62}
 let len=Math.max(1,Math.hypot(x,y));f.dx=x/len;f.dy=y/len
}
function action(key,on){
 if(scene!=='fight')return;
 const f=game.f[0];
 if(key==='atk')f.auto=on;if(key==='two')f.hold=on;
 if(on)game.input(f,key)
}
function point(e){let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*720/r.height}}
canvas.onpointerdown=e=>{
 unlock();const {x,y}=point(e);
 let h=hot.find(h=>abs(x-h.x)<=h.w/2&&abs(y-h.y)<=h.h/2);
 if(h){hot=[];h.fn();return}
 if(scene!=='fight')return;
 let key=x<382&&y>350?'joy':controls.find(([,a,b,r])=>Math.hypot(x-a,y-b)<r+9)?.[0];
 if(!key)return;
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x,y,key});move();if(key!=='joy')action(key,true)
};
canvas.onpointermove=e=>{let v=pointers.get(e.pointerId);if(v?.key==='joy'){Object.assign(v,point(e));move()}};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{const v=pointers.get(e.pointerId);if(!v)return;pointers.delete(e.pointerId);move();action(v.key,false)};
window.onkeydown=e=>{
 if(e.repeat)return;unlock();let k=e.key.toLowerCase();
 if(scene==='menu'){if(k==='enter'||k==='t')start(k==='t');return}
 if(scene==='end'){if(k==='enter')start(game.train);else if(k==='r'&&game.end.art>=0)replayFinish();return}
 if(scene==='finishing')return;
 if(k==='escape'||k==='p'){pause();return}
 if(scene!=='fight')return;
 keys.add(k);move();if(bind[k])action(bind[k],true);
 if(game.train&&k==='r')start(true)
};
window.onkeyup=e=>{let k=e.key.toLowerCase();keys.delete(k);if(game){move();if(bind[k])action(bind[k],false)}};
window.onblur=()=>{if(scene==='fight'&&!game.end)pause()};
function loop(now){
 const dt=Math.min(.06,(now-last)/1000);last=now;time+=dt;hot=[];
 if(scene==='fight'){
 if(game.end){if(game.end.art>=0)replayFinish();else{freeze+=dt;if(freeze>.4)scene='end'}}
 else{for(let t=0;t<dt;t+=1/120)game.tick(Math.min(1/120,dt-t))}
 fx=fx.filter(e=>(e.t+=dt)<.52);shake*=Math.exp(-dt*9);flash-=dt
 }
 if(scene==='finishing'||scene==='end'&&game.end.art>=0){
 const before=freeze;freeze+=dt;finishSound(before,freeze,game.end.art);
 if(freeze>=3.45)scene='end'
 }
 if(scene==='menu')opening();else if(scene==='end'||scene==='finishing')result();else{arena();if(scene==='pause'){hot=[];panel()}}
 requestAnimationFrame(loop)
}
rect(0,0,1280,720,ink);txt('牛顿   /   载入中',640,360,32,gold);
Promise.all(Object.keys(art).map(k=>new Promise((ok,fail)=>{let img=images[k]=new Image();img.onload=ok;img.onerror=fail;img.src=art[k]}))).then(()=>requestAnimationFrame(loop));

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
