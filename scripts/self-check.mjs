import assert from 'node:assert/strict';

import { advanceWithPilot, createPilot } from '../src/autopilot.js';
import { createGame, renderGameToText } from '../src/game-core.js';

const game = createGame({ seed: 20260517 });
const pilot = createPilot();

let snapshot = game.getState();
let pauseProved = false;

for (let step = 0; step < 1200; step += 1) {
  ({ snapshot } = advanceWithPilot(game, pilot, 120));

  if (!pauseProved && snapshot.mode === 'running' && snapshot.stage.id === 'archery-grove' && snapshot.stage.hits >= 2) {
    game.togglePause();
    const before = game.getState();
    game.advance(1200);
    const after = game.getState();
    assert.equal(before.elapsedMs, after.elapsedMs);
    assert.equal(before.score, after.score);
    assert.equal(before.stage.hits, after.stage.hits);
    game.togglePause();
    pauseProved = true;
  }

  if (snapshot.mode === 'finished' || snapshot.mode === 'failed') {
    break;
  }
}

assert.equal(snapshot.mode, 'finished');
assert.equal(snapshot.stageResults.length, 3);
assert.equal(snapshot.cards.filter((card) => card.completed).length, 3);
assert(snapshot.score >= 6800, `expected score >= 6800, got ${snapshot.score}`);
assert(snapshot.timeLeftMs >= 30000, `expected at least 30000ms left, got ${snapshot.timeLeftMs}`);
assert.equal(snapshot.bestCombo, 12);
assert(pauseProved, 'pause proof did not run');

console.log(renderGameToText(snapshot));
console.log('self-check ok');
