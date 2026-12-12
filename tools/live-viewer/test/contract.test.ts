// Plan §4.2 + L2 + L5: every contract export works on undercutLocks; our observed compile equals prepareHair byte for
// byte; counts equal CompilerStats; the card list equals Unity's mq16b ID legend (skips with a reason when absent).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { cardList, cardRanges, prepareWithFrames } from '../server/compile';
import { contractFiles, loadContract } from '../server/contract';
import { familyColors } from '../server/palette';
import { config, exists, PRESETS, readJson, root } from './helpers';

const LOCKS = PRESETS + 'V2/undercutLocksV2Preset.json';
const bytesEqual = (a: ArrayBufferView, b: ArrayBufferView) =>
  Buffer.compare(Buffer.from(a.buffer, a.byteOffset, a.byteLength), Buffer.from(b.buffer, b.byteOffset, b.byteLength)) === 0;

test('contract files exist in contentRoot', () => {
  for (const rel of Object.values(contractFiles)) assert.ok(exists(rel), `${rel} missing under ${root}`);
});

test('every contract export runs on undercutLocksV2Preset', async () => {
  const c = await loadContract(root);
  const preset = readJson(LOCKS);
  const head = c.loadHead(path.join(root, config.head.obj), path.join(root, config.head.render));
  assert.equal(head.headToWorld.length, 16);
  assert.ok(head.draws.length > 0);
  const compiled = c.compileHairPresetV2(preset);
  assert.equal(compiled.mesh.vertexCount, compiled.stats.vertexCount);
  assert.equal(compiled.mesh.indices.length / 3, compiled.stats.triangleCount);
  assert.equal(c.CardLayerId[4], 'FadeCaps');
  const n = c.decodeOctNormal(0, 0);
  assert.ok(Math.abs(Math.hypot(n.x, n.y, n.z) - 1) < 1e-6);
  assert.ok(Array.isArray(c.validateLockGuides(preset.lockGuides ?? {})));
  const layout = c.cardAtlasLayout();
  const tile = c.atlasTileForCard(layout, 0.37, 1);
  assert.ok(tile >= layout.layerFirst[1] && tile < layout.layerFirst[1] + layout.layerCount[1]);
  assert.ok(c.loadAtlas(path.join(root, config.atlas)));
  assert.equal(c.webToHead(head.fit, [0, 0, 0]).length, 3);
  // tsx loads head.ts once per importer, so compare the class by name rather than instanceof.
  assert.equal((head.surface as object).constructor.name, c.HeadSurface.name);
  const prepared = c.prepareHair(preset, head);
  assert.equal(prepared.lockIds.length, prepared.cardByTriangle[prepared.cardByTriangle.length - 1] + 1);
  c.fitMeshToHead(compiled.mesh, head.fit);
  assert.ok(c.pushOutOfHead(head.surface, compiled.mesh.positions, 0.003) !== undefined);
});

test('observed compile equals the scorer prepareHair byte for byte (undercutLocks)', async () => {
  const c = await loadContract(root);
  const preset = readJson(LOCKS);
  const head = c.loadHead(path.join(root, config.head.obj), path.join(root, config.head.render));
  const ref = c.prepareHair(preset, head);
  const mine = prepareWithFrames(c, readJson(LOCKS), head);
  for (const k of ['positions', 'normals', 'tangents', 'uv0', 'uv1', 'uv2', 'uv3', 'colors', 'indices'] as const)
    assert.ok(bytesEqual(ref.compiled.mesh[k], mine.compiled.mesh[k]), `mesh.${k} differs`);
  assert.ok(bytesEqual(ref.cardByTriangle, mine.cardByTriangle), 'cardByTriangle differs');
  assert.deepEqual(mine.lockIds, ref.lockIds);
  assert.deepEqual(mine.compiled.stats, ref.compiled.stats);
  assert.equal(mine.cardBishopMaxDeg.length, mine.lockIds.length);
  // Per-card ribbon-frame steps (stored as float32) peak at the compiler's own stat.
  assert.ok(Math.abs(Math.max(...mine.cardBishopMaxDeg) - mine.compiled.stats.maxBishopNormalStepDeg) < 1e-4);
});

for (const [name, rel, expect] of [
  ['undercutLocksV2Preset', LOCKS, { vertices: 15092, triangles: 16260, guides: 104, cards: 559 }],
  ['UndercutCenterClumpWip', PRESETS + 'V2GuideStudies/UndercutCenterClumpWip.json', null],
  ['UndercutMessyQuiffMq17Wip', PRESETS + 'V2GuideStudies/UndercutMessyQuiffMq17Wip.json', { vertices: 80076, triangles: 108116, guides: 179, cards: 753 }],
] as const) {
  test(`counts equal CompilerStats: ${name}`, async t => {
    if (!exists(rel)) return t.skip(`${rel} is not in contentRoot ${root}`);
    const c = await loadContract(root);
    const head = c.loadHead(path.join(root, config.head.obj), path.join(root, config.head.render));
    const p = prepareWithFrames(c, readJson(rel), head);
    const { mesh, stats } = p.compiled;
    const preset = readJson(rel);
    if (preset.lockGuides) assert.deepEqual(c.validateLockGuides(preset.lockGuides), [], 'authored lock guides validate');
    assert.equal(mesh.vertexCount, stats.vertexCount);
    assert.equal(mesh.indices.length / 3, stats.triangleCount);
    if (expect) {
      assert.equal(mesh.vertexCount, expect.vertices);
      assert.equal(mesh.indices.length / 3, expect.triangles);
      assert.equal(p.compiled.guides.length, expect.guides);
      assert.equal(p.lockIds.length, expect.cards);
    }
  });
}

test('card list matches Unity mq16b ID legend (L5)', async t => {
  const legendRel = 'work/unity-results/mq16b/mq16b_id_legend.json';
  const presetRel = PRESETS + 'V2GuideStudies/UndercutMessyQuiffMq16Wip.json';
  if (!exists(legendRel) || !exists(presetRel)) return t.skip(`needs ${legendRel} and ${presetRel} (local guide-fit only)`);
  const c = await loadContract(root);
  const head = c.loadHead(path.join(root, config.head.obj), path.join(root, config.head.render));
  const p = prepareWithFrames(c, readJson(presetRel), head);
  const { vertStart } = cardRanges(p.compiled.mesh.indices, p.cardByTriangle, p.emitted.length);
  const cards = cardList(p.compiled, p.emitted, vertStart);
  const legend = JSON.parse(fs.readFileSync(path.join(root, legendRel), 'utf8'));
  assert.equal(cards.length, legend.cards.length);
  for (let i = 0; i < cards.length; i++) {
    const u = legend.cards[i], m = cards[i];
    assert.deepEqual(
      { card: m.card, guideId: m.guideId, family: m.family, kind: m.kind, parent: m.parent, childIndex: m.childIndex, layer: m.layer },
      { card: u.card, guideId: u.guideId, family: u.family, kind: u.kind, parent: u.parent, childIndex: u.childIndex, layer: u.layer },
      `card ${i}`);
  }
  const fam = familyColors(cards.map(k => k.family));
  for (const [k, v] of Object.entries(legend.families as Record<string, any>)) assert.deepEqual(fam[k], v.rgb ?? v, `family ${k}`);
});
