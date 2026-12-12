// ID pass (plan L5): each card in its Unity ID colour (card + 1 as R low byte, G middle, B high), the head and body
// black as occluders, black background. Same encoding as V2LookRender's _idpass PNGs, so id_overlay.py can read it.
import { flatHairMaterial, flatHeadMaterial, type AtlasInfo } from './shared';

export const ID_BACKGROUND = '#000000';

export function idHairMaterial(atlas: AtlasInfo) {
  return flatHairMaterial(atlas, '', `vec3(mod(floor(vCard + 0.5) + 1.0, 256.0), mod(floor((floor(vCard + 0.5) + 1.0) / 256.0), 256.0), floor((floor(vCard + 0.5) + 1.0) / 65536.0)) / 255.0`);
}

export const idHeadMaterial = () => flatHeadMaterial([0, 0, 0]);
