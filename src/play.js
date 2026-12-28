const bounds={"boxing":[[97,14,233,387],[510,29,232,372],[928,25,232,376],[82,439,273,379],[488,439,320,379],[905,438,322,380],[86,856,266,380],[511,858,245,378],[929,855,245,381]],"hooks":[[66,19,180,289],[370,24,207,284],[676,26,244,282],[998,23,199,285],[66,333,180,288],[372,351,182,270],[679,352,203,269],[1003,335,186,286],[66,646,180,288],[375,678,179,256],[682,663,189,272],[997,632,193,303],[60,945,191,299],[360,963,195,281],[671,1032,224,211],[986,989,204,255]],"crash":[[43,42,215,265],[351,54,218,252],[656,43,234,263],[948,55,270,250],[36,345,222,253],[319,370,292,213],[632,393,292,169],[940,446,308,108],[12,717,296,172],[321,691,271,198],[633,725,287,163],[941,809,305,87],[7,1137,302,84],[326,1044,292,172],[667,1003,216,224],[992,959,218,269]],"tumble":[[74,30,172,279],[366,66,186,243],[691,33,166,276],[973,30,210,277],[58,350,173,255],[327,389,259,204],[627,411,285,171],[947,452,293,120],[19,722,270,184],[328,712,268,202],[638,758,261,146],[931,832,306,70],[12,1142,294,72],[335,1062,274,151],[655,1020,218,199],[988,966,214,265]],"aerial":[[109,11,110,296],[395,25,129,273],[683,55,170,238],[986,14,219,282],[66,325,218,279],[381,322,206,277],[684,320,206,281],[971,316,249,281],[76,634,162,281],[375,633,222,281],[683,633,205,285],[980,637,208,281],[54,958,213,281],[367,961,204,281],[682,996,160,242],[1027,951,113,290]],"power":[[64,65,185,243],[378,60,184,248],[689,16,187,292],[986,76,222,232],[45,393,217,228],[364,419,215,204],[685,428,207,195],[997,380,198,242],[36,699,200,230],[335,706,242,222],[634,720,280,208],[979,705,236,225],[40,996,249,251],[355,997,236,250],[668,995,231,252],[965,992,256,255]],"arcana":[[91,15,113,288],[393,15,122,288],[692,15,205,288],[1001,16,210,287],[78,317,134,299],[385,331,195,285],[692,335,176,281],[995,338,159,278],[74,642,169,285],[378,642,158,285],[686,643,167,284],[984,637,184,290],[49,947,222,290],[363,947,192,290],[646,971,211,257],[943,996,271,220]],"laws":[[4,2,412,416],[417,3,414,414],[834,4,415,414],[4,420,411,411],[418,420,412,411],[834,420,415,411],[3,835,412,413],[417,835,414,414],[834,835,415,415]],"orbits":[[3,4,409,408],[419,3,410,409],[836,4,411,408],[4,419,409,410],[419,419,411,410],[836,419,411,410],[2,835,410,410],[418,835,412,410],[836,835,413,410]],"run":[[43,41,237,266],[360,40,233,269],[655,32,253,271],[975,35,257,273],[61,350,230,272],[399,348,195,276],[669,348,236,276],[1026,345,190,278],[61,662,195,245],[346,693,270,214],[646,732,323,168],[1025,664,175,251],[53,954,215,289],[371,951,203,292],[680,948,217,295],[993,953,218,292]],"coatRun":[[56,41,192,263],[351,37,229,267],[657,29,242,263],[979,29,255,276],[50,344,226,275],[357,348,209,271],[667,344,220,274],[964,337,274,269],[27,681,240,225],[329,700,282,206],[642,721,291,172],[974,667,253,239],[55,956,189,289],[362,956,207,288],[691,957,161,288],[979,961,220,284]]};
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
 const name=f.rising?'起身':f.wake?'无敌 '+f.wake.toFixed(1):f.down?'倒地':labels[f.a?.k];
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
 [game.bot?'对手 · 人机':'对手 · 木桩',()=>{game.bot=!game.bot;o.practiceArmor=Armor.NONE;o.dx=o.dy=o.hold=0}],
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

// Continuous trajectories rendered in world space. No VFX textures.
const hotOrange='#ff5a1c',ice='#5eedff',violet='#7953ff';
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
 const color=g?ice:hotOrange;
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
 const p=out(u),color=g?ice:'#ff8026';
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
 path([[0,0],[r*.15,-2*p],[r*.24,0],[r*.15,2*p]],i%2?white:g?ice:gold);c.restore()
 }
}
function stream(f,front){
 const {x,y,z,d,a,air}=f,k=a?.k,t=a?.t||0,u=a?t/a.len:0;
 c.save();c.translate(x,y-z);c.scale(d,1);
 if(air){
 const p=Math.min(1,z/120);
 orbit(0,-13,95*p,17*p,-.09,game.t*5,front,ice,4);
 if(!front)glow(0,-103,141,'#267ffe',.37*p)
 }
 if(k==='dash'||k==='dodge'||k==='escape'){
 const q=Math.sin(u*pi),dir=k==='dodge'&&a.x*d<0?-1:1;
 c.scale(dir,1);
 if(!front){
 for(let i=0;i<16;i++){
 const h=-21-hash(i)*160,p=(u*3+hash(i+31))%1,w=q*(260+180*hash(i));
 const fn=v=>[65-w*v,h-(h+103)*.45*v+12*Math.sin(v*6+i+u*15)];
 ribbon(fn,p*.8,p*.8+.42,(i%3?5:17)*q,i%3===0?f.g?violet:'#cf2426':i%2?paper:gold)
 }
 }else if(k==='dash'){
 const fn=v=>[104-121*v*v,-112+133*v];
 current(fn,-q,q,14*q,hotOrange);glow(78,-106,71,hotOrange,q)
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
 glow(cx,cy,68+122*p,g?'#3982ff':hotOrange,p*.88);
 c.save();c.translate(cx,cy);converge(110+p*120,t,p,g);c.restore()
 }
 if(k==='grab'){
 for(let sign of [-1,1])current(v=>[119+Math.cos(v)*112,-123+sign*Math.sin(v)*96],pi*(1-p),pi,8*p,hotOrange)
 }else{
 for(let j=0;j<2;j++)orbit(cx,cy,(78+46*p)*(1-j*.2),27,j?.57:-.57,t*9+j,front,g?ice:gold,5);
 if(front&&k==='charge')ring(0,-5,104,24,gold,5,null,-pi*.5,u*tau)
 }
 }
 if(k==='smash'||k==='drop'){
 const p=progress(t,0,a.at);
 if(!front&&k==='drop'){
 for(let j=-3;j<=3;j++)current(v=>[j*28+Math.sin(v*4+j)*13,-33-520*v],0,(1-u)*p,12,ice)
 }
 if(front&&k==='smash'&&t<a.at+.13){
 const fn=v=>[120*Math.sin(v*pi*.81),-217+218*v*v];
 current(fn,Math.max(0,(t-a.at)*7),p,24,hotOrange)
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
 path([[-dx,h],[-dx-320,h+hash(i)*13],[-dx+212,h-3]],i%2?'#ff734077':'#fff3c388')
 }
 if(t>2.4&&t<3.12){c.save();c.translate(39,-160);converge(400,t,1,false);glow(0,0,170*wind,hotOrange);c.restore()}
 }else if(t>.17&&t<2.42){
 for(let i=0;i<6;i++){
 let v=(t*7+i*.36)%1,ty=-189+i*21;
 current(s=>[-116+272*s,ty+Math.sin(pi*s)*(i%2?36:-36)],v*.6,.55+v*.45,7,hotOrange)
 }
 }else if(t>3.09){
 const p=out(progress(t,3.09,.44));
 current(s=>[92+590*s,-169-160*s],0,p,68*(1-p),hotOrange)
 }
 }
 c.restore()
}
function trail(e){
 const {x,y,z,k,d,t,v,g}=e,u=t/e.life,col=g?ice:hotOrange;
 c.save();c.translate(x,y-z);c.scale(d,1);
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
 c.translate(0,-118);c.rotate(hash(x+v)*pi);
 const big=v>=380,p=out(progress(u,0,.48)),r=big?166:82;
 glow(0,0,r*(1-u),col,1-u);
 for(let i=0;i<(big?25:14);i++){
 c.rotate(2.4);
 const l=r*(.3+hash(i)*1.05),w=(1-u)**3*(i%2?11:5);
 path([[l*u,0],[l*(p*.38+u*.62),-w],[l*p,0],[l*(p*.38+u*.62),w]],i%3?i%2?white:gold:col)
 }
 }
 if(k==='escape'||k==='takeoff'){
 shock(0,0,261,u,g);
 for(let j=0;j<8;j++){
 const fn=s=>[Math.sin(j+s*4+u*4)*(100-55*s),-310*s];
 current(fn,u,Math.min(1,.19+2*u),6*(1-u),j%2?gold:ice)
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
function sceneFX(front){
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
 path(p,g?'#1b2952':'#472a2c','#281323',2);
 path([p[1],p[2],p[3],[w*.19,-h*.62]],g?'#dffaff':'#ffe3a6');
 path([p[0],p[1],[w*.19,-h*.62],[w*.49,-h*.13]],g?'#4778ad':'#ae6346');
 path([[0,0],[-w,0],p[1],p[2],[-w*.58,-h*.62]],g?ice:'#ff9c26');
 if(v<.52){
 const tip=1.64*h*(1-v);
 path([[0,-h*.6],[w,-h*.76],[w*1.2,-tip*1.6]],g?'#99f2ffac':'#ffbc44c9')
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

@@src:meteor.js@@
