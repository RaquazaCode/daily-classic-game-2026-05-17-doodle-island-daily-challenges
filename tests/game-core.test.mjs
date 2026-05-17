import assert from 'node:assert/strict';
import test from 'node:test';

import { createGame } from '../src/game-core.js';

test('title state is exposed before the run starts', () => {
  const game = createGame();
  const snapshot = game.getState();

  assert.equal(snapshot.mode, 'title');
  assert.equal(snapshot.stage.index, 1);
  assert.equal(snapshot.score, 0);
});
