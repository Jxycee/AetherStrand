// Track 1a atlas3 (tools/card-atlas3/bake.py): the 3-map PBR card atlas on the canonical tile grid. Two baked variants
// live in the gitignored work/atlas3/<variant>/ of the viewer repo and are picked like any other atlas (atlas=atlas3 or
// atlas=atlas3-hd). They are candidates only: never committed, bundled or synced, and the canonical atlas stays the
// default (promoting an atlas needs Jaycee's approval).
import fs from 'node:fs';
import path from 'node:path';
import { ATLAS3_MAPS, ATLAS3_VARIANTS, isAtlas3, type Atlas3Name } from './atlas3Names';

export { ATLAS3_MAPS, ATLAS3_VARIANTS, isAtlas3, type Atlas3Name };

/** The atlas3 names whose three maps are all on disk. */
export function availableAtlas3(dir: string): Atlas3Name[] {
  return (Object.keys(ATLAS3_VARIANTS) as Atlas3Name[])
    .filter(n => ATLAS3_MAPS.every(m => fs.existsSync(path.join(dir, ATLAS3_VARIANTS[n], m))));
}

/** Absolute path of one map, or null when the name or map is not on the allowlist. */
export function atlas3File(dir: string, name: string, map: string): string | null {
  if (!isAtlas3(name) || !(ATLAS3_MAPS as readonly string[]).includes(map)) return null;
  return path.join(dir, ATLAS3_VARIANTS[name], map);
}
