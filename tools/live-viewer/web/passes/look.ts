// Look pass: a readable stylised shading of the hair under the studio rig (rig_studio.json), for judging placement and
// form. It is NOT Unity's V2 hair shader; style approval stays with Unity renders. Output is linear HDR; the renderer's
// output pass applies ACES filmic (exposure 1.16) and sRGB, as the web rig does.
import * as THREE from 'three';
import { fadePackGlsl, fadePackUniforms, scalpFadeGlsl, scalpUniforms } from './scalp';
import { alphaTestGlsl, atlasUniforms, hairVertexBody, hairVertexHead, type AtlasInfo } from './shared';

export interface Rig {
  keyC: string; fillC: string; rimC: string; skyC: string; gndC: string;
  keyD: { x: number; y: number; z: number }; fillD: { x: number; y: number; z: number }; rimD: { x: number; y: number; z: number };
  keyI: number; fillI: number; rimI: number; hemiI: number;
}
export interface Appearance { baseColor?: string; highlightColor?: string; secondaryHighlightColor?: string; angelRingWeight?: number }

const linear = (hex: string | undefined, fallback: string) => new THREE.Color(hex ?? fallback); // THREE.Color parses sRGB hex to linear
// rig_studio.json is in the web generator's space, whose x is Unity's -x.
const dirOf = (d: { x: number; y: number; z: number }) => new THREE.Vector3(-d.x, d.y, d.z).normalize();

export function lightUniforms(rig: Rig) {
  const c = (hex: string, i: number) => new THREE.Vector3(...linear(hex, '#ffffff').toArray()).multiplyScalar(i);
  return {
    lightDir: { value: [dirOf(rig.keyD), dirOf(rig.fillD), dirOf(rig.rimD)] },
    lightColor: { value: [c(rig.keyC, rig.keyI), c(rig.fillC, rig.fillI), c(rig.rimC, rig.rimI)] },
    skyColor: { value: c(rig.skyC, rig.hemiI) },
    groundColor: { value: c(rig.gndC, rig.hemiI) },
  };
}

/**
 * One lighting scale for everything the look pass draws: ambient (hemisphere) and direct diffuse weights shared by the
 * hair cards and the clay head, so the cards and the ScalpFade paint (the same base colour on the scalp) read as the same
 * brown. Before M3 the hair used unscaled ambient and wrap diffuse (1.0) against the clay's 0.6 / 0.55.
 */
export const LOOK_AMBIENT = 0.6;
export const LOOK_DIFFUSE = 0.55;
/**
 * ScalpFade paint vs cards (Neon V3 spec 2C). The painted scalp blends its diffuse toward the cards' wrapped diffuse by
 * the fade weight, and its paint colour is lifted by FADE_LIFT (bare clay untouched), so the card-to-scalp luminance
 * ratio lands in Unity's 1.0-1.6x band instead of the M3 3-4x step at the hair edge.
 */
export const FADE_LIFT = 1.68;

const lightsGlsl = /* glsl */ `
  const float LOOK_AMBIENT = ${LOOK_AMBIENT.toFixed(3)};
  const float LOOK_DIFFUSE = ${LOOK_DIFFUSE.toFixed(3)};
  const float FADE_LIFT = ${FADE_LIFT.toFixed(3)};
  uniform vec3 lightDir[3];
  uniform vec3 lightColor[3];
  uniform vec3 skyColor;
  uniform vec3 groundColor;
  vec3 hemi(vec3 n) { return mix(groundColor, skyColor, 0.5 + 0.5 * n.y); }
`;

export const CARD_SHADING_MODES = ['m3', 'v3', 'v3-srgb', 'v3-packed'] as const;
export type CardShading = (typeof CARD_SHADING_MODES)[number];
export const isCardShading = (s: string): s is CardShading => (CARD_SHADING_MODES as readonly string[]).includes(s);
export const isV3CardShading = (s: CardShading): boolean => s !== 'm3';
export const usesSrgbColorAtlas = (s: CardShading): boolean => s === 'v3-srgb' || s === 'v3-packed';

/**
 * Track 1a/1b card shading (cardShading=v3|v3-srgb|v3-packed, needs an atlas3 atlas; OPEN_SOURCE_INTEGRATION_PLAN.md).
 * Marschner-inspired per-strand shading aligned with Unity AetherStrandHairV2Common.hlsl (_AS_HAIR_V3 defaults):
 * - v3 (A): legacy raw NoColorSpace color map + manual srgbToLinear(colorT.r) + strandHash(dataT.r);
 * - v3-srgb (B): color control — hardware THREE.SRGBColorSpace color map (no manual decode) + legacy strandHash(dataT.r);
 * - v3-packed (C): hardware THREE.SRGBColorSpace color map + precomputed GPU-filtered controls (Data.R, Color.G, Color.B),
 *   no shader-side hash or step(), gain 1.0, exact same 3 texture reads.
 */
const cardV3Glsl = /* glsl */ `
  uniform sampler2D atlasNormal; uniform sampler2D atlasData;
  const float V3_ALPHA_RAD = 0.0610865; // radians(3.5), matches _V3CuticleAngleDeg
  float srgbToLinear(float c) { return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4); }
  float strandHash(float x) { return fract(sin(x * 91.7 + 13.1) * 43758.5453); }
`;
function cardV3Body(mode: 'v3' | 'v3-srgb' | 'v3-packed'): string {
  const shadeExpr = mode === 'v3' ? 'srgbToLinear(colorT.r)' : 'colorT.r';
  const controlsGlsl = mode === 'v3-packed'
    ? /* glsl */ `
    float jR = (dataT.r - 0.5) * 0.05, jT = (colorT.g - 0.5) * 0.08;
    float sparkle = mix(0.75, 1.55, colorT.b);`
    : /* glsl */ `
    float id = dataT.r;
    float jR = (strandHash(id) - 0.5) * 0.05, jT = (strandHash(id + 0.37) - 0.5) * 0.08;
    float sparkle = mix(0.75, 1.55, step(0.62, strandHash(id + 0.71)));`;
  return /* glsl */ `
  void main() {
    if (cardAlpha() < alphaCutoff) discard;
    vec2 auv = atlasUv();
    vec4 colorT = texture2D(atlas, auv), normalT = texture2D(atlasNormal, auv), dataT = texture2D(atlasData, auv);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 Ng = normalize(vNormal); if (dot(Ng, V) < 0.0) Ng = -Ng;
    vec3 Nd = normalize(headRot * decodeOct(vUv2.xy));
    vec3 Nc = normalize(mix(Ng, Nd, 0.65));
    vec3 T = normalize(vTangent);
    vec3 Bx = normalize(cross(Nc, T));
    vec3 nt = normalT.xyz * 2.0 - 1.0;
    vec3 N = normalize(Bx * nt.x + T * nt.y + Nc * nt.z);
    float tip = dataT.g, depth = dataT.b;
    float strandAo = clamp(dataT.a / 0.78, 0.0, 1.25);
    float depthOcc = mix(1.0, 1.0 - depth * 0.45, 0.35);
    float shade = clamp(${shadeExpr} / 0.52, 0.45, 1.6);
    float ao = clamp(vUv0.z, 0.0, 1.0);
    float rootShade = mix(0.72, 1.0, smoothstep(0.0, 0.42, tip));
    vec3 albedo = baseColor * rootShade * mix(1.0, 1.18, tip) * shade;
    float diffuseAo = mix(0.88, 1.0, ao) * strandAo;
    float specOcc = strandAo * strandAo * depthOcc * mix(0.60, 1.0, ao);${controlsGlsl}
    vec3 col = albedo * hemi(N) * ao * strandAo * LOOK_AMBIENT;
    for (int i = 0; i < 3; i++) {
      vec3 L = normalize(lightDir[i]);
      float shadow = clamp(vUv1.z + dot(vUv3.xyz, L), 0.0, 1.0);
      float wrap = clamp((dot(N, L) + 0.42) / 1.42, 0.0, 1.0);
      float dotTL = dot(T, L);
      float sinTL = sqrt(max(0.0, 1.0 - dotTL * dotTL));
      float diffLobe = mix(wrap, sinTL, 0.30);
      vec3 H = normalize(L + V);
      float sR = kajiya(normalize(T + N * (-V3_ALPHA_RAD + jR)), H, 90.0);
      float sTRT = kajiya(normalize(T + N * (1.5 * V3_ALPHA_RAD + jT)), H, 18.0);
      vec3 spec = highlightColor * sR * (0.55 + ringWeight) + secondaryColor * albedo * sTRT * sparkle;
      vec3 tt = albedo * albedo * smoothstep(-0.2, 0.6, -dot(L, V)) * (1.0 - depth) * 0.8;
      col += lightColor[i] * shadow * (diffuseAo * albedo * diffLobe * LOOK_DIFFUSE
        + specOcc * spec * rootShade * clamp(dot(Nd, L) + 0.25, 0.0, 1.0) + tt);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;
}

export function lookHairMaterial(atlas: AtlasInfo, rig: Rig, ap: Appearance, headRotation: THREE.Matrix3, shading: CardShading = 'm3') {
  const v3 = isV3CardShading(shading) && !!atlas.atlas3;
  if (shading === 'v3-packed' && !atlas.atlas3?.packed) {
    throw new Error('cardShading=v3-packed requires a packed-v1 atlas (e.g. atlas3-hybrid-packed); refusing mixed version');
  }
  if ((shading === 'v3' || shading === 'v3-srgb') && atlas.atlas3?.packed) {
    throw new Error(`Legacy cardShading=${shading} cannot be paired with a packed-v1 atlas (Data.R holds jitter, not strand ID); select cardShading=v3-packed or a legacy atlas3`);
  }
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...atlasUniforms(atlas), ...lightUniforms(rig),
      ...(v3 ? { atlasNormal: { value: atlas.atlas3!.normal }, atlasData: { value: atlas.atlas3!.data } } : {}),
      baseColor: { value: linear(ap.baseColor, '#28211d') },
      highlightColor: { value: linear(ap.highlightColor, '#55483f') },
      secondaryColor: { value: linear(ap.secondaryHighlightColor, '#382f29') },
      ringWeight: { value: ap.angelRingWeight ?? 0.15 },
      headRot: { value: headRotation },
    },
    vertexShader: hairVertexHead + 'varying vec4 vUv3;\nvoid main() {' + hairVertexBody + 'vUv3 = uv3v; }',
    fragmentShader: /* glsl */ `
      varying vec4 vUv0; varying vec4 vUv1; varying vec4 vUv2; varying vec4 vUv3; varying vec3 vWorldPos; varying vec3 vNormal;
      varying vec3 vTangent; varying float vTile; varying float vCard; varying float vLayer;
      ${alphaTestGlsl}
      ${lightsGlsl}
      uniform vec3 baseColor; uniform vec3 highlightColor; uniform vec3 secondaryColor; uniform float ringWeight; uniform mat3 headRot;
      vec3 decodeOct(vec2 o) {
        vec3 n = vec3(o, 1.0 - abs(o.x) - abs(o.y));
        if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
        return normalize(n);
      }
      float kajiya(vec3 t, vec3 h, float e) { float th = dot(t, h); return pow(sqrt(max(0.0, 1.0 - th * th)), e); }
      void main() {
        if (cardAlpha() < alphaCutoff) discard;
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 Ng = normalize(vNormal); if (dot(Ng, V) < 0.0) Ng = -Ng;
        vec3 Nd = normalize(headRot * decodeOct(vUv2.xy)); // smoothed dome normal (head space to world)
        vec3 N = normalize(mix(Ng, Nd, 0.65));
        vec3 T = normalize(vTangent);
        float ao = clamp(vUv0.z, 0.0, 1.0);
        float tip = clamp(vUv0.y, 0.0, 1.0);
        // Root-to-tip darkening (coordU) and bakedAO (uv0.z) separate the layered cards; AO also dims direct light a little.
        float rootShade = mix(0.5, 1.0, smoothstep(0.0, 0.45, tip));
        vec3 albedo = baseColor * rootShade * mix(1.0, 1.2, tip);
        float directAo = mix(0.55, 1.0, ao);
        vec3 col = albedo * hemi(N) * ao * LOOK_AMBIENT;
        for (int i = 0; i < 3; i++) {
          vec3 L = normalize(lightDir[i]);
          float shadow = clamp(vUv1.z + dot(vUv3.xyz, L), 0.0, 1.0);
          float wrap = max(0.0, (dot(N, L) + 0.35) / 1.35);
          vec3 H = normalize(L + V);
          float s1 = kajiya(normalize(T + Nd * 0.08), H, 90.0);
          float s2 = kajiya(normalize(T - Nd * 0.12), H, 18.0);
          // Secondary (root-ward, broad) lobe tinted by the albedo, as Unity's AS_HairKKApprox does
          // (spec2 * albedo * specColor2): on dark hair the broad lobe stays dark instead of lifting the whole card.
          vec3 spec = highlightColor * s1 * (0.55 + ringWeight) + secondaryColor * albedo * s2;
          col += lightColor[i] * shadow * directAo * (albedo * wrap * LOOK_DIFFUSE + spec * rootShade * max(0.0, dot(Nd, L) + 0.2));
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.DoubleSide,
    alphaToCoverage: true,
  });
  if (v3 && shading !== 'm3') {
    // Same declarations and helpers as M3 (everything before M3's main), then the v3 main.
    const head = material.fragmentShader.slice(0, material.fragmentShader.indexOf('void main()'));
    material.fragmentShader = head + cardV3Glsl + cardV3Body(shading);
  }
  return material;
}

/**
 * Clay head and body under the same rig. With painted = true (the ScalpFade submeshes) the clay blends toward the
 * preset's base hair colour by the fade weight, lit the same way. Double-sided.
 * PBR Fade Pack mode (packOn, painted only): the blend weight is the pack's alpha times AetherStrand's edge and on-scalp
 * weights, the hair colour is multiplied by the pack AO, the normal is perturbed by the pack normal map, and a small
 * roughness-driven specular (dielectric F0 0.04, normalised Blinn-Phong) is added under the fade.
 */
export function lookHeadMaterial(rig: Rig, painted = false) {
  return new THREE.ShaderMaterial({
    uniforms: { ...lightUniforms(rig), albedo: { value: new THREE.Color('#b8a898') }, ...(painted ? { ...scalpUniforms, ...fadePackUniforms, fadeOn: { value: 1 } } : {}) },
    vertexShader: `varying vec3 vN; varying vec3 vP; ${painted ? 'attribute vec3 scalp; varying vec3 vScalp;' : ''}
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
        ${painted ? 'vScalp = scalp;' : ''}
        gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vP; uniform vec3 albedo; ${lightsGlsl} ${painted ? scalpFadeGlsl + fadePackGlsl : ''}
      void main() {
        // Side from the screen: the triangle's own normal, turned toward the eye, says whether we see the outside
        // (keep the smooth outward normal) or the inside (flip it). Grazing silhouette pixels no longer flip.
        vec3 V = normalize(cameraPosition - vP);
        vec3 Ng = normalize(cross(dFdx(vP), dFdy(vP))); if (dot(Ng, V) < 0.0) Ng = -Ng;
        vec3 N = normalize(vN); if (dot(N, Ng) < 0.0) N = -N;
        vec3 a = albedo;
        float specW = 0.0, rough = 1.0, fadeW = 0.0, fadeAo = 1.0, fadeShade = 1.0;
        vec3 sheen = vec3(0.0);
        ${painted ? `
        if (packOn > 0.5) {
          FadePack f = fadePackSample(vP, N);
          fadeW = clamp(f.opacity, 0.0, 1.0); fadeAo = f.ao; fadeShade = f.shade;
          N = f.normal; specW = fadeW; rough = f.roughness;
          // Hair-tinted, AO-damped matte sheen instead of an untinted 0.04 (no grey-blue cast on dark paint).
          sheen = mix(vec3(0.02), fadeColor * 0.30, 0.75) * fadeAo * 0.45 * mix(1.0, fadeShade * 1.3, fadeW);
        } else {
          fadeW = scalpFade();
        }
        a = mix(albedo, fadeColor * FADE_LIFT * fadeAo * fadeShade, fadeW);` : ''}
        vec3 col = a * hemi(N) * LOOK_AMBIENT;
        float e = 2.0 / max(rough * rough, 1e-3) - 2.0;
        for (int i = 0; i < 3; i++) {
          vec3 L = normalize(lightDir[i]);
          float ndl = max(0.0, dot(N, L));
          float wrap = clamp((dot(N, L) + 0.35) / 1.35, 0.0, 1.0);
          col += a * lightColor[i] * mix(ndl, wrap, fadeW) * LOOK_DIFFUSE;
          if (specW > 0.0) col += lightColor[i] * sheen * specW * (e + 2.0) / 8.0 * pow(max(0.0, dot(N, normalize(L + V))), e) * ndl;
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.DoubleSide,
  });
}
