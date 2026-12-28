const bounds={"boxing":[[94,13,234,390],[508,32,235,371],[927,26,234,376],[79,440,272,381],[482,442,305,378],[905,443,319,378],[79,857,273,383],[508,860,249,380],[927,855,249,385]],"hooks":[[65,19,182,290],[371,21,205,289],[681,24,242,286],[1002,22,195,287],[65,333,182,289],[372,352,179,270],[682,355,199,267],[1005,333,185,289],[65,643,182,292],[372,680,181,255],[682,659,190,277],[1001,629,189,306],[62,942,191,302],[361,960,195,284],[670,1033,224,211],[987,987,203,257]],"crash":[[37,31,217,277],[352,56,218,251],[656,32,233,275],[947,50,272,257],[30,342,223,256],[313,365,301,217],[626,394,298,168],[933,448,314,106],[13,716,294,176],[316,693,277,199],[627,726,292,165],[933,809,314,88],[7,1136,304,86],[329,1043,290,177],[664,1006,220,225],[993,952,215,276]],"tumble":[[62,18,188,296],[358,59,199,253],[679,23,187,289],[971,21,232,292],[42,338,193,272],[312,384,276,212],[619,410,297,180],[933,453,311,124],[9,712,281,198],[317,707,281,211],[622,759,280,150],[923,831,320,77],[4,1142,306,75],[332,1055,276,163],[655,1009,220,216],[983,956,224,279]],"aerial":[[94,10,100,297],[374,21,132,280],[660,53,168,244],[981,10,221,289],[43,323,216,280],[360,319,213,283],[666,319,211,287],[965,311,252,293],[61,630,157,287],[357,628,219,285],[669,629,202,291],[979,633,208,286],[37,957,209,281],[357,960,209,282],[665,999,160,239],[1030,948,100,292]],"power":[[64,64,185,244],[370,57,196,251],[688,16,190,292],[985,80,222,228],[46,394,214,227],[368,418,211,204],[683,423,208,199],[999,377,196,244],[37,693,198,235],[334,700,244,228],[634,712,275,216],[984,702,228,226],[34,990,254,255],[357,991,233,254],[670,991,226,254],[966,989,256,256]],"arcana":[[95,9,108,296],[394,9,120,296],[693,9,203,296],[1005,10,212,295],[77,315,133,302],[384,322,195,294],[690,325,182,292],[995,329,162,287],[76,639,168,290],[378,634,154,295],[686,637,169,293],[984,630,186,300],[47,945,225,292],[359,945,194,293],[643,967,210,261],[943,997,272,222]],"laws":[[2,4,410,415],[418,4,412,415],[837,4,411,415],[2,421,404,413],[413,421,413,413],[833,422,415,413],[2,836,406,413],[415,837,409,413],[832,837,415,413]],"orbits":[[5,5,404,409],[422,5,405,409],[841,6,405,408],[6,423,402,407],[421,423,403,407],[839,423,406,407],[5,839,401,407],[420,840,406,406],[839,839,406,406]],"run":[[39,29,238,280],[358,30,223,281],[647,25,254,280],[955,30,271,280],[54,344,231,279],[386,343,205,281],[661,343,246,280],[1009,342,204,281],[52,657,202,255],[336,685,280,227],[635,726,329,175],[1013,655,177,261],[51,949,217,293],[364,948,210,295],[674,947,219,295],[988,948,218,294]],"coatRun":[[46,28,195,275],[333,31,232,272],[648,23,238,267],[973,24,266,279],[38,336,239,281],[346,342,209,275],[649,335,224,280],[962,335,276,266],[16,671,250,237],[309,693,290,213],[620,713,310,186],[959,658,270,249],[50,947,190,298],[353,948,205,297],[684,952,163,293],[965,954,227,291]]};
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
function unlock(){try{if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}}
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
 const life=({hit:.46,swing:.24,wave:.88,impact:.7,star:.29,pressWave:.8,miss:.65,escape:.46,takeoff:.65,slam:.48,land:.41,wall:.43,skid:.2})[k];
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
function arena(){
 const [p,b]=game.f,rush=game.f.some(f=>f.a?.k==='rush'),met=game.f.find(f=>f.a?.k==='meteor');
 const lift=Math.max(...game.f.map(f=>f.z+530-f.y));
 const target=intro>0?1.065+.125*Math.max(0,intro-2.5):met?.94:rush&&!game.f.some(f=>f.a?.final)?1.33:clamp(1200/(abs(p.x-b.x)+360),.87,1.065)+Math.min(.045,shake*.003)-.08*progress(lift,149,115);
 zoom+=(target-zoom)*.08;cam+=(clamp((p.x+b.x)/2,640/zoom-120,1400-640/zoom)-cam)*.09;
 c.save();c.translate(640+(Math.random()-.5)*shake,445+progress(lift,165,141)*36+(Math.random()-.5)*shake);c.scale(zoom,zoom);c.translate(-cam,-445);
 rect(-360,-360,2000,1280,'#a7dfff');
 c.drawImage(images.arena,-205,-164,1690,950);
 if(met){c.save();c.setTransform(1,0,0,1,0,0);meteor(met.a);c.restore()}
 if(rush)rect(-300,-300,1900,1400,'#0509229a');
 sceneFX(false);drawDebris(false);
 for(let f of [...game.f].sort((a,b)=>a.y-b.y))drawF(f);
 drawDebris(true);
 sceneFX(true);c.restore();
 if(flash>0)rect(0,0,1280,720,'#ffffffe0');
 hud(p);hud(b);
 path([[559,8],[721,8],[697,84],[583,84]],ink,gold,2);
 txt(game.train?'∞':Math.ceil(game.time),640,43,49,paper,'center',true);
 btn('Ⅱ',640,109,70,37,pause,false,17);
 if(game.train){
 btn('训练设置',258,119,135,39,pause,false,17);
 btn('重置',1022,119,103,39,()=>start(true,true),false,17);
 if(!intro)txt(game.bot?'人机':'木桩',640,145,16,ink)
 }
 controller();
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
 txt('W A S D   移动     ·     J   普攻     ·     K   一技能     ·     L   二技能',640,232,23);
 txt('U   奥义 / 变身     ·     I   闪避 / 脱身',640,287,22);
 txt('长按二技能蓄力，生命低于一半时用 2 点奥义变身',640,351,21,gold);
 }
 if(!train||game.bot)txt('经典 4A 命中后松手约半秒再接普攻   /   技能收招时可提前按普攻',640,431,19,paper);
 btn(sound?'音效开启':'音效关闭',640,490,182,42,()=>{sound=!sound;if(bus)bus.gain.value=sound?.88:0},false,18);
 btn('返回首页',400,573,207,56,()=>scene='menu');btn('重新开始',640,573,207,56,()=>start(train,train));btn('继续游戏',880,573,207,56,pause,true)
}
function preset(mode){
 start(true,true);const [p,o]=game.f;p.mp=4;p.x=580;o.x=700;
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
 game=new Battle(train,event);scene='fight';fx=[];cam=640;zoom=1;shake=flash=freeze=0;clearInput();tone(580)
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
function point(e){let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*720/r.height}}
canvas.onpointerdown=e=>{
 unlock();const {x,y}=point(e);
 let h=hot.find(h=>abs(x-h.x)<=h.w/2&&abs(y-h.y)<=h.h/2);
 if(h){hot=[];h.fn();return}
 if(scene!=='fight'||intro)return;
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
 else{for(let t=0;t<dt;t+=1/120)game.tick(Math.min(1/120,dt-t))}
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
rect(0,0,1280,720,ink);txt('牛顿   /   载入中',640,360,32,gold);
Promise.all(Object.keys(art).map(k=>new Promise((ok,fail)=>{let img=images[k]=new Image();img.onload=ok;img.onerror=fail;img.src=art[k]}))).then(()=>requestAnimationFrame(loop));

@@src:finish.js@@

@@src:feedback.js@@

@@src:motion.js@@

@@src:vfx.js@@

@@src:meteor.js@@
