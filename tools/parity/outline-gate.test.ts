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

test('scores hair coverage and outer silhouette independently', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aet-outline-'));
  try {
    const size = 8;
    const point = (x: number, y: number) => y * size + x;
    const writePng = (name: string, background: number, layers: [number[], number[]][]) => {
      const pixels = new Uint8Array(size * size * 4).fill(background);
      for (const [indices, rgb] of layers) {
        for (const i of indices) pixels.set(rgb, i * 4);
      }
      fs.writeFileSync(path.join(dir, name), encodePng(pixels, size, size, 3));
    };
    const writeJson = (name: string, value: object) =>
      fs.writeFileSync(path.join(dir, name), JSON.stringify(value));
    const head = [2, 3, 4].flatMap((y) => [1, 2, 3].map((x) => point(x, y)));
    const neck = point(2, 5);
    const eye = point(3, 3);
    const hole = point(2, 3);
    const referenceHair = [point(1, 1), point(2, 1)];
    const renderHair = [point(2, 1), point(3, 1)];
    writePng('reference.png', 160, [
      [[...head, neck], [210, 145, 110]], [[...referenceHair, eye], [0, 0, 0]],
    ]);
    writeJson('references.json', { 'fixture-preset.json': 'reference.json' });
    const landmarks = { earTopL: [2, 3], earTopR: [6, 3], chin: [4, 5] };
    const panel = { crop: [0, 0, size, size], landmarks };
    writeJson('reference.json', {
      image: 'reference.png',
      views: { front: panel, '3q': panel, left: panel, back: panel },
    });
    const views = ['front', '34', 'side', 'back'].map((name, i) => {
      const mask = name + '.png';
      const silhouetteMask = name + '_silhouette.png';
      writePng(mask, 0, [[renderHair, [255, 255, 255]]]);
      writePng(silhouetteMask, 0, [[
        [...head.filter((pixel) => pixel !== hole), ...renderHair], [255, 255, 255],
      ]]);
      return {
        name, mask, silhouetteMask, width: size, height: size, yawDeg: [0, 35, 90, 180][i],
        landmarks: Object.fromEntries(Object.entries(landmarks).map(([key, [x, y]]) => [key, { x, y }])),
      };
    });
    writeJson('run.json', { views, landmarkSource: 'avatar-mesh' });
    const cli = fileURLToPath(new URL('./outline-gate.ts', import.meta.url));
    const stdout = execFileSync(process.execPath, [...process.execArgv, cli, 'run.json', 'fixture-preset.json', 'references.json'], {
      cwd: dir,
      encoding: 'utf8',
    });
    for (const { name, yawDeg } of views) {
      assert.ok(stdout.includes(`${name} (${yawDeg} deg) hair IoU=0.3333 over=0.5000 under=0.5000 scale=1.0000`));
      assert.ok(stdout.includes(`${name} (${yawDeg} deg) silhouette IoU=0.8333 over=0.0909 under=0.0909 scale=1.0000`));
      const { rgb } = decodePng(fs.readFileSync(path.join(dir, name + '_overlay.png')));
      assert.deepEqual([...rgb.slice(size * 3, (size + 4) * 3)], [
        16, 20, 28, 93, 175, 255, 207, 216, 229, 255, 120, 100,
      ]);
      assert.deepEqual([...rgb.slice(eye * 3, eye * 3 + 3)], [16, 20, 28]);
      const shape = decodePng(fs.readFileSync(path.join(dir, name + '_silhouette_overlay.png'))).rgb;
      assert.deepEqual([...shape.slice(hole * 3, hole * 3 + 3)], [207, 216, 229]);
      assert.deepEqual([...shape.slice(neck * 3, neck * 3 + 3)], [16, 20, 28]);
    }
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});
