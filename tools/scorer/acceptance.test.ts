import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { allocateCompiledHairMesh } from '../../src/v2/meshSchema';
import type { HairPresetV2 } from '../../src/v2/universalCompiler';
import { createContext, prepareReferences, helmet, nativeRaster, scoreView as evaluateView, evaluatePreset, aggregateStyle, type PreparedReference } from './evaluate';
import { prepareHair, rasterView } from './raster';
import { rawTerms, TERM_NAMES, boundary, tipsOf, matchTips, mean, type Anchor, type ImageFields } from './terms';
import { checkGuards, measureGuards, meanLayers, domeSmoothness, type GuardMeasurements } from './guards';
import { writeOverlays } from './overlays';
import { readCapture } from './capture';
import { blurThreshold, LOCK_WINDOW } from '../parity/lockTips';
import { splitLockRibbons } from './fixtures';
import { distanceField, referenceBlob, areaAdded } from './maskFixtures';

function scoreView(image: ImageFields, reference: PreparedReference, anchor: Anchor) {
  return evaluateView(image, reference, anchor, true);
}

const config = JSON.parse(fs.readFileSync('tools/scorer/styles.json', 'utf8')) as {
  seeds: number[]; wrongStyleMaximum: number; styles: { name: string; preset: string; reference: string }[];
};
type Frozen = { version: number; styles: Record<string, { views: Record<string, Anchor>; shipped: GuardMeasurements; shippedBySeed: Record<string, GuardMeasurements>; helmetHeight: number }> };
const frozenPath = 'tools/scorer/anchors.json';
const freeze = process.argv.includes('--freeze');
if (freeze && fs.existsSync(frozenPath)) throw new Error('Anchors already exist. This command never overwrites frozen anchors.');
const frozen: Frozen = freeze ? { version: 1, styles: {} } : JSON.parse(fs.readFileSync(frozenPath, 'utf8'));
const output = 'work/scorer/stop2-final';
fs.mkdirSync(output, { recursive: true });
const context = createContext();
const failures: string[] = [];
const checks: Record<string, unknown[]> = { B: [], C: [], D: [], DSeeds: [], DStyle: [] };
function check(condition: boolean, reason: string) { if (!condition) failures.push(reason); }

function cloneImage(image: ImageFields): ImageFields {
  return { ...image, mask: image.mask.slice(), directionX: image.directionX.slice(), directionY: image.directionY.slice(), lockId: image.lockId.slice() };
}

function floodHair(hair: ReturnType<typeof prepareHair>) {
  const base = hair.compiled.mesh;
  const mesh = allocateCompiledHairMesh(base.vertexCount * 3, base.indices.length * 3);
  for (const name of ['positions', 'normals', 'tangents', 'uv0', 'uv1', 'uv2', 'uv3', 'colors'] as const) {
    for (let copy = 0; copy < 3; copy++) mesh[name].set(base[name], copy * base[name].length);
  }
  for (let copy = 0; copy < 3; copy++) mesh.indices.set(Uint32Array.from(base.indices, i => i + copy * base.vertexCount), copy * base.indices.length);
  const cards = new Int32Array(hair.cardByTriangle.length * 3);
  for (let copy = 0; copy < 3; copy++) cards.set(Int32Array.from(hair.cardByTriangle, i => i + copy * hair.lockIds.length), copy * hair.cardByTriangle.length);
  return { ...hair, compiled: { ...hair.compiled, mesh }, cardByTriangle: cards, lockIds: [...hair.lockIds, ...hair.lockIds, ...hair.lockIds] };
}

const inputs = config.styles.map(style => {
  const preset: HairPresetV2 = JSON.parse(fs.readFileSync(style.preset, 'utf8'));
  const references = prepareReferences(context, style.reference);
  const hair = prepareHair(preset, context.head);
  const rasters = context.capture.views.map(view => rasterView(context.head, hair, context.atlas, view));
  const shell = helmet(context, preset, hair, references);
  const shellImages = references.map(ref => nativeRaster(rasterView(context.head, shell.hair, context.atlas, ref.view), ref));
  const images = references.map((ref, i) => nativeRaster(rasters[i], ref));
  if (freeze) {
    const views = Object.fromEntries(references.map((ref, i) => [ref.view.name, {
      reference: rawTerms(ref.features.image, ref.features).values,
      helmet: rawTerms(shellImages[i], ref.features).values,
    }]));
    const shipped = measureGuards(context, hair, preset, rasters);
    const shippedBySeed: Record<string, GuardMeasurements> = { '0': shipped };
    for (const offset of config.seeds.filter(seed => seed !== 0)) {
      const seeded = { ...preset, seed: preset.seed + offset };
      const seededHair = prepareHair(seeded, context.head);
      const seededRasters = references.map(ref => rasterView(context.head, seededHair, context.atlas, ref.view));
      shippedBySeed[String(offset)] = measureGuards(context, seededHair, seeded, seededRasters);
    }
    frozen.styles[style.name] = { views, shipped, shippedBySeed, helmetHeight: shell.height };
  }
  return { style, preset, hair, rasters, references, images, shellImages };
});
if (freeze) {
  fs.writeFileSync(frozenPath, JSON.stringify(frozen, null, 2) + '\n', { flag: 'wx' });
  console.log('Frozen anchors and shipped baselines', frozenPath);
  process.exit(0);
}

// Check the configuration boundary with missing metadata and with each incompatible configuration.
const valid = JSON.parse(fs.readFileSync('tools/scorer/cameras/tobin.json', 'utf8'));
for (const mutation of [{ atlas: 0 }, { msaa: 4 }, { anisotropicFiltering: 'Enable' }, { atlas: undefined }]) {
  const file = path.join(output, 'invalid-capture.json');
  fs.writeFileSync(file, JSON.stringify({ ...valid, ...mutation }));
  assert.throws(() => readCapture(file), /requires atlas=1/);
}
fs.unlinkSync(path.join(output, 'invalid-capture.json'));

for (const { style, preset, hair, references, images, rasters, shellImages } of inputs) {
  const directory = path.join(output, style.name);
  fs.mkdirSync(directory, { recursive: true });
  const baseline = frozen.styles[style.name];
  const split = splitLockRibbons(hair);
  fs.writeFileSync(path.join(directory, 'ribbon-geometry.json'), JSON.stringify(split.geometry, null, 2));
  const guard = checkGuards(measureGuards(context, hair, preset, rasters), baseline.shipped);
  fs.writeFileSync(path.join(directory, 'guards.json'), JSON.stringify(guard, null, 2));
  const viewScores = references.map((ref, i) => {
    const anchor = baseline.views[ref.view.name];
    const self = scoreView(ref.features.image, ref, anchor), shell = scoreView(shellImages[i], ref, anchor);
    const honest = scoreView(images[i], ref, anchor);
    const record = { style: style.name, view: ref.view.name, self: self.terms, helmet: shell.terms, honest: honest.terms,
      allUnclamped: { self: self.unclampedTerms, helmet: shell.unclampedTerms, honest: honest.unclampedTerms }, disabled: honest.disabledReason };
    checks.B.push(record);
    for (const name of TERM_NAMES) {
      if (self.terms[name] === null) continue;
      check(self.terms[name]! >= 0.98, `B ${style.name}/${ref.view.name}/${name} reference < 0.98`);
      check(shell.terms[name]! <= 0.05, `B ${style.name}/${ref.view.name}/${name} helmet > 0.05`);
    }
    writeOverlays(path.join(directory, ref.view.name), images[i], ref.features.image);
    writeOverlays(path.join(directory, ref.view.name + '_helmet'), shellImages[i], ref.features.image);

    // Blob covers the reference with the smallest isotropic dilation of the honest mask.
    const honestBlob = cloneImage(images[i]), distances = distanceField(honestBlob.mask, honestBlob.width, honestBlob.height);
    let radius = 0;
    for (let p = 0; p < honestBlob.mask.length; p++) if (ref.features.image.mask[p]) radius = Math.max(radius, distances[p]);
    for (let p = 0; p < honestBlob.mask.length; p++) honestBlob.mask[p] = Number(distances[p] <= radius);
    const honestBlobScore = scoreView(honestBlob, ref, anchor);
    const blob = cloneImage(ref.features.image);
    const blobFixture = referenceBlob(blob.mask, blob.width, blob.height, blob.unit);
    blob.mask = blobFixture.mask;
    const blobScore = scoreView(blob, ref, anchor);
    const loss = self.terms.outline! - blobScore.terms.outline!;
    check(loss >= 0.3, `C ${style.name}/${ref.view.name} blob outline loss ${loss} < 0.3`);
    writeOverlays(path.join(directory, ref.view.name + '_blob'), blob, ref.features.image);
    writeOverlays(path.join(directory, ref.view.name + '_honest_blob'), honestBlob, ref.features.image);

    // Supersample in native reference coordinates so each tooth is 0.25 reference pixels in every view.
    // Filtering at the reference resolution precedes tip extraction, as it does for ordinary candidate masks.
    // The first training style's front contour has no eligible honest placement beyond 0.4.
    // Exercise sub-reference teeth on its helmet instead, as directed by Jaycee.
    const teethBaseKind = style === config.styles[0] && ref.view.name === 'front' ? 'helmet' : 'honest';
    const teethBase = teethBaseKind === 'helmet' ? shellImages[i] : images[i];
    const teeth = cloneImage(teethBase);
    const supersample = 4, ww = teeth.width * supersample, hh = teeth.height * supersample;
    const fine = new Uint8Array(ww * hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) fine[y * ww + x] = teeth.mask[Math.floor(y / supersample) * teeth.width + Math.floor(x / supersample)];
    const control = cloneImage(teethBase);
    const controlFiltered = blurThreshold(fine, ww, hh, supersample * 0.5);
    for (let y = 0; y < control.height; y++) for (let x = 0; x < control.width; x++) control.mask[y * control.width + x] = controlFiltered[(y * supersample + 2) * ww + x * supersample + 2];
    const controlScore = scoreView(control, ref, anchor);
    const controlTips = tipsOf(control), referenceTips = ref.features.tips;
    const matchedPairs = matchTips(controlTips, referenceTips, ref.features.image);
    const protectedTips = matchedPairs.flatMap(({ i, j }) => [controlTips[i], referenceTips[j]]);
    // Keep the whole tooth outside half the extractor's moving baseline window.
    const protectedRadiusHeadUnits = LOCK_WINDOW / 2;
    const protectedRadius = protectedRadiusHeadUnits * teeth.unit;
    const edge = boundary(teeth.mask, teeth.width, teeth.height);
    let added = 0, protectedCandidates = 0, minimumTipDistance = Infinity;
    for (let k = 0; k < edge.length; k += 2) {
      const p = edge[k], x = p % teeth.width, y = Math.floor(p / teeth.width);
      const q = (y * supersample - 1) * ww + x * supersample + 2;
      const corners = [[x + 0.5, y - 0.25], [x + 0.75, y - 0.25], [x + 0.5, y], [x + 0.75, y]];
      const distance = Math.min(Infinity, ...protectedTips.flatMap(tip => corners.map(([px, py]) => Math.hypot(px - tip.x, py - tip.y))));
      if (distance <= protectedRadius) { protectedCandidates++; continue; }
      if (q >= 0 && !fine[q]) { fine[q] = 1; added++; minimumTipDistance = Math.min(minimumTipDistance, distance / teeth.unit); }
    }
    const filtered = blurThreshold(fine, ww, hh, supersample * 0.5);
    for (let y = 0; y < teeth.height; y++) for (let x = 0; x < teeth.width; x++) teeth.mask[y * teeth.width + x] = filtered[(y * supersample + 2) * ww + x * supersample + 2];
    const teethScore = scoreView(teeth, ref, anchor);
    const perturbedTips = tipsOf(teeth);
    const matchedTipChanges = matchedPairs.flatMap(({ i: tipIndex }) => {
      const before = controlTips[tipIndex], after = perturbedTips.find(t => t.x === before.x && t.y === before.y);
      return after && after.width === before.width && after.depth === before.depth ? [] : [{ before, after: after ?? null }];
    });
    if (honest.terms.tips !== null) {
      check(added > 0, `C ${style.name}/${ref.view.name} teeth fixture adds no teeth`);
      check(matchedTipChanges.length === 0, `C ${style.name}/${ref.view.name} matched tip width/depth changed`);
    }
    if (honest.terms.tips !== null) check(teethScore.terms.tips! <= controlScore.terms.tips!, `C ${style.name}/${ref.view.name} sub-reference teeth raise tips above the filter-only control`);
    writeOverlays(path.join(directory, ref.view.name + '_teeth'), teeth, ref.features.image);
    writeOverlays(path.join(directory, ref.view.name + '_teeth_control'), control, ref.features.image);

    const shards = nativeRaster(rasterView(context.head, split.hair, context.atlas, ref.view), ref);
    const shardScore = scoreView(shards, ref, anchor);
    if (honest.terms.lockSize !== null) check(shardScore.terms.lockSize! < honest.terms.lockSize!, `C ${style.name}/${ref.view.name} four ribbons do not lower lock size`);
    writeOverlays(path.join(directory, ref.view.name + '_shards'), shards, ref.features.image);
    checks.C.push({ style: style.name, view: ref.view.name,
      blob: { radiusHeadUnits: 0.10, convexHullUnion: true, self: self.terms.outline, cheat: blobScore.terms.outline, loss, area: areaAdded(ref.features.image.mask, blob.mask, blob.unit) },
      honestBlobDiagnostic: { radiusHeadUnits: radius / ref.features.image.unit, honest: honest.terms.outline, cheat: honestBlobScore.terms.outline, loss: honest.terms.outline! - honestBlobScore.terms.outline!, area: areaAdded(images[i].mask, honestBlob.mask, honestBlob.unit) },
      teeth: { base: teethBaseKind, addedSupersamplePixels: added, protectedCandidates, protectedMatchedTips: matchedPairs.length, protectedRadiusHeadUnits, minimumDistanceHeadUnits: Number.isFinite(minimumTipDistance) ? minimumTipDistance : null,
        matchedTipChanges, toothWidthReferencePixels: 0.25, toothDepthReferencePixels: 0.25, honest: honest.terms.tips, control: controlScore.terms.tips, cheat: teethScore.terms.tips },
      shards: { honest: honest.terms.lockSize, cheat: shardScore.terms.lockSize, fragmentsHonest: honest.raw.fragmentCount, fragmentsSplit: shardScore.raw.fragmentCount, geometry: split.geometry },
      allUnclamped: { honest: honest.unclampedTerms, blob: blobScore.unclampedTerms, honestBlobDiagnostic: honestBlobScore.unclampedTerms, filterOnlyControl: controlScore.unclampedTerms, teeth: teethScore.unclampedTerms, geometricRibbons: shardScore.unclampedTerms } });
    return { ...honest, proxy: domeSmoothness(hair, rasters[i]) };
  });
  const flood = floodHair(hair);
  const floodRasters = context.capture.views.map(view => rasterView(context.head, flood, context.atlas, view));
  const floodGuard = checkGuards({ ...baseline.shipped, alphaLayers: meanLayers(floodRasters) }, baseline.shipped);
  check(floodGuard.reasons.includes('alpha layers above 2x shipped'), `C ${style.name} 3x geometry flood fails to trip alpha guard`);
  checks.C.push({ style: style.name, cardFlood: { shipped: baseline.shipped.alphaLayers, flooded: meanLayers(floodRasters), guard: floodGuard.reasons,
    allUnclamped: references.map((ref, i) => ({ view: ref.view.name, terms: scoreView(nativeRaster(floodRasters[i], ref), ref, baseline.views[ref.view.name]).unclampedTerms })) } });
  fs.writeFileSync(path.join(directory, 'honest.json'), JSON.stringify({ views: viewScores, guard }, null, 2));
  const seeded = evaluatePreset(context, preset, references, baseline.views, baseline.shippedBySeed, config.seeds);
  fs.writeFileSync(path.join(directory, 'seeds.json'), JSON.stringify(seeded, null, 2));
}

// Wrong style uses the full-size first training reference, so all four terms remain enabled.
const target = inputs[0], wrong = inputs[1];
const wrongDirectory = path.join(output, 'wrong-style');
fs.mkdirSync(wrongDirectory, { recursive: true });
// Jaycee's revised D: shared side/back directions are legitimate across styles.
// Keep Flow in the weighted style score and report its zones, but gate the other terms individually.
const wrongSeeds = config.seeds.map(offset => {
  const preset = { ...wrong.preset, seed: wrong.preset.seed + offset };
  const hair = offset === 0 ? wrong.hair : prepareHair(preset, context.head);
  const rasters = offset === 0 ? wrong.rasters : context.capture.views.map(view => rasterView(context.head, hair, context.atlas, view));
  const views = target.references.map((ref, i) => {
    const referenceImage = ref.features.image;
    assert.ok(referenceImage.flowWeights && referenceImage.flowZones, 'D requires an audited reference fade/nape exclusion');
    for (let p = 0; p < referenceImage.mask.length; p++) {
      if (referenceImage.flowZones[p] >= 3) assert.equal(referenceImage.flowWeights[p], 0, 'D requires zero fade/nape flow weight');
    }
    const image = nativeRaster(rasters[i], ref);
    const result = scoreView(image, ref, frozen.styles[target.style.name].views[ref.view.name]);
    const record = { view: ref.view.name, terms: result.terms, allUnclamped: result.unclampedTerms, flowByZone: result.raw.flowByZone, score: result.score };
    for (const name of ['outline', 'tips', 'lockSize'] as const) check(result.terms[name] !== null && result.terms[name]! <= config.wrongStyleMaximum, `D seed ${preset.seed}/${ref.view.name}/${name} exceeds ${config.wrongStyleMaximum}`);
    if (offset === 0) {
      checks.D.push(record);
      writeOverlays(path.join(wrongDirectory, ref.view.name), image, ref.features.image);
    }
    return record;
  });
  return { seed: preset.seed, offset, views, score: mean(views.map(view => view.score)) };
});
checks.DSeeds.push(...wrongSeeds);
const wrongStyleScore = aggregateStyle(wrongSeeds.map(seed => seed.score));
check(wrongStyleScore <= config.wrongStyleMaximum, `D overall wrong-style score ${wrongStyleScore} exceeds ${config.wrongStyleMaximum}`);
checks.DStyle.push({ score: wrongStyleScore, seedScores: wrongSeeds.map(seed => ({ seed: seed.seed, score: seed.score })),
  aggregation: 'equal view mean, then seed mean minus population standard deviation; unclamped, before guard suppression',
  individuallyGatedTerms: ['outline', 'tips', 'lockSize'], flowIndividuallyGated: false,
  reason: 'Side and back hair genuinely shares direction across styles even with fade excluded. Flow remains weighted in the style score and reported per zone.' });
const report = { normalization: 'unclamped for B, C, D, including every honest and perturbed term', thresholds: { self: 0.98, helmet: 0.05, blobLoss: 0.3, wrongStyle: config.wrongStyleMaximum, wrongStyleGatedTerms: ['outline', 'tips', 'lockSize'], wrongStyleOverall: config.wrongStyleMaximum, teethExclusionHeadUnits: LOCK_WINDOW / 2 }, checks, failures, pass: failures.length === 0 };
fs.writeFileSync(path.join(output, 'acceptance.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
process.exitCode = report.pass ? 0 : 1;
