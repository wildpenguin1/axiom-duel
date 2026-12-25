'use strict';
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),pi=Math.PI,tau=pi*2;
const ink='#101c34',gold='#fbd484',paper='#fff3d1',white='#fff',blue='#42cfff',red='#ff674e';
const images={},pointers=new Map(),keys=new Set(),joy={x:144,y:559};
let scene='menu',game,flash=0,shake=0,cam=640,zoom=1,fx=[],hot=[],sound=true,audio,time=0,last=0,freeze=0,intro=0;
const controls=[['atk',1162,602,77,'J'],['one',990,609,57,'K'],['two',1042,473,56,'L'],['ult',1183,419,62,'U'],['dodge',864,610,51,'I']];
const pressAt=new Map();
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
function unlock(){
 try{
  if(!audio)audio=new AudioContext();
  if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
  music.update()
 }catch{}
}
document.addEventListener('visibilitychange',()=>{
 music.background(document.hidden);
 if(!document.hidden&&audio)unlock()
});
function musicButton(x,y){
 if(!music.available)return;
 const blocked=!audio||audio.state!=='running';
 btn(!music.enabled?'音乐关闭':blocked?'点按播放音乐':'音乐开启',x,y,166,46,()=>{
  if(!blocked||!music.enabled)music.toggle()
 },false,18)
}
function event(k,f,v){
 cosmicEvents(k,f,v);
 combatFeedback(k,f,v);
 if(k==='impact'||k==='meteor'||k==='perfect'||k==='counter'||k==='hit'&&v>370)music.accent();
 if(k==='fracture')return;
 if(k==='hit'||k==='impact'){
 shake=Math.max(shake,k==='impact'?13:v>370?8:3);
 if(v>900)flash=.035;
 }
 if(k==='hit')tone(94+(f.combo%4)*11+Math.random()*26,v>=380?.36:.115,v>=380?.29:.12);
 if(k==='shift'||k==='meteor')noiseBurst(k==='meteor'?1.82:1.38,k==='meteor'?680:2380,.48,.54);
 if(k==='star'||k==='takeoff'||k==='lift'||k==='spin'||k==='drop'||k==='press')noiseBurst(.49,k==='takeoff'?960:2090,.24,.096);
 if(k==='grab')noiseBurst(.26,1140,.32,.063);
 if(k==='dodge'){noiseBurst(.22,2850,.27,.035);tone(535,.13,.14)}
 if(k==='escape'){noiseBurst(.38,1550,.48,.06);tone(158,.22,.25);tone(820,.33,.17)}
 const target=game.f[1-f.id],src=k==='hit'?target:f;
 if(k==='counter'){noiseBurst(.16,1860,.25);tone(245,.18,.26);tone(607,.17,.23)}
 if(k==='perfect'){noiseBurst(.45,2920,.16);tone(618,.38,.23);tone(930,.5,.17)}
 const life=({dodge:.54,blink:.34,counter:.8,perfect:.94,hit:.46,swing:.24,wave:.88,impact:.7,pressWave:.8,miss:.65,escape:.66,takeoff:.65,slam:.48,land:.41,wall:.43,skid:.2})[k];
 if(life)fx.push({k,x:f.x,y:f.y,z:f.z,d:src.d,v,t:0,id:f.id,serial:f.combo,g:src.g,skill:src.a?.k,life});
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
 choosePanel();
 musicButton(1169,51);
 btn('人机对战   ›',504,624,252,65,()=>start(false),true,26);btn('自由训练',776,624,252,65,()=>start(true),false,25);
 txt('横屏触控    /    WASD 移动    J 普攻    K、L 技能    U 奥义    I 闪避    Esc 暂停',640,694,16,'#c2d1e4')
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
 rect(37,54,481,18,'#4b4651');rect(37,54,481*f.hp/maxHp,18,b);
 rect(37,54,481*f.hp/maxHp,4,'#ffffff66');
 for(let i=0;i<4;i++){let x=43+34*i;path([[x,82],[x+12,94],[x,106],[x-12,94]],i<f.mp?gold:ink,paper,1.5)}
 c.restore();
 let x=f.id?1238:42,align=f.id?'right':'left';
 txt((f.id?'P2':'P1')+(f.hawking?'    霍金   /   ':'    牛顿   /   ')+form(f),x,37,21,white,align);
 txt(f.hp+'   /   '+maxHp,f.id?773:507,37,18,paper,f.id?'left':'right');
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
 if(f.hawking)names=['脉冲','黑洞',['生成','蒸发','融合'][f.wells.length],'视界',names[4]];
 controls.forEach(([key,x,y,r,k],i)=>{
 const cd=f.hawking&&i===1&&f.stock?0:f.cd[[3,0,1,3,2][i]]||0,ult=i===3,ready=ult&&f.mp>=(change(f)?2:4);
 const age=time-(pressAt.get(key)??-1),pulse=clamp(1-age/.24,0,1);
 const held=keys.has(k.toLowerCase())||Array.from(pointers.values()).some(v=>v.key===key);
 const press=Math.max(held?.65:0,pulse*pulse);
 c.save();c.translate(x,y);c.scale(1-.13*press,1-.13*press);
 skillButton(f,i,0,0,r,k,names[i],cd,ready);
 if(f.hawking&&i===1)stockBadge(f,r);
 if(press)ring(0,0,r-2,r-2,white,4,'rgba(255,224,150,'+(.29*press)+')');
 c.restore();
 if(pulse){
  c.save();c.globalAlpha=pulse;
  const radius=r+3+25*(1-pulse);
  ring(x,y,radius,radius,white,2+3*pulse);
  for(let j=0;j<4;j++)ring(x,y,radius+5,radius+5,gold,4,null,j*pi/2+age*3,.72);
  c.restore()
 }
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
 // Establish both starting positions before easing into local directional framing.
 const opening=game.establish?1-progress(game.t,.12,.85):0;
 const normal=1.275-.245*opening-.105*progress(p.z,92,102);
 // Leave space below the flying player for the far edge of the deeper arena.
 const framed=p.air?Math.max(.955,585/(field.bottom-p.y+p.z+249)):normal;
 const ascending=game.f.find(f=>f.a?.k==='horizon'&&abs(f.x-p.x)<580);
 const target=ascending?1.06:met?1.04:special?1.38:Math.min(normal,framed);
 zoom=ease(zoom,target,4.2);
 const edge=640/zoom-151;
 const focus=special?(p.x+b.x)/2:(p.x+look*174)*(1-opening)+field.width*.5*opening;
 const goal=clamp(focus,edge,field.width-edge);
 const error=goal-cam;
 const shift=Math.sign(error)*Math.max(0,abs(error)-9);
 cam+=clamp(ease(0,shift,7.3),-880*dt,880*dt);
 // Keep the controlled fighter inside the frame after a fast throw or cross-up.
 cam=clamp(cam,p.x-496/zoom,p.x+496/zoom);
 cam=clamp(cam,edge,field.width-edge);
 const top=445+(Math.min(p.y-p.z-249,ascending?ascending.y-391:Infinity)-445)*zoom;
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
 rect(-360,-360,field.width+720,1280,'#a7dfff');
 const width=field.width+410;
 c.drawImage(images.arena,-205,405-width*.337,width,width*9/16);
 if(met){c.save();c.setTransform(1,0,0,1,0,0);meteor(met.a);c.restore()}
 if(rush)rect(-300,-300,field.width+600,1400,'#0509229a');
 if(game.f.some(f=>f.a?.k==='horizon'&&!f.a.missed))rect(-300,-300,field.width+600,1400,'#0408316b');
 sceneFX(false);drawField();drawDebris(false);
 for(const f of game.f)armPass(f);
 for(let f of [...game.f].sort((a,b)=>a.y-b.y))drawF(f);
 drawDebris(true);
 sceneFX(true);drawCores();drawCosmicEffects();c.restore();
 const cut=game.f.find(f=>f.a?.k==='silence');
 if(cut){fractureScreen(cut.a.t);btn('Ⅱ',640,55,70,37,pause,false,17);return}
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
 musicButton(949,135);
 txt(train?'训练设置':'对战暂停',640,136,36,paper,'center',true);
 if(train){
 const p=game.f[0],o=game.f[1];
 const options=[
 ['自身血量 45%',()=>p.hp=maxHp*.45],['补满奥义点',()=>p.mp=4],['对手血量 10%',()=>o.hp=maxHp*.1],
 ['经典终结练习',()=>preset('classic')],['变身练习',()=>preset('shift')],['陨石终结练习',()=>preset('gravity')],
 [game.bot?'对手 · 人机':'对手 · 木桩',()=>{game.bot=!game.bot;o.practiceArmor=Armor.NONE;o.mind=null;o.dx=o.dy=o.hold=o.think=0}],
 [game.free?'技能 · 无冷却':'技能 · 正常冷却',()=>game.free=!game.free],['练习躲陨石',()=>preset('escape')]];
 if(p.hawking)options.splice(3,3,['蒸发练习',()=>horizonTraining('oneWell')],['双星融合',()=>horizonTraining('twoWells')],['视界终结',()=>horizonTraining('ultWell')]);
 if(o.hawking){
  options[8]=['闪避事件视界',()=>horizonTraining('avoidWell')];
  options[4]=['闪避蒸发',()=>horizonTraining('avoidBlast')];
  options[5]=['闪避融合',()=>horizonTraining('avoidMerge')]
 }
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
 txt('W A S D   移动     ·     J   普攻     ·     K   一技能     ·     L   二技能',640,232,23);
 txt('U   奥义 / 变身     ·     I   闪避 / 脱身',640,287,22);
 txt('摇杆选方向后闪避，或直接上下滑动闪避键',640,351,21,gold);
 }
 if(!train||game.bot)txt('普攻打断技能前摇可破招　·　命中前一瞬闪避可触发完美闪避',640,431,19,paper);
 if(train&&!game.f[1].hawking){btn('破招练习',333,490,150,42,()=>preset('counter'),false,18);btn('近身绕背',498,490,156,42,()=>preset('near'),false,18);btn('完美闪避练习',925,490,194,42,()=>preset('perfect'),false,18)}
 if(train&&game.f[1].hawking)txt('观察光盘收缩，提前离开爆炸范围',427,490,18,paper);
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
 if(mode==='shift')p.hp=maxHp*.45;
 if(mode==='gravity'){p.g=true;o.hp=maxHp*.1}
 if(mode==='classic')o.hp=maxHp*.1;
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
 pressAt.clear();keys.clear();pointers.clear();if(game){let p=game.f[0];p.auto=p.oneHeld=false;p.hold=p.dx=p.dy=p.queue=0}
}
function start(train,reset=false){
 intro=train&&reset?0:3.5;debris.length=0;
 if(bus)bus.gain.value=sound?.88:0;
 game=new Battle(train,event,choices);scene='fight';fx=[];if(!reset)music.round();game.establish=!!intro;cam=intro?field.width/2:game.f[0].x+174;zoom=intro?1.03:1.275;look=viewHeading=1;viewTime=time;panY=-20;turnTime=0;shake=flash=freeze=0;clearInput();tone(580)
}
function move(){
 let f=game.f[0],x=+keys.has('d')-keys.has('a'),y=+keys.has('s')-keys.has('w');
 for(let v of pointers.values())if(v.key==='joy'){x=(v.x-joy.x)/62;y=(v.y-joy.y)/62}
 let len=Math.max(1,Math.hypot(x,y));f.dx=x/len;f.dy=y/len
}
function action(key,on){
 if(scene!=='fight')return;
 if(on)pressAt.set(key,time);
 if(intro)return;
 const f=game.f[0];
 if(key==='one')f.oneHeld=on;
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
 const v={x,y,key},f=game.f[0],before=f.a;
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,v);move();if(key!=='joy')action(key,true);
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
 if(scene==='menu'){if(k==='1'||k==='2')cycleRole(+k-1);if(k==='enter'||k==='t')start(k==='t');return}
 if(scene==='end'){if(k==='enter')start(game.train);else if(k==='r'&&game.end.art>=0)replayFinish();return}
 if(scene==='finishing')return;
 if(k==='escape'||k==='p'){pause();return}
 if(scene!=='fight')return;
 if(game.train&&k==='r'){start(true,true);return}
 keys.add(k);move();if(bind[k])action(bind[k],true);
};
window.onkeyup=e=>{let k=e.key.toLowerCase();keys.delete(k);if(game){move();if(bind[k])action(bind[k],false)}};
window.onblur=()=>{if(scene==='fight'&&!game.end)pause()};
function loop(now){
 let dt=clamp((now-last)/1000,0,.06);last=now;time+=dt;hot=[];
 if(scene==='fight'){
 if(intro>0){
 const before=intro;intro=Math.max(0,intro-dt);dt=Math.max(0,dt-before);
 if(before>2.5&&intro<=2.5){tone(143,.55,.28);noiseBurst(.19,550,.22)}
 if(before>1&&intro<=1){tone(97,.52,.36);tone(755,.34,.13);noiseBurst(.36,1640,.21)}
 }
 if(!intro&&dt>0){
 if(game.end){if(game.end.art>=0){replayFinish();if(game.end.art===2)freeze=2.82}else{freeze+=dt;if(freeze>.4)scene='end'}}
 else{if(game.drill==='near'&&game.t>=1.12&&!game.sent){game.sent=true;game.start(game.f[1],'one')}
 for(let t=0;t<dt;t+=1/120)game.tick(Math.min(1/120,dt-t))}
 }
 fx=fx.filter(e=>(e.t+=dt)<e.life);shake*=Math.exp(-dt*9);flash-=dt
 stepDebris(dt)
 }
 if(scene==='finishing'||scene==='end'&&game.end.art>=0){
 const before=freeze;freeze+=dt;finishSound(before,freeze,game.end.art);
 if(freeze>=3.45)scene='end'
 }
 const muteScene=(scene==='fight'||scene==='pause')&&game.f.some(f=>f.a?.k==='silence'&&!f.a.done)||
  scene==='finishing'&&game.end.art===2&&freeze<2.12;
 music.silence(muteScene);music.update();
 if(scene==='menu'&&bus&&sound&&!bus.gain.value)bus.gain.value=.88;
 if(scene==='menu')opening();else if(scene==='end'||scene==='finishing')result();else{arena();if(scene==='pause'){hot=[];panel()}}
 requestAnimationFrame(loop)
}
rect(0,0,1280,720,ink);txt('牛顿   /   载入中',640,360,32,gold);
Promise.all(Object.keys(art).map(k=>new Promise((ok,fail)=>{let img=images[k]=new Image();img.onload=ok;img.onerror=fail;img.src=art[k]}))).then(()=>{if(music.available)unlock();requestAnimationFrame(loop)});
