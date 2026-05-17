import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const outDir = path.join(process.cwd(), 'artifacts', 'playwright');
mkdirSync(outDir, { recursive: true });

const payload = {
  status: 'placeholder',
  reason: 'Capture script will be replaced during implementation.',
  steps: [
    {
      buttons: ['enter'],
      mouse_x: 640,
      mouse_y: 360,
      frames: 1,
    },
  ],
};

writeFileSync(path.join(outDir, 'action_payload.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log('placeholder capture artifacts written');
