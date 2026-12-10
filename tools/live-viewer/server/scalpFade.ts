// ScalpFade: the painted fade on Tobin's scalp, mirrored from the frozen scorer's fieldPaint (tools/scorer/raster.ts)
// without editing it. Pure code shared by the server (bake), the tests (CPU reference) and the browser (mip chain,
// shader constants). scalpFade.test.ts checks fadeAt() against prepareHair().paint on sampled scalp UVs.

export interface ScalpFadeParams {
  start: number; full: number; curve: number; edge: number; outward: number;
  softness: number; fadeSoftness: number; breakup: number; maxLengthMm: number;
}
export interface ScalpFadeBake { width: number; height: number; mask: Float32Array; lengths: Float32Array; params: ScalpFadeParams }
export interface Mip { width: number; height: number; texels: Float32Array }

type Grid = { length: ArrayLike<number> };
type SampleFn = (grid: any, u: number, v: number) => { follicleMask: number; length: number };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const frac = (v: number) => v - Math.floor(v);
const smooth01 = (v: number) => v * v * (3 - 2 * v);
const smoothstep = (a: number, b: number, x: number) => smooth01(clamp01((x - a) / (b - a)));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Unity stores the mask in RGBAHalf: values rounded to half precision (raster.ts round16). */
export const round16 = (x: number) => {
  const step = 2 ** Math.max(-24, Math.floor(Math.log2(x)) - 10);
  return Math.round(x / step) * step;
};

/** prepareHair's millimetres per preset (web) unit, from the head fit scale and the head-to-world column norms. */
export function webToMmFor(fitScale: readonly number[], m: readonly number[]): number {
  const [sx, sy, sz] = fitScale;
  return 1000 * (sx * Math.hypot(m[0], m[4], m[8]) + sy * Math.hypot(m[1], m[5], m[9]) + sz * Math.hypot(m[2], m[6], m[10])) / 3;
}

/** fieldPaint's parameters and its 256x128 follicle-mask and length textures. */
export function bakeScalpFade(preset: any, webToMm: number, sampleScalpFields: SampleFn): ScalpFadeBake {
  const ap = preset.appearance;
  const orDefault = (value: number | undefined, fallback: number) => (value !== undefined && value >= 0 ? value : fallback);
  const start = orDefault(ap?.scalpFadeStart, 0) * webToMm;
  const full = Math.max(start + 0.01, orDefault(ap?.scalpFadeFull, preset.ribbonStyle.lengthLayerThreshold) * webToMm);
  const curve = Math.max(0.01, orDefault(ap?.scalpFadeCurve, 1));
  const edge = clamp01(preset.guideGeneration.minFollicleMask ?? 0);
  const outward = clamp01(orDefault(ap?.scalpEdgeOutward, 1));
  const softness = orDefault(ap?.scalpHairlineSoftness, 0.065);
  const fadeSoftness = orDefault(ap?.scalpFadeEdgeSoftness, 0);
  const breakup = orDefault(ap?.scalpEdgeBreakup, 0);
  let maxLengthMm = Math.max(1, start, full);
  for (const length of Array.from((preset.scalpFields as Grid).length)) maxLengthMm = Math.max(maxLengthMm, length * webToMm);
  const width = 256, height = 128;
  const mask = new Float32Array(width * height), lengths = new Float32Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const f = sampleScalpFields(preset.scalpFields, (x + 0.5) / width, (y + 0.5) / height);
    mask[y * width + x] = round16(f.follicleMask);
    lengths[y * width + x] = round16(clamp01((f.length * webToMm) / maxLengthMm));
  }
  return { width, height, mask, lengths, params: { start, full, curve, edge, outward, softness, fadeSoftness, breakup, maxLengthMm } };
}

/** 2x2 box mip chain (raster.ts mipChain); the browser uploads these as the texture's mip levels. */
export function mipChain(first: Mip): Mip[] {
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

/** Bilinear lookup, U repeating (the scalp wraps around), V clamped; row 0 is v = 0. */
export function bilinearRepeatU({ width, height, texels }: Mip, u: number, v: number) {
  const x = frac(u) * width - 0.5;
  const y = clamp01(v) * height - 0.5;
  const xi = Math.floor(x), yi = Math.floor(y);
  const x0 = (xi + width) % width, x1 = (xi + 1) % width;
  const y0 = Math.max(0, yi) * width, y1 = Math.min(height - 1, yi + 1) * width;
  return lerp(lerp(texels[y0 + x0], texels[y0 + x1], x - xi), lerp(texels[y1 + x0], texels[y1 + x1], x - xi), y - yi);
}

/** Value noise that wraps in U (raster.ts wrappedNoise, float32 hash). The shader repeats it in GLSL. */
export function wrappedNoise(u: number, v: number, period: number) {
  const hash = (x: number, y: number) => {
    const f = Math.fround;
    x = frac(f(f(x) * f(123.34))); y = frac(f(f(y) * f(456.21)));
    const d = f(f(x * f(x + f(45.32))) + f(y * f(y + f(45.32))));
    return frac(f(f(x + d) * f(y + d)));
  };
  const x = Math.floor(u), y = Math.floor(v), a = ((x % period) + period) % period, b = (a + 1) % period;
  return lerp(lerp(hash(a, y), hash(b, y), smooth01(frac(u))), lerp(hash(a, y + 1), hash(b, y + 1), smooth01(frac(u))), smooth01(frac(v)));
}

/** The fade weight at scalp UV (u, v) with on-scalp weight w, sampled at mip 0 (fieldPaint with zero derivatives). */
export function fadeAt(bake: ScalpFadeBake, u: number, v: number, w: number): number {
  const p = bake.params;
  if (w < 0.5) return 0;
  let m = bilinearRepeatU({ width: bake.width, height: bake.height, texels: bake.mask }, u, v);
  if (p.breakup > 0) {
    const nu = u * 64, nv = v * 24;
    const noise = wrappedNoise(nu, nv, 64) * 0.65 + wrappedNoise(nu * 2 + 17, nv * 2 + 17, 128) * 0.35;
    m = clamp01(m + (noise - 0.5) * 2 * p.breakup * clamp01(m * (1 - m) * 4));
  }
  if (m <= 0) return 0;
  const fade = smoothstep(p.start, p.full, bilinearRepeatU({ width: bake.width, height: bake.height, texels: bake.lengths }, u, v) * p.maxLengthMm);
  const s = Math.max(0.005, p.fadeSoftness > 0 ? lerp(p.fadeSoftness, p.softness, fade) : p.softness);
  const lo = clamp01(p.edge - s * p.outward), hi = clamp01(p.edge + s * (1 - p.outward));
  const weight = hi <= lo ? Number(m >= p.edge) : smoothstep(lo, hi, m);
  return weight * fade ** p.curve * clamp01(w);
}
