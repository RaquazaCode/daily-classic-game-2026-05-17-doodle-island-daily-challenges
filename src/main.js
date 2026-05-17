import { WORLD, createGame, renderGameToText } from './game-core.js';

const app = document.querySelector('#app');
const game = createGame();

app.innerHTML = `
  <main class="shell">
    <section class="hero-copy">
      <p class="eyebrow">Daily Classic Game</p>
      <h1>Doodle Island Daily Challenges</h1>
      <p class="lede">Scaffold in progress for a deterministic island sports festival.</p>
    </section>
    <section class="playframe">
      <canvas id="game-canvas" width="${WORLD.width}" height="${WORLD.height}" aria-label="Doodle Island Daily Challenges"></canvas>
    </section>
  </main>
`;

const canvas = document.querySelector('#game-canvas');
const context = canvas.getContext('2d');

function render() {
  const snapshot = game.getState();
  context.fillStyle = '#102030';
  context.fillRect(0, 0, WORLD.width, WORLD.height);
  context.fillStyle = '#f7f0dc';
  context.font = '700 42px "Trebuchet MS", sans-serif';
  context.fillText('Doodle Island Daily Challenges', 84, 120);
  context.font = '400 24px "Trebuchet MS", sans-serif';
  context.fillText('Implementation in progress.', 84, 170);
  return snapshot;
}

window.render_game_to_text = () => renderGameToText(game.getState());
window.advanceTime = () => render();
window.getAutomationState = () => game.getState();

render();
