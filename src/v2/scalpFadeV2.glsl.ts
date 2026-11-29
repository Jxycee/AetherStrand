/**
 * AetherStrand 2.0 — Milestone M2 (AET-28 & AET-7)
 * Web GLSL Parity Shader (`scalpFadeV2.glsl.ts`) matching
 * `AetherStrand_ScalpFadeV2_URP.shader` for WebGL2 / Three.js preview busts.
 *
 * Features:
 * - Dual-tiling (+ 3rd rotated micro-tap) follicle/stubble blending via low-freq noise warp
 * - Shared Follicle Distance-Field + Length Mask texture (RGBA) with procedural fallback
 * - Porous hair-color tint (soft hairlines, never overly dark or hard-edged)
 * - Length-weighted root darkening + Kajiya-Kay anisotropic sheen for lock-lighting parity
 * - Lowest-LOD baked scalp fallback blend (manual + camera distance)
 * - Optional buzz/fade shell-index opacity & inverted-AO gradient (1-10 mm shells)
 *
 * Clean-room, deterministic, zero third-party references.
 */

export interface ScalpFadeV2UniformValues {
  uSkinTint: [number, number, number];
  uHairBaseColor: [number, number, number];
  uHairTipColor: [number, number, number];
  uAnisoTint: [number, number, number];
  uLightDir: [number, number, number];
  uLightColor: [number, number, number];
  uAmbientColor: [number, number, number];

  uMaxLengthMm: number;
  uHairlineSoftness: number;
  uHairlinePorosity: number;
  uMaxHairTintCoverage: number;
  uSideburnDensityBoost: number;

  uTilingA: [number, number, number];
  uTilingB: [number, number, number];
  uNoiseTiling: [number, number, number];
  uStubbleContrast: number;
  uFadeTextureStrength: number;

  uRootDarkening: number;
  uAnisoStrength: number;
  uAnisoShift: number;
  uAnisoRoughness: number;

  uLodFallbackBlend: number;
  uLodFallbackStartDist: number;
  uLodFallbackEndDist: number;

  uEnableShellLayer: number; // 0.0 = base scalp, 1.0 = shell layer
  uShellIndexNorm: number;
  uShellMaxHeightMm: number;
  uShellExtrusionMeters: number;
  uShellOpacityFalloff: number;
  uShellInvertedAO: number;
  uShellAlphaCutoff: number;

  uHasDetailTextures: number; // 0.0 = procedural dual-tiling follicle fallback, 1.0 = bound textures
  uHasBakedFallback: number;  // 0.0 = smooth fallback color, 1.0 = bound fallback texture
}

export function createDefaultScalpFadeV2Uniforms(): ScalpFadeV2UniformValues {
  return {
    uSkinTint: [0.84, 0.68, 0.58],
    uHairBaseColor: [0.16, 0.12, 0.09],
    uHairTipColor: [0.28, 0.22, 0.17],
    uAnisoTint: [0.95, 0.90, 0.85],
    uLightDir: [0.45, 0.78, 0.43],
    uLightColor: [1.0, 0.97, 0.92],
    uAmbientColor: [0.24, 0.25, 0.28],

    uMaxLengthMm: 48.0,
    uHairlineSoftness: 0.065,
    uHairlinePorosity: 0.58,
    uMaxHairTintCoverage: 0.86,
    uSideburnDensityBoost: 0.92,

    uTilingA: [26.0, 26.0, 0.37],
    uTilingB: [41.0, 41.0, 1.19],
    uNoiseTiling: [3.7, 3.7, 0.11],
    uStubbleContrast: 1.25,
    uFadeTextureStrength: 1.0,

    uRootDarkening: 0.28,
    uAnisoStrength: 0.24,
    uAnisoShift: 0.08,
    uAnisoRoughness: 0.36,

    uLodFallbackBlend: 0.0,
    uLodFallbackStartDist: 6.0,
    uLodFallbackEndDist: 14.0,

    uEnableShellLayer: 0.0,
    uShellIndexNorm: 0.0,
    uShellMaxHeightMm: 10.0,
    uShellExtrusionMeters: 0.0,
    uShellOpacityFalloff: 1.15,
    uShellInvertedAO: 0.45,
    uShellAlphaCutoff: 0.18,

    uHasDetailTextures: 0.0,
    uHasBakedFallback: 0.0,
  };
}

export const SCALP_FADE_V2_VERTEX_SHADER = /* glsl */ `
precision highp float;

attribute vec4 tangent;

uniform float uEnableShellLayer;
uniform float uShellIndexNorm;
uniform float uShellExtrusionMeters;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldTangent;
varying vec3 vWorldBitangent;

void main() {
  vec3 pos = position;
  if (uEnableShellLayer > 0.5) {
    pos += normalize(normal) * (uShellIndexNorm * uShellExtrusionMeters);
  }

  vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);

  // Compute world tangent & bitangent (fallback to orthogonal basis if tangent attribute is zero)
  vec3 tObj = length(tangent.xyz) > 0.001 ? tangent.xyz : normalize(cross(vec3(0.0, 1.0, 0.0), normal + vec3(0.0001, 0.0, 0.0)));
  float tSign = abs(tangent.w) > 0.5 ? tangent.w : 1.0;
  vWorldTangent = normalize(mat3(modelMatrix) * tObj);
  vWorldBitangent = normalize(cross(vWorldNormal, vWorldTangent) * tSign);

  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

export const SCALP_FADE_V2_FRAGMENT_SHADER = /* glsl */ `
precision highp float;

uniform sampler2D uSkinBaseMap;
uniform sampler2D uFollicleMaskTex;       // R=SDF(0.5=edge), G=LengthNorm, B=Density, A=SideburnWeight
uniform sampler2D uFollicleDetailTexA;
uniform sampler2D uFollicleDetailTexB;
uniform sampler2D uNoiseBlendTex;
uniform sampler2D uBakedScalpFallbackTex;

uniform vec3 uSkinTint;
uniform vec3 uHairBaseColor;
uniform vec3 uHairTipColor;
uniform vec3 uAnisoTint;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uAmbientColor;

uniform float uMaxLengthMm;
uniform float uHairlineSoftness;
uniform float uHairlinePorosity;
uniform float uMaxHairTintCoverage;
uniform float uSideburnDensityBoost;

uniform vec3 uTilingA;
uniform vec3 uTilingB;
uniform vec3 uNoiseTiling;
uniform float uStubbleContrast;
uniform float uFadeTextureStrength;

uniform float uRootDarkening;
uniform float uAnisoStrength;
uniform float uAnisoShift;
uniform float uAnisoRoughness;

uniform float uLodFallbackBlend;
uniform float uLodFallbackStartDist;
uniform float uLodFallbackEndDist;

uniform float uEnableShellLayer;
uniform float uShellIndexNorm;
uniform float uShellMaxHeightMm;
uniform float uShellOpacityFalloff;
uniform float uShellInvertedAO;
uniform float uShellAlphaCutoff;

uniform float uHasDetailTextures;
uniform float uHasBakedFallback;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vWorldTangent;
varying vec3 vWorldBitangent;

vec2 rotateUV(vec2 uv, float angleRad) {
  float s = sin(angleRad);
  float c = cos(angleRad);
  return vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise2D(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Procedural cellular follicle pore pattern used when detail textures are not bound
vec2 proceduralFollicleTap(vec2 uv) {
  vec2 g = floor(uv);
  vec2 f = fract(uv);
  float minDist = 1.0;
  float cellRand = 0.5;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 neighbor = vec2(float(x), float(y));
      vec2 cell = g + neighbor;
      vec2 jitter = vec2(hash21(cell), hash21(cell + 19.73));
      vec2 diff = neighbor + jitter - f;
      float d = length(diff);
      if (d < minDist) {
        minDist = d;
        cellRand = jitter.x;
      }
    }
  }
  float follicleDot = 1.0 - smoothstep(0.14, 0.36, minDist);
  float microAO = mix(0.65, 1.0, cellRand);
  return vec2(follicleDot, microAO);
}

// Dual-tiling + 3rd rotated micro-tap follicle pattern with low-frequency noise warp
vec2 sampleDualTilingFollicle(vec2 uv) {
  vec3 noiseSample;
  if (uHasDetailTextures > 0.5) {
    noiseSample = texture2D(uNoiseBlendTex, uv * uNoiseTiling.xy).rgb;
  } else {
    float n1 = valueNoise2D(uv * uNoiseTiling.xy);
    float n2 = valueNoise2D(uv * uNoiseTiling.xy + vec2(17.3, 9.1));
    float n3 = valueNoise2D(uv * uNoiseTiling.xy * 1.45 + vec2(4.7, 23.8));
    noiseSample = vec3(n1, n2, n3);
  }

  vec2 warp = (noiseSample.rg * 2.0 - 1.0) * uNoiseTiling.z;
  vec2 uvA = rotateUV(uv + warp, uTilingA.z) * uTilingA.xy;
  vec2 uvB = rotateUV(uv - warp * 0.73 + vec2(0.317, 0.619), uTilingB.z) * uTilingB.xy;
  vec2 uvC = rotateUV(uv + warp * 0.41 + vec2(0.713, 0.193), uTilingA.z + 2.094395) * (uTilingA.xy * 1.37);

  vec2 tapA;
  vec2 tapB;
  vec2 tapC;
  if (uHasDetailTextures > 0.5) {
    tapA = texture2D(uFollicleDetailTexA, uvA).rg;
    tapB = texture2D(uFollicleDetailTexB, uvB).rg;
    tapC = texture2D(uFollicleDetailTexA, uvC).rg;
  } else {
    tapA = proceduralFollicleTap(uvA);
    tapB = proceduralFollicleTap(uvB);
    tapC = proceduralFollicleTap(uvC);
  }

  vec2 blendedAB = mix(tapA, tapB, clamp(noiseSample.b, 0.0, 1.0));
  vec2 combined = mix(blendedAB, tapC, 0.22);
  combined.r = clamp((combined.r - 0.5) * uStubbleContrast + 0.5, 0.0, 1.0);
  return combined;
}

float evaluateShellAlpha(vec4 maskSample, float stubbleDensity) {
  float sdfVal = maskSample.r - 0.5;
  float hairLengthMm = maskSample.g * uMaxLengthMm;
  float currentShellMm = uShellIndexNorm * uShellMaxHeightMm;
  float heightMask = smoothstep(currentShellMm - 0.85, currentShellMm + 0.65, hairLengthMm);
  float hairlineMask = smoothstep(-0.02, uHairlineSoftness, sdfVal);
  float radialTaper = pow(clamp(1.0 - uShellIndexNorm * 0.82, 0.0, 1.0), uShellOpacityFalloff);
  return clamp(stubbleDensity * maskSample.b * heightMask * hairlineMask * radialTaper, 0.0, 1.0);
}

vec3 computeAnisotropicSheen(
  vec3 lightCol,
  vec3 L,
  vec3 V,
  vec3 N,
  vec3 strandT,
  float hairPresence,
  float roughness
) {
  vec3 shiftedT = normalize(strandT + N * uAnisoShift);
  vec3 H = normalize(L + V);
  float dotTH = dot(shiftedT, H);
  float sinTH = sqrt(max(0.0001, 1.0 - dotTH * dotTH));
  float dirAtten = smoothstep(-1.0, 0.0, dotTH);
  float exponent = mix(64.0, 8.0, clamp(roughness, 0.0, 1.0));
  float spec = dirAtten * pow(sinTH, exponent);
  float ndotl = max(dot(N, L), 0.0);
  return lightCol * uAnisoTint * uHairTipColor * (spec * ndotl * hairPresence * uAnisoStrength);
}

void main() {
  vec4 maskSample = texture2D(uFollicleMaskTex, vUv);
  float sdfSigned = maskSample.r - 0.5;
  float lengthNorm = maskSample.g;
  float densityMask = maskSample.b;
  float sideburnWeight = maskSample.a;

  vec2 dualStubble = sampleDualTilingFollicle(vUv);
  float stubblePattern = dualStubble.r;
  float microAO = dualStubble.g;

  if (uEnableShellLayer > 0.5) {
    float shellAlpha = evaluateShellAlpha(maskSample, stubblePattern);
    if (shellAlpha < uShellAlphaCutoff) {
      discard;
    }
  }

  float hairlineEdge = smoothstep(0.0, max(uHairlineSoftness, 0.005), sdfSigned);
  float effectiveDensity = clamp(densityMask * mix(1.0, uSideburnDensityBoost, sideburnWeight), 0.0, 1.0);
  float stubbleWeight = mix(0.45, 1.0, clamp(stubblePattern * uFadeTextureStrength, 0.0, 1.0));
  float porousMask = clamp(hairlineEdge * effectiveDensity * mix(1.0, stubbleWeight, uHairlinePorosity), 0.0, 1.0);
  float coverage = clamp(porousMask * mix(0.42, uMaxHairTintCoverage, sqrt(lengthNorm)), 0.0, 1.0);

  vec3 skinAlbedo = texture2D(uSkinBaseMap, vUv).rgb * uSkinTint;
  vec3 hairAlbedo = mix(uHairBaseColor, uHairTipColor, clamp(lengthNorm * 0.35, 0.0, 1.0));
  float rootAO = 1.0 - uRootDarkening * lengthNorm * effectiveDensity * mix(0.6, 1.0, microAO);
  vec3 shadedHair = hairAlbedo * rootAO;

  if (uEnableShellLayer > 0.5) {
    float invertedAO = mix(1.0 - uShellInvertedAO, 1.0, uShellIndexNorm);
    shadedHair *= invertedAO;
  }

  vec3 detailedAlbedo = mix(skinAlbedo, shadedHair, coverage);

  float camDist = distance(cameraPosition, vWorldPos);
  float autoLodT = clamp((camDist - uLodFallbackStartDist) / max(uLodFallbackEndDist - uLodFallbackStartDist, 0.01), 0.0, 1.0);
  float lodBlend = clamp(max(uLodFallbackBlend, autoLodT), 0.0, 1.0);

  vec3 fallbackAlbedo = uHasBakedFallback > 0.5
    ? texture2D(uBakedScalpFallbackTex, vUv).rgb
    : mix(skinAlbedo, uHairBaseColor, clamp(effectiveDensity * 0.72, 0.0, 1.0));
  vec3 finalAlbedo = mix(detailedAlbedo, fallbackAlbedo, lodBlend);

  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L = normalize(uLightDir);
  vec3 strandFlow = normalize(-vWorldBitangent);

  float ndotl = max(dot(N, L), 0.0);
  float anisoPresence = coverage * (1.0 - lodBlend * 0.75);

  vec3 color = uAmbientColor * finalAlbedo;
  color += finalAlbedo * uLightColor * ndotl;
  color += computeAnisotropicSheen(uLightColor, L, V, N, strandFlow, anisoPresence, uAnisoRoughness);

  gl_FragColor = vec4(color, 1.0);
}
`;
