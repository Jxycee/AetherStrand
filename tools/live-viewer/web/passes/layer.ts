// Layer pass: each card coloured by its CardLayerId (uv3.w): InnerMass, MainLocks, EdgeCards, StrandCards, FadeCaps.
import * as THREE from 'three';
import { LAYER_COLORS } from '../../server/palette';
import { flatHairMaterial, flatHeadMaterial, type AtlasInfo } from './shared';

export function layerHairMaterial(atlas: AtlasInfo) {
  const colors = LAYER_COLORS.map(c => new THREE.Vector3(c[0] / 255, c[1] / 255, c[2] / 255));
  return flatHairMaterial(atlas, `uniform vec3 layerColors[${colors.length}];
    vec3 layerColor() { int l = int(clamp(floor(vLayer + 0.5), 0.0, ${colors.length - 1}.0)); vec3 c = layerColors[0];
      for (int i = 0; i < ${colors.length}; i++) if (i == l) c = layerColors[i]; return c; }`, 'layerColor()', { layerColors: { value: colors } });
}

export const layerHeadMaterial = () => flatHeadMaterial([200, 194, 186]);
