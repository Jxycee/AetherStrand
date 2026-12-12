// Family pass: each card in its guide family's colour (Unity's IdFamily + palette, see server/palette.ts).
import * as THREE from 'three';
import type { RGB } from '../../server/palette';
import { flatHairMaterial, flatHeadMaterial, type AtlasInfo } from './shared';

export const CARD_TEX_WIDTH = 1024;

/** One texel per card (RGBA8, nearest), looked up by card index. */
export function cardColorTexture(colors: RGB[]): THREE.DataTexture {
  const h = Math.max(1, Math.ceil(colors.length / CARD_TEX_WIDTH));
  const data = new Uint8Array(CARD_TEX_WIDTH * h * 4);
  colors.forEach((c, i) => data.set([c[0], c[1], c[2], 255], i * 4));
  const t = new THREE.DataTexture(data, CARD_TEX_WIDTH, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
}

export const cardLookupGlsl = `
  uniform sampler2D cardColors;
  uniform float cardTexHeight;
  vec3 cardColor() {
    float c = floor(vCard + 0.5);
    vec2 uv = vec2((mod(c, ${CARD_TEX_WIDTH}.0) + 0.5) / ${CARD_TEX_WIDTH}.0, (floor(c / ${CARD_TEX_WIDTH}.0) + 0.5) / cardTexHeight);
    return texture2D(cardColors, uv).rgb;
  }`;

export function familyHairMaterial(atlas: AtlasInfo, cardFamilyColors: RGB[]) {
  const tex = cardColorTexture(cardFamilyColors);
  return flatHairMaterial(atlas, cardLookupGlsl, 'cardColor()', { cardColors: { value: tex }, cardTexHeight: { value: tex.image.height } });
}

export const familyHeadMaterial = () => flatHeadMaterial([200, 194, 186]);
