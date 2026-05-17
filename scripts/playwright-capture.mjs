import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import gifenc from 'gifenc';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

import { createPilot } from '../src/autopilot.js';
import { FIXED_STEP_MS } from '../src/game-core.js';

const root = process.cwd();
const outDir = path.join(root, 'artifacts', 'playwright');
const gifDir = path.join(root, 'assets', 'gifs');
const serverUrl = 'http://127.0.0.1:4173/?manual_clock=1';
const keyMap = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  space: 'Space',
  enter: 'Enter',
  p: 'KeyP',
  r: 'KeyR',
};

const { GIFEncoder, applyPalette, quantize } = gifenc;

rmSync(outDir, { recursive: true, force: true });
rmSync(gifDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
mkdirSync(gifDir, { recursive: true });

const server = spawn('pnpm', ['dev', '--host', '127.0.0.1', '--port', '4173'], {
  cwd: root,
  stdio: ['ignore', 'pipe', 'pipe'],
});

let ready = false;
const serverLogs = [];

function collectServerLogs(chunk) {
  const text = chunk.toString();
  serverLogs.push(text);
  if (text.includes('http://127.0.0.1:4173')) {
    ready = true;
  }
}

server.stdout.on('data', collectServerLogs);
server.stderr.on('data', collectServerLogs);

async function waitReady(timeoutMs = 30000) {
  const startedAt = Date.now();
  while (!ready) {
    if (Date.now() - startedAt > timeoutMs) {
      throw new Error('dev server did not become ready in time');
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
}

function writeJson(name, payload) {
  writeFileSync(path.join(outDir, name), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

function createFramesDir(name) {
  const dir = path.join(outDir, `frames-${name}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  return dir;
}

async function captureFrame(page, dir, index) {
  await page.screenshot({
    path: path.join(dir, `frame-${String(index).padStart(2, '0')}.png`),
    fullPage: true,
  });
}

function createGif(framesDir, outputFile) {
  const files = readdirSync(framesDir)
    .filter((name) => name.endsWith('.png'))
    .sort();

  if (!files.length) {
    throw new Error(`no frames found for ${outputFile}`);
  }

  const frames = files.map((fileName) => PNG.sync.read(readFileSync(path.join(framesDir, fileName))));
  const totalLength = frames.reduce((sum, frame) => sum + frame.data.length, 0);
  const combined = new Uint8Array(totalLength);
  let offset = 0;
  for (const frame of frames) {
    combined.set(frame.data, offset);
    offset += frame.data.length;
  }

  const palette = quantize(combined, 256);
  const gif = GIFEncoder();

  for (const frame of frames) {
    const indexed = applyPalette(frame.data, palette);
    gif.writeFrame(indexed, frame.width, frame.height, {
      palette,
      delay: 18,
    });
  }

  writeFileSync(outputFile, gif.bytes());
}

async function getState(page) {
  return page.evaluate(() => window.getAutomationState());
}

async function advanceWithButtons(page, buttons, frames, actionSteps, mouseX = 640, mouseY = 360) {
  const holdButtons = buttons.filter((button) => ['up', 'down', 'space'].includes(button));
  const pressButtons = buttons.filter((button) => ['enter', 'p', 'r'].includes(button));

  actionSteps.push({
    buttons,
    mouse_x: mouseX,
    mouse_y: mouseY,
    frames,
  });

  for (const button of pressButtons) {
    await page.keyboard.press(keyMap[button]);
  }
  await page.evaluate((activeButtons) => {
    window.setAutomationInput({
      up: activeButtons.includes('up'),
      down: activeButtons.includes('down'),
      left: activeButtons.includes('left'),
      right: activeButtons.includes('right'),
      space: activeButtons.includes('space'),
    });
  }, holdButtons);
  const snapshot = await page.evaluate((ms) => window.advanceTime(ms), Math.round(frames * FIXED_STEP_MS));
  await page.evaluate(() => {
    window.setAutomationInput({
      up: false,
      down: false,
      left: false,
      right: false,
      space: false,
    });
  });

  return snapshot;
}

(async () => {
  let browser;
  const browserLogs = [];

  try {
    await waitReady();

    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({
      viewport: {
        width: 1600,
        height: 1500,
      },
    });

    page.on('console', (message) => {
      browserLogs.push(`[${message.type()}] ${message.text()}`);
    });
    page.on('pageerror', (error) => {
      browserLogs.push(`[pageerror] ${error.message}`);
    });

    await page.goto(serverUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => typeof window.advanceTime === 'function');
    await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
    await page.waitForFunction(() => typeof window.getAutomationState === 'function');

    const pilot = createPilot();
    const actionSteps = [];

    let snapshot = await getState(page);
    await page.screenshot({ path: path.join(outDir, 'shot-0-title-start.png'), fullPage: true });
    writeJson('state-0-title-start.json', snapshot);

    const sprintFrames = createFramesDir('sprint-shrine');
    const archeryFrames = createFramesDir('archery-grove');
    const rapidsFrames = createFramesDir('swim-rapids');
    await captureFrame(page, sprintFrames, 0);

    let sprintFrameIndex = 1;
    let archeryFrameIndex = 0;
    let rapidsFrameIndex = 0;
    let shotSprint = false;
    let shotArchery = false;
    let shotPause = false;
    let shotRapids = false;
    let shotFinish = false;

    for (let step = 0; step < 1200; step += 1) {
      const action = pilot.nextAction(snapshot);
      const frames = snapshot.mode === 'running' ? 7 : 1;
      snapshot = await advanceWithButtons(
        page,
        action.buttons ?? [],
        frames,
        actionSteps,
        action.mouse_x ?? 640,
        action.mouse_y ?? 360
      );

      if (snapshot.stage.id === 'sprint-shrine' && snapshot.mode === 'running' && sprintFrameIndex < 7 && snapshot.stage.ribbons >= 1) {
        await captureFrame(page, sprintFrames, sprintFrameIndex);
        sprintFrameIndex += 1;
      }

      if (!shotSprint && snapshot.stage.id === 'sprint-shrine' && snapshot.stage.ribbons >= 4) {
        await page.screenshot({ path: path.join(outDir, 'shot-1-sprint-shrine.png'), fullPage: true });
        writeJson('state-1-sprint-shrine.json', snapshot);
        shotSprint = true;
      }

      if (snapshot.stage.id === 'archery-grove' && snapshot.mode === 'running' && archeryFrameIndex < 7 && snapshot.stage.hits >= 1) {
        await captureFrame(page, archeryFrames, archeryFrameIndex);
        archeryFrameIndex += 1;
      }

      if (!shotArchery && snapshot.stage.id === 'archery-grove' && snapshot.stage.hits >= 1) {
        await page.screenshot({ path: path.join(outDir, 'shot-2-archery-grove.png'), fullPage: true });
        writeJson('state-2-archery-grove.json', snapshot);
        shotArchery = true;
      }

      if (!shotPause && snapshot.mode === 'running' && snapshot.stage.id === 'archery-grove' && snapshot.stage.hits >= 2) {
        const beforePause = snapshot;
        snapshot = await advanceWithButtons(page, ['p'], 10, actionSteps);
        const afterPause = await getState(page);
        await page.screenshot({ path: path.join(outDir, 'shot-3-paused.png'), fullPage: true });
        writeJson('state-3-paused.json', {
          before: beforePause,
          after: afterPause,
        });
        snapshot = await advanceWithButtons(page, ['p'], 1, actionSteps);
        shotPause = true;
      }

      if (snapshot.stage.id === 'swim-rapids' && snapshot.mode === 'running' && rapidsFrameIndex < 7 && snapshot.stage.gatesPassed >= 2) {
        await captureFrame(page, rapidsFrames, rapidsFrameIndex);
        rapidsFrameIndex += 1;
      }

      if (!shotRapids && snapshot.stage.id === 'swim-rapids' && snapshot.stage.dashPerfects >= 2) {
        await page.screenshot({ path: path.join(outDir, 'shot-4-swim-rapids.png'), fullPage: true });
        writeJson('state-4-swim-rapids.json', snapshot);
        shotRapids = true;
      }

      if (!shotFinish && snapshot.mode === 'finished') {
        await page.screenshot({ path: path.join(outDir, 'shot-5-festival-finish.png'), fullPage: true });
        writeJson('state-5-festival-finish.json', snapshot);
        shotFinish = true;
        break;
      }

      if (snapshot.mode === 'failed') {
        throw new Error('festival run failed during Playwright capture');
      }
    }

    if (!shotFinish) {
      throw new Error('capture run did not reach the festival finish screen');
    }
    if (!shotArchery) {
      throw new Error('capture run did not record an archery screenshot');
    }

    createGif(sprintFrames, path.join(gifDir, 'clip-01-sprint-shrine.gif'));
    createGif(archeryFrames, path.join(gifDir, 'clip-02-archery-grove.gif'));
    createGif(rapidsFrames, path.join(gifDir, 'clip-03-swim-rapids.gif'));

    snapshot = await advanceWithButtons(page, ['r'], 1, actionSteps);
    await page.screenshot({ path: path.join(outDir, 'shot-6-reset-title.png'), fullPage: true });
    writeJson('state-6-reset-title.json', snapshot);

    writeJson('action_payload.json', {
      steps: actionSteps,
    });
    writeJson('browser-log.json', browserLogs);
    writeJson('server-log.json', serverLogs.join('').split('\n').filter(Boolean));
    writeJson('final-render-text.json', {
      text: await page.evaluate(() => window.render_game_to_text()),
    });

    console.log(
      JSON.stringify(
        {
          status: 'ok',
          screenshots: [
            'shot-0-title-start.png',
            'shot-1-sprint-shrine.png',
            'shot-2-archery-grove.png',
            'shot-3-paused.png',
            'shot-4-swim-rapids.png',
            'shot-5-festival-finish.png',
            'shot-6-reset-title.png',
          ],
          gifs: [
            'clip-01-sprint-shrine.gif',
            'clip-02-archery-grove.gif',
            'clip-03-swim-rapids.gif',
          ],
        },
        null,
        2
      )
    );
  } finally {
    server.kill('SIGTERM');
    if (browser) {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
