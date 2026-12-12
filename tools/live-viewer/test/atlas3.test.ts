// Track 1a atlas3: only the two baked variants and their three maps are servable, by fixed name.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { atlas3File, ATLAS3_MAPS, availableAtlas3, isAtlas3 } from '../server/atlas3';

test('atlas3 names and maps are an allowlist', () => {
  assert.ok(isAtlas3('atlas3') && isAtlas3('atlas3-hd') && isAtlas3('atlas3-hybrid'));
  for (const bad of ['default', 'clumped-sparse', 'anyhair', 'hybrid', '__proto__', 'toString', '../atlas3']) assert.equal(isAtlas3(bad), false, bad);
  const dir = path.join(os.tmpdir(), 'nowhere');
  assert.equal(atlas3File(dir, 'atlas3', 'atlas3_color.png'), path.join(dir, 'anyhair', 'atlas3_color.png'));
  assert.equal(atlas3File(dir, 'atlas3-hd', 'atlas3_data.png'), path.join(dir, 'hairdeck', 'atlas3_data.png'));
  assert.equal(atlas3File(dir, 'atlas3-hybrid', 'atlas3_normal.png'), path.join(dir, 'hybrid', 'atlas3_normal.png'));
  for (const bad of ['report.json', 'atlas3_alpha.bin', '../layout.json', 'atlas3_color.png/../x', '']) assert.equal(atlas3File(dir, 'atlas3', bad), null, bad);
  assert.equal(atlas3File(dir, '..', 'atlas3_color.png'), null);
});

test('a variant is available only with all three maps', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas3-'));
  try {
    fs.mkdirSync(path.join(dir, 'anyhair'));
    for (const m of ATLAS3_MAPS.slice(0, 2)) fs.writeFileSync(path.join(dir, 'anyhair', m), '');
    assert.deepEqual(availableAtlas3(dir), []);
    fs.writeFileSync(path.join(dir, 'anyhair', ATLAS3_MAPS[2]), '');
    assert.deepEqual(availableAtlas3(dir), ['atlas3']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
