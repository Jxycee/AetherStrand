// Track 1a atlas3 names and maps, shared by the server (atlas3.ts) and the page (no Node imports here).
/** Viewer atlas name -> bake variant folder under work/atlas3/ (tools/card-atlas3/bake.py). */
export const ATLAS3_VARIANTS = { atlas3: 'anyhair', 'atlas3-hd': 'hairdeck', 'atlas3-hybrid': 'hybrid' } as const;
export type Atlas3Name = keyof typeof ATLAS3_VARIANTS;
export const ATLAS3_MAPS = ['atlas3_color.png', 'atlas3_normal.png', 'atlas3_data.png'] as const;
export const isAtlas3 = (name: string): name is Atlas3Name => Object.prototype.hasOwnProperty.call(ATLAS3_VARIANTS, name);
