// Look pass: a readable stylised shading of the hair under the studio rig (rig_studio.json), for judging placement and
// form. It is NOT Unity's V2 hair shader; style approval stays with Unity renders. Output is linear HDR; the renderer's
// output pass applies ACES filmic (exposure 1.16) and sRGB, as the web rig does.
import * as THREE from 'three';
import { scalpFadeGlsl, scalpUniforms } from './scalp';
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

const lightsGlsl = /* glsl */ `
  uniform vec3 lightDir[3];
  uniform vec3 lightColor[3];
  uniform vec3 skyColor;
  uniform vec3 groundColor;
  vec3 hemi(vec3 n) { return mix(groundColor, skyColor, 0.5 + 0.5 * n.y); }
`;

export function lookHairMaterial(atlas: AtlasInfo, rig: Rig, ap: Appearance, headRotation: THREE.Matrix3) {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...atlasUniforms(atlas), ...lightUniforms(rig),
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
        vec3 col = albedo * hemi(N) * ao;
        for (int i = 0; i < 3; i++) {
          vec3 L = normalize(lightDir[i]);
          float shadow = clamp(vUv1.z + dot(vUv3.xyz, L), 0.0, 1.0);
          float wrap = max(0.0, (dot(N, L) + 0.35) / 1.35);
          vec3 H = normalize(L + V);
          float s1 = kajiya(normalize(T + Nd * 0.08), H, 90.0);
          float s2 = kajiya(normalize(T - Nd * 0.12), H, 18.0);
          vec3 spec = highlightColor * s1 * (0.55 + ringWeight) + secondaryColor * s2 * 0.35;
          col += lightColor[i] * shadow * directAo * (albedo * wrap + spec * rootShade * max(0.0, dot(Nd, L) + 0.2));
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.DoubleSide,
    alphaToCoverage: true,
  });
}

/**
 * Clay head and body under the same rig. With painted = true (the ScalpFade submeshes) the clay blends toward the
 * preset's base hair colour by the fade weight, lit the same way. Double-sided.
 */
export function lookHeadMaterial(rig: Rig, painted = false) {
  return new THREE.ShaderMaterial({
    uniforms: { ...lightUniforms(rig), albedo: { value: new THREE.Color('#b8a898') }, ...(painted ? { ...scalpUniforms, fadeOn: { value: 1 } } : {}) },
    vertexShader: `varying vec3 vN; varying vec3 vP; ${painted ? 'attribute vec3 scalp; varying vec3 vScalp;' : ''}
      void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; vN = normalize(mat3(modelMatrix) * normal);
        ${painted ? 'vScalp = scalp;' : ''}
        gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vP; uniform vec3 albedo; ${lightsGlsl} ${painted ? scalpFadeGlsl : ''}
      void main() {
        // Side from the screen: the triangle's own normal, turned toward the eye, says whether we see the outside
        // (keep the smooth outward normal) or the inside (flip it). Grazing silhouette pixels no longer flip.
        vec3 V = normalize(cameraPosition - vP);
        vec3 Ng = normalize(cross(dFdx(vP), dFdy(vP))); if (dot(Ng, V) < 0.0) Ng = -Ng;
        vec3 N = normalize(vN); if (dot(N, Ng) < 0.0) N = -N;
        vec3 a = albedo;
        ${painted ? 'a = mix(albedo, fadeColor, scalpFade());' : ''}
        vec3 col = a * hemi(N) * 0.6;
        for (int i = 0; i < 3; i++) col += a * lightColor[i] * max(0.0, dot(N, normalize(lightDir[i]))) * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.DoubleSide,
  });
}
