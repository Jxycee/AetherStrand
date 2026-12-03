import assert from 'node:assert/strict';
import test from 'node:test';
import { allocateCompiledHairMesh } from '../../src/v2/meshSchema';
import { splitLockRibbons } from './fixtures';
import { boundary, normalizeTerms, rawTerms, tensorDirections, type ImageFields, type ReferenceFeatures } from './terms';
import type { prepareHair } from './raster';
import { referenceBlob, areaAdded } from './maskFixtures';
import { applyFlowRegion } from './flow';

function image(width = 2, height = 2): ImageFields {
  const n = width * height;
  return { source: 'cards', width, height, unit: 200, earY: height / 2, centerX: width / 2,
    mask: new Uint8Array(n).fill(1), directionX: new Float32Array(n).fill(1), directionY: new Float32Array(n),
    clarity: new Float32Array(n).fill(1), lockId: new Int32Array(n).fill(1), luminance: new Float32Array(n).fill(0.5) };
}
function reference(im: ImageFields): ReferenceFeatures {
  return { image: im, tips: [], lines: [], detail: true, boundary: boundary(im.mask, im.width, im.height) };
}

test('unclamped normalization retains values below zero and above one', () => {
  const raw = { outline: -0.5, tips: 1.5, flow: -0.25, lockSize: -2 };
  const anchor = { helmet: { outline: 0, tips: 0, flow: 0, lockSize: 0 }, reference: { outline: 1, tips: 1, flow: 1, lockSize: 1 } };
  assert.deepEqual(normalizeTerms(raw, anchor, true, true), raw);
  assert.deepEqual(normalizeTerms(raw, anchor, true), { outline: 0, tips: 1, flow: 0, lockSize: 0 });
});

test('axial flow is aligned 1, perpendicular -1 and balanced directions zero', () => {
  const expected = reference(image());
  const candidate = image();
  assert.equal(rawTerms(candidate, expected).values.flow, 1);
  candidate.directionX.fill(0); candidate.directionY.fill(1);
  assert.equal(rawTerms(candidate, expected).values.flow, -1);
  [0, Math.PI / 4, Math.PI / 2, 3 * Math.PI / 4].forEach((angle, i) => {
    candidate.directionX[i] = Math.cos(angle); candidate.directionY[i] = Math.sin(angle);
  });
  assert.ok(Math.abs(rawTerms(candidate, expected).values.flow) < 1e-7);
});

test('uniform fade has zero tensor coherence and zero flow weight', () => {
  const flat = image(32, 32);
  flat.clarity.fill(0);
  tensorDirections(flat);
  assert.ok(flat.clarity.every(value => value === 0));
  assert.equal(rawTerms(image(32, 32), reference(flat)).values.flow, 0);
});

test('zero-coherence reference pixels contribute no flow weight', () => {
  const ref = image(), candidate = image();
  ref.clarity.set([1, 0, 0, 0]);
  candidate.directionX.set([1, 0, 0, 0]);
  candidate.directionY.set([0, 1, 1, 1]);
  assert.equal(rawTerms(candidate, reference(ref)).values.flow, 1);
});

test('four-ribbon fixture cuts geometry into four separated U bands and preserves guide ownership', () => {
  const mesh = allocateCompiledHairMesh(4, 6);
  mesh.positions.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]);
  mesh.uv0.set([0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 1, 0]);
  mesh.indices.set([0, 1, 2, 1, 3, 2]);
  const source = { compiled: { mesh }, cardByTriangle: new Int32Array([0, 0]), lockIds: [17] } as ReturnType<typeof prepareHair>;
  const { hair, geometry } = splitLockRibbons(source);
  assert.equal(geometry.outputCards, 4);
  assert.deepEqual([...new Set(hair.cardByTriangle)].sort(), [0, 1, 2, 3]);
  assert.deepEqual(hair.lockIds, [17, 17, 17, 17]);
  assert.ok(hair.compiled.mesh.positions.every(Number.isFinite));
  let area = 0;
  for (let t = 0; t < hair.cardByTriangle.length; t++) {
    const ribbon = hair.cardByTriangle[t];
    const lower = ribbon / 4 + (ribbon ? 0.0125 : 0), upper = (ribbon + 1) / 4 - (ribbon < 3 ? 0.0125 : 0);
    for (let k = 0; k < 3; k++) {
      const index = hair.compiled.mesh.indices[t * 3 + k];
      const u = hair.compiled.mesh.uv0[index * 4];
      assert.ok(u >= lower - 1e-7 && u <= upper + 1e-7);
      assert.ok(Math.abs(hair.compiled.mesh.positions[index * 3] - u) < 1e-7);
    }
    const positions = hair.compiled.mesh.positions, a = t * 9;
    area += Math.abs((positions[a + 3] - positions[a]) * (positions[a + 7] - positions[a + 1]) -
      (positions[a + 4] - positions[a + 1]) * (positions[a + 6] - positions[a])) / 2;
  }
  assert.ok(Math.abs(area - 0.925) < 1e-6);
  assert.deepEqual([...mesh.positions], [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]);
});

test('reference blob uses the fixed dilation radius and fills the convex hull', () => {
  const mask = new Uint8Array(15 * 15);
  for (const [x, y] of [[4, 4], [10, 4], [4, 10], [10, 10]]) mask[y * 15 + x] = 1;
  const blob = referenceBlob(mask, 15, 15, 10);
  assert.equal(blob.radiusHeadUnits, 0.10);
  assert.equal(blob.mask[7 * 15 + 7], 1);
  assert.equal(blob.mask[4 * 15 + 3], 1);
  assert.equal(blob.mask[4 * 15 + 2], 0);
  assert.equal(areaAdded(mask, blob.mask, 10).originalPixels, 4);
  assert.ok(areaAdded(mask, blob.mask, 10).addedPixels > 0);
});

test('explicit reference fade and nape exclusions retain lock coherence and carry zero flow weight', () => {
  const im = image(6, 6);
  applyFlowRegion(im, { lockLowerBoundary: [[0, 2], [6, 2]], napeY: 4, defaultZone: 'top', zones: [] }, false);
  for (let i = 0; i < im.mask.length; i++) {
    const y = Math.floor(i / 6);
    assert.equal(im.flowWeights![i], y < 2 ? 1 : 0);
    assert.equal(im.flowZones![i], y < 2 ? 0 : y < 4 ? 3 : 4);
  }
  assert.ok(im.clarity.every(c => c === 1));
});
