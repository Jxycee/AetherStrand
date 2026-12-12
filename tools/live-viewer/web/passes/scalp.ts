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
  packVPerM: { value: 0 }, // fitted scalp V per metre of height along headUp (fitScalpVPerMetre); 0 = use vScalp.y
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
      t.wrapT = THREE.RepeatWrapping; // V3 tiles seamlessly in U and V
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
/**
 * Least-squares slope of scalp V against height along `up` (metres), over painted-scalp vertices whose V is inside the
 * scalp (0.01 < v < 0.4: above the clamp at 0, below the crown where V stops tracking height). 0 when under 50 vertices.
 */
export function fitScalpVPerMetre(positions: ArrayLike<number>, scalp: ArrayLike<number>, up: readonly [number, number, number]): number {
  const l = Math.hypot(up[0], up[1], up[2]) || 1, ux = up[0] / l, uy = up[1] / l, uz = up[2] / l;
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let i = 0; i < scalp.length / 3; i++) {
    const v = scalp[i * 3 + 1];
    if (!(v > 0.01 && v < 0.4)) continue;
    const h = positions[i * 3] * ux + positions[i * 3 + 1] * uy + positions[i * 3 + 2] * uz;
    n++; sx += h; sy += v; sxx += h * h; sxy += h * v;
  }
  if (n < 50) return 0;
  const den = n * sxx - sx * sx;
  const slope = den > 0 ? (n * sxy - sx * sy) / den : 0;
  return slope > 0 ? slope : 0;
}

export const fadePackGlsl = /* glsl */ `
  uniform sampler2D packAlpha;
  uniform sampler2D packNormal;
  uniform sampler2D packAo;
  uniform sampler2D packRough;
  uniform float packOn;
  uniform float packTilingU;
  uniform vec3 headUp;
  uniform float packVPerM;
  struct FadePack { float opacity; float ao; float roughness; float shade; vec3 normal; };
  const float FADE_DEAD = 0.015;
  const float FADE_SHADE = 0.22;
  float unwrapDu(float du) { return du - floor(du + 0.5); }
  // V3 seamless U+V stubble tile (Neon CLAUDE_FADE_V3_SHADER_SPEC 2B). uv never depends on the fade progress. V tiles at
  // half the U rate (Tobin's scalp is about 2:1 around:up), keeping the stubble square.
  // Deviation from the spec: V is the height along headUp times the fitted slope of scalp V per metre, not vScalp.y.
  // Tobin's scalp V is clamped to 0 below the scalp region (over half the painted vertices), exactly where the fade's
  // low-density tail reaches the neck, and a constant V there smears the tile into vertical streaks. The fitted height
  // gives the same tile density where scalp V is valid and keeps going below it. A head with no usable fit falls back
  // to vScalp.y. The opacity follows AetherStrand's own fade
  // envelope exactly at 0 and 1; between them the stubble height breaks it up with a shelf-free bell and tip pop.
  FadePack fadePackSample(vec3 P, vec3 N) {
    FadePack f; f.opacity = 0.0; f.ao = 1.0; f.roughness = 0.85; f.shade = 1.0; f.normal = N;
    float edge, progress, onScalp;
    if (!scalpFadeTerms(edge, progress, onScalp)) return f;
    // The painted submesh's rim (ears, temples) carries partial scalp weight, so the pack uses a tighter edge on it.
    float fadeEnv = edge * pow(progress, fadeA.z) * smoothstep(0.55, 0.88, onScalp);
    if (fadeEnv <= FADE_DEAD) return f; // bare skin: strictly no follicles in the lowest tail

    float tileV = packTilingU * 0.5;
    float vCoord = packVPerM > 0.0 ? dot(P, headUp) * packVPerM : vScalp.y;
    vec2 uv = vec2(vScalp.x * packTilingU, vCoord * tileV);
    float dux = unwrapDu(dFdx(vScalp.x)), duy = unwrapDu(dFdy(vScalp.x));
    vec2 gx = vec2(dux * packTilingU, dFdx(vCoord) * tileV);
    vec2 gy = vec2(duy * packTilingU, dFdy(vCoord) * tileV);

    // Follicle-first dither (Neon V3 polish): in the low tail the veil is gone and only individual stubble dots show, where
    // the tile height clears a threshold, so skin between follicles stays bare. The spec's veil takes over towards the
    // dense end. The dot coverage is solved so that mean opacity = fadeEnv (the tile height is uniform on 0-1, Neon QA
    // mean 0.500): the fade keeps the procedural envelope's tonal gradient instead of collapsing into a solid band, which
    // is what the spec's fixed 1 - smoothstep(0, 0.72, fadeEnv) threshold did on mq17 (70% coverage at fadeEnv 0.45).
    // Above fadeEnv 0.62 the veil equals fadeEnv, so coverage is 0 and the dense zone is the smooth weight (texture there
    // comes from the normal, AO and sheen maps). This matters for brightness: the look shader is not linear in the fade
    // weight (it mixes albedo and the ndl/wrap diffuse by the same weight), so binary dots in the dense zone render darker
    // than the same mean weight applied smoothly.
    // Opacity is exactly 0 up to FADE_DEAD and exactly 1 at fadeEnv = 1, continuous between, with no shelf. The dots' own
    // strength ramps in over the low tail, so the first follicles on skin are faint instead of full-black specks.
    float h = textureGrad(packAlpha, uv, gx, gy).r;
    // Mipmapping averages neighbouring follicles, so the filtered height clusters around 0.5 (std per level below,
    // measured on the V3 tile) and a coverage threshold would no longer mean that coverage: everything passes above 0.5
    // and nothing below, which renders as a solid band ending in a hard line. Restore the level's contrast to level 0's
    // before thresholding. Past lod ~3 a pixel spans many follicles, so the result blends to the smooth mean opacity.
    float lod = log2(max(max(length(gx), length(gy)) * float(textureSize(packAlpha, 0).x), 1.0));
    const float SIG[8] = float[8](0.2887, 0.2442, 0.1677, 0.0935, 0.0456, 0.0225, 0.0101, 0.0045);
    int li = int(clamp(floor(lod), 0.0, 6.0));
    float sig = mix(SIG[li], SIG[li + 1], clamp(lod - float(li), 0.0, 1.0));
    h = clamp(0.5 + (h - 0.5) * (SIG[0] / sig), 0.0, 1.0);
    float baseVeil = fadeEnv * smoothstep(0.18, 0.62, fadeEnv);
    float coverage = clamp(1.0 - (1.0 - fadeEnv) / max(1.0 - baseVeil, 1e-4), 0.0, 1.0);
    // Window width from the mip level, not fwidth(h): fwidth drops to 0 on 2x2 pixel quads where the restored height
    // saturates, and those quads then thresholded to solid black specks among soft neighbours.
    float w = clamp(0.06 + 0.12 * lod, 0.06, 0.45);
    float thresh = (1.0 - coverage) * (1.0 + 2.0 * w) - w; // window sits fully above 1 at coverage 0, fully below 0 at 1
    float dotStrength = smoothstep(FADE_DEAD, 0.25, fadeEnv);
    float dots = smoothstep(thresh - w, thresh + w, h) * dotStrength;
    // The dense band keeps V3's stubble texture as the original zero-mean height modulation (bell x 0.44), faded in only
    // where the dots have handed over to the veil, so the low tail stays clean dots and fadeEnv = 1 is still exactly 1.
    float grain = 4.0 * fadeEnv * (1.0 - fadeEnv) * 0.44 * (h - 0.5) * 2.0 * smoothstep(0.40, 0.62, fadeEnv);
    float dithered = clamp(1.0 - (1.0 - baseVeil) * (1.0 - dots) + grain, 0.0, 1.0);
    float meanOpacity = 1.0 - (1.0 - baseVeil) * (1.0 - coverage * dotStrength); // what the dots average to
    float far = smoothstep(3.0, 4.5, lod);
    f.opacity = mix(dithered, meanOpacity, far);

    // Clipper-hair texture for the dense band, where the opacity is a solid 1: a zero-mean brightness modulation by the
    // stubble height (mean 0.5), +/- FADE_SHADE, so short hair reads as strands up to the cards. Off past lod 4.5.
    float dense = smoothstep(0.35, 0.60, fadeEnv) * (1.0 - far);
    f.shade = 1.0 + FADE_SHADE * (h - 0.5) * 2.0 * dense;


    // AO keeps its crevice contrast but is normalised to the V3 tile's mean (0.929, Neon QA), so it no longer darkens the
    // whole fade by ~5% (that pushed the back view's card-to-fade ratio past Unity's band).
    f.ao = mix(1.0, textureGrad(packAo, uv, gx, gy).r, 0.70) / mix(1.0, 0.929, 0.70);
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
    vec3 nt = textureGrad(packNormal, uv, gx, gy).xyz * 2.0 - 1.0; // OpenGL Y+
    nt.xy *= 1.0 + 0.6 * dense; // deeper relief on the clipper hair
    f.normal = normalize(mix(N, normalize(T * nt.x + B * nt.y + N * nt.z), f.opacity * 0.85));
    return f;
  }
`;
