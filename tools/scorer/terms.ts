import { blurThreshold, contourProfile, findLockTips, outerContour, type LockTip } from '../parity/lockTips';

export const TERM_NAMES = ['outline', 'tips', 'flow', 'lockSize'] as const;
export type TermName = typeof TERM_NAMES[number];
export type TermValues = Record<TermName, number | null>;
export interface ImageFields {
  source: 'cards' | 'photograph';
  width: number;
  height: number;
  unit: number;
  earY: number;
  centerX: number;
  mask: Uint8Array;
  directionX: Float32Array;
  directionY: Float32Array;
  clarity: Float32Array;
  flowWeights?: Float32Array;
  flowZones?: Uint8Array;
  lockId: Int32Array;
  luminance: Float32Array;
}
export interface ScanLine { zone: string; pixels: number[]; grooves: number }
export interface ReferenceFeatures { image: ImageFields; tips: LockTip[]; lines: ScanLine[]; detail: boolean; boundary: number[] }
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const mean = (xs: number[]) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
export function percentile(xs: number[], q: number) {
  if (!xs.length) return 0;
  const sorted = xs.slice().sort((a, b) => a - b);
  return sorted[Math.round(q * (sorted.length - 1))];
}

/** Separable Gaussian with an image-edge clamp. Used at the same native reference resolution for both sensors. */
export function blur(input: Float32Array, width: number, height: number, sigma: number) {
  const radius = Math.ceil(sigma * 2.5);
  const weights = Array.from({ length: 2 * radius + 1 }, (_, i) => Math.exp(-((i - radius) ** 2) / (2 * sigma ** 2)));
  const total = weights.reduce((a, b) => a + b, 0);
  const tmp = new Float32Array(input.length), output = new Float32Array(input.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let v = 0;
    for (let k = -radius; k <= radius; k++) v += input[y * width + Math.max(0, Math.min(width - 1, x + k))] * weights[k + radius];
    tmp[y * width + x] = v / total;
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let v = 0;
    for (let k = -radius; k <= radius; k++) v += tmp[Math.max(0, Math.min(height - 1, y + k)) * width + x] * weights[k + radius];
    output[y * width + x] = v / total;
  }
  return output;
}

export function tensorDirections(image: ImageFields) {
  const { width: w, height: h, unit, luminance, mask } = image;
  const light = blur(luminance, w, h, Math.max(0.5, unit * 0.008));
  const xx = new Float32Array(mask.length), xy = xx.slice(), yy = xx.slice();
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!mask[i] || !mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w]) continue;
    const gx = (light[i + 1] - light[i - 1]) * 0.5, gy = (light[i + w] - light[i - w]) * 0.5;
    xx[i] = gx * gx; xy[i] = gx * gy; yy[i] = gy * gy;
  }
  const a = blur(xx, w, h, Math.max(1, unit * 0.04));
  const b = blur(xy, w, h, Math.max(1, unit * 0.04));
  const c = blur(yy, w, h, Math.max(1, unit * 0.04));
  for (let i = 0; i < mask.length; i++) {
    const trace = a[i] + c[i];
    if (!mask[i] || trace <= 1e-8) continue;
    const angle = 0.5 * Math.atan2(2 * b[i], a[i] - c[i]) + Math.PI / 2;
    image.directionX[i] = Math.cos(angle);
    image.directionY[i] = Math.sin(angle);
    image.clarity[i] = Math.hypot(a[i] - c[i], 2 * b[i]) / trace;
  }
}

export function boundary(mask: Uint8Array, w: number, h: number) {
  const result: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (mask[i] && (x === 0 || y === 0 || x === w - 1 || y === h - 1 || !mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w])) result.push(i);
  }
  return result;
}

function contourDistance(a: number[], b: number[], width: number) {
  if (!a.length || !b.length) return Infinity;
  return percentile(a.map(i => {
    const x = i % width, y = Math.floor(i / width);
    let distance = Infinity;
    for (const j of b) distance = Math.min(distance, (x - j % width) ** 2 + (y - Math.floor(j / width)) ** 2);
    return Math.sqrt(distance);
  }), 0.9);
}

export function tipsOf(image: ImageFields) {
  const { mask, width, height, unit, earY, centerX } = image;
  const smooth = blurThreshold(mask, width, height, 0.5);
  const panel = new Uint8Array(mask.length).fill(1);
  return findLockTips(contourProfile(smooth, panel, width, height, centerX, earY), unit, earY, Math.max(2, 0.03 * unit)).tips;
}

/** Maximum-cardinality one-to-one matching, traversing closest outline positions first. */
export function matchTips(render: LockTip[], reference: LockTip[], image: ImageFields) {
  const contour = outerContour(image.mask, image.width, image.height);
  const arc = new Float64Array(contour.length);
  for (let i = 1; i < contour.length; i++) arc[i] = arc[i - 1] + Math.hypot(contour[i][0] - contour[i - 1][0], contour[i][1] - contour[i - 1][1]);
  const perimeter = arc[arc.length - 1] + (contour.length ? Math.hypot(contour[0][0] - contour[contour.length - 1][0], contour[0][1] - contour[contour.length - 1][1]) : 0);
  const location = (tip: LockTip) => {
    let best = Infinity, at = 0;
    for (let i = 0; i < contour.length; i++) {
      const distance = (tip.x - contour[i][0]) ** 2 + (tip.y - contour[i][1]) ** 2;
      if (distance < best) { best = distance; at = i; }
    }
    return { arc: arc[at], distance: Math.sqrt(best) / image.unit };
  };
  const r = render.map(location), f = reference.map(location);
  const pairs = r.map(a => f.map(b => a.distance > 0.15 ? Infinity : Math.min(Math.abs(a.arc - b.arc), perimeter - Math.abs(a.arc - b.arc)) / image.unit));
  const owner = new Int32Array(reference.length).fill(-1);
  function augment(i: number, visited: Uint8Array): boolean {
    const candidates = pairs[i].map((distance, j) => ({ distance, j })).filter(p => p.distance <= 0.15).sort((a, b) => a.distance - b.distance || a.j - b.j);
    for (const { j } of candidates) {
      if (visited[j]) continue;
      visited[j] = 1;
      if (owner[j] < 0 || augment(owner[j], visited)) { owner[j] = i; return true; }
    }
    return false;
  }
  for (let i = 0; i < render.length; i++) augment(i, new Uint8Array(reference.length));
  return Array.from(owner, (i, j) => ({ i, j })).filter(p => p.i >= 0);
}

function referenceLines(image: ImageFields, view: string): ScanLine[] {
  const { width: w, height: h, unit, mask, earY, directionX: dx, directionY: dy } = image;
  const light = blur(image.luminance, w, h, Math.max(0.5, unit * 0.012));
  const step = Math.max(3, Math.round(unit * 0.12));
  const half = Math.max(2, Math.round(unit * 0.3));
  const lines: ScanLine[] = [];
  for (let y = step; y < h - step; y += step) for (let x = step; x < w - step; x += step) {
    const center = y * w + x;
    if (!mask[center] || image.clarity[center] < 0.25) continue;
    const pixels: number[] = [];
    for (let t = -half; t <= half; t++) {
      const px = Math.round(x - dy[center] * t), py = Math.round(y + dx[center] * t);
      if (px < 0 || py < 0 || px >= w || py >= h || !mask[py * w + px]) { if (t <= 0) pixels.length = 0; else break; }
      else if (pixels[pixels.length - 1] !== py * w + px) pixels.push(py * w + px);
    }
    if (pixels.length < unit * 0.2) continue;
    const values = pixels.map(i => light[i]);
    const contrast = Math.max(...values) - Math.min(...values);
    let grooves = 0, last = -Infinity;
    const radius = Math.max(1, Math.round(unit * 0.02));
    for (let k = radius; k < pixels.length - radius; k++) {
      if (values[k] > values[k - 1] || values[k] >= values[k + 1] || k - last < radius) continue;
      const left = Math.max(...values.slice(k - radius, k));
      const right = Math.max(...values.slice(k + 1, k + radius + 1));
      if (Math.min(left, right) - values[k] >= Math.max(0.008, contrast * 0.1)) { grooves++; last = k; }
    }
    lines.push({ zone: view === 'back' ? 'back' : y < earY ? 'top' : 'sides', pixels, grooves });
  }
  return lines;
}

export function referenceFeatures(image: ImageFields, view: string): ReferenceFeatures {
  tensorDirections(image);
  return { image, tips: tipsOf(image), lines: referenceLines(image, view), detail: image.unit >= 150, boundary: boundary(image.mask, image.width, image.height) };
}

function fragments(image: ImageFields) {
  const { mask, lockId: ids, width: w, height: h } = image;
  const seen = new Uint8Array(mask.length), pieces = new Map<number, number>();
  const queue = new Int32Array(mask.length);
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || seen[i] || ids[i] < 0) continue;
    let start = 0, end = 1;
    queue[0] = i; seen[i] = 1;
    while (start < end) {
      const p = queue[start++], x = p % w, y = Math.floor(p / w);
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!seen[j] && mask[j] && ids[j] === ids[i]) { seen[j] = 1; queue[end++] = j; }
      }
    }
    // A component must occupy at least one native reference pixel to contribute a visible fragment.
    pieces.set(ids[i], (pieces.get(ids[i]) ?? 0) + 1);
  }
  return mean([...pieces.values()]);
}

export function rawTerms(render: ImageFields, reference: ReferenceFeatures) {
  const ref = reference.image;
  let intersection = 0, union = 0, referenceArea = 0;
  for (let i = 0; i < ref.mask.length; i++) {
    intersection += Number(Boolean(render.mask[i] && ref.mask[i]));
    union += Number(Boolean(render.mask[i] || ref.mask[i]));
    referenceArea += ref.mask[i];
  }
  const iou = intersection / Math.max(1, union);
  const rb = boundary(render.mask, render.width, render.height);
  const contour = Math.max(contourDistance(rb, reference.boundary, render.width), contourDistance(reference.boundary, rb, render.width)) / ref.unit;
  const outline = (0.15 * iou + 0.20 * Math.exp(-contour / 0.15)) / 0.35;
  const tips = tipsOf(render), pairs = matchTips(tips, reference.tips, ref);
  const f1 = tips.length + reference.tips.length ? 2 * pairs.length / (tips.length + reference.tips.length) : 1;
  const shapes = pairs.map(({ i, j }) => {
    const a = tips[i], b = reference.tips[j];
    return Math.exp(-Math.abs(a.width - b.width) / Math.max(b.width, 1 / ref.unit) - Math.abs(a.depth - b.depth) / Math.max(b.depth, 1 / ref.unit));
  });
  let agreement = 0, weight = 0;
  const zoneWeights = new Float64Array(5), zoneAgreement = new Float64Array(5);
  for (let i = 0; i < ref.mask.length; i++) {
    if (!ref.mask[i]) continue;
    const c = (ref.flowWeights ?? ref.clarity)[i];
    const zone = ref.flowZones?.[i] ?? 0;
    weight += c;
    zoneWeights[zone] += c;
    if (!render.mask[i] || Math.hypot(render.directionX[i], render.directionY[i]) < 0.5) continue;
    const renderLength = Math.hypot(render.directionX[i], render.directionY[i]);
    const refLength = Math.hypot(ref.directionX[i], ref.directionY[i]);
    if (!refLength) continue;
    const dot = Math.max(-1, Math.min(1, (render.directionX[i] * ref.directionX[i] + render.directionY[i] * ref.directionY[i]) / (renderLength * refLength)));
    // Axial directions have no sign. cos(2 delta) is 1 aligned, -1 perpendicular, and has random expectation 0.
    const contribution = c * (2 * dot * dot - 1);
    agreement += contribution;
    zoneAgreement[zone] += contribution;
  }
  const zones = new Map<string, number[]>();
  const photographedLines = render.source === 'photograph' ? referenceLines(render, '') : [];
  let lineIndex = 0;
  for (const line of reference.lines) {
    let changes = 0, prev = -1, visible = 0;
    for (const p of line.pixels) {
      if (!render.mask[p] || render.lockId[p] < 0) { prev = -1; continue; }
      const id = render.lockId[p];
      visible++;
      if (prev >= 0 && prev !== id) changes++;
      prev = id;
    }
    const expected = line.grooves;
    if (render.source === 'photograph') {
      changes = photographedLines[lineIndex]?.grooves ?? 0;
      visible = line.pixels.filter(p => render.mask[p]).length;
    }
    lineIndex++;
    const similarity = Math.exp(-Math.abs(changes - expected) / Math.max(1, expected)) * visible / line.pixels.length;
    const values = zones.get(line.zone) ?? [];
    values.push(similarity); zones.set(line.zone, values);
  }
  // The image supplies groove spacing. Only a geometric lock-ID image supplies disconnected pieces of one lock.
  const fragmentCount = render.source === 'photograph' ? 1 : fragments(render);
  const size = mean([...zones.values()].map(mean)) / Math.max(1, fragmentCount);
  return {
    values: { outline, tips: f1 * (pairs.length ? mean(shapes) : Number(!tips.length && !reference.tips.length)), flow: weight ? agreement / weight : 0, lockSize: size },
    iou, contourP90: contour, overCoverage: (union - referenceArea) / Math.max(1, referenceArea),
    tips: { render: tips.length, reference: reference.tips.length, matched: pairs.length, f1 },
    fragmentCount, zones: Object.fromEntries([...zones].map(([zone, xs]) => [zone, mean(xs)])),
    flowByZone: Object.fromEntries(['top', 'sides', 'back', 'fade', 'nape'].map((name, i) => [name,
      { weight: zoneWeights[i], agreement: zoneWeights[i] ? zoneAgreement[i] / zoneWeights[i] : null }])),
  };
}

export interface Anchor { helmet: Record<TermName, number>; reference: Record<TermName, number> }
export function normalizeTerms(raw: Record<TermName, number>, anchor: Anchor, detail: boolean, unclamped = false): TermValues {
  return Object.fromEntries(TERM_NAMES.map(name => {
    if (name !== 'outline' && !detail) return [name, null];
    const range = anchor.reference[name] - anchor.helmet[name];
    if (!(range > 1e-6)) throw new Error(`Degenerate frozen anchor for ${name}`);
    const value = (raw[name] - anchor.helmet[name]) / range;
    return [name, unclamped ? value : clamp01(value)];
  })) as TermValues;
}

export function weightedScore(terms: TermValues) {
  const weights = { outline: 0.35, tips: 0.25, flow: 0.20, lockSize: 0.20 };
  let sum = 0, weight = 0;
  for (const name of TERM_NAMES) if (terms[name] !== null) { sum += weights[name] * terms[name]!; weight += weights[name]; }
  return weight ? sum / weight : 0;
}
