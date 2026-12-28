'use strict';
// Reassemble the game page embedded in the surviving Android package.
const fs = require('fs');
function expand(file) {
  return fs.readFileSync('src/' + file, 'utf8')
    .replace(/@@src:([\w.-]+)@@/g, (_, name) => expand(name))
    .replace(/@@art:([\w.-]+)@@/g, (_, name) => fs.readFileSync('assets/' + name).toString('base64'));
}
fs.mkdirSync('play', { recursive: true });
fs.writeFileSync('play/index.html', expand('shell.html'));
