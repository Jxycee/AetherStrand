import { loadRefSheet, refHairMask } from '../preview/outline';
import { register } from '../parity/outline-gate';
import { allocateCompiledHairMesh } from '../../src/v2/meshSchema';
import { defaultWebBustScalpSurface, sampleScalpFields, worldToScalpUv } from '../../src/v2/scalpFields';
import type { HairPresetV2 } from '../../src/v2/universalCompiler';
import { readCapture } from './capture';
import { loadHead, loadAtlas, prepareHair, projectHeadLandmarks, rasterView, type Raster, type CaptureView } from './raster';
import { boundary, mean, referenceFeatures, rawTerms, normalizeTerms, weightedScore, type Anchor, type ImageFields } from './terms';
import { checkGuards, measureGuards, domeSmoothness, type GuardMeasurements } from './guards';
import { readFlowRegions, applyFlowRegion } from './flow';

export function createContext() {
  return {
    head: loadHead('tools/scorer/heads/tobin_rest.obj', 'tools/scorer/heads/tobin_render.bin'),
    atlas: loadAtlas('unity-plugin/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2CardAtlas.png'),
    capture: readCapture('tools/scorer/cameras/tobin.json'),
  };
}
export type Context = ReturnType<typeof createContext>;
const viewKeys: Record<string, string> = { front: 'front', '34': '3q', side: 'left', back: 'back' };

export function prepareReferences(context: Context, sidecar: string, flowExclusion = true) {
  const { sheet, img } = loadRefSheet(sidecar);
  const flowRegions = flowExclusion ? readFlowRegions(sidecar) : undefined;
  const registered = context.capture.views.map(camera => {
    const view = { ...camera, landmarks: projectHeadLandmarks(context.head, camera) };
    const ref = sheet.views[viewKeys[camera.name]];
    const registration = register(view, ref);
    return { view, ref, registration };
  });
  const bilateral = registered.filter(p => p.registration.hasBothEars);
  const sharedScale = mean(bilateral.map(p => p.registration.scale));
  return registered.map(({ view, ref, registration: { p, q, scale } }) => {
    const s = ref.ownScale ? scale : sharedScale || scale;
    const fit = { s, tx: mean(p.map((point, i) => q[i][0] - s * point[0])), ty: mean(p.map((point, i) => q[i][1] - s * point[1])) };
    const { w: width, h: height, mask } = refHairMask(img, ref);
    const n = width * height;
    const luminance = new Float32Array(n);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const xx = ref.crop[0] + (ref.mirror ? width - 1 - x : x), yy = ref.crop[1] + y;
      const i = (yy * img.w + xx) * 3;
      luminance[y * width + x] = (0.2126 * img.rgb[i] + 0.7152 * img.rgb[i + 1] + 0.0722 * img.rgb[i + 2]) / 255;
    }
    const lm = view.landmarks;
    const ears = ['earTopL', 'earTopR'].map(k => lm[k]).filter(Boolean);
    const earY = view.name === 'front' || view.name === 'back' ? mean(ears.map(p => p.y)) : lm.earTop.y;
    const image: ImageFields = {
      source: 'photograph', width, height, unit: Math.abs(lm.chin.y - earY) / s,
      earY: (earY - fit.ty) / s, centerX: (mean(ears.map(p => p.x)) - fit.tx) / s,
      mask, luminance, directionX: new Float32Array(n), directionY: new Float32Array(n),
      clarity: new Float32Array(n), lockId: new Int32Array(n).fill(-1),
    };
    const features = referenceFeatures(image, view.name);
    if (flowRegions) {
      const region = flowRegions[viewKeys[view.name]];
      if (!region) throw new Error(`Missing reference flow exclusion for ${view.name}`);
      applyFlowRegion(image, region, ref.mirror ?? false);
    }
    return { view, fit, features };
  });
}
export type PreparedReference = ReturnType<typeof prepareReferences>[number];

export function nativeRaster(raster: Raster, reference: PreparedReference): ImageFields {
  const { image } = reference.features;
  const { width, height } = image, n = width * height;
  const mask = new Uint8Array(n), directionX = new Float32Array(n), directionY = new Float32Array(n), lockId = new Int32Array(n).fill(-1);
  const { s, tx, ty } = reference.fit;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const px = Math.floor((x + 0.5) * s + tx), py = Math.floor((y + 0.5) * s + ty);
    if (px < 0 || py < 0 || px >= raster.width || py >= raster.height) continue;
    const at = py * raster.width + px, i = y * width + x;
    mask[i] = raster.hairMask[at];
    directionX[i] = raster.directionX[at]; directionY[i] = raster.directionY[at]; lockId[i] = raster.lockId[at];
  }
  return { ...image, source: 'cards', mask, directionX, directionY, lockId, clarity: new Float32Array(n), luminance: new Float32Array(n) };
}

export function baldRaster(context: Context, hair: ReturnType<typeof prepareHair>, view: CaptureView) {
  const empty = { ...hair, compiled: { ...hair.compiled, mesh: allocateCompiledHairMesh(0, 0) } };
  return rasterView(context.head, empty, context.atlas, view);
}

/** Uniform physical shell over the preset's scalp zone, at the measured reference contour height above the bald head. */
export function helmet(context: Context, preset: HairPresetV2, hair: ReturnType<typeof prepareHair>, references: PreparedReference[]) {
  const heights: number[] = [];
  for (const ref of references) {
    const bald = baldRaster(context, hair, ref.view);
    const native = nativeRaster({ ...bald, hairMask: bald.silhouetteMask }, ref);
    const headBoundary = boundary(native.mask, native.width, native.height);
    const { image } = ref.features;
    for (const i of ref.features.boundary) {
      if (native.mask[i] || Math.floor(i / image.width) > image.earY || !headBoundary.length) continue;
      const x = i % image.width, y = Math.floor(i / image.width);
      let distance = Infinity;
      for (const j of headBoundary) distance = Math.min(distance, Math.hypot(x - j % image.width, y - Math.floor(j / image.width)));
      heights.push(distance / image.unit * context.head.fit.height * 0.55);
    }
  }
  if (!heights.length) throw new Error('Cannot measure helmet height from the reference');
  const height = mean(heights), { head } = context;
  const cfg = preset.useCustomScalpSurface && preset.scalpSurface ? preset.scalpSurface : defaultWebBustScalpSurface();
  const keep = head.vertices.map(p => {
    const web = { x: -(p[0] - head.fit.offset[0]) / head.fit.scale[0], y: (p[1] - head.fit.offset[1]) / head.fit.scale[1], z: (p[2] - head.fit.offset[2]) / head.fit.scale[2] };
    const uv = worldToScalpUv(web, cfg);
    return sampleScalpFields(preset.scalpFields, uv.x, uv.y).follicleMask >= 0.5;
  });
  const indices: number[] = [];
  for (let i = 0; i < head.indices.length; i += 3) {
    const triangle = head.indices.slice(i, i + 3);
    if (triangle.some(v => keep[v])) indices.push(...triangle);
  }
  const mesh = allocateCompiledHairMesh(head.vertices.length, indices.length);
  mesh.indices.set(indices);
  head.vertices.forEach((p, i) => {
    const dx = p[0] - head.fit.offset[0], dy = p[1] - head.fit.chinY - head.fit.height * 0.55, dz = p[2] - head.fit.offset[2];
    const length = Math.hypot(dx, dy, dz);
    mesh.positions.set([p[0] + dx / length * height, p[1] + dy / length * height, p[2] + dz / length * height], i * 3);
    mesh.uv0.set([0.5, 0, 1, 40], i * 4);
  });
  return { height, hair: { ...hair, compiled: { ...hair.compiled, mesh }, cardByTriangle: new Int32Array(indices.length / 3), lockIds: [1] } };
}

export function scoreView(image: ImageFields, reference: PreparedReference, anchor: Anchor, unclamped = false) {
  const raw = rawTerms(image, reference.features);
  const unclampedTerms = normalizeTerms(raw.values, anchor, true, true);
  const terms = normalizeTerms(raw.values, anchor, reference.features.detail, unclamped);
  return { raw, terms, unclampedTerms, score: weightedScore(terms), disabledReason: reference.features.detail ? null : `Reference head ${reference.features.image.unit.toFixed(2)} px is below 150 px` };
}

export function aggregateStyle(scores: number[]) { return mean(scores) - Math.sqrt(mean(scores.map(score => (score - mean(scores)) ** 2))); }
export function aggregateTotal(scores: number[]) { return scores.length && scores.every(score => score > 0) ? scores.length / scores.reduce((sum, score) => sum + 1 / score, 0) : 0; }
export function acceptsCandidate(previous: number[], next: number[]) {
  return previous.length === next.length && next.every((score, i) => score >= previous[i] - 0.02) && aggregateTotal(next) > aggregateTotal(previous);
}

export function evaluatePreset(context: Context, preset: HairPresetV2, references: PreparedReference[],
  anchors: Record<string, Anchor>, shippedBySeed: Record<string, GuardMeasurements>, offsets = [0, 1, 2],
  output?: { onView?: (image: ImageFields, reference: PreparedReference, seed: number) => void; proxy?: boolean }) {
  const seeds = offsets.map(offset => {
    const started = performance.now();
    const seeded = { ...preset, seed: preset.seed + offset };
    const hair = prepareHair(seeded, context.head);
    const rasters = references.map(ref => rasterView(context.head, hair, context.atlas, ref.view));
    const guards = checkGuards(measureGuards(context, hair, seeded, rasters), shippedBySeed[String(offset)]);
    const views = references.map((ref, i) => {
      const image = nativeRaster(rasters[i], ref);
      const result = scoreView(image, ref, anchors[ref.view.name]);
      output?.onView?.(image, ref, seeded.seed);
      return { ...result, ...(output?.proxy ? { proxy: domeSmoothness(hair, rasters[i]) } : {}) };
    });
    return { seed: seeded.seed, views, guards, score: guards.pass ? mean(views.map(view => view.score)) : 0, seconds: (performance.now() - started) / 1000 };
  });
  return { seeds, score: Math.max(0, aggregateStyle(seeds.map(seed => seed.score))) };
}
