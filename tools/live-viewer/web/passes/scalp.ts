// ScalpFade on the GPU: the same fade as server/scalpFade.ts fadeAt() (and the scorer's fieldPaint), evaluated per
// pixel on Tobin's painted submeshes. The RG texture holds R = follicle mask, G = length / maxLengthMm, with the
// scorer's own box mip chain uploaded as the mip levels (U repeats around the head, V clamps).
import * as THREE from 'three';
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
  /** ScalpFade weight (0..1) at this pixel; 0 where the fade is off or the vertex is off the scalp. */
  float scalpFade() {
    if (fadeOn < 0.5 || fadeReady < 0.5 || vScalp.z < 0.5) return 0.0;
    vec2 t = texture2D(scalpTex, vScalp.xy).rg;
    float m = t.r;
    float breakup = fadeB.w;
    if (breakup > 0.0) {
      float nu = vScalp.x * 64.0, nv = vScalp.y * 24.0;
      float noise = wrappedNoise(nu, nv, 64.0) * 0.65 + wrappedNoise(nu * 2.0 + 17.0, nv * 2.0 + 17.0, 128.0) * 0.35;
      m = clamp(m + (noise - 0.5) * 2.0 * breakup * clamp(m * (1.0 - m) * 4.0, 0.0, 1.0), 0.0, 1.0);
    }
    if (m <= 0.0) return 0.0;
    float fade = sstep(fadeA.x, fadeA.y, t.g * fadeMaxLen);
    float s = max(0.005, fadeB.z > 0.0 ? mix(fadeB.z, fadeB.y, fade) : fadeB.y);
    float lo = clamp(fadeA.w - s * fadeB.x, 0.0, 1.0), hi = clamp(fadeA.w + s * (1.0 - fadeB.x), 0.0, 1.0);
    float weight = hi <= lo ? step(fadeA.w, m) : sstep(lo, hi, m);
    return weight * pow(fade, fadeA.z) * clamp(vScalp.z, 0.0, 1.0);
  }
`;
