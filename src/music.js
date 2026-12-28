// Shuffle a full set before repeating, including across the set boundary.
function createRotation(tracks,random=Math.random){
 let previous,bag=[];
 return ()=>{
  if(!bag.length){
   bag=tracks.slice();
   for(let i=bag.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [bag[i],bag[j]]=[bag[j],bag[i]]
   }
   if(bag.length>1&&bag[bag.length-1]===previous){
    const j=Math.floor(random()*(bag.length-1));
    [bag[j],bag[bag.length-1]]=[bag[bag.length-1],bag[j]]
   }
  }
  return previous=bag.pop()
 }
}
function createScore(files){
 const next=createRotation(Object.keys(files).filter(id=>id!=='home'));
 const failed=new Set();
 let quiet=false,enabled=true,track='home',current,loading,level=-1,bus,duck,hidden=false;
 try{enabled=localStorage.getItem('axiom-music')!=='off'}catch{}
 function fade(node,target,seconds){
  const gain=node.gain,t=audio.currentTime;
  gain.cancelScheduledValues(t);
  gain.setValueAtTime(gain.value,t);
  gain.linearRampToValueAtTime(target,t+seconds)
 }
 function play(id){
  loading=id;
  const bytes=Uint8Array.from(atob(files[id].data),ch=>ch.charCodeAt(0));
  audio.decodeAudioData(bytes.buffer,buffer=>{
   if(loading!==id)return;
   loading=null;
   if(track!==id||!enabled||current?.id===id)return;
   const source=audio.createBufferSource(),volume=audio.createGain();
   volume.gain.value=0;
   source.buffer=buffer;
   // Both ends have cyclic padding to keep codec priming outside the loop.
   source.loop=true;
   source.loopStart=files[id].offset;
   source.loopEnd=source.loopStart+files[id].seconds;
   source.connect(volume);volume.connect(bus);
   source.onended=()=>{source.disconnect();volume.disconnect()};
   source.start(0,source.loopStart);
   if(current){
    fade(current.volume,0,.36);
    current.source.stop(audio.currentTime+.4)
   }
   current={id,source,volume};
   fade(volume,1,.4);
   sync()
  },()=>{failed.add(id);if(loading===id)loading=null;console.warn('无法解码配乐',id)})
 }
 function sync(){
  if(!audio||!files[track])return;
  if(loading&&loading!==track)loading=null;
  if(!bus){
   bus=audio.createGain();duck=audio.createGain();
   bus.gain.value=0;
   bus.connect(duck);duck.connect(audio.destination)
  }
  if(enabled&&!failed.has(track)&&current?.id!==track&&loading!==track)play(track);
  const target=quiet||hidden||document.hidden||!enabled?0:
    ['menu','select','roster','art'].includes(scene)?.48:scene==='pause'?.12:scene==='finishing'?(game.end.art===2 ? .34 : .085):
    scene==='end'?.17:intro>1?.23:.34;
  if(level!==target){
   level=target;fade(bus,target,target===0?.06:.29)
  }
 }
 return {
  get enabled(){return enabled},
  get available(){return !!files.home},
  get playing(){return current?.id},
  toggle(){
   enabled=!enabled;
   try{localStorage.setItem('axiom-music',enabled?'on':'off')}catch{}
   sync()
  },
  round(){track=next()||'home';sync()},
  update(){if(['menu','select','roster','art'].includes(scene))track='home';sync()},
  silence(value){quiet=value;sync()},
  background(value){hidden=value;sync()},
  accent(){
   if(!duck||!enabled||!sound)return;
   const t=audio.currentTime;
   fade(duck,.63,.025);
   duck.gain.linearRampToValueAtTime(1,t+.44)
  }
 }
}
