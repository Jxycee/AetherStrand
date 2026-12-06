import fs from 'node:fs';
import { atlasTileForCard, cardAtlasLayout } from 'file:///C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2/src/v2/cardAtlas';
import { sampleScalpFields, worldToScalpUv, defaultWebBustScalpSurface } from 'file:///C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2/src/v2/scalpFields';
import { compileHairPresetV2, type CompiledGuideCurve, type HairPresetV2 } from 'file:///C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2/src/v2/universalCompiler';
import { decodePng } from 'file:///C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2/tools/cards/png';
import { computeHeadFit, fitMeshToHead, HeadSurface, measureLandmarks, pushOutOfHead, readHeadObj, type Vec3 } from 'file:///C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2/tools/scorer/head';

type Point = { x: number; y: number };
export interface CaptureView {
  name: string;
  width: number;
  height: number;
  yawDeg: number;
  worldToClip: number[];
  landmarks: Record<string, Point>;
  mask: string;
  silhouetteMask: string;
}

interface DrawGroup { indices: Uint32Array; paint: boolean }
interface AvatarDraw { head: boolean; positions: Float32Array; scalp: Float32Array; groups: DrawGroup[] }

export function loadHead(objPath: string, renderPath: string) {
  const { vertices, indices } = readHeadObj(objPath);
  const data = fs.readFileSync(renderPath);
  let offset = 0;
  const uint = () => { const value = data.readUInt32LE(offset); offset += 4; return value; };
  const float = () => { const value = data.readFloatLE(offset); offset += 4; return value; };
  const bool = () => data.readUInt8(offset++) !== 0;
  if (uint() !== 1) throw new Error('Unsupported Unity head export');
  const windingSign = float();
  const headToWorld = Array.from({ length: 16 }, float);
  const fitPoints = Array.from({ length: uint() }, (): Vec3 => [float(), float(), float()]);
  const draws: AvatarDraw[] = [];
  const drawCount = uint();
  for (let draw = 0; draw < drawCount; draw++) {
    const head = bool();
    const n = uint();
    const positions = new Float32Array(n * 3), scalp = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i += 3) {
      positions[i] = float(); positions[i + 1] = float(); positions[i + 2] = float();
      scalp[i] = float(); scalp[i + 1] = float(); scalp[i + 2] = float();
      // The source skin UV is included in the camera export for shader diagnostics.
      float(); float();
    }
    const groups: DrawGroup[] = [];
    const subMeshes = uint();
    for (let i = 0; i < subMeshes; i++) {
      const paint = bool();
      groups.push({ paint, indices: Uint32Array.from({ length: uint() }, uint) });
    }
    draws.push({ head, positions, scalp, groups });
  }
  if (offset !== data.length || !draws.some(draw => draw.head)) throw new Error('Invalid Unity head export');
  const fit = computeHeadFit(fitPoints);
  return { vertices, indices, headToWorld, draws, fit, surface: new HeadSurface(vertices, indices, windingSign), landmarks: measureLandmarks(vertices, fit) };
}

type Head = ReturnType<typeof loadHead>;
type Projected = { x: number; y: number; q: number; clipZ: number; clip: [number, number, number, number] };

function mulPoint(m: readonly number[], x: number, y: number, z: number): [number, number, number, number] {
  return [
    m[0] * x + m[1] * y + m[2] * z + m[3],
    m[4] * x + m[5] * y + m[6] * z + m[7],
    m[8] * x + m[9] * y + m[10] * z + m[11],
    m[12] * x + m[13] * y + m[14] * z + m[15],
  ];
}

function viewport(clip: Projected['clip'], width: number, height: number): Projected {
  const [cx, cy, cz, cw] = clip;
  return { x: (1 + cx / cw) * 0.5 * width, y: (1 - cy / cw) * 0.5 * height, q: 1 / cw, clipZ: cz / cw, clip };
}

function project(view: CaptureView, x: number, y: number, z: number): Projected {
  return viewport(mulPoint(view.worldToClip, x, y, z), view.width, view.height);
}

export function projectHeadLandmarks(head: Head, view: CaptureView) {
  const projected = (p: Vec3) => {
    const [x, y, z] = mulPoint(head.headToWorld, ...p);
    return project(view, x, y, z);
  };
  const lm = head.landmarks;
  const ta = projected(lm.topA), tb = projected(lm.topB), la = projected(lm.lobeA), lb = projected(lm.lobeB);
  const aNear = 1 / ta.q + 1 / la.q < 1 / tb.q + 1 / lb.q;
  const aLeft = ta.x + la.x < tb.x + lb.x;
  return {
    chin: projected(lm.chin),
    earTop: aNear ? ta : tb, earLobe: aNear ? la : lb,
    earTopL: aLeft ? ta : tb, earTopR: aLeft ? tb : ta,
    earLobeL: aLeft ? la : lb, earLobeR: aLeft ? lb : la,
  };
}

function projectVertices(view: CaptureView, positions: Float32Array, transform?: readonly number[]) {
  const points: Projected[] = [];
  for (let i = 0; i < positions.length; i += 3) {
    let x = positions[i], y = positions[i + 1], z = positions[i + 2];
    if (transform) [x, y, z] = mulPoint(transform, x, y, z);
    points.push(project(view, x, y, z));
  }
  return points;
}

type Varyings = { x: number; y: number; pixel: number; q: number; u: number; v: number; w: number };
type TriangleSample = (a: Projected, b: Projected, c: Projected, attrs: readonly number[], visit: (p: Varyings, dx: Varyings, dy: Varyings) => void) => void;
const edge = (a: Point, b: Point, x: number, y: number) => (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
const topLeft = (a: Point, b: Point) => b.y < a.y || (a.y === b.y && b.x > a.x);

function triangleRaster(width: number, height: number): TriangleSample {
  const draw: TriangleSample = (a, b, c, attrs, visit) => {
    const area = edge(a, b, c.x, c.y);
    if (area === 0 || !Number.isFinite(area)) return;
    const ccw = area > 0;
    const tlA = ccw ? topLeft(b, c) : topLeft(c, b);
    const tlB = ccw ? topLeft(c, a) : topLeft(a, c);
    const tlC = ccw ? topLeft(a, b) : topLeft(b, a);
    const minX = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x) - 0.5));
    const maxX = Math.min(width - 1, Math.floor(Math.max(a.x, b.x, c.x) - 0.5));
    const minY = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y) - 0.5));
    const maxY = Math.min(height - 1, Math.floor(Math.max(a.y, b.y, c.y) - 0.5));
    const du = (b.y - c.y) / area, dv = (c.y - a.y) / area;
    const eu = (c.x - b.x) / area, ev = (a.x - c.x) / area;
    const sample = (x: number, y: number, alpha: number, beta: number): Varyings => {
      const wa = alpha * a.q, wb = beta * b.q, wc = (1 - alpha - beta) * c.q;
      const q = wa + wb + wc;
      return {
        x, y, pixel: y * width + x, q,
        u: (wa * attrs[0] + wb * attrs[3] + wc * attrs[6]) / q,
        v: (wa * attrs[1] + wb * attrs[4] + wc * attrs[7]) / q,
        w: (wa * attrs[2] + wb * attrs[5] + wc * attrs[8]) / q,
      };
    };
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const wa = edge(b, c, x + 0.5, y + 0.5) / area;
        const wb = edge(c, a, x + 0.5, y + 0.5) / area;
        const wc = edge(a, b, x + 0.5, y + 0.5) / area;
        if (wa < 0 || wb < 0 || wc < 0 || (wa === 0 && !tlA) || (wb === 0 && !tlB) || (wc === 0 && !tlC)) continue;
        if (wa * a.clipZ + wb * b.clipZ + wc * c.clipZ < -1 || wa * a.clipZ + wb * b.clipZ + wc * c.clipZ > 1) continue;
        const stepX = x % 2 === 0 ? 1 : -1, stepY = y % 2 === 0 ? 1 : -1;
        visit(sample(x, y, wa, wb), sample(x + stepX, y, wa + stepX * du, wb + stepX * dv),
          sample(x, y + stepY, wa + stepY * eu, wb + stepY * ev));
      }
    }
  };
  return (a, b, c, attrs, visit) => {
    const nearDistance = (p: Projected) => p.clip[2] + p.clip[3];
    if (nearDistance(a) >= 0 && nearDistance(b) >= 0 && nearDistance(c) >= 0) {
      draw(a, b, c, attrs, visit);
      return;
    }
    // Clip in homogeneous space before dividing by W so occluders that cross the near plane still supply depth.
    const corners = [a, b, c], polygon: { point: Projected; attrs: number[] }[] = [];
    for (let i = 0; i < corners.length; i++) {
      const next = (i + 1) % corners.length;
      const from = corners[i], to = corners[next];
      const d0 = nearDistance(from), d1 = nearDistance(to);
      const at = i * 3, toAt = next * 3;
      if (d0 >= 0) polygon.push({ point: from, attrs: attrs.slice(at, at + 3) });
      if ((d0 < 0) === (d1 < 0)) continue;
      const t = d0 / (d0 - d1);
      const clip = from.clip.map((v, k) => lerp(v, to.clip[k], t)) as Projected['clip'];
      polygon.push({
        point: viewport(clip, width, height),
        attrs: [lerp(attrs[at], attrs[toAt], t), lerp(attrs[at + 1], attrs[toAt + 1], t), lerp(attrs[at + 2], attrs[toAt + 2], t)],
      });
    }
    for (let i = 1; i + 1 < polygon.length; i++) {
      const [first, second, third] = [polygon[0], polygon[i], polygon[i + 1]];
      draw(first.point, second.point, third.point, [...first.attrs, ...second.attrs, ...third.attrs], visit);
    }
  };
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const frac = (v: number) => v - Math.floor(v);
const smooth01 = (v: number) => v * v * (3 - 2 * v);
const smoothstep = (a: number, b: number, x: number) => smooth01(clamp01((x - a) / (b - a)));
const round16 = (x: number) => {
  // The Unity mask is stored in RGBAHalf. Its authored values are unsigned, finite and at most one.
  const step = 2 ** Math.max(-24, Math.floor(Math.log2(x)) - 10);
  return Math.round(x / step) * step;
};

interface Mip { width: number; height: number; texels: Float32Array }
function mipChain(first: Mip) {
  const mips = [first];
  for (let prev = first; prev.width > 1 || prev.height > 1;) {
    const width = Math.max(1, prev.width >>> 1), height = Math.max(1, prev.height >>> 1);
    const texels = new Float32Array(width * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const a = 2 * y * prev.width + 2 * x;
      const dx = prev.width > 1 ? 1 : 0, dy = prev.height > 1 ? prev.width : 0;
      texels[y * width + x] = (prev.texels[a] + prev.texels[a + dx] + prev.texels[a + dy] + prev.texels[a + dx + dy]) * 0.25;
    }
    prev = { width, height, texels };
    mips.push(prev);
  }
  return mips;
}

function bilinear({ width, height, texels }: Mip, u: number, v: number, repeatU: boolean) {
  const x = (repeatU ? frac(u) : clamp01(u)) * width - 0.5;
  const y = clamp01(v) * height - 0.5;
  const xi = Math.floor(x), yi = Math.floor(y);
  const x0 = repeatU ? (xi + width) % width : Math.max(0, xi);
  const x1 = repeatU ? (xi + 1) % width : Math.min(width - 1, xi + 1);
  const y0 = Math.max(0, yi) * width, y1 = Math.min(height - 1, yi + 1) * width;
  return lerp(lerp(texels[y0 + x0], texels[y0 + x1], x - xi), lerp(texels[y1 + x0], texels[y1 + x1], x - xi), y - yi);
}

function trilinear(mips: Mip[], u: number, v: number, lod: number, repeatU = false) {
  const mip = Math.min(mips.length - 1, Math.max(0, lod));
  const lower = Math.floor(mip), upper = Math.min(lower + 1, mips.length - 1);
  return lerp(bilinear(mips[lower], u, v, repeatU), bilinear(mips[upper], u, v, repeatU), mip - lower);
}

function lodFromDerivatives(p: Varyings, dx: Varyings, dy: Varyings, width: number, height: number) {
  return 0.5 * Math.log2(Math.max(1,
    ((dx.u - p.u) * width) ** 2 + ((dx.v - p.v) * height) ** 2,
    ((dy.u - p.u) * width) ** 2 + ((dy.v - p.v) * height) ** 2));
}

export function loadAtlas(path: string) {
  const layout = cardAtlasLayout();
  const { w, h, rgb } = decodePng(fs.readFileSync(path));
  if (w !== layout.size || h !== layout.size) throw new Error('Atlas dimensions differ from the material layout');
  const texels = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) texels[y * w + x] = rgb[((h - 1 - y) * w + x) * 3] / 255;
  return { layout, mips: mipChain({ width: w, height: h, texels }) };
}

type Atlas = ReturnType<typeof loadAtlas>;

function fieldPaint(preset: HairPresetV2, webToMm: number) {
  const ap = preset.appearance;
  const orDefault = (value: number | undefined, fallback: number) => value !== undefined && value >= 0 ? value : fallback;
  const start = orDefault(ap?.scalpFadeStart, 0) * webToMm;
  const full = Math.max(start + 0.01, orDefault(ap?.scalpFadeFull, preset.ribbonStyle.lengthLayerThreshold) * webToMm);
  const curve = Math.max(0.01, orDefault(ap?.scalpFadeCurve, 1));
  const edge = clamp01(preset.guideGeneration.minFollicleMask ?? 0);
  const outward = clamp01(orDefault(ap?.scalpEdgeOutward, 1));
  const softness = orDefault(ap?.scalpHairlineSoftness, 0.065);
  const fadeSoftness = orDefault(ap?.scalpFadeEdgeSoftness, 0);
  const breakup = orDefault(ap?.scalpEdgeBreakup, 0);
  let maxLengthMm = Math.max(1, start, full);
  for (const length of preset.scalpFields.length) maxLengthMm = Math.max(maxLengthMm, length * webToMm);
  const width = 256, height = 128;
  const mask = new Float32Array(width * height), lengths = new Float32Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const f = sampleScalpFields(preset.scalpFields, (x + 0.5) / width, (y + 0.5) / height);
    mask[y * width + x] = round16(f.follicleMask);
    lengths[y * width + x] = round16(clamp01(f.length * webToMm / maxLengthMm));
  }
  const maskMips = mipChain({ width, height, texels: mask });
  const lengthMips = mipChain({ width, height, texels: lengths });
  return (p: Varyings, dx: Varyings, dy: Varyings) => {
    if (p.w < 0.5) return 0;
    const lod = lodFromDerivatives(p, dx, dy, width, height);
    let m = trilinear(maskMips, p.u, p.v, lod, true);
    if (breakup > 0) {
      const u = p.u * 64, v = p.v * 24;
      const noise = wrappedNoise(u, v, 64) * 0.65 + wrappedNoise(u * 2 + 17, v * 2 + 17, 128) * 0.35;
      m = clamp01(m + (noise - 0.5) * 2 * breakup * clamp01(m * (1 - m) * 4));
    }
    if (m <= 0) return 0;
    const fade = smoothstep(start, full, trilinear(lengthMips, p.u, p.v, lod, true) * maxLengthMm);
    const s = Math.max(0.005, fadeSoftness > 0 ? lerp(fadeSoftness, softness, fade) : softness);
    const lo = clamp01(edge - s * outward), hi = clamp01(edge + s * (1 - outward));
    const weight = hi <= lo ? Number(m >= edge) : smoothstep(lo, hi, m);
    return weight * fade ** curve * clamp01(p.w);
  };
}

function wrappedNoise(u: number, v: number, period: number) {
  const hash = (x: number, y: number) => {
    const f = Math.fround;
    x = frac(f(f(x) * f(123.34))); y = frac(f(f(y) * f(456.21)));
    const d = f(f(x * f(x + f(45.32))) + f(y * f(y + f(45.32))));
    return frac(f(f(x + d) * f(y + d)));
  };
  const x = Math.floor(u), y = Math.floor(v), a = ((x % period) + period) % period, b = (a + 1) % period;
  return lerp(lerp(hash(a, y), hash(b, y), smooth01(frac(u))),
    lerp(hash(a, y + 1), hash(b, y + 1), smooth01(frac(u))), smooth01(frac(v)));
}

export function prepareHair(preset: HairPresetV2, head: Head) {
  const emitted: CompiledGuideCurve[] = [];
  const compiled = compileHairPresetV2(preset, curve => { if (curve.points.length >= 2) emitted.push(curve); });
  const { mesh, guides } = compiled;
  fitMeshToHead(mesh, head.fit);
  const push = pushOutOfHead(head.surface, mesh.positions, 0.003);
  const parentIds = new Map(guides.map((guide, i) => [guide, i + 1]));
  const cardByTriangle = new Int32Array(mesh.indices.length / 3);
  let lastVertex = -1, card = -1;
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const a = mesh.indices[i], b = mesh.indices[i + 1], c = mesh.indices[i + 2];
    if (Math.min(a, b, c) > lastVertex) card++;
    lastVertex = Math.max(lastVertex, a, b, c);
    cardByTriangle[i / 3] = card;
  }
  if (card + 1 !== emitted.length) throw new Error(`Card geometry has ${card + 1} groups for ${emitted.length} emitted curves`);
  const lockIds = emitted.map(curve => curve.parentIndex >= 0 ? curve.parentIndex + 1 : parentIds.get(curve)!);
  if (lockIds.some(id => !Number.isInteger(id))) throw new Error('Emitted card has no guide ID');
  const [sx, sy, sz] = head.fit.scale;
  const matrix = head.headToWorld;
  const webToMm = 1000 * (sx * Math.hypot(matrix[0], matrix[4], matrix[8]) + sy * Math.hypot(matrix[1], matrix[5], matrix[9])
    + sz * Math.hypot(matrix[2], matrix[6], matrix[10])) / 3;
  return { compiled, push, cardByTriangle, lockIds, paint: fieldPaint(preset, webToMm) };
}

export interface Raster {
  width: number;
  height: number;
  hairMask: Uint8Array;
  silhouetteMask: Uint8Array;
  cardMask: Uint8Array;
  coreMask: Uint8Array;
  paintMask: Uint8Array;
  directionX: Float32Array;
  directionY: Float32Array;
  lockId: Int32Array;
  frontTriangle: Int32Array;
  alphaLayers: Uint16Array;
}

function rasterAvatar(head: Head, view: CaptureView, triangle: TriangleSample, paint: ReturnType<typeof fieldPaint>) {
  const n = view.width * view.height;
  const depth = new Float64Array(n);
  const silhouette = new Uint8Array(n);
  const paintMask = new Uint8Array(n);
  const projected = head.draws.map(draw => projectVertices(view, draw.positions));
  const noAttrs = new Array<number>(9).fill(0);
  for (let d = 0; d < head.draws.length; d++) {
    const draw = head.draws[d], points = projected[d];
    for (const { indices } of draw.groups) for (let i = 0; i < indices.length; i += 3) {
      const a = points[indices[i]], b = points[indices[i + 1]], c = points[indices[i + 2]];
      triangle(a, b, c, noAttrs, ({ pixel, q }) => {
        if (q >= depth[pixel]) {
          depth[pixel] = q;
          silhouette[pixel] = Number(draw.head);
        }
      });
    }
  }
  for (let d = 0; d < head.draws.length; d++) {
    const draw = head.draws[d], points = projected[d];
    const uv = draw.scalp;
    for (const { paint: painted, indices } of draw.groups) {
      if (!painted) continue;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i], b = indices[i + 1], c = indices[i + 2];
        const u = a * 3, v = b * 3, w = c * 3;
        if (Math.max(uv[u + 2], uv[v + 2], uv[w + 2]) < 0.5) continue;
        const attrs = [uv[u], uv[u + 1], uv[u + 2], uv[v], uv[v + 1], uv[v + 2], uv[w], uv[w + 1], uv[w + 2]];
        triangle(points[a], points[b], points[c], attrs, (p, dx, dy) => {
          if (p.q >= depth[p.pixel] - 1e-10 && paint(p, dx, dy) >= 0.5) paintMask[p.pixel] = 1;
        });
      }
    }
  }
  return { depth, silhouette, paintMask };
}

function alphaSampler(atlas: Atlas, seed: number, layer: number) {
  const { layout, mips } = atlas;
  const tile = atlasTileForCard(layout, seed, layer);
  // Unity's atlas transform starts half a texel inside the content and ends half a texel before its far edge.
  const u0 = (tile % layout.cols) * layout.tileW + layout.padPx + 0.5;
  const v0 = Math.floor(tile / layout.cols) * layout.tileH + layout.padPx + 0.5;
  const width = layout.contentW - 1, height = layout.contentH - 1;
  return (p: Varyings, dx: Varyings, dy: Varyings) => {
    const ux = (clamp01(dx.u) - clamp01(p.u)) * width, uy = (clamp01(dy.u) - clamp01(p.u)) * width;
    const vx = (clamp01(dx.v) - clamp01(p.v)) * height, vy = (clamp01(dy.v) - clamp01(p.v)) * height;
    const lod = 0.5 * Math.log2(Math.max(1, ux * ux + vx * vx, uy * uy + vy * vy));
    // Unity's Forced On quality setting raises the atlas's imported anisotropy from 4 to 9.
    // Use the texel footprint's major axis for taps and the remaining footprint for trilinear mip choice.
    const uu = ux * ux + uy * uy, vv = vx * vx + vy * vy, uv = ux * vx + uy * vy;
    const delta = Math.hypot(uu - vv, 2 * uv);
    const major = Math.sqrt((uu + vv + delta) * 0.5), minor = Math.sqrt(Math.max(0, (uu + vv - delta) * 0.5));
    const taps = Math.ceil(Math.min(9, Math.max(1, major / Math.max(1, minor))));
    const theta = 0.5 * Math.atan2(2 * uv, uu - vv);
    const mip = Math.log2(Math.max(1, minor, major / taps));
    const majorU = major * Math.cos(theta), majorV = major * Math.sin(theta);
    const u = clamp01(p.u), v = clamp01(p.v);
    let total = 0;
    for (let i = 0; i < taps; i++) {
      const at = (i + 0.5) / taps - 0.5;
      total += trilinear(mips, (u0 + u * width + majorU * at) / layout.size, (v0 + v * height + majorV * at) / layout.size, mip);
    }
    const sampled = clamp01(total / taps * (1 + lod * 0.15));
    const coreSteps = Math.floor(p.w * 0.5);
    if (coreSteps === 0) return sampled;
    const hw = coreSteps * 0.025 * clamp01((0.95 - p.v) / 0.35);
    return Math.max(sampled, 1 - smoothstep(hw - 0.03, hw + 0.01, Math.abs(u - 0.5)));
  };
}

export function rasterView(head: Head, hair: ReturnType<typeof prepareHair>, atlas: Atlas, view: CaptureView): Raster {
  const { width, height } = view;
  const n = width * height;
  const triangle = triangleRaster(width, height);
  const { depth, silhouette, paintMask } = rasterAvatar(head, view, triangle, hair.paint);
  const coreDepth = depth.slice();
  const frontDepth = depth.slice();
  const frontTriangle = new Int32Array(n).fill(-1);
  const lockId = new Int32Array(n).fill(-1);
  const directionX = new Float32Array(n), directionY = new Float32Array(n);
  const alphaLayers = new Uint16Array(n);
  const tipsTransmittance = new Float64Array(n).fill(1);
  const cardMask = new Uint8Array(n), hairMask = new Uint8Array(n);
  const { mesh } = hair.compiled;
  const points = projectVertices(view, mesh.positions, head.headToWorld);
  const samplers: ReturnType<typeof alphaSampler>[] = [];

  const rasterCards = (core: boolean) => {
    for (let i = 0; i < mesh.indices.length; i += 3) {
      const index = i / 3, card = hair.cardByTriangle[index];
      const a = mesh.indices[i], b = mesh.indices[i + 1], c = mesh.indices[i + 2];
      const u = a * 4, v = b * 4, w = c * 4;
      const attrs = [mesh.uv0[u], mesh.uv0[u + 1], mesh.uv0[u + 3], mesh.uv0[v], mesh.uv0[v + 1], mesh.uv0[v + 3],
        mesh.uv0[w], mesh.uv0[w + 1], mesh.uv0[w + 3]];
      const sampleAlpha = samplers[card] ??= alphaSampler(atlas, mesh.uv1[u + 3], mesh.uv3[u + 3]);
      triangle(points[a], points[b], points[c], attrs, (p, dx, dy) => {
        const { pixel, q } = p;
        if (q < depth[pixel]) return;
        const alpha = sampleAlpha(p, dx, dy);
        // The one-sample depth pass resolves Golus-sharpened coverage at its midpoint, exactly the alpha cutoff.
        const coreCovered = alpha >= 0.5;
        if (core) {
          // AlphaToMask resolves the shader's coverage to one bit in the single-sample depth pass.
          if (!coreCovered) return;
          coreDepth[pixel] = Math.max(coreDepth[pixel], q);
          cardMask[pixel] = 1;
        } else {
          if (alpha >= 0.05) alphaLayers[pixel] = Math.min(alphaLayers[pixel] + 1, 65535);
          const isTip = alpha >= 0.05 && alpha <= 0.5;
          if (isTip && q >= coreDepth[pixel]) tipsTransmittance[pixel] *= 1 - alpha;
          if (q >= frontDepth[pixel] && (coreCovered || isTip)) {
            frontDepth[pixel] = q;
            frontTriangle[pixel] = index;
            lockId[pixel] = hair.lockIds[card];
            // The projected lock axis follows constant card U, oriented toward increasing card V.
            const uX = (dx.u - p.u) / (dx.x - p.x), uY = (dy.u - p.u) / (dy.y - p.y);
            const vX = (dx.v - p.v) / (dx.x - p.x), vY = (dy.v - p.v) / (dy.y - p.y);
            const len = Math.hypot(uX, uY);
            const sign = vY * uX - vX * uY < 0 ? -1 : 1;
            if (len > 0) {
              directionX[pixel] = -sign * uY / len;
              directionY[pixel] = sign * uX / len;
            } else {
              directionX[pixel] = 0;
              directionY[pixel] = 0;
            }
          }
        }
      });
    }
  };
  rasterCards(true);
  const coreMask = cardMask.slice();
  rasterCards(false);

  for (let i = 0; i < n; i++) {
    // The two Unity captures are thresholded independently: paint never adds opacity to a weak tip.
    cardMask[i] |= Number(tipsTransmittance[i] <= 0.5);
    hairMask[i] = cardMask[i] | paintMask[i];
    silhouette[i] |= cardMask[i];
    if (!cardMask[i]) {
      lockId[i] = -1;
      frontTriangle[i] = -1;
      directionX[i] = 0;
      directionY[i] = 0;
    }
  }
  return { width, height, hairMask, silhouetteMask: silhouette, cardMask, coreMask, paintMask, directionX, directionY, lockId, frontTriangle, alphaLayers };
}

/** The existing CL-1 floor measures the binding-surface marker at the fixed 0.68 m camera distance. */
export function topCoverage(head: Head, hair: ReturnType<typeof prepareHair>, atlas: Atlas, camera: CaptureView, preset: HairPresetV2) {
  const view = { ...camera, worldToClip: camera.worldToClip.slice() };
  const aim = mulPoint(head.headToWorld, 0, 0, 0);
  const upLength = Math.hypot(head.headToWorld[1], head.headToWorld[5], head.headToWorld[9]);
  const target = [aim[0] + 0.08 * head.headToWorld[1] / upLength, aim[1] + 0.08 * head.headToWorld[5] / upLength, aim[2] + 0.08 * head.headToWorld[9] / upLength];
  const distance = camera.worldToClip[12] * target[0] + camera.worldToClip[13] * target[1] + camera.worldToClip[14] * target[2] + camera.worldToClip[15];
  const delta = distance - 0.68;
  view.worldToClip[15] -= delta;
  view.worldToClip[11] -= delta * (20 + 0.02) / (20 - 0.02);
  const triangle = triangleRaster(view.width, view.height);
  const avatar = rasterAvatar(head, view, triangle, hair.paint);
  const cards = rasterView(head, hair, atlas, view).cardMask;
  const cfg = preset.useCustomScalpSurface && preset.scalpSurface ? preset.scalpSurface : defaultWebBustScalpSurface();
  const zones = head.vertices.map(p => {
    const web = { x: -(p[0] - head.fit.offset[0]) / head.fit.scale[0], y: (p[1] - head.fit.offset[1]) / head.fit.scale[1], z: (p[2] - head.fit.offset[2]) / head.fit.scale[2] };
    const uv = worldToScalpUv(web, cfg);
    const field = sampleScalpFields(preset.scalpFields, uv.x, uv.y);
    return field.follicleMask < 0.5 ? [0, 0, 0] : field.length >= preset.ribbonStyle.lengthLayerThreshold ? [1, 0, 0] : [0, 1, 0];
  });
  const positions = Float32Array.from(head.vertices.flat());
  const points = projectVertices(view, positions, head.headToWorld);
  const visible = new Uint8Array(cards.length);
  // The Unity marker's black skin stand-in has Offset Units 8 on a 24-bit depth target.
  const offsetQ = 8 / ((2 ** 24 - 1) * (20 * 0.02 / (20 - 0.02)));
  for (let i = 0; i < head.indices.length; i += 3) {
    const [a, b, c] = head.indices.slice(i, i + 3);
    triangle(points[a], points[b], points[c], [...zones[a], ...zones[b], ...zones[c]], p => {
      if (p.q + offsetQ < avatar.depth[p.pixel] || p.u <= 0.5 || p.u <= 2 * p.v) return;
      visible[p.pixel] = 1;
    });
  }
  let denominator = 0, covered = 0;
  for (let i = 0; i < cards.length; i++) if (visible[i]) { denominator++; covered += cards[i]; }
  return { coverage: denominator ? covered / denominator : null, covered, denominator, visible, cards, view };
}
