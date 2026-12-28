const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const sources=[],pending=[],gains=[];
function gain(){
 const param={value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v}};
 gains.push(param);return {gain:param,connect(){},disconnect(){}}
}
const ctx=vm.createContext({atob,console,scene:'menu',sound:true,intro:0,document:{hidden:false},audio:{
 currentTime:0,createGain:gain,decodeAudioData(_,ok){pending.push(ok)},
 createBufferSource(){
  const node={connect(){},disconnect(){},start(t,offset){this.offset=offset},stop(){this.stopped=true}};
  sources.push(node);return node
 }
}});
vm.runInContext(fs.readFileSync(require.resolve('../src/music.js'),'utf8'),ctx);
const tracks=['fight1','fight2','fight3'];
for(const rng of [()=>0,()=>.999,Math.random]){
 const next=ctx.createRotation(tracks,rng);
 let prev;
 for(let n=0;n<100;n++){
  const group=[next(),next(),next()];
  assert.notEqual(prev,group[0]);
  assert.deepEqual([...group].sort(),tracks);
  prev=group[2]
 }
}
const score=ctx.createScore(Object.fromEntries(['home',...tracks].map(id=>[id,{offset:.5,seconds:48,data:'AA=='}])));
score.update();score.update();assert.equal(pending.length,1);
ctx.scene='fight';score.round();
pending.shift()({});assert.equal(sources.length,0);
pending.shift()({});assert(tracks.includes(score.playing));
const first=score.playing;
assert.equal(sources[0].offset,.5);assert.equal(sources[0].loop,true);
assert.equal(sources[0].loopStart,.5);assert.equal(sources[0].loopEnd,48.5);
const level=gains[0].value;
ctx.scene='finishing';ctx.game={end:{art:2}};score.update();
assert.equal(gains[0].value,level);assert.equal(score.playing,first);assert(!sources[0].stopped);
ctx.scene='pause';score.update();assert(gains[0].value<level);
score.toggle();assert.equal(gains[0].value,0);score.toggle();
score.background(true);assert.equal(gains[0].value,0);
score.background(false);ctx.scene='fight';score.update();
assert.equal(gains[0].value,level);
assert.equal(pending.length,0);assert.equal(score.playing,first);
score.round();pending.shift()({});assert.notEqual(score.playing,first);assert(sources[0].stopped);
ctx.scene='menu';score.update();pending.shift()({});assert.equal(score.playing,'home');
assert.equal(sources.filter(s=>!s.stopped).length,1);
console.log('300 shuffled sets, stale decode, loop region, pause, mute, background, rematch and menu passed');
