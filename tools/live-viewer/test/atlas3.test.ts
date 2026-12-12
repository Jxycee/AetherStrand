// Track 1a atlas3: only baked allowlisted variants and their three maps are servable, with fail-closed version checks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  atlas3File, ATLAS3_MAPS, availableAtlas3, isAtlas3, isPackedAtlas3,
  PACKED_HIGHLIGHT_LUT_SHA256, PACKED_HIGHLIGHT_VERSION, validateAtlas3Variant,
} from '../server/atlas3';

test('atlas3 names and maps are an allowlist', () => {
  assert.ok(isAtlas3('atlas3') && isAtlas3('atlas3-hd') && isAtlas3('atlas3-hybrid') && isAtlas3('atlas3-hybrid-packed'));
  assert.equal(isPackedAtlas3('atlas3-hybrid-packed'), true);
  assert.equal(isPackedAtlas3('atlas3-hybrid'), false);
  for (const bad of ['default', 'clumped-sparse', 'anyhair', 'hybrid', 'hybrid-packed', '__proto__', 'toString', '../atlas3']) assert.equal(isAtlas3(bad), false, bad);
  const dir = path.join(os.tmpdir(), 'nowhere');
  assert.equal(atlas3File(dir, 'atlas3', 'atlas3_color.png'), path.join(dir, 'anyhair', 'atlas3_color.png'));
  assert.equal(atlas3File(dir, 'atlas3-hd', 'atlas3_data.png'), path.join(dir, 'hairdeck', 'atlas3_data.png'));
  assert.equal(atlas3File(dir, 'atlas3-hybrid', 'atlas3_normal.png'), path.join(dir, 'hybrid', 'atlas3_normal.png'));
  assert.equal(atlas3File(dir, 'atlas3-hybrid-packed', 'atlas3_data.png'), path.join(dir, 'hybrid-packed', 'atlas3_data.png'));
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

test('packed-v1 atlas3 metadata fails closed on missing or mixed versions', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas3-packed-'));
  try {
    const packedDir = path.join(dir, 'hybrid-packed');
    fs.mkdirSync(packedDir);
    for (const m of ATLAS3_MAPS) fs.writeFileSync(path.join(packedDir, m), '');
    // Missing report.json -> fail closed
    assert.equal(validateAtlas3Variant(dir, 'atlas3-hybrid-packed').ok, false);
    assert.deepEqual(availableAtlas3(dir), []);
    // Wrong LUT sha -> fail closed
    fs.writeFileSync(path.join(packedDir, 'report.json'), JSON.stringify({ highlightControls: PACKED_HIGHLIGHT_VERSION, lookupSha256: 'deadbeef' }));
    assert.equal(validateAtlas3Variant(dir, 'atlas3-hybrid-packed').ok, false);
    // Valid packed-v1 metadata -> passes
    fs.writeFileSync(path.join(packedDir, 'report.json'), JSON.stringify({ highlightControls: PACKED_HIGHLIGHT_VERSION, lookupSha256: PACKED_HIGHLIGHT_LUT_SHA256 }));
    assert.equal(validateAtlas3Variant(dir, 'atlas3-hybrid-packed').ok, true);
    assert.deepEqual(availableAtlas3(dir), ['atlas3-hybrid-packed']);
    // Legacy slot carrying packed-v1 metadata -> fail closed (never hash jitter as ID)
    const legacyDir = path.join(dir, 'hybrid');
    fs.mkdirSync(legacyDir);
    for (const m of ATLAS3_MAPS) fs.writeFileSync(path.join(legacyDir, m), '');
    fs.writeFileSync(path.join(legacyDir, 'report.json'), JSON.stringify({ highlightControls: PACKED_HIGHLIGHT_VERSION, lookupSha256: PACKED_HIGHLIGHT_LUT_SHA256 }));
    assert.equal(validateAtlas3Variant(dir, 'atlas3-hybrid').ok, false);
    assert.deepEqual(availableAtlas3(dir), ['atlas3-hybrid-packed']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
