// GLSL shared by every hair pass: the card atlas alpha test, mirrored from the scorer's alphaSampler (raster.ts) and
// the shader's tile pick. The canonical atlas keeps its alpha in the red channel; an atlas3 colour map (Track 1a) keeps
// it in alpha (atlasAlphaA = 1). Texture v = 0 is the image's bottom row (Unity).
import * as THREE from 'three';
import { scalpFadeGlsl, scalpUniforms } from './scalp';

export const hairVertexHead = /* glsl */ `
  attribute vec4 uv0v;      // cardU, coordU, bakedAO, lockStyle
  attribute vec4 uv1v;      // rootU, rootV, shL0, seed
  attribute vec4 uv2v;      // oct smooth normal xy, ring uv
  attribute vec4 uv3v;      // shL1 xyz, layerId
  attribute vec4 tangentv;  // root-to-tip flow tangent (world), w handedness
  attribute float cardIndex;
  attribute float cardTileV;
  varying vec4 vUv0;
  varying vec4 vUv1;
  varying vec4 vUv2;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vTangent;
  varying float vTile;
  varying float vCard;
  varying float vLayer;
`;

export const hairVertexBody = /* glsl */ `
  vUv0 = uv0v; vUv1 = uv1v; vUv2 = uv2v; vTile = cardTileV; vCard = cardIndex; vLayer = uv3v.w;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vTangent = normalize(mat3(modelMatrix) * tangentv.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
`;

export const alphaTestGlsl = /* glsl */ `
  uniform sampler2D atlas;
  uniform vec4 atlasGrid;   // cols, size, tileW, tileH
  uniform vec2 atlasContent; // contentW, contentH
  uniform float atlasPad;
  uniform float alphaCutoff;
  uniform float atlasAlphaA;
  /** The card's atlas texel: its tile's content rect, u across the card, v root to tip. */
  vec2 atlasUv() {
    float tile = floor(vTile + 0.5);
    float cols = atlasGrid.x, size = atlasGrid.y;
    float u0 = mod(tile, cols) * atlasGrid.z + atlasPad + 0.5;
    float v0 = floor(tile / cols) * atlasGrid.w + atlasPad + 0.5;
    float w = atlasContent.x - 1.0, h = atlasContent.y - 1.0;
    float u = clamp(vUv0.x, 0.0, 1.0), v = clamp(vUv0.y, 0.0, 1.0);
    return vec2((u0 + u * w) / size, (v0 + v * h) / size);
  }
  float cardAlpha() {
    float u = clamp(vUv0.x, 0.0, 1.0), v = clamp(vUv0.y, 0.0, 1.0);
    vec4 texel = texture2D(atlas, atlasUv());
    float a = atlasAlphaA > 0.5 ? texel.a : texel.r;
    float coreSteps = floor(vUv0.w * 0.5);
    if (coreSteps > 0.0) {
      float hw = coreSteps * 0.025 * clamp((0.95 - v) / 0.35, 0.0, 1.0);
      a = max(a, 1.0 - smoothstep(hw - 0.03, hw + 0.01, abs(u - 0.5)));
    }
    return a;
  }
`;

export interface AtlasInfo {
  texture: THREE.Texture;
  layout: { cols: number; size: number; tileW: number; tileH: number; contentW: number; contentH: number; padPx: number };
  /** Track 1a atlas3: the colour map (texture) holds the shade in RGB and the coverage in A, plus these two maps. */
  atlas3?: { normal: THREE.Texture; data: THREE.Texture; packed?: boolean };
}

export function atlasUniforms(a: AtlasInfo, cutoff = 0.5) {
  const L = a.layout;
  return {
    atlas: { value: a.texture },
    atlasGrid: { value: new THREE.Vector4(L.cols, L.size, L.tileW, L.tileH) },
    atlasContent: { value: new THREE.Vector2(L.contentW, L.contentH) },
    atlasPad: { value: L.padPx },
    alphaCutoff: { value: cutoff },
    atlasAlphaA: { value: a.atlas3 ? 1 : 0 },
  };
}

/** A flat-coloured hair pass (id, family, layer, silhouette): the colour comes from colorExpr, written as raw bytes. */
export function flatHairMaterial(atlas: AtlasInfo, colorDecl: string, colorExpr: string, uniforms: Record<string, THREE.IUniform> = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...atlasUniforms(atlas), ...uniforms },
    vertexShader: hairVertexHead + 'void main() {' + hairVertexBody + '}',
    fragmentShader: `
      varying vec4 vUv0; varying vec4 vUv1; varying vec4 vUv2; varying vec3 vWorldPos; varying vec3 vNormal; varying vec3 vTangent;
      varying float vTile; varying float vCard; varying float vLayer;
      ${alphaTestGlsl}
      ${colorDecl}
      void main() {
        if (cardAlpha() < alphaCutoff) discard;
        gl_FragColor = vec4(${colorExpr}, 1.0);
      }`,
    side: THREE.DoubleSide,
  });
}

/**
 * Flat colour for the head and body (raw bytes, no lighting). With paintRgb, this is the material of the painted
 * (ScalpFade) submeshes: pixels whose fade weight reaches 0.5 take paintRgb, the scorer's paint-mask threshold.
 * Double-sided: the browser keeps Unity's winding and doesn't guess which side faces out.
 */
export function flatHeadMaterial(rgb: [number, number, number], paintRgb?: [number, number, number]) {
  const v3 = (c: [number, number, number]) => new THREE.Vector3(c[0] / 255, c[1] / 255, c[2] / 255);
  if (!paintRgb) {
    return new THREE.ShaderMaterial({
      uniforms: { color: { value: v3(rgb) } },
      vertexShader: 'void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 color; void main() { gl_FragColor = vec4(color, 1.0); }',
      side: THREE.DoubleSide,
    });
  }
  return new THREE.ShaderMaterial({
    uniforms: { ...scalpUniforms, fadeOn: { value: 1 }, color: { value: v3(rgb) }, paintColor: { value: v3(paintRgb) } },
    vertexShader: 'attribute vec3 scalp; varying vec3 vScalp; void main() { vScalp = scalp; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
    fragmentShader: scalpFadeGlsl + 'uniform vec3 color; uniform vec3 paintColor; void main() { gl_FragColor = vec4(scalpFade() >= 0.5 ? paintColor : color, 1.0); }',
    side: THREE.DoubleSide,
  });
}
