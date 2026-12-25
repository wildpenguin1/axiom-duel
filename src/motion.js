// Pose clips sampled in simulation time. Contact keys stay pinned through hit stop.
// The last classic poses duplicated a knee lift and a foot plant out of order.
const runCycles={run:[0,1,2,3,4,7,5],coatRun:[0,1,2,3,4,5,6,7]};
function runningPose(sheet,phase){
 const frames=runCycles[sheet];
 return [sheet,frames[Math.floor((phase%1)*frames.length)]]
}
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
 if(f.held==='void')return [fall,1];
 if(f.held)return [fall,[0,1,2,1][game.f[1-f.id].a.n%4]];
 return sample(fall,f.combo%2?[1,0,2,0,15]:[2,3,0,1,15],1-f.stun/.55)
 }
 if(k==='escape'&&t>=a.at){
 if(f.moving)return runningPose(run,f.walk);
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
 if(f.moving)return runningPose(run,f.walk);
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
 if(f.hawking)return observatory(f);
 const [sheet,i]=pose(f),[sx,sy,w,h]=bounds[sheet][i],s=scales[sheet];
 const a=f.a,k=a?.k,t=a?.t||0,x=f.x,y=f.y-f.z,b=f.id?red:blue;
 const pivot=pivots[sheet]?.[i]??.5;
 const breath=!f.stun&&!a&&!f.moving&&!f.air&&!f.down&&!f.rising?2*Math.sin(game.t*4+f.id):0;
 const after=fx.find(e=>e.k==='perfect'&&e.id===f.id)||
 fx.find(e=>(e.k==='dodge'||e.k==='escape')&&e.id===f.id);
 const accent=after?.k==='escape'?'#ffbe39':'#43e5ff';
 if(after){
  const history=after.frames??=[];
  if((a?.perfect||a?.k===after.k)&&(!history.length||game.t-history.at(-1).t>.023)){
   history.push({t:game.t,x,y,pivot,sheet,sx,sy,w,h,s,d:f.d});
   if(history.length>7)history.shift()
  }
  for(const ghost of history){
   const life=1-(game.t-ghost.t)/.32;
   if(life<=0||life>.99)continue;
   const {x,y,d,sheet,sx,sy,w,h,s,pivot}=ghost;
   c.save();c.translate(x,y);c.scale(d,1);c.globalAlpha=.55*life;
   c.shadowColor=accent;c.shadowBlur=12;
   c.drawImage(images[sheet],sx,sy,w,h,-w*s*pivot,-h*s,w*s,h*s);c.restore()
  }
 }
 ring(x,f.y,65-f.z*.075,10,b,1.5,'#080f2266');
 c.save();c.translate(x,y);c.scale(f.d,1);
 if(f.rising||f.wake||f.escapeSafe||k==='dodge'&&f.safe)c.globalAlpha=.42+.09*Math.sin(game.t*17);
 const transfer=k==='atk'&&!f.air?Math.sin(pi*t/a.len)*10:k==='rush'&&t>3?18*Math.sin(pi*progress(t,3,.58)):0;
 c.drawImage(images[sheet],sx-1,sy-1,w+2,h+2,-w*s*pivot+transfer,-h*s+breath,(w+2)*s,(h+2)*s);
 if(after&&after.t<.27){
  c.shadowBlur=24;c.shadowColor=accent;c.globalCompositeOperation='lighter';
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
 if(f.hawking)horizonIcon(f,i,r);
 else c.drawImage(images[sheet],sx,sy,w,h,-r,-r,2*r,2*r);
 if(cd||a&&!ready)rect(-r,-r,r*2,r*2,cd?'#061332c9':'#0a112559');
 rect(-r,r*.38,2*r,r*.62,grad(r*.38,r*.94,'#06132700','#010820'));
 c.restore();
 if(cd){
 ring(0,0,r-3,r-3,'#78ddff',5,null,-pi/2,Math.min(1,cd/[1,f.hawking?horizon.stock:f.g?10:8,f.hawking?horizon.control:f.g?13:12,1,dodgeCD][i])*tau);
 txt(cd.toFixed(1),0,-3,28)
 }
 if(ready)ring(0,0,r+5,r+5,'#fff4a4',3,null,time*4,pi*1.25);
 c.shadowColor='black';c.shadowBlur=4;
 txt(label,0,r*.69,i===0?22:18,white,'center',true);
 const badge=a?46:26;
 rect(-r*.74-badge/2,-r*.74-11,badge,22,'#081730ed');
 txt(key+(a?' · '+(change(f)?2:4):''),-r*.74,-r*.74,15,edge);
 c.restore()
}
