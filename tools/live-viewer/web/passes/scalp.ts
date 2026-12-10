// ScalpFade on the GPU: the same fade as server/scalpFade.ts fadeAt() (and the scorer's fieldPaint), evaluated per
// pixel on Tobin's painted submeshes. The RG texture holds R = follicle mask, G = length / maxLengthMm, with the
// scorer's own box mip chain uploaded as the mip levels (U repeats around the head, V clamps).
import * as THREE from 'three';
import { FADE_PACK_FILES, type FadeMode } from '../../server/fadePack';
import { mipChain, type ScalpFadeParams } from '../../server/scalpFade';

export interface ScalpFadeInfo { width: number; height: number; params: ScalpFadeParams; color: string }

/** Shared uniforms: every head material references these objects, so a new preset updates all passes at once. */
export const scalpUniforms = {
  scalpTex: { value: null as THREE.Texture | null },
  fadeA: { value: new THREE.Vector4(0, 1, 1, 0) },     // start, full, curve, edge
  fadeB: { value: new THREE.Vector4(1, 0.065, 0, 0) }, // outward, softness, fadeSoftness, breakup
  fadeMaxLen: { value: 1 },
  fadeColor: { value: new THREE.Color('#28211d') },
  fadeReady: { value: 0 },
};

export function setScalpFade(info: ScalpFadeInfo, mask: Float32Array, lengths: Float32Array) {
  const toRg = (a: Float32Array, b: Float32Array) => {
    const out = new Uint16Array(a.length * 2);
    for (let i = 0; i < a.length; i++) { out[i * 2] = THREE.DataUtils.toHalfFloat(a[i]); out[i * 2 + 1] = THREE.DataUtils.toHalfFloat(b[i]); }
    return out;
  };
  const m = mipChain({ width: info.width, height: info.height, texels: mask });
  const l = mipChain({ width: info.width, height: info.height, texels: lengths });
  const tex = new THREE.DataTexture(toRg(m[0].texels, l[0].texels), info.width, info.height, THREE.RGFormat, THREE.HalfFloatType);
  tex.mipmaps = m.map((mip, i) => ({ data: toRg(mip.texels, l[i].texels), width: mip.width, height: mip.height })) as any;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.flipY = false; // row 0 = v 0, as the scorer samples
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  scalpUniforms.scalpTex.value?.dispose();
  scalpUniforms.scalpTex.value = tex;
  const p = info.params;
  scalpUniforms.fadeA.value.set(p.start, p.full, p.curve, p.edge);
  scalpUniforms.fadeB.value.set(p.outward, p.softness, p.fadeSoftness, p.breakup);
  scalpUniforms.fadeMaxLen.value = p.maxLengthMm;
  scalpUniforms.fadeColor.value.set(info.color);
  scalpUniforms.fadeReady.value = 1;
}

export const scalpFadeGlsl = /* glsl */ `
  uniform sampler2D scalpTex;
  uniform vec4 fadeA;
  uniform vec4 fadeB;
  uniform float fadeMaxLen;
  uniform vec3 fadeColor;
  uniform float fadeReady;
  uniform float fadeOn;
  varying vec3 vScalp;
  float s01(float x) { return x * x * (3.0 - 2.0 * x); }
  float sstep(float a, float b, float x) { return s01(clamp((x - a) / (b - a), 0.0, 1.0)); }
  float fadeHash(float x, float y) {
    x = fract(x * 123.34); y = fract(y * 456.21);
    float d = x * (x + 45.32) + y * (y + 45.32);
    return fract((x + d) * (y + d));
  }
  float wrappedNoise(float u, float v, float period) {
    float x = floor(u), y = floor(v);
    float a = mod(mod(x, period) + period, period), b = mod(a + 1.0, period);
    float su = s01(fract(u)), sv = s01(fract(v));
    return mix(mix(fadeHash(a, y), fadeHash(b, y), su), mix(fadeHash(a, y + 1.0), fadeHash(b, y + 1.0), su), sv);
  }
  /**
   * The fade's three factors at this pixel: edge = hairline edge weight (follicle mask through the soft edge step),
   * progress = length progress sstep(start, full, lengthMm), onScalp = the vertex's scalp weight. False where the fade
   * is off, the vertex is off the scalp, or the mask is empty.
   */
  bool scalpFadeTerms(out float edge, out float progress, out float onScalp) {
    edge = 0.0; progress = 0.0; onScalp = 0.0;
    if (fadeOn < 0.5 || fadeReady < 0.5 || vScalp.z < 0.5) return false;
    vec2 t = texture2D(scalpTex, vScalp.xy).rg;
    float m = t.r;
    float breakup = fadeB.w;
    if (breakup > 0.0) {
      float nu = vScalp.x * 64.0, nv = vScalp.y * 24.0;
      float noise = wrappedNoise(nu, nv, 64.0) * 0.65 + wrappedNoise(nu * 2.0 + 17.0, nv * 2.0 + 17.0, 128.0) * 0.35;
      m = clamp(m + (noise - 0.5) * 2.0 * breakup * clamp(m * (1.0 - m) * 4.0, 0.0, 1.0), 0.0, 1.0);
    }
    if (m <= 0.0) return false;
    float fade = sstep(fadeA.x, fadeA.y, t.g * fadeMaxLen);
    float s = max(0.005, fadeB.z > 0.0 ? mix(fadeB.z, fadeB.y, fade) : fadeB.y);
    float lo = clamp(fadeA.w - s * fadeB.x, 0.0, 1.0), hi = clamp(fadeA.w + s * (1.0 - fadeB.x), 0.0, 1.0);
    edge = hi <= lo ? step(fadeA.w, m) : sstep(lo, hi, m);
    progress = fade;
    onScalp = clamp(vScalp.z, 0.0, 1.0);
    return true;
  }
  /** ScalpFade weight (0..1) at this pixel (the procedural fade, = fieldPaint); 0 where scalpFadeTerms is false. */
  float scalpFade() {
    float edge, progress, onScalp;
    if (!scalpFadeTerms(edge, progress, onScalp)) return 0.0;
    return edge * pow(progress, fadeA.z) * onScalp;
  }
`;

/** PBR Fade Pack maps (look pass only): the four linear maps served by /api/fade-pack from the gitignored work/fade-pack. */

export const fadePackUniforms = {
  packAlpha: { value: null as THREE.Texture | null },
  packNormal: { value: null as THREE.Texture | null },
  packAo: { value: null as THREE.Texture | null },
  packRough: { value: null as THREE.Texture | null },
  packOn: { value: 0 },        // 1 = PBR Fade Pack, 0 = procedural
  packTilingU: { value: 2.5 },
  headUp: { value: new THREE.Vector3(0, 1, 0) }, // head anchor up (/api/rig), orients the pack's strands down the head
};

/** Loads the four maps (linear, U repeats, V clamps, image top = v 1 = dense hair). Resolves false if any is missing. */
export async function loadFadePack(base = '/api/fade-pack/'): Promise<boolean> {
  const loader = new THREE.TextureLoader();
  try {
    const [a, n, o, r] = await Promise.all(FADE_PACK_FILES.map(f => loader.loadAsync(base + f)));
    for (const t of [a, n, o, r]) {
      t.colorSpace = THREE.NoColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      // flipY stays true (three's default): v = 0 is the image's bottom row. The alpha map's rows run dense (top) to
      // empty (bottom), so v 0.62 (fade progress 1) samples full hair and v 0.14 (progress 0) the sparse end.
      t.needsUpdate = true;
    }
    for (const u of [fadePackUniforms.packAlpha, fadePackUniforms.packNormal, fadePackUniforms.packAo, fadePackUniforms.packRough]) u.value?.dispose();
    fadePackUniforms.packAlpha.value = a; fadePackUniforms.packNormal.value = n; fadePackUniforms.packAo.value = o; fadePackUniforms.packRough.value = r;
    return true;
  } catch {
    return false;
  }
}

export function setFadeMode(mode: FadeMode, tilingU: number) {
  fadePackUniforms.packOn.value = mode === 'pbr' && fadePackUniforms.packAlpha.value ? 1 : 0;
  fadePackUniforms.packTilingU.value = tilingU;
}

/**
 * PBR Fade Pack sample for the look pass (needs scalpFadeGlsl, vP = world position, N = shading normal).
 * Shape from AetherStrand's fields: opacity = packAlpha * edge * onScalp, the pack's V row picked by the length progress.
 * Detail from the pack: alpha (follicles, stubble), AO, roughness, tangent-space normal (OpenGL Y+).
 * Tangent frame: T along the scalp's U (around the head), from screen derivatives with the U wrap unwrapped (the scalp
 * U seam at the back of the head would otherwise give a huge du in pixel quads that straddle it); B = N x T, turned to
 * point up the head (image up = denser hair, as the strands grow down).
 */
export const fadePackGlsl = /* glsl */ `
  uniform sampler2D packAlpha;
  uniform sampler2D packNormal;
  uniform sampler2D packAo;
  uniform sampler2D packRough;
  uniform float packOn;
  uniform float packTilingU;
  uniform vec3 headUp;
  struct FadePack { float opacity; float ao; float roughness; vec3 normal; };
  float unwrapDu(float du) { return du - floor(du + 0.5); }
  FadePack fadePackSample(vec3 P, vec3 N) {
    FadePack f; f.opacity = 0.0; f.ao = 1.0; f.roughness = 1.0; f.normal = N;
    float edge, progress, onScalp;
    if (!scalpFadeTerms(edge, progress, onScalp)) return f;
    vec2 uv = vec2(vScalp.x * packTilingU, mix(0.14, 0.62, progress));
    float dux = unwrapDu(dFdx(vScalp.x)), duy = unwrapDu(dFdy(vScalp.x));
    vec2 gx = vec2(dux * packTilingU, dFdx(uv.y)), gy = vec2(duy * packTilingU, dFdy(uv.y));
    f.opacity = textureGrad(packAlpha, uv, gx, gy).r * edge * onScalp;
    f.ao = textureGrad(packAo, uv, gx, gy).r;
    f.roughness = textureGrad(packRough, uv, gx, gy).r;
    // dP/du from the screen derivatives (least squares on the two screen axes), made orthogonal to N.
    vec3 dpx = dFdx(P), dpy = dFdy(P);
    float den = dux * dux + duy * duy;
    vec3 T = den > 1e-12 ? (dpx * dux + dpy * duy) / den : cross(headUp, N);
    T = T - N * dot(N, T);
    if (dot(T, T) < 1e-12) return f;
    T = normalize(T);
    vec3 B = cross(N, T);
    if (dot(B, headUp) < 0.0) B = -B;
    vec3 nt = textureGrad(packNormal, uv, gx, gy).xyz * 2.0 - 1.0; // OpenGL Y+: green points along +v (image up)
    f.normal = normalize(mix(N, normalize(T * nt.x + B * nt.y + N * nt.z), clamp(f.opacity, 0.0, 1.0)));
    return f;
  }
`;
