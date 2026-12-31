const fs = require('fs'),
  read = (p) => fs.readFileSync(p, 'utf8');
const art = {},
  score = {};
if (fs.existsSync('assets/music/loops.json')) {
  const loops = JSON.parse(read('assets/music/loops.json'));
  for (const id of ['home', 'fight1', 'fight2', 'fight3']) {
    const { offset, seconds } = loops[id];
    if (!(offset >= 0 && seconds > 0)) throw Error('Invalid loop ' + id);
    score[id] = { offset, seconds, data: fs.readFileSync('assets/music/' + id + '.mp3').toString('base64') };
  }
}
const { characters } = require('./src/characters/index.js');
function image(key, file) {
  if (art[key]) throw Error('Duplicate image: ' + key);
  const ext = file.split('.').pop();
  art[key] = 'data:image/' + ext + ';base64,' + fs.readFileSync('assets/' + file).toString('base64');
}
for (const key of ['arena', 'wordmark']) image(key, key + '.png');
for (const role of characters) for (const [key, file] of Object.entries(role.images)) image(key, file);
for (let i = 0; i < 6; i++) image('stageParts' + i, 'portraits/parts-' + i + '.webp');
const bounds = read('assets/compiled/bounds.json');
for (const key of Object.keys(JSON.parse(bounds))) image(key, 'compiled/' + key + '.webp');

// Bundle local, literal CommonJS imports for the single-file offline WebView.
// The same modules run directly under Node for tests. No eval or runtime network.
function bundle(entry) {
  const path = require('node:path').posix,
    modules = new Map();
  function collect(id) {
    if (modules.has(id)) return;
    if (!id.startsWith('src/') || !id.endsWith('.js')) throw Error('Invalid game module: ' + id);
    modules.set(id, '');
    const body = read(id).replace(/\brequire\((['"])(\.{1,2}\/[^'"]+)\1\)/g, (_, quote, spec) => {
      const dep = path.join(path.dirname(id), spec);
      collect(dep);
      return 'load(' + JSON.stringify(dep) + ')';
    });
    if (/\brequire\s*\(/.test(body)) throw Error('Use a literal relative .js import in ' + id);
    modules.set(id, JSON.stringify(id) + ':function(module,load){\n' + body + '\n}');
  }
  collect(entry);
  return `const {Battle,canUltimate,Relay,shuffleTeam,characters,difficulties,field,maxHp,dodgeCD,change,form,Armor,armorOf,label,abs,clamp}=(()=>{
 const modules={${[...modules.values()].join(',\n')}},cache=new Map();
 function load(id){
  if(!cache.has(id)){
   const module={exports:{}};
   cache.set(id,module);
   modules[id](module,load)
  }
  return cache.get(id).exports
 }
 return load(${JSON.stringify(entry)})
})();`;
}
const favicon =
  'data:image/png;base64,' + fs.readFileSync('android/res/drawable-nodpi/emblem.png').toString('base64');
const html = read('src/shell.html')
  .replace('/*ASSETS*/', () => JSON.stringify(art))
  .replace('/*LOGIC*/', () => bundle('src/battle.js'))
  .replace(
    '/*PLAY*/',
    () =>
      'const bounds=' +
      bounds +
      ';\n' +
      'const music=createScore(' +
      JSON.stringify(score) +
      ');\n' +
      'const portraitData='+ JSON.stringify(require('./src/portrait-bind.cjs').bake())+';\n'+
      ['music', 'touch', 'play', 'joints', 'live', 'finish', 'feedback', 'vfx', 'roster', 'lobby', 'relay', 'lan']
        .map((f) => read('src/' + f + '.js'))
        .join('\n'),
  );
fs.mkdirSync('play', { recursive: true });
fs.writeFileSync(
  'play/index.html',
  html.replace('/*ICON*/', () => favicon),
);
