const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8');
const art={};
for(let name of ['arena','impact','cosmos','brush','wordmark'])art[name]='data:image/png;base64,'+fs.readFileSync('assets/'+name+'.png').toString('base64');
const bounds=read('assets/compiled/bounds.json');
for(let name in JSON.parse(bounds))art[name]='data:image/webp;base64,'+fs.readFileSync('assets/compiled/'+name+'.webp').toString('base64');
const favicon='data:image/png;base64,'+fs.readFileSync('android/res/drawable-nodpi/emblem.png').toString('base64');
const html=read('src/shell.html').replace('/*ASSETS*/',()=>JSON.stringify(art)).replace('/*LOGIC*/',()=>read('src/battle.js')).replace('/*PLAY*/',()=> 'const bounds='+bounds+';\n'+['play','finish','feedback','motion','vfx','meteor'].map(f=>read('src/'+f+'.js')).join('\n'));
fs.mkdirSync('play',{recursive:true});
fs.writeFileSync('play/index.html',html.replace('/*ICON*/',()=>favicon));
