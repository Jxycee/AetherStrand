import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { compilerIssues, preflight, inventory, inventoryHash } from './protection.mjs';
import { limits, buildBundle } from './bundle.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
function cleanup(temp, parent, prefix) {
  assert.equal(path.dirname(path.resolve(temp)), path.resolve(parent));
  assert.ok(path.basename(temp).startsWith(prefix));
  fs.rmSync(temp, { recursive: true, force: true });
}
test('search refuses missing held-out input and requires an externally pinned evaluator hash', () => {
  assert.throws(() => preflight(root, ['score', '--search']), /supplied frozen held-out/);
  assert.throws(() => preflight(root, ['score', '--candidate-root', root]), /supplied frozen held-out/);
  assert.throws(() => preflight(root, ['check', '--expected-hash', 'changed']), /hash differs/);
  const normal = preflight(root, ['check']);
  assert.equal(normal.searchReady, false);
  assert.equal(normal.inventory.heldOut, null);
});
test('identity-dependent compiler branches are rejected while schemas and comments remain legal', () => {
  const names = ['undercutFade', 'Noble Hime'];
  for (const source of [
    'if (preset.presetId === "x") run();',
    'if ("x" !== preset["displayName"]) run();',
    'const {presetId: id} = preset; if (id) run();',
    'switch (kind) { case "undercutFade": run(); }',
    'if (name === "Noble Hime") run();',
    'const url="https://example.com"; if (preset.displayName === "x") run();',
    'if (preset["\\u0070resetId"] === "x") run();',
  ]) assert.ok(compilerIssues(source, names).length, source);
  assert.deepEqual(compilerIssues('interface Preset { presetId: string; displayName: string }; // undercutFade\n const count = 4;', names), []);
});
test('hash includes frozen asset bytes and supplied held-out bytes', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'scorer-held-out-'));
  try {
    const file = path.join(temp, 'held-out.json');
    fs.writeFileSync(file, '{"seed":1}');
    const first = inventoryHash(inventory(root, file));
    fs.writeFileSync(file, '{"seed":2}');
    assert.notEqual(first, inventoryHash(inventory(root, file)));
    assert.notEqual(first, inventoryHash(inventory(root)));
    const samplePath = 'unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/nobleHimeSimpleV2Preset.json';
    assert.equal(inventory(root + path.sep, path.join(root, samplePath)).heldOut.path, samplePath);
    fs.copyFileSync(path.join(root, 'unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json'), file);
    assert.throws(() => preflight(root, ['hash', '--held-out', file]), /copy of a training preset/);
  } finally { cleanup(temp, os.tmpdir(), 'scorer-held-out-'); }
});
test('candidate changes to frozen files, extra evaluator files and missing files are rejected before execution', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'scorer-candidate-'));
  try {
    for (const item of inventory(root).files) {
      const target = path.join(temp, item.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(root, item.path), target);
    }
    const heldOut = path.join(temp, 'held-out.json');
    fs.writeFileSync(heldOut, '{"seed":1}');
    const expected = preflight(root, ['hash', '--held-out', heldOut]).evaluatorHash;
    const args = ['score', '--candidate-root', temp, '--held-out', heldOut, '--expected-hash', expected];
    const anchor = path.join(temp, 'tools/scorer/anchors.json');
    fs.appendFileSync(anchor, '\n');
    assert.throws(() => preflight(root, args), /diff touches.*anchors/);
    fs.copyFileSync(path.join(root, 'tools/scorer/anchors.json'), anchor);
    const extra = path.join(temp, 'tools/scorer/extra.mjs');
    fs.writeFileSync(extra, 'throw new Error("must not run");');
    assert.throws(() => preflight(root, args), /diff touches.*extra/);
    fs.unlinkSync(extra);
    fs.unlinkSync(anchor);
    assert.throws(() => preflight(root, args), /diff touches.*anchors/);
    fs.copyFileSync(path.join(root, 'tools/scorer/anchors.json'), anchor);
    fs.cpSync(path.join(root, 'src/v2'), path.join(temp, 'src/v2'), { recursive: true });
    const compiler = path.join(temp, 'src/v2/universalCompiler.ts');
    fs.appendFileSync(compiler, '\n// Candidate stage work is allowed.\n');
    assert.equal(preflight(root, args).candidateRoot, path.resolve(temp));
    fs.appendFileSync(compiler, '\nif (preset.displayName === "target") throw new Error("must not execute");\n');
    assert.throws(() => preflight(root, args), /reads presetId\/displayName/);
  } finally { cleanup(temp, os.tmpdir(), 'scorer-candidate-'); }
});
test('bundle file list matches its bytes and starts on Node without node_modules', () => {
  const parent = path.join(root, 'work/scorer');
  const temp = fs.mkdtempSync(path.join(parent, 'bundle-test-'));
  try {
    const result = buildBundle(root, temp);
    const manifest = JSON.parse(fs.readFileSync(path.join(temp, 'bundle-manifest.json'), 'utf8'));
    assert.equal(result.files, manifest.files.length + 1);
    const bytes = manifest.files.reduce((sum, item) => {
      assert.equal(fs.statSync(path.join(temp, item.path)).size, item.bytes);
      assert.ok(item.bytes <= 8388608);
      return sum + item.bytes;
    }, fs.statSync(path.join(temp, 'bundle-manifest.json')).size);
    assert.equal(result.totalBytes, bytes);
    assert.ok(result.files <= 200 && bytes <= 33554432);
    assert.equal(fs.existsSync(path.join(temp, 'node_modules')), false);
    const roles = JSON.parse(fs.readFileSync(path.join(root, 'tools/scorer/reference-roles.json'), 'utf8'));
    assert.ok(roles.heldOut.assets.every(asset => !manifest.files.some(item => item.path === asset.path)));
    const report = JSON.parse(execFileSync(process.execPath, [path.join(temp, 'tools/scorer/run.mjs'), 'hash'], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }));
    assert.equal(report.evaluatorHash, result.evaluatorHash);
  } finally { cleanup(temp, parent, 'bundle-test-'); }
});
