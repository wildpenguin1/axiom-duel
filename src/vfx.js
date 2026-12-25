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
 if(k==='dodge'||k==='escape'){
  const escape=k==='escape',color=escape?'#ffb62a':'#00dbff';
  const spread=out(progress(u,0,.7));
  c.globalAlpha*=1-progress(u,.45,.55);
  glow(0,-107,115,color,.66*(1-u),1.6);
  for(let j=0;j<16;j++){
   const theta=j*tau/16+.28*spread,cs=Math.cos(theta),sn=Math.sin(theta);
   const length=87+hash(7*j)*89,r=length*spread;
   const beam=s=>[cs*(r+s*70),-105+sn*(r+s*70)*.84+24*u*u];
   ribbon(beam,0,1,escape?9:5,color);ribbon(beam,.2,.87,2,white)
  }
  if(escape){
   for(let j=0;j<3;j++){
    const arc=s=>[Math.cos(s+u*5+j*2)*(48+83*spread),-228+242*s/5+57*u];
    current(arc,0,5,8*(1-u),'#ff9b19')
   }
  }else{
   for(const sign of [-1,1]){
    const cut=s=>[sign*(s*180-93)*spread,-221+199*s];
    current(cut,0,1,9*(1-u),'#007be6')
   }
  }
 }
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
function flightBolt(shot,front){
 const {x,y,z,d,travel,action}=shot;
 const n=action.n-3,ratio=travel/airShot.range;
 c.save();c.translate(x,y);c.scale(d,1);
 if(!front){
  const half=airShot.depth;
  const span=Math.min(78,travel);
  path([[travel-span,0],[travel,-half],[travel+15,0],[travel,half]],'#1868ef42');
  glow(travel,0,57,ice,.53,.21)
 }else{
  // The tail samples the launch path. No opponent position is used here.
  const arc=p=>-125-(z+15)*(1-progress(p,0,215))**2;
  for(let j=0;j<n;j++){
   const line=v=>[v,arc(v)+(j-(n-1)/2)*17*Math.sin((v-travel)/44)];
   current(line,Math.max(0,travel-133),travel,10+2*n,'#284bfb')
  }
  const h=arc(travel);
  glow(travel,h,47+6*n,'#157fff',.78);
  star(travel,h,14+3*n);ring(travel,h,12,24,ice,2,null,ratio*4)
 }
 c.restore()
}
function sceneFX(front){
 for(const shot of game.shots)flightBolt(shot,front);
 for(const f of game.f)if(f.sling){
  const s=f.sling,phase=s.t/.42;
  c.save();c.translate(s.x,f.y);c.scale(s.d,1);
  const head=(f.x-s.x)*s.d,back=phase<.4?Math.max(0,head-194):s.peak;
  c.globalAlpha=Math.sin(phase*pi)**.5;
  if(!front){
   for(let j=-2;j<=2;j++){
    const arc=u=>[back+(head-back)*u,-f.z-115+j*21+Math.sin(pi*u)*j*24];
    current(arc,0,1,7,j%2?ice:violet)
   }
  }else{
   const turn=progress(s.t,s.turn-.065,.22);
   if(turn>0&&turn<1){
    const bow=u=>[s.peak+Math.cos(u)*53*turn,-f.z-105+Math.sin(u)*143*turn];
    current(bow,-1.65,1.65,15*(1-turn),s.wall?steel:ice)
   }
  }
  c.restore()
 }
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
 }else if(front&&e.z!==undefined)trail(e)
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
  if(e.k==='escape'||e.k==='dodge'){
   if(e.k==='dodge'&&fx.some(v=>v.k==='perfect'&&v.id===e.id))continue;
   const f=game.f[e.id],escape=e.k==='escape',u=e.t/e.life;
   const x=clamp(640+(f.x-cam)*zoom,90,1190);
   const y=clamp(445+panY+(f.y-f.z-254-445)*zoom,183,404)-22*out(u);
   c.save();c.translate(x,y);c.rotate(-.075);c.globalAlpha=1-progress(u,.55,.45);
   const color=escape?'#ffd15a':'#74faff',scale=1+.16*Math.sin(pi*progress(u,0,.32));
   c.scale(scale,scale);brushBand(-66,-21,132,46,'#081934f2',0);
   path([[-72,20],[0,17],[73,21],[0,23]],color);
   txt(escape?'替身':'闪避',0,-1,34,color,'center',true,900);
   c.restore();continue
  }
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
