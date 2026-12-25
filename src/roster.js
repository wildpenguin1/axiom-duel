// Shared character art and pre-match navigation.
const heroes=['newton','hawking'],heroNames=['牛顿','霍金'];
const choices=['newton','hawking'];
let selectedLevel=1,draft,profile=0,chapter=0,returnTo='menu';
function openDraft(train){
 clearInput();draft={train,pair:choices.slice(),level:selectedLevel};scene='select'
}
function acceptDraft(){
 choices.splice(0,2,...draft.pair);selectedLevel=draft.level;start(draft.train)
}
function openRoster(){
 returnTo=scene;profile=heroes.indexOf((scene==='select'?draft.pair:choices)[0]);chapter=0;scene='roster'
}
function menuBack(){
 if(scene==='fight'){pause();return}
 scene=scene==='art'?'roster':scene==='roster'?returnTo:'menu'
}
function lobbyKey(k){
 if(k==='escape'){menuBack();return}
 if(scene==='menu'){
  if(k==='enter'||k==='t')openDraft(k==='t');
  if(k==='c')openRoster()
 }else if(scene==='select'){
  if(k==='1'||k==='2'){
   const i=+k-1;draft.pair[i]=heroes[1-heroes.indexOf(draft.pair[i])]
  }
  if(k==='arrowleft'||k==='arrowright')draft.level=(draft.level+(k==='arrowleft'?3:1))%4;
  if(k==='c')openRoster();
  if(k==='enter')acceptDraft()
 }else if(scene==='roster'){
  if(k==='1'||k==='2'){profile=+k-1;chapter=0}
  if(!profile&&(k==='arrowleft'||k==='arrowright'))chapter=(chapter+(k==='arrowleft'?2:1))%3;
  if(k==='enter')scene='art'
 }else if(k==='enter')menuBack()
}
function plate(i,gravity=false){return i?images.scholar:gravity?images.cosmos:images.impact}
function portrait(i,gravity,x,y,w,h,focus=.49,face=.29,scale=1){
 const img=plate(i,gravity),height=h*scale,width=height*img.width/img.height;
 const px=x+w*focus-width*(i?.21:gravity?.565:.68),py=y+h*face-height*(i?.29:.19);
 c.drawImage(img,px,py,width,height)
}
function duelArt(pair){
 for(let side=0;side<2;side++){
  const i=heroes.indexOf(pair[side]);
  c.save();
  if(side){c.translate(1280,0);c.scale(-1,1)}
  const top=side?570:710,bottom=side?710:570;
  path([[0,0],[top,0],[bottom,720],[0,720]],ink);c.clip();
  backdrop(i);
  portrait(i,false,0,0,640,650,i?.46:.5,i?.265:.25,i?1.23:1.08);
  c.restore()
 }
 path([[710,0],[570,720]],null,gold,3);
 rect(0,0,1280,720,grad(192,556,'#07112600','#060e20'));
 rect(0,0,1280,140,grad(0,131,'#061024cc','#06102400'))
}
function opening(){
 duelArt(heroes);
 for(const side of [-1,1]){
  const x=640+side*445;
  txt(side<0?'艾萨克 · 牛顿':'史蒂芬 · 霍金',x,422,27,white,'center',true);
  txt(side<0?'力   学':'黑 洞 物 理',x,465,18,gold,'center',true)
 }
 c.save();c.shadowColor='#030918';c.shadowBlur=14;c.shadowOffsetY=6;
 c.drawImage(images.wordmark,336,306,608,200);c.restore();
 for(const side of [-1,1]){
  const x=640+side*159;
  path([[x,537],[x+side*118,537]],null,'#f6cd8277');star(x,537,4)
 }
 txt('A X I O M     D U E L',640,537,20,gold,'center',true);
 musicButton(1169,51);
 btn('角色列表',349,618,238,62,openRoster,false,24);
 btn('人机对战   ›',640,618,284,72,()=>openDraft(false),true,28);
 btn('自由训练',931,618,238,62,()=>openDraft(true),false,24);
 txt('横屏触控    /    WASD 移动    J 普攻    K、L 技能    U 奥义    I 闪避    Esc 暂停',640,691,16,'#c2d1e4')
}
function heroTile(i,x,y,active,fn){
 const color=active?gold:'#8594b1';
 c.save();c.translate(x,y);
 path([[-85,-37],[99,-37],[85,37],[-99,37]],active?'#302539':'#101d35',color,active?3:1);
 c.clip();
 c.save();path([[-94,-37],[4,-37],[-10,37],[-99,37]],i?'#196bb2':'#983d2e');c.clip();
 portrait(i,false,-97,-37,94,74,.51,.47,i?3.2:2.95);
 c.restore();
 path([[4,-37],[-10,37]],null,color,2);
 txt(heroNames[i],41,1,24,active?gold:white,'center',true);
 c.restore();hot.push({x,y,w:192,h:78,fn})
}
function draftScreen(){
 const {pair,train,level}=draft;
 duelArt(pair);
 rect(0,0,1280,94,grad(0,94,'#06102299','#06102200'));
 btn('‹   返回',102,48,145,48,menuBack);
 btn('角色列表',1169,48,164,48,openRoster);
 txt(train?'自 由 训 练':'人 机 对 战',640,45,30,paper,'center',true);
 for(let side=0;side<2;side++){
  const x=side?963:317,idx=heroes.indexOf(pair[side]);
  c.save();c.shadowColor='#020819';c.shadowBlur=9;c.shadowOffsetY=2;
  txt(side?'AI   /   对手':'P1   /   玩家',x,337,20,side?'#ffc485':'#9ce9ff');
  txt(heroNames[idx],x,390,56,white,'center',true);c.restore();
  heroes.forEach((id,i)=>heroTile(i,x-108+i*216,476,idx===i,()=>{pair[side]=id;tone(521)}))
 }
 c.save();c.translate(640,323);c.rotate(-.11);
 path([[-85,0],[0,-81],[85,0],[0,81]],'#060e23e0',gold,2);
 txt('VS',0,0,66,gold,'center',true,900);c.restore();
 path([[60,547],[1220,547]],null,'#839cbc55');
 txt('人机难度',79,596,23,paper,'left');
 difficulties.forEach((d,i)=>btn(d.name,291+156*i,596,145,54,()=>{draft.level=i;tone(480+i*75)},level===i,23));
 txt(train?'训练默认木桩，暂停后可开启所选难度的人机。':['反应较慢，连招间隙较长，适合熟悉技能。','偶尔预判走位，能衔接短连招。','主动寻找破绽，擅长追击和闪避。','保留原版强度，抓住破绽后持续施压。'][level],80,660,20,'#abbfda','left');
 btn(train?'进入训练   ›':'开始对战   ›',1062,613,282,76,acceptDraft,true,29)
}
const guide=[
 [
  '生命低于一半时，奥义变为「苹果落下之时」。消耗 2 豆变身，技能剩余冷却减半。',
  ['近身连击','五段','前几拳平推，第四击挑飞，最后一击向下猛砸。'],
  ['惯性冲撞','霸体   /   8 秒','锁定出手方向直线冲撞，命中击飞。途中无法转向。'],
  ['动量爆发','硬体   /   12 秒','按住蓄力，松开砸地，向前震出一道中距离冲击波。'],
  ['绝对作用力','金刚体   /   4 豆','近身擒抱后连打，以重拳收尾。抓住后无法脱身，抓空也扣豆。']
 ],[
  '第三击或长按二技能升空。空中可以边移动边攻击，地空技能共用冷却。',
  ['引力连击','六段','第三击升空，接三次直线远攻。打完第六击自动落地。'],
  ['重力压制','硬体   /   10 秒','抓取前方区域内的对手，强行压向地面，可破霸体。'],
  ['失重','硬体   /   13 秒','点按大范围浮空。长按升空，身边有对手时直接接引力弹弓。'],
  ['天体坠落','金刚体   /   4 豆','召来巨型陨石轰击全场。对手可以脱身，仍需躲避后续冲击。']
 ],[
  '飞行时移速略降，可被对空攻击击落。地空技能共用冷却。',
  ['空中连击','第四至六段','沿朝向发射短程引力弹，不追踪目标。第六击后落地。'],
  ['重力坠落','硬体   /   10 秒','让重力作用于自身，迅速砸向地面，冲击落点四周。'],
  ['引力弹弓','硬体   /   13 秒','抓住对手绕身一周后甩飞，撞墙反弹。原地可接空中普攻。'],
  ['天体坠落','金刚体   /   4 豆','在空中召唤巨型陨石，连续轰击全场，与地面奥义效果相同。']
 ],[
  '移速较低，最多保留两颗黑洞。牵引无伤害，融合或蒸发的爆炸命中才加豆。',
  ['脉冲','四段','前两击发射微型黑洞，后两击由椅背伸出的引力手上托、前推。'],
  ['黑洞生成','硬体   /   7 秒一发','最多储存两发。点按原地放置，长按向前放置，第三颗替换最早一颗。'],
  ['霍金辐射','硬体   /   10 秒','无黑洞时生成一颗。已有一颗则引爆，已有两颗则强制融合。'],
  ['事件视界','金刚体   /   4 豆','离椅升空，在指尖合并双星后射出。命中撕裂时空，落空有后摇。']
 ]
];
function rosterScreen(){
 const page=profile?3:chapter,gravity=!profile&&chapter!==0,info=guide[page];
 const f={g:gravity,air:chapter===2,hawking:profile===1,hp:maxHp,wells:[{},{}]};
 backdrop(profile||gravity?1:0);
 portrait(profile,gravity,0,0,508,642,profile?.47:.49,.29,profile?1.02:1);
 rect(0,0,530,720,grad(320,620,'#050e2200','#050e22'));
 path([[536,0],[1280,0],[1280,720],[464,720]],'#09162b',gold,2);
 btn('‹   返回',103,48,145,48,menuBack);
 btn('查看立绘',368,48,167,48,()=>scene='art');
 hot.push({x:246,y:303,w:465,h:415,fn:()=>scene='art'});
 txt(profile?'史蒂芬 · 霍金':'艾萨克 · 牛顿',246,499,45,white,'center',true);
 txt(profile?'S T E P H E N    H A W K I N G':'I S A A C    N E W T O N',246,551,19,gold,'center',true);
 heroes.forEach((id,i)=>heroTile(i,133+i*216,638,profile===i,()=>{profile=i;chapter=0;tone(536)}));
 txt('技能',564,58,30,paper,'left',true);
 if(profile)txt('黑 洞 物 理',1210,58,27,gold,'right',true);
 else ['经典力学','引力 · 地面','引力 · 空中'].forEach((s,i)=>btn(s,747+191*i,58,180,50,()=>chapter=i,i===chapter,21));
 const fit=(s,x,y,w,color,size=20)=>{
  c.save();c.font='700 '+size+'px "Microsoft YaHei", sans-serif';
  const scale=Math.min(1,w/c.measureText(s).width);c.translate(x,y);c.scale(scale,1);
  txt(s,0,0,size,color,'left');c.restore()
 };
 fit(info[0],555,128,681,'#b8cef0');
 for(let i=0;i<4;i++){
  const [name,meta,description]=info[i+1],y=216+i*116;
  path([[544,y-56],[1232,y-56]],null,'#9ec0e637');
  const [sheet,j]=skillIcon(f,i),[sx,sy,w,h]=bounds[sheet][j];
  c.save();c.translate(580,y);ring(0,0,39,39,gold,2,ink);c.clip();
  if(profile)horizonIcon(f,i,38);else c.drawImage(images[sheet],sx,sy,w,h,-38,-38,76,76);
  c.restore();
  txt(['J','K','L','U'][i],642,y-17,21,gold,'left',true);
  txt(name,675,y-17,26,i===3?gold:white,'left',true);
  txt(meta,1227,y-17,18,'#95cefb','right');
  fit(description,642,y+21,589,'#d3dfed')
 }
 path([[528,622],[1232,622]],null,'#9ec0e660');
 txt('I    闪避 / 脱身',530,666,21,gold,'left');
 txt('受击时消耗 1 豆脱身，和闪避共用 10 秒冷却。',1227,666,19,paper,'right')
}
function fullArt(){
 const gravity=!profile&&chapter!==0,img=plate(profile,gravity);
 backdrop(profile||gravity?1:0);
 const width=720*img.width/img.height;
 c.drawImage(img,(1280-width)/2,0,width,720);
 btn('‹   返回技能',135,51,207,52,menuBack);
 hot.push({x:640,y:360,w:1280,h:720,fn:menuBack})
}
