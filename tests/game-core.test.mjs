import assert from 'node:assert/strict';
import test from 'node:test';

import { advanceWithPilot, createPilot } from '../src/autopilot.js';
import { createGame } from '../src/game-core.js';

test('title state is exposed before the run starts', () => {
  const game = createGame({ seed: 20260517 });
  const snapshot = game.getState();

  assert.equal(snapshot.mode, 'title');
  assert.equal(snapshot.stage.index, 1);
  assert.equal(snapshot.score, 0);
  assert.equal(snapshot.cards.filter((card) => card.completed).length, 0);
});

test('pilot clears the full festival and pause freezes state', () => {
  const game = createGame({ seed: 20260517 });
  const pilot = createPilot();

  let snapshot = game.getState();
  let pauseProved = false;

  for (let step = 0; step < 1200; step += 1) {
    ({ snapshot } = advanceWithPilot(game, pilot, 120));

    if (!pauseProved && snapshot.mode === 'running' && snapshot.stage.id === 'archery-grove' && snapshot.stage.hits >= 2) {
      game.togglePause();
      const before = game.getState();
      game.advance(1500);
      const after = game.getState();
      assert.equal(before.elapsedMs, after.elapsedMs);
      assert.equal(before.score, after.score);
      assert.equal(before.stage.hits, after.stage.hits);
      assert.equal(before.stage.target?.x, after.stage.target?.x);
      game.togglePause();
      pauseProved = true;
    }

    if (snapshot.mode === 'finished' || snapshot.mode === 'failed') {
      break;
    }
  }

  assert.equal(snapshot.mode, 'finished');
  assert.equal(snapshot.stage.index, 3);
  assert.equal(snapshot.stageResults.length, 3);
  assert(snapshot.score >= 6800, `expected score >= 6800, got ${snapshot.score}`);
  assert(snapshot.timeLeftMs >= 30000, `expected at least 30000ms left, got ${snapshot.timeLeftMs}`);
  assert.equal(snapshot.cards.filter((card) => card.completed).length, 3);
  assert.equal(snapshot.stageResults[0].detail, '6 ribbons, 3 perfect jumps, 0 hits');
  assert.equal(snapshot.stageResults[2].detail, '8 gates, 3 glowing dashes, 0 misses');
  assert.equal(snapshot.bestCombo, 12);
  assert(pauseProved, 'expected pause proof to run');
});
