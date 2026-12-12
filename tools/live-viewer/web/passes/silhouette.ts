// Silhouette pass: hair near-black on the light background, head and body mid grey (CLAUDE.md's *_silhouette_light
// look), so dark spikes and stray strands stay visible.
import { flatHairMaterial, flatHeadMaterial, type AtlasInfo } from './shared';

export const SILHOUETTE_HAIR: [number, number, number] = [26, 24, 22];
export const silhouetteHairMaterial = (atlas: AtlasInfo) =>
  flatHairMaterial(atlas, '', `vec3(${SILHOUETTE_HAIR.map(c => (c / 255).toFixed(6)).join(', ')})`);
export const silhouetteHeadMaterial = () => flatHeadMaterial([168, 160, 152]);
/** Painted submeshes: ScalpFade weight >= 0.5 counts as hair (the scorer's paint mask), drawn in the hair colour. */
export const silhouettePaintedMaterial = () => flatHeadMaterial([168, 160, 152], SILHOUETTE_HAIR);
