// npx tsx --test tools/parity/outline-gate.test.ts
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { encodePng } from '../cards/png';
import { decodePng } from '../preview/outline';

test('scores a registered mask pair and writes the four overlay colors', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aet-outline-'));
  try {
    const size = 8;
    const writePng = (name: string, background: number, foreground: number, xs: number[]) => {
      const pixels = new Uint8Array(size * size * 4).fill(background);
      for (const x of xs) pixels.fill(foreground, (size + x) * 4, (size + x) * 4 + 3);
      fs.writeFileSync(path.join(dir, name), encodePng(pixels, size, size, 3));
    };
    const writeJson = (name: string, value: object) =>
      fs.writeFileSync(path.join(dir, name), JSON.stringify(value));
    writePng('reference.png', 255, 0, [1, 2]);
    writeJson('references.json', { 'fixture-preset.json': 'reference.json' });
    const landmarks = { earTopL: [2, 3], earTopR: [6, 3], chin: [4, 7] };
    const panel = { crop: [0, 0, size, size], landmarks };
    writeJson('reference.json', {
      image: 'reference.png',
      views: { front: panel, '3q': panel, left: panel, back: panel },
    });
    const views = ['front', '34', 'side', 'back'].map((name, i) => {
      const mask = name + '.png';
      writePng(mask, 0, 255, [2, 3]);
      return {
        name, mask, width: size, height: size, yawDeg: [0, 35, 90, 180][i],
        landmarks: Object.fromEntries(Object.entries(landmarks).map(([key, [x, y]]) => [key, { x, y }])),
      };
    });
    writeJson('run.json', { views });
    const cli = fileURLToPath(new URL('./outline-gate.ts', import.meta.url));
    const stdout = execFileSync(process.execPath, [...process.execArgv, cli, 'run.json', 'fixture-preset.json', 'references.json'], {
      cwd: dir,
      encoding: 'utf8',
    });
    for (const { name } of views) {
      assert.match(stdout, new RegExp(`^${name} \\(\\d+°\\) IoU=0\\.3333 over=0\\.5000 under=0\\.5000 scale=1\\.0000`, 'm'));
      const { rgb } = decodePng(fs.readFileSync(path.join(dir, name + '_overlay.png')));
      assert.deepEqual([...rgb.slice(size * 3, (size + 4) * 3)], [
        16, 20, 28, 93, 175, 255, 207, 216, 229, 255, 120, 100,
      ]);
    }
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});
