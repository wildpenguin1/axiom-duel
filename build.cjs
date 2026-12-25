const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8');
const art={},score={};
if(fs.existsSync('assets/music/loops.json')){
 const loops=JSON.parse(read('assets/music/loops.json'));
 for(const id of ['home','fight1','fight2','fight3']){
  const {offset,seconds}=loops[id];
  if(!(offset>=0&&seconds>0))throw Error('Invalid loop '+id);
  score[id]={offset,seconds,data:fs.readFileSync('assets/music/'+id+'.mp3').toString('base64')};
 }
}
for(let name of ['arena','impact','cosmos','brush','wordmark'])art[name]='data:image/png;base64,'+fs.readFileSync('assets/'+name+'.png').toString('base64');
art.singularity='data:image/webp;base64,'+fs.readFileSync('assets/event-horizon.webp').toString('base64');
art.scholar='data:image/webp;base64,'+fs.readFileSync('assets/scholar.webp').toString('base64');
for(const key of ['seat','ascend','phantom'])art[key]='data:image/webp;base64,'+fs.readFileSync('assets/compiled/'+key+'.webp').toString('base64');
const bounds=read('assets/compiled/bounds.json');
for(let name in JSON.parse(bounds))art[name]='data:image/webp;base64,'+fs.readFileSync('assets/compiled/'+name+'.webp').toString('base64');
const favicon='data:image/png;base64,'+fs.readFileSync('android/res/drawable-nodpi/emblem.png').toString('base64');
const html=read('src/shell.html').replace('/*ASSETS*/',()=>JSON.stringify(art)).replace('/*LOGIC*/',()=>read('src/battle.js')).replace('/*PLAY*/',()=> 'const bounds='+bounds+';\n'+'const music=createScore('+JSON.stringify(score)+');\n'+['music','play','finish','feedback','motion','vfx','meteor','horizon','hawking','roster'].map(f=>read('src/'+f+'.js')).join('\n'));
fs.mkdirSync('play',{recursive:true});
fs.writeFileSync('play/index.html',html.replace('/*ICON*/',()=>favicon));
