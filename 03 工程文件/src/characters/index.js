'use strict';
// Order in this list determines the order on the draft and gallery screens.
const characters = [
  require('./newton/index.js'),
  require('./hawking/index.js'),
  require('./einstein/index.js'),
  require('./gauss/index.js'),
  require('./mendel/index.js'),
  require('./darwin/index.js'),
  require('./tesla/index.js'),
  require('./neumann/index.js'),
  require('./turing/index.js'),
  require('./shen/index.js'),
];
// Keep the same finish(art, time, player) hook for every role, including replay.
function finishInInk(art, t) {
  inkFinish(this.inkFinish, t);
}
const byId = new Map();
for (const role of characters) {
  if (!role.id || byId.has(role.id)) throw Error('Missing or duplicate character ID: ' + role.id);
  if (role.origin === 'CN') {
    const loadView = role.view;
    role.view = () => ({ ...loadView(), finish: finishInInk });
  }
  byId.set(role.id, role);
}
function characterFor(id = characters[0].id) {
  const role = byId.get(id);
  if (!role) throw Error('Unknown character: ' + id);
  return role;
}
module.exports = { characters, characterFor };
