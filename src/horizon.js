// Character selection, gravity fields and finisher.
const choices=['newton','newton'];
function cycleRole(i){
 const next=choices[i]==='newton'?'hawking':'newton';
 choices[i]=next;
 if(next==='hawking')choices[1-i]='newton';
 tone(695)
}
function choosePanel(){
 const left=choices[0]==='hawking',right=choices[1]==='hawking';
 if(left||right){
  c.drawImage(images.scholar,0,0,1280,720);
  rect(0,0,1280,720,grad(285,707,'#03112600','#031126f9'));
  rect(0,0,1280,100,grad(0,100,'#030a2388','#030a2300'));
  path([[593,335],[1240,335],[1213,549],[566,549]],'#04142be9',gold,1.6);
  txt('史蒂芬 · 霍金',620,378,40,paper,'left',true);
  txt('STEPHEN   HAWKING',1195,382,18,gold,'right',true);
  txt('K    点按原地布置，长按向前投放，最多储存两发',614,437,22,white,'left');
  txt('L    无黑洞时生成，一颗时引爆，两颗时强制融合',607,476,22,white,'left');
  txt('U    事件视界  ·  命中后撕裂时空，落空有破绽',601,515,22,gold,'left');
  txt('黑 洞 物 理   /   事 件 视 界',242,545,23,white,'center',true)
 }
 btn('P1   '+(left?'霍金':'牛顿')+'   ⇄',144,51,216,48,()=>cycleRole(0),left,21);
 btn('对手   '+(right?'霍金':'牛顿')+'   ⇄',392,51,222,48,()=>cycleRole(1),right,21);
 if(!left&&!right)txt('点按切换角色',650,52,19,white)
}
function shadowDisk(x,y,r,t,tilt=-.22){
 if(r<.1)return;
 c.save();c.translate(x,y);c.rotate(tilt);
 glow(0,0,2.1*r,'#6587ef',.62);
 for(let i=0;i<8;i++){
  ring(0,0,r*(1.06+.019*i),r*(1.06+.019*i),i%2?'#ceeaff6a':'#ffffff66',r*.028,null,i*1.57+t*(i%2?1:-1),4)
 }
 ring(0,0,r,r,'#ffffff',Math.max(1.4,r*.05),'#01020a');
 const w=3*r;
 glow(0,0,w,'#94ccff',.96,.095);
 for(let i=0;i<13;i++){
  const p=i/13;
  const angle=t*(3-p*2)+i*1.31;
  c.beginPath();c.ellipse(0,0,r*(1.18+1.82*p),r*(.028+.104*p),0,angle,angle+pi*1.3);
  c.strokeStyle=i%3?'#d4e8ffd9':'#fff';c.lineWidth=Math.max(1,r*.022);c.stroke()
 }
 path([[-w,0],[0,-r*.056],[w,0],[0,r*.056]],'#ffffff');
 c.restore()
}
function drawField(){
 for(const f of game.f)for(const h of f.wells){
  const r=influence(h.m),t=game.t;
  const color=h.m<.17?'#ff965c':f.id?'#ffc09c':'#a9edff';
  ring(h.x,h.y,r,r*.39,'#08152a8c',2,'#07102f3a');
  c.beginPath();c.ellipse(h.x,h.y,r,r*.39,0,t,t+pi*1.74);c.strokeStyle=color;c.lineWidth=1.5;c.stroke();
  for(let j=0;j<21;j++){
   const q=(t*(h.forced?1.7:.69)+hash(j+120))%1,v=j*2.4+q*2.8;
   const d=(1-q)*r;
   path([[h.x+Math.cos(v)*d,h.y+Math.sin(v)*d*.39-q*79],[h.x+Math.cos(v+.12)*d*.93,h.y+Math.sin(v+.12)*d*.39-q*79-3]],null,color,1.75)
  }
 }
}
function drawCores(){
 const t=game.t;
 for(const f of game.f)for(const h of f.wells){
  const color=h.m<.17?'#ff965c':f.id?'#ffc09c':'#a9edff';
  shadowDisk(h.x,h.y-82,core(h.m)*out(progress(h.age,0,.24)),t,-.23+.07*Math.sin(t));
  ring(h.x,h.y-82,core(h.m)+8,core(h.m)+8,color,2,null,-pi/2,tau*h.m)
 }
}
function cosmicEvents(k,f,v){
 if(k==='silenceStart'){if(bus)bus.gain.value=0;return}
 if(k==='shatter'){
  if(bus&&sound)bus.gain.value=.88;
  noiseBurst(.66,4900,.5);noiseBurst(.68,433,.58);tone(80,.59,.27);return
 }
 const life={evaporation:.53,merger:.72,birth:.33,vanish:.28,pulse:.27,blocked:.85}[k];
 if(life)fx.push({k,x:f.x,y:f.y,v:k==='pulse'?pulseRange(f,f.seq):v,n:f.seq,d:f.d,t:0,life,id:f.id});
 if(k==='merger'||k==='evaporation'){
  shake=Math.max(shake,12);noiseBurst(.5,1200,.52,.018);tone(88,.48,.28);breakGround(f.x,f.y,.83)
 }
 if(k==='pulse'){
  if(f.seq<=2){tone(210+f.seq*97,.2,.14);noiseBurst(.16,2050,.13)}
  else{tone(f.seq===3?144:92,.31,.22);noiseBurst(.3,920,.33,.014)}
 }
 if(k==='birth'||k==='radiate'||k==='release'){tone(118,.38,.26);noiseBurst(.38,2160,.32,.11)}
}
function drawCosmicEffects(){
 for(const f of game.f){
  if(f.a?.k==='horizon')voidBolt(f);
  if(f.hawking&&f.a?.k==='atk'&&!f.a.done){
   const n=f.a.n;
   pulseArt(f.x,f.y,f.d,n,pulseRange(f,n),clamp(f.a.t/f.a.at,0,1),0)
  }
 }
 for(const e of fx){
  const {k,x,y,d,v}=e,u=e.t/e.life;
  if(k==='blocked'){txt('距离不足 · 已返还',clamp(x,cam-365,cam+365),y-220-u*28,19,ink);continue}
  if(!['merger','evaporation','pulse','birth','vanish'].includes(k))continue;
  c.save();c.globalAlpha=1-progress(u,.42,.58);
  if(k==='pulse'){
   pulseArt(x,y,d,e.n,v,1,u)
  }else if(k==='birth'||k==='vanish'){
   ring(x,y-82,(1-u)*97,(1-u)*94,'#d5fcff',2+u*4)
  }else{
   const p=out(u),color=k==='merger'?'#7db1ff':'#fc9d60';
   glow(x,y-72,v*p*1.6,color,1);
   ring(x,y,v*p,v*p*.44,white,6*(1-u),color+'33');
   for(let j=0;j<22;j++){
    const a=j*2.4,z=v*p*(.54+hash(j)*.62);
    path([[x+Math.cos(a)*z,y-71+Math.sin(a)*z*.77],[x+Math.cos(a)*z*.56,y-71+Math.sin(a)*z*.39]],null,j%3?white:color,3)
   }
   shadowDisk(x,y-82,(1-u)*45,game.t*4)
  }
  c.restore()
 }
}
function horizonIcon(f,i,r){
 c.save();c.scale(r/56,r/56);
 rect(-56,-56,112,112,grad(-56,56,'#223561','#080d26'));
 for(let n=0;n<20;n++)ring(110*hash(n)-55,110*hash(45+n)-55,1,1,null,1,white);
 if(i===0){
  phantomSprite(2,0,-3,108);
  shadowDisk(4,-23,12,time)
 }else if(i===1){
  for(let d of [-1,1])shadowDisk(15*d,-8+12*d,12,time)
 }else if(i===2){
  if(f.wells.length===2){
   for(let d of [-1,1])shadowDisk(25*d,-6,12,time);
   star(0,-5,12)
  }else{
   for(let j=0;j<14;j++){
    const a=j*.45;
    path([[Math.cos(a)*24,Math.sin(a)*24-6],[Math.cos(a)*46,Math.sin(a)*46-6]],null,f.wells.length?'#ffac5f':'#7ddfff',3)
   }
   shadowDisk(0,-6,16,time)
  }
 }else if(i===3){
  shadowDisk(0,-8,26,time,-.4);
  path([[-26,-48],[-1,-24],[-6,-9],[14,-2],[8,7],[22,31]],null,gold,2.5)
 }else{
  for(let j=0;j<3;j++)ring(16*j-19,-5,10,24,j===2?white:'#78b9ff',3,null,.29)
 }
 c.restore()
}
function stockBadge(f,r){
 c.save();c.translate(0,-r+2);
 for(let i=0;i<2;i++){
  const x=i*22-11;
  ring(x,0,9,9,white,1.5,i<f.stock?gold:ink);
  if(i===f.stock&&f.cd[0])ring(x,0,8,8,blue,3,null,-pi/2,(1-f.cd[0]/horizon.stock)*tau)
 }
 c.restore()
}
function spaceField(t){
 rect(0,0,1280,720,grad(0,720,'#010413','#16234c'));
 for(let i=0;i<174;i++){
  const a=hash(i)*tau,r=(hash(i+201)*870+95)*(1-.52*progress(t,.16,1.85));
  const x=640+r*Math.cos(a),y=316+r*Math.sin(a);
  ring(x,y,1+i%3*.4,1+i%3*.4,null,1,i%5?'#c2e4ffb2':white)
 }
 shadowDisk(640,785-500*out(progress(t,0,1.3)),92+117*out(progress(t,0,1.67)),t*.38,-.17)
}
let shardPlate;
function fractureScreen(t){
 const snap=progress(t,2.12,.7);
 if(!snap){
  spaceField(t);
  const draw=progress(t,1.33,.69);
  if(!draw)return;
  for(let i=0;i<18;i++){
   const p=clamp(draw*1.5-hash(i)*.5,0,1);
   if(!p)continue;
   const a=i*tau/18+hash(i)*.084;
   const pts=[[640,347]];
   for(let j=1;j<=9;j++){
    const r=j*98*p,tilt=a+hash(j*19+i)*.077;
    pts.push([640+Math.cos(tilt)*r,347+Math.sin(tilt)*r])
   }
   path(pts,null,'#6479b9',4*p);path(pts,null,white,1.6*p);
   const [x,y]=pts[3];
   path([[x,y],[x+53*Math.cos(a+.5),y+53*Math.sin(a+.5)],[x+117*Math.cos(a+.32),y+117*Math.sin(a+.32)]],null,white,1)
  }
  return
 }
 if(!shardPlate){
  shardPlate=document.createElement('canvas');shardPlate.width=1280;shardPlate.height=720;
  fractureScreen(2.11);shardPlate.getContext('2d').drawImage(canvas,0,0)
 }
 rect(0,0,1280,720,'#01030b');
 const fly=out(snap);
 for(let i=0;i<18;i++){
  const ray=(k,r)=>{const a=k*tau/18+hash(k%18)*.084;return [r*Math.cos(a),r*Math.sin(a)]};
  const a=ray(i,260),b=ray(i+1,260),d=ray(i,945),e=ray(i+1,945);
  for(const [j,pts] of [[[0,0],a,b],[a,b,e],[a,d,e]].entries()){
   const [x,y]=ray(i+.5,fly*(280+hash(51*j+i)*570));
   c.save();c.translate(640+x,347+y+snap*snap*275);
   c.rotate((hash(i+29*j)-.5)*fly*.96);c.scale(1-snap*.54,1-snap*.27);
   path(pts,'#081631',white,2);c.clip();
   c.drawImage(shardPlate,-640,-347);c.restore()
  }
 }
 if(snap<.15)rect(0,0,1280,720,'rgba(233,249,255,'+(.83-snap*5)+')')
}
function singularFinish(t,id){
 if(t<2.82){fractureScreen(t);return}
 spaceField(1.34);
 const p=out(progress(t,2.82,.52));
 c.save();c.globalAlpha=p;brushBand(0,420,1280,142,'#010619e8',-.01);
 txt('事 件 视 界',640,466,48,gold,'center',true);
 txt('连光也无法逃离。',640,526,26,white,'center',true);c.restore();
 if(t>=3.45){
  txt('P'+(id+1)+'  胜利',135,652,32,paper);
  btn('重看奥义',715,648,174,55,replayFinish);
  btn('再来一局',915,648,174,55,()=>start(game.train),true);
  btn('返回首页',1115,648,174,55,()=>scene='menu')
 }
}
function horizonTraining(mode){
 start(true,true);game.bot=false;
 const [p,o]=game.f;p.mp=4;p.x=537;o.x=775;
 if(mode==='oneWell')addWell(game,p,718,.49);
 if(mode==='twoWells'){addWell(game,p);addWell(game,p,1017)}
 if(mode==='ultWell')o.hp=2500;
 if(mode==='avoidWell'){o.x=1007;o.mp=4;game.start(o,'ult')}
 if(mode==='avoidBlast'){addWell(game,o,630,.105)}
 if(mode==='avoidMerge'){addWell(game,o,366);addWell(game,o,744);game.start(o,'two')}
}
