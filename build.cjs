'use strict';
const fs = require('fs');
const read = name => fs.readFileSync('src/' + name, 'utf8');
const uri = name => 'data:image/' + (name.endsWith('.png') ? 'png' : 'webp') + ';base64,' + fs.readFileSync('src/' + name).toString('base64');
const art = read('art.js').split(',art=Object.fromEntries')[0];
const names = 'aerial arcana arena boxing brush coatRun cosmos crash hooks impact laws orbits power run tumble wordmark'.split(' ');
const pics = Object.fromEntries(names.map(k => [k, uri('art/' + k + '.webp')]));
const script = art + ',art=' + JSON.stringify(pics) + ';\n' + read('game.js');
const html = read('index.html').replace(/<link rel="preload".*?>/, '')
  .replaceAll('icon.png', () => uri('icon.png'))
  .replace('art/wordmark.webp', () => pics.wordmark)
  .replace('art/impact.webp', () => pics.impact)
  .replace('<script src="art.js"></script><script src="game.js"></script>', () => '<script>' + script + '</script>');
fs.mkdirSync('play', { recursive: true });
fs.writeFileSync('play/index.html', html);
