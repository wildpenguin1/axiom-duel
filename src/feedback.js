// World-space impacts. Height, ground plane and screen shake are independent.
const debris=[];
let grit;
function noiseBurst(seconds,frequency,level){
 if(!sound||!audio)return;
 if(!grit){
 grit=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
 const d=grit.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 }
 const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain(),t=audio.currentTime;
 n.buffer=grit;f.type='bandpass';f.frequency.setValueAtTime(frequency,t);
 f.frequency.exponentialRampToValueAtTime(frequency*.23,t+seconds);f.Q.value=.72;
 g.gain.setValueAtTime(level,t);g.gain.exponentialRampToValueAtTime(.0001,t+seconds);
 n.connect(f);f.connect(g);g.connect(audio.destination);n.start(t,Math.random()*.3,seconds)
}
function particle(k,x,y,z,vx,vz,r,life,front,extra={}){
 if(debris.length>=320)debris.shift();
 debris.push({k,x,y,z,vx,vz,r,life,front,t:0,a:Math.random()*6,...extra})
}
function breakGround(x,y,p,drift=0,z=0){
 const rand=Math.random;
 for(let i=0;i<Math.ceil(14*p);i++){
 const sign=drift||((i%2)?1:-1);
 const vx=sign*(78+rand()*365)*p;
 particle('rock',x+sign*rand()*44,y+rand()*29-13,z+6,vx,160+rand()*520*p,(4+rand()*12)*p,.77+rand()*.41,i%3!==0)
 }
 for(let i=0;i<Math.ceil(14*p);i++){
 const sign=drift||(i%2?1:-1);
 particle('dust',x+sign*rand()*38,y+rand()*24-10,z+rand()*15,sign*(80+rand()*324)*p,10+rand()*58,(26+rand()*40)*p,.43+rand()*.41,i%4===0)
 }
 for(let i=0;i<Math.ceil(25*p);i++){
 const sign=drift||(i%2?1:-1);
 particle('grit',x,y,z+5,sign*(122+rand()*570)*p,rand()*440*p,1+rand()*3,.21+rand()*.42,true)
 }
}
function combatFeedback(k,f,v){
 const {x,y,z,d}=f;
 if(k==='hit'){
 const src=game.f[1-f.id],heavy=v>=380;
 const dir=x>=src.x?1:-1;
 const h=z+(f.down?58:f.z>20?85:136);
 particle('burst',x,y,h,0,0,heavy?134:87,.21,true,{dir});
 for(let i=0;i<(heavy?22:10);i++){
 const a=(Math.random()-.5)*4.1,s=(250+Math.random()*750)*(heavy?1:.7);
 particle('spark',x,y,h,dir*s*Math.cos(a),s*Math.sin(a),2+Math.random()*2,.14+.18*Math.random(),true)
 }
 if(heavy&&z<32&&!['smash','drop','meteor'].includes(src.a?.k))breakGround(x,y,.55,dir);
 if(!z&&src.a?.k==='atk'&&src.seq<4)breakGround(x,y,.28,dir);
 noiseBurst(heavy?.25:.13,heavy?730:1640,heavy?.57:.33)
 }else if(k==='swing'){
 particle('arc',x,y,z+125,0,0,v===4||v===5?129:95,.21,true,{dir:d,n:v});
 noiseBurst(.18,1020,.16)
 }else if(k==='skid'||k==='dash'){
 breakGround(x-32*d,y,k==='dash'?.62:.38,-d);if(k==='dash')noiseBurst(.37,1120,.37)
 }else if(k==='wave'&&f.a?.k==='lift'){
 for(let i=0;i<29;i++)particle('float',x+(Math.random()-.5)*850,y+Math.random()*80-40,0,0,0,5+Math.random()*8,.59+Math.random()*.38,true)
 }else if(k==='pressWave'){
 breakGround(x+210*d,y,.94);noiseBurst(.35,670,.46)
 }else if(['land','slam','wave','impact','wall'].includes(k)){
 const power=k==='land'?.78:k==='wave'?clamp(v/225,.95,1.32):k==='wall'?1:1.18;
 breakGround(x,y,power,k==='wall'?(x>640?-1:1):0,k==='wall'?z+88:0);
 shake=Math.max(shake,11*power);
 tone(104,.37,.31);noiseBurst(.43,490,.72);noiseBurst(.32,3620,.21)
 }else if(k==='guard'){
 particle('protect',x,y,165,0,0,0,.8,true)
 }else if(k==='recover')tone(630,.22,.05)
}
function stepDebris(dt){
 for(let i=debris.length-1;i>=0;i--){
 const p=debris[i];p.t+=dt;
 if(p.t>=p.life){debris.splice(i,1);continue}
 p.x+=dt*p.vx;
 if(p.k==='float'){p.z=165*Math.sin(pi*p.t/p.life);continue}
 if(p.k==='dust'){p.vx*=Math.exp(-dt*1.7);p.z+=dt*p.vz;continue}
 if(!['rock','grit','spark'].includes(p.k))continue;
 p.vz-=dt*(p.k==='spark'?590:1560);p.z+=p.vz*dt;
 if(p.z<=0){
 if(p.k==='rock'&&!p.bounced){p.vz*=-.36;p.vx*=.63;p.z=1;p.bounced=true}
 else{p.z=0;p.vx=p.vz=0;p.life=Math.min(p.life,p.t+.12)}
 }
 }
}
function drawDebris(front){
 for(let p of debris){
 if(front!==p.front)continue;
 const u=p.t/p.life,r=p.r;
 c.save();c.translate(p.x,p.y-p.z);
 c.globalAlpha=Math.min(1,(1-u)*3);
 switch(p.k){
 case 'rock':case 'float':{
 if(p.z>5)ring(0,p.z,r*.8,r*.22,null,0,'#342e413f');
 c.rotate(p.a+p.t*(p.vx<0?-9:9));c.scale(r,r);
 path([[-1,-.33],[-.28,-.96],[.84,-.6],[1,.22],[.22,.81],[-.68,.55]],'#826253','#402f34',.115);
 path([[-1,-.33],[-.28,-.96],[.84,-.6],[.21,.1]],'#ffe2ad');
 path([[.21,.1],[.84,-.6],[1,.22],[.22,.81]],'#b7957b');break
 }
 case 'dust':{
 const s=(.27+u*1.17)*r;
 c.globalAlpha=(front?.58:.81)*(1-u**1.5);
 ring(0,0,s*1.25,s*.50,null,0,'#a37a5f');
 ring(-s*.3,-s*.28,s*.91,s*.59,null,0,'#debd93');
 ring(s*.36,-s*.31,s*.68,s*.70,null,0,'#efd1a8');
 ring(-s*.18,-s*.71,s*.48,s*.44,null,0,'#fff0cb');
 break
 }
 case 'grit':ring(0,0,r,r*.83,null,0,'#8e5732');break;
 case 'spark':{
 c.rotate(Math.atan2(-p.vz,p.vx));const l=r*11*(1-u);
 path([[0,0],[-l*.29,-r],[-l,0],[-l*.28,r]],'#fff4a0','#ec7521',1);break
 }
 case 'arc':{
 c.scale(p.dir,1);c.rotate(p.n===4?-.86:p.n===5?.84:(p.n%2?.11:-.26));
 c.translate(36,0);const s=out(u);c.globalAlpha=1-u;
 c.beginPath();c.moveTo(-50,-r*.69);c.quadraticCurveTo(r*1.9*s,-r*.44,r*.81,r*.61);
 c.quadraticCurveTo(r*1.3*s,-r*.2,-50,-r*.69);c.fillStyle='#fffce0';c.fill();break
 }
 case 'burst':{
 c.scale(p.dir,1);c.rotate(p.a*.048);
 for(let j=0;j<11;j++){
 c.rotate(tau/11);const l=r*(.5+out(u)*.89)*(.43+.64*hash(j));
 path([[5,0],[l*.29,-8*(1-u)],[l,0],[l*.33,6*(1-u)]],j%2?'#ff852b':'#fffbd4')
 }
 break
 }
 case 'protect':txt('连击保护',0,-u*60,26,'#671f12');break
 }
 c.restore()
 }
}
function wakeShield(f){
 const p=f.rising?1:f.wake/1.5;
 c.save();c.translate(f.x,f.y-f.z);
 ring(0,-108,102,143,'#b5ffffad',2,'#67e6ff26');
 ring(0,0,90,19,'#25cfea',6,null,pi,Math.max(.001,p*tau));
 for(let i=0;i<7;i++){
 const a=i*tau/7+time*4;
 star(Math.sin(a)*81,-122+Math.cos(a)*102,4)
 }
 c.restore()
}
function openingCue(t){
 if(t<1)return;
 const second=t>=2.5,local=second?t-2.5:t-1;
 const u=out(progress(local,0,.19)),fade=1-progress(local,second?.81:1.32,.17);
 c.save();c.globalAlpha=fade;
 rect(0,0,1280,720,'#05142a32');c.translate(640,207);
 const s=.78*(second?1+(1-u)*.27:.86+u*.14);
 c.scale(s,s);c.rotate(-.045);
 const w=second?665:446;
 brushBand(-w*.6,-73,w*1.19,140,second?'#be4020':'#ac792b',-.018);
 brushBand(-w*.58,-85,w*1.16,146,'#07162ef5');
 c.globalAlpha=fade*u;
 const words=second?'开始证明':'准备';
 for(let i=0;i<words.length;i++){
 const x=(i-(words.length-1)/2)*(second?116:143);
 txt(words[i],x+3,1,104,'#7f3d1b','center',true,900);
 txt(words[i],x,-5,104,second?'#ffe19b':'#fff7da','center',true,900)
 }
 if(second)for(let i=0;i<28;i++){
 const a=tau*i/28,h=(.51+hash(i)*.38)*local;
 c.globalAlpha=fade*(1-local);c.save();c.rotate(a);c.translate(330+590*h,0);
 path([[0,0],[85,-4],[160,0],[90,3]],gold);c.restore()
 }
 c.restore()
}