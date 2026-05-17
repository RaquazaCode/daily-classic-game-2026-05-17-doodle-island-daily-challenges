import assert from 'node:assert/strict';

import { createGame, renderGameToText } from '../src/game-core.js';

const game = createGame();
const snapshot = game.getState();

assert.equal(snapshot.mode, 'title');
assert.equal(snapshot.stage.index, 1);

console.log(renderGameToText(snapshot));
console.log('self-check ok');
