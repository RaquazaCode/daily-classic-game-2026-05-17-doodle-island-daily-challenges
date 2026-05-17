import { ARCHER_X, FESTIVAL_TIME_LIMIT_MS, FIXED_STEP_MS, WORLD, createGame, renderGameToText } from './game-core.js';

const THEMES = {
  'sprint-shrine': {
    skyTop: '#ffe0b4',
    skyBottom: '#ffbf71',
    accent: '#f07a3f',
    accentSoft: '#ffd7b3',
    ground: '#0d7a67',
    shadow: '#063c34',
    panel: '#122336',
  },
  'archery-grove': {
    skyTop: '#e3f4ff',
    skyBottom: '#92bff7',
    accent: '#548df6',
    accentSoft: '#d8e5ff',
    ground: '#24463a',
    shadow: '#0f2019',
    panel: '#15243a',
  },
  'swim-rapids': {
    skyTop: '#d8fff2',
    skyBottom: '#73e2d9',
    accent: '#00b8b2',
    accentSoft: '#d5fffb',
    ground: '#15627a',
    shadow: '#0a3240',
    panel: '#11304a',
  },
};

const app = document.querySelector('#app');
const game = createGame({ seed: 20260517 });
const manualClock = new URLSearchParams(window.location.search).get('manual_clock') === '1';

app.innerHTML = `
  <main class="shell">
    <section class="hero-copy">
      <p class="eyebrow">Daily Classic Game</p>
      <h1>Doodle Island Daily Challenges</h1>
      <p class="lede">
        A three-event island sports festival with daily challenge cards, deterministic scoring, and a single shared countdown.
      </p>
    </section>
    <section class="playframe">
      <div class="canvas-wrap">
        <canvas id="game-canvas" width="${WORLD.width}" height="${WORLD.height}" aria-label="Doodle Island Daily Challenges"></canvas>
      </div>
      <div class="controls">
        <button type="button" data-action="start">Start Festival</button>
        <button type="button" data-action="pause">Pause</button>
        <button type="button" data-action="reset">Reset</button>
      </div>
      <section class="legend">
        <div>
          <strong>Move</strong>
          <span>Use <kbd>Up</kbd> and <kbd>Down</kbd> to align with lanes, targets, and river gates.</span>
        </div>
        <div>
          <strong>Action</strong>
          <span>Tap <kbd>Space</kbd> to jump hurdles, fire arrows, or trigger a rapids dash.</span>
        </div>
        <div>
          <strong>Festival Keys</strong>
          <span><kbd>Enter</kbd> starts, <kbd>P</kbd> pauses, <kbd>R</kbd> resets, and <kbd>F</kbd> toggles fullscreen.</span>
        </div>
      </section>
    </section>
  </main>
`;

const canvas = document.querySelector('#game-canvas');
const context = canvas.getContext('2d');
const startButton = document.querySelector('[data-action="start"]');
const pauseButton = document.querySelector('[data-action="pause"]');
const resetButton = document.querySelector('[data-action="reset"]');

let liveFrame = 0;
let lastFrameAt = performance.now();
let lastSnapshot = game.getState();

const heldKeys = {
  up: false,
  down: false,
  left: false,
  right: false,
  space: false,
};

function themeFor(stageId) {
  return THEMES[stageId] ?? THEMES['sprint-shrine'];
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function syncInput() {
  game.setInputState(heldKeys);
}

function setHeld(name, value) {
  if (!(name in heldKeys)) {
    return;
  }
  heldKeys[name] = value;
  syncInput();
}

function syncButtons(snapshot) {
  startButton.textContent =
    snapshot.mode === 'running'
      ? 'Festival Live'
      : snapshot.mode === 'finished'
        ? 'Run Again'
        : snapshot.mode === 'failed'
          ? 'Retry Festival'
          : 'Start Festival';
  pauseButton.textContent = snapshot.mode === 'paused' ? 'Resume' : 'Pause';
  pauseButton.disabled = !['running', 'paused'].includes(snapshot.mode);
}

function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function drawPanel(x, y, width, height, fill, stroke = 'rgba(255,255,255,0.08)') {
  context.beginPath();
  context.roundRect(x, y, width, height, 24);
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = stroke;
  context.lineWidth = 1.5;
  context.stroke();
}

function drawBackground(snapshot) {
  const theme = themeFor(snapshot.stage.id);
  const gradient = context.createLinearGradient(0, 0, 0, WORLD.height);
  gradient.addColorStop(0, theme.skyTop);
  gradient.addColorStop(0.5, theme.skyBottom);
  gradient.addColorStop(1, theme.ground);
  context.fillStyle = gradient;
  context.fillRect(0, 0, WORLD.width, WORLD.height);

  context.fillStyle = 'rgba(255,255,255,0.18)';
  for (let index = 0; index < 7; index += 1) {
    context.beginPath();
    const x = 96 + index * 190;
    const y = 98 + Math.sin((snapshot.elapsedMs / 1400) + index) * 10;
    context.ellipse(x, y, 62, 24, 0, 0, Math.PI * 2);
    context.fill();
  }

  context.save();
  context.globalAlpha = 0.14;
  context.fillStyle = theme.accent;
  context.beginPath();
  context.arc(WORLD.width * 0.86, 122, 122, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawHUD(snapshot) {
  const theme = themeFor(snapshot.stage.id);
  drawPanel(26, 22, 1228, 94, 'rgba(8, 13, 20, 0.42)', 'rgba(255,255,255,0.15)');

  context.fillStyle = '#08121d';
  context.font = '700 14px "Avenir Next", "Trebuchet MS", sans-serif';
  context.textTransform = 'uppercase';

  context.fillStyle = 'rgba(8,18,29,0.7)';
  context.font = '700 14px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Stage', 52, 52);
  context.fillText('Festival Clock', 462, 52);
  context.fillText('Score', 838, 52);

  context.fillStyle = '#fefaf1';
  context.font = '700 30px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(`${snapshot.stage.index}. ${snapshot.stage.name}`, 52, 88);
  context.fillText(formatTime(snapshot.timeLeftMs), 462, 88);
  context.fillText(String(snapshot.score), 838, 88);

  context.fillStyle = theme.accent;
  context.font = '700 18px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(`Combo ${snapshot.combo}`, 1096, 56);
  context.fillText(`Best ${snapshot.bestCombo}`, 1096, 84);
}

function drawCardStrip(snapshot) {
  const baseX = 36;
  const y = 128;
  const width = 392;
  const gap = 22;

  snapshot.cards.forEach((card, index) => {
    const x = baseX + index * (width + gap);
    drawPanel(
      x,
      y,
      width,
      78,
      card.completed ? 'rgba(7, 106, 86, 0.88)' : 'rgba(12, 22, 33, 0.42)',
      card.completed ? 'rgba(192, 255, 228, 0.42)' : 'rgba(255,255,255,0.12)'
    );
    context.fillStyle = card.completed ? '#edfff7' : '#fdf3d9';
    context.font = '700 18px "Avenir Next", "Trebuchet MS", sans-serif';
    context.fillText(card.title, x + 18, y + 32);
    context.fillStyle = card.completed ? 'rgba(237,255,247,0.88)' : 'rgba(253,243,217,0.78)';
    context.font = '500 14px "Avenir Next", "Trebuchet MS", sans-serif';
    context.fillText(card.description, x + 18, y + 56);
  });
}

function drawStageIntro(snapshot) {
  if (snapshot.mode !== 'running' || snapshot.stage.introMs <= 0) {
    return;
  }

  const alpha = clamp(snapshot.stage.introMs / 900, 0, 1);
  context.save();
  context.globalAlpha = alpha * 0.96;
  drawPanel(356, 250, 568, 144, 'rgba(7, 14, 22, 0.84)', 'rgba(255,255,255,0.14)');
  context.fillStyle = '#ffe3af';
  context.font = '700 18px "Avenir Next", "Trebuchet MS", sans-serif';
  context.textAlign = 'center';
  context.fillText(`Stage ${snapshot.stage.index}`, WORLD.width * 0.5, 294);
  context.fillStyle = '#fffaf0';
  context.font = '700 42px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(snapshot.stage.name, WORLD.width * 0.5, 344);
  context.fillStyle = 'rgba(255,250,240,0.78)';
  context.font = '500 18px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(snapshot.stage.objective, WORLD.width * 0.5, 374);
  context.restore();
  context.textAlign = 'start';
}

function drawSprint(snapshot) {
  const theme = themeFor(snapshot.stage.id);
  const trackTop = 248;

  context.fillStyle = 'rgba(16, 36, 42, 0.78)';
  context.fillRect(0, trackTop - 30, WORLD.width, 320);

  for (let index = 0; index < 3; index += 1) {
    const y = snapshot.stage.visibleItems.length ? snapshot.stage.visibleItems[0].y + (index - snapshot.player.lane) * 114 : 256 + index * 114;
    context.strokeStyle = 'rgba(255,245,224,0.22)';
    context.lineWidth = 3;
    context.setLineDash([18, 20]);
    context.beginPath();
    context.moveTo(0, y + 28);
    context.lineTo(WORLD.width, y + 28);
    context.stroke();
  }
  context.setLineDash([]);

  for (let step = 0; step < 7; step += 1) {
    const x = 96 + ((step * 220) - (snapshot.stage.progress % 220));
    context.fillStyle = step % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)';
    context.fillRect(x, 606, 96, 12);
  }

  snapshot.stage.visibleItems.forEach((item) => {
    if (item.kind === 'ribbon') {
      context.save();
      context.translate(item.x, item.y - 14);
      context.fillStyle = '#fff5dd';
      context.beginPath();
      context.arc(0, 0, 18, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = theme.accent;
      context.beginPath();
      context.moveTo(-12, 12);
      context.lineTo(-2, 44);
      context.lineTo(0, 18);
      context.lineTo(2, 44);
      context.lineTo(12, 12);
      context.closePath();
      context.fill();
      context.restore();
      return;
    }

    context.fillStyle = '#fff4dc';
    context.fillRect(item.x - 30, item.y + 12, 10, 54);
    context.fillRect(item.x + 20, item.y + 12, 10, 54);
    context.fillStyle = theme.accent;
    context.fillRect(item.x - 34, item.y + 6, 68, 12);
  });

  context.save();
  context.translate(snapshot.player.x, snapshot.player.y);
  const bob = Math.sin(snapshot.elapsedMs / 130) * 4;
  context.fillStyle = '#f7efe0';
  context.beginPath();
  context.ellipse(0, bob, 42, 34, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#ec8a48';
  context.beginPath();
  context.moveTo(-22, -10 + bob);
  context.lineTo(-4, -38 + bob);
  context.lineTo(10, -8 + bob);
  context.closePath();
  context.fill();
  context.beginPath();
  context.moveTo(10, -8 + bob);
  context.lineTo(26, -36 + bob);
  context.lineTo(28, -2 + bob);
  context.closePath();
  context.fill();
  context.fillStyle = '#12233a';
  context.fillRect(28, -4 + bob, 20, 10);
  context.fillStyle = '#fff4dc';
  context.fillRect(44, -4 + bob, 8, 10);
  context.restore();

  drawPanel(880, 540, 344, 122, 'rgba(8, 14, 22, 0.42)');
  context.fillStyle = '#fff7e5';
  context.font = '700 20px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Sprint Shrine', 906, 574);
  context.font = '500 16px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(`Progress ${snapshot.stage.progress}/${snapshot.stage.progressMax}`, 906, 604);
  context.fillText(`Ribbons ${snapshot.stage.ribbons}  Perfect jumps ${snapshot.stage.perfectJumps}`, 906, 630);
  context.fillText(`Hits ${snapshot.stage.hits}`, 906, 654);
}

function drawArchery(snapshot) {
  const theme = themeFor(snapshot.stage.id);

  context.fillStyle = 'rgba(25, 53, 44, 0.42)';
  for (let index = 0; index < 6; index += 1) {
    const x = 120 + index * 190;
    const height = 180 + ((index % 3) * 42);
    context.fillRect(x, 520 - height, 42, height);
  }

  context.strokeStyle = 'rgba(255,255,255,0.18)';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(ARCHER_X, 176);
  context.lineTo(ARCHER_X, 550);
  context.stroke();

  context.save();
  context.translate(ARCHER_X, snapshot.player.y);
  context.fillStyle = '#1d3d67';
  context.beginPath();
  context.arc(0, 0, 26, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#fff4dc';
  context.beginPath();
  context.arc(-8, -8, 14, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#fff4dc';
  context.lineWidth = 6;
  context.beginPath();
  context.arc(16, 0, 44, Math.PI * 0.3, Math.PI * 1.7, true);
  context.stroke();
  context.restore();

  context.strokeStyle = `${theme.accent}88`;
  context.lineWidth = 2;
  context.setLineDash([8, 12]);
  context.beginPath();
  context.moveTo(ARCHER_X + 40, snapshot.player.y);
  context.lineTo(WORLD.width - 80, snapshot.player.y);
  context.stroke();
  context.setLineDash([]);

  if (snapshot.stage.target) {
    const target = snapshot.stage.target;
    context.save();
    context.translate(target.x, target.y);
    context.fillStyle = 'rgba(255,255,255,0.18)';
    context.beginPath();
    context.arc(0, 0, target.radius + 18, 0, Math.PI * 2);
    context.fill();
    const colors = ['#fef8ec', '#ffdd86', theme.accent, '#193a62'];
    [target.radius, target.radius * 0.72, target.radius * 0.46, target.radius * 0.2].forEach((radius, index) => {
      context.fillStyle = colors[index];
      context.beginPath();
      context.arc(0, 0, radius, 0, Math.PI * 2);
      context.fill();
    });
    context.restore();
  }

  if (snapshot.stage.arrow) {
    context.strokeStyle = '#fef8ec';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(snapshot.stage.arrow.x - 22, snapshot.stage.arrow.y);
    context.lineTo(snapshot.stage.arrow.x + 22, snapshot.stage.arrow.y);
    context.stroke();
    context.fillStyle = '#fef8ec';
    context.beginPath();
    context.moveTo(snapshot.stage.arrow.x + 22, snapshot.stage.arrow.y);
    context.lineTo(snapshot.stage.arrow.x + 10, snapshot.stage.arrow.y - 8);
    context.lineTo(snapshot.stage.arrow.x + 10, snapshot.stage.arrow.y + 8);
    context.closePath();
    context.fill();
  }

  drawPanel(882, 540, 342, 122, 'rgba(8, 14, 22, 0.42)');
  context.fillStyle = '#fff7e5';
  context.font = '700 20px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Archery Grove', 908, 574);
  context.font = '500 16px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(`Hits ${snapshot.stage.hits}/${snapshot.stage.targetsTotal}  Bullseyes ${snapshot.stage.bullseyes}`, 908, 604);
  context.fillText(`Shots ${snapshot.stage.shots}`, 908, 630);
  context.fillText('Settle the reticle, then tap Space.', 908, 654);
}

function drawSwim(snapshot) {
  const theme = themeFor(snapshot.stage.id);

  context.fillStyle = 'rgba(5, 30, 44, 0.46)';
  context.fillRect(0, 210, WORLD.width, 340);

  for (let index = 0; index < 4; index += 1) {
    const x = 80 + ((index * 180) - (snapshot.stage.progress % 180));
    context.strokeStyle = `rgba(255,255,255,${0.12 + index * 0.03})`;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x, 220);
    context.bezierCurveTo(x + 42, 292, x - 22, 468, x + 24, 540);
    context.stroke();
  }

  snapshot.stage.gates.forEach((gate) => {
    context.strokeStyle = gate.glow ? '#fff4bd' : '#d7fefb';
    context.lineWidth = gate.glow ? 10 : 8;
    context.beginPath();
    context.arc(gate.x, gate.y, gate.glow ? 44 : 38, 0, Math.PI * 2);
    context.stroke();
  });

  snapshot.stage.rocks.forEach((rock) => {
    context.fillStyle = '#113f56';
    context.beginPath();
    context.arc(rock.x, rock.y, 28, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.2)';
    context.beginPath();
    context.arc(rock.x - 10, rock.y - 6, 9, 0, Math.PI * 2);
    context.fill();
  });

  context.save();
  context.translate(snapshot.player.x, snapshot.player.y);
  context.fillStyle = '#fff4dc';
  context.beginPath();
  context.moveTo(-30, 0);
  context.lineTo(0, -28);
  context.lineTo(44, 0);
  context.lineTo(0, 28);
  context.closePath();
  context.fill();
  context.fillStyle = theme.accent;
  context.fillRect(-6, -12, 22, 24);
  if (snapshot.player.dashActive) {
    context.strokeStyle = '#fff7cf';
    context.lineWidth = 6;
    context.beginPath();
    context.arc(-10, 0, 54, Math.PI * 0.7, Math.PI * 1.3);
    context.stroke();
  }
  context.restore();

  drawPanel(866, 540, 358, 122, 'rgba(8, 14, 22, 0.42)');
  context.fillStyle = '#fff7e5';
  context.font = '700 20px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Swim Rapids', 892, 574);
  context.font = '500 16px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(`Progress ${snapshot.stage.progress}/${snapshot.stage.progressMax}`, 892, 604);
  context.fillText(`Gates ${snapshot.stage.gatesPassed}  Glowing dashes ${snapshot.stage.dashPerfects}`, 892, 630);
  context.fillText(`Misses ${snapshot.stage.misses}`, 892, 654);
}

function drawTitle(snapshot) {
  const theme = themeFor(snapshot.stage.id);
  drawPanel(86, 220, 1108, 392, 'rgba(9, 15, 23, 0.42)');

  context.fillStyle = theme.panel;
  context.font = '700 16px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('TODAY ON CHAMPION ISLAND', 118, 274);

  context.fillStyle = '#fffaf0';
  context.font = '700 54px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Three island sports. One shared clock.', 118, 338);

  context.fillStyle = 'rgba(255,250,240,0.82)';
  context.font = '500 20px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Start the festival to clear Sprint Shrine, Archery Grove, and Swim Rapids before the timer runs dry.', 118, 380);
  context.fillText(`Shared timer: ${formatTime(FESTIVAL_TIME_LIMIT_MS)}`, 118, 414);

  snapshot.cards.forEach((card, index) => {
    const x = 118 + index * 324;
    drawPanel(x, 454, 290, 118, 'rgba(255,255,255,0.08)');
    context.fillStyle = '#ffe3af';
    context.font = '700 20px "Avenir Next", "Trebuchet MS", sans-serif';
    context.fillText(card.title, x + 18, 490);
    context.fillStyle = 'rgba(255,250,240,0.82)';
    context.font = '500 16px "Avenir Next", "Trebuchet MS", sans-serif';
    context.fillText(card.description, x + 18, 518);
  });

  context.fillStyle = theme.accent;
  context.font = '700 24px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Press Enter or use the Start Festival button to begin.', 118, 560);
}

function drawFinish(snapshot) {
  drawPanel(142, 188, 996, 428, 'rgba(8, 13, 20, 0.72)');
  context.fillStyle = '#ffe2aa';
  context.font = '700 18px "Avenir Next", "Trebuchet MS", sans-serif';
  context.textAlign = 'center';
  context.fillText('FESTIVAL COMPLETE', WORLD.width * 0.5, 238);
  context.fillStyle = '#fffaf0';
  context.font = '700 52px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(`Final score ${snapshot.score}`, WORLD.width * 0.5, 298);
  context.font = '500 20px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText(`Final bonus ${snapshot.finalBonus} • Time left ${formatTime(snapshot.timeLeftMs)} • Best combo ${snapshot.bestCombo}`, WORLD.width * 0.5, 334);

  context.textAlign = 'start';
  snapshot.stageResults.forEach((result, index) => {
    const y = 388 + index * 68;
    drawPanel(188, y - 34, 904, 54, 'rgba(255,255,255,0.05)');
    context.fillStyle = '#fffaf0';
    context.font = '700 22px "Avenir Next", "Trebuchet MS", sans-serif';
    context.fillText(result.name, 214, y);
    context.font = '500 16px "Avenir Next", "Trebuchet MS", sans-serif';
    context.fillStyle = 'rgba(255,250,240,0.76)';
    context.fillText(result.detail, 214, y + 24);
    context.fillStyle = '#ffe2aa';
    context.font = '700 20px "Avenir Next", "Trebuchet MS", sans-serif';
    context.fillText(`+${result.score}`, 970, y + 8);
  });

  context.fillStyle = '#7ff1d4';
  context.font = '700 22px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Press Enter to run the daily challenge again.', 214, 566);
}

function drawFailure(snapshot) {
  context.save();
  context.fillStyle = 'rgba(8, 10, 16, 0.62)';
  context.fillRect(0, 0, WORLD.width, WORLD.height);
  drawPanel(340, 252, 600, 188, 'rgba(21, 13, 20, 0.92)', 'rgba(255,255,255,0.16)');
  context.fillStyle = '#ffd3b5';
  context.textAlign = 'center';
  context.font = '700 20px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Festival Over', WORLD.width * 0.5, 304);
  context.fillStyle = '#fff5ef';
  context.font = '700 42px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('The island clock expired.', WORLD.width * 0.5, 360);
  context.font = '500 20px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Press Enter or click Start Festival to retry the daily run.', WORLD.width * 0.5, 400);
  context.restore();
  context.textAlign = 'start';
}

function drawPause(snapshot) {
  context.save();
  context.fillStyle = 'rgba(8, 10, 16, 0.42)';
  context.fillRect(0, 0, WORLD.width, WORLD.height);
  drawPanel(430, 276, 420, 124, 'rgba(8, 13, 20, 0.86)', 'rgba(255,255,255,0.14)');
  context.fillStyle = '#fff9ef';
  context.textAlign = 'center';
  context.font = '700 36px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Festival paused', WORLD.width * 0.5, 332);
  context.font = '500 18px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Press P or use Resume to continue.', WORLD.width * 0.5, 366);
  context.restore();
  context.textAlign = 'start';
}

function drawEventLog(snapshot) {
  drawPanel(36, 540, 370, 122, 'rgba(8, 14, 22, 0.42)');
  context.fillStyle = '#fff7e5';
  context.font = '700 20px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillText('Festival Feed', 60, 574);
  context.font = '500 15px "Avenir Next", "Trebuchet MS", sans-serif';
  context.fillStyle = 'rgba(255,247,229,0.8)';

  const lines = snapshot.eventLog.slice(-3);
  lines.forEach((entry, index) => {
    context.fillText(entry.text, 60, 604 + index * 22);
  });
}

function render(snapshot = game.getState()) {
  lastSnapshot = snapshot;
  drawBackground(snapshot);
  drawHUD(snapshot);
  drawCardStrip(snapshot);

  if (snapshot.mode === 'title') {
    drawTitle(snapshot);
  } else if (snapshot.stage.type === 'sprint') {
    drawSprint(snapshot);
  } else if (snapshot.stage.type === 'archery') {
    drawArchery(snapshot);
  } else {
    drawSwim(snapshot);
  }

  drawEventLog(snapshot);
  drawStageIntro(snapshot);

  if (snapshot.mode === 'paused') {
    drawPause(snapshot);
  } else if (snapshot.mode === 'finished') {
    drawFinish(snapshot);
  } else if (snapshot.mode === 'failed') {
    drawFailure(snapshot);
  }

  syncButtons(snapshot);
  return snapshot;
}

function startGame() {
  const snapshot = game.start();
  render(snapshot);
}

function togglePause() {
  const snapshot = game.togglePause();
  render(snapshot);
}

function resetGame() {
  Object.keys(heldKeys).forEach((key) => {
    heldKeys[key] = false;
  });
  syncInput();
  const snapshot = game.resetToTitle();
  render(snapshot);
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    await canvas.requestFullscreen?.();
    return;
  }
  await document.exitFullscreen?.();
}

startButton.addEventListener('click', () => {
  if (lastSnapshot.mode === 'running') {
    return;
  }
  startGame();
});
pauseButton.addEventListener('click', togglePause);
resetButton.addEventListener('click', resetGame);

window.addEventListener('keydown', (event) => {
  const key = event.code;
  if (['ArrowUp', 'ArrowDown', 'Space', 'Enter', 'KeyP', 'KeyR', 'KeyF'].includes(key)) {
    event.preventDefault();
  }

  if (key === 'ArrowUp') {
    setHeld('up', true);
  } else if (key === 'ArrowDown') {
    setHeld('down', true);
  } else if (key === 'Space') {
    setHeld('space', true);
  } else if (key === 'Enter' && !event.repeat) {
    startGame();
  } else if (key === 'KeyP' && !event.repeat) {
    togglePause();
  } else if (key === 'KeyR' && !event.repeat) {
    resetGame();
  } else if (key === 'KeyF' && !event.repeat) {
    toggleFullscreen();
  }
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'ArrowUp') {
    setHeld('up', false);
  } else if (event.code === 'ArrowDown') {
    setHeld('down', false);
  } else if (event.code === 'Space') {
    setHeld('space', false);
  }
});

function stepLive(now) {
  const delta = Math.min(48, now - lastFrameAt);
  lastFrameAt = now;
  const snapshot = game.advance(delta || FIXED_STEP_MS);
  render(snapshot);
  liveFrame = window.requestAnimationFrame(stepLive);
}

window.render_game_to_text = () => renderGameToText(game.getState());
window.setAutomationInput = (input = {}) => {
  game.setInputState({
    up: Boolean(input.up),
    down: Boolean(input.down),
    left: Boolean(input.left),
    right: Boolean(input.right),
    space: Boolean(input.space),
  });
  return game.getState();
};
window.advanceTime = (ms) => {
  const snapshot = game.advance(ms);
  render(snapshot);
  return snapshot;
};
window.getAutomationState = () => game.getState();
window.setAutomationPointer = (x, y, down = false) => {
  game.setAutomationPointer(x, y, down);
  return game.getState();
};

render();
if (!manualClock) {
  liveFrame = window.requestAnimationFrame(stepLive);
}

window.addEventListener('beforeunload', () => {
  if (liveFrame) {
    window.cancelAnimationFrame(liveFrame);
  }
});
