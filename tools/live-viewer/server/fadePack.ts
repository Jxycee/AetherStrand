// The optional PBR Fade Pack (look pass only): the four linear maps the viewer uses, by fixed name. They live in the
// gitignored work/fade-pack/ of the viewer repo and are never committed, bundled or synced to Drive. The pack's RGB
// albedo and RGBA maps are not used: the preset's own hair colour tints the fade.
export const FADE_PACK_FILES = ['hair_fade_alpha.png', 'hair_fade_normal.png', 'hair_fade_ao.png', 'hair_fade_roughness.png'] as const;
export type FadeMode = 'procedural' | 'pbr';
/** U tiling the brief specifies, and the UI slider's range. */
/** Whole-number U repeats only, so the U = 0/1 seam at the back of the head is exact (V3 stubble tile, Neon spec 2A). */
export const FADE_PACK_TILING = { default: 6, min: 3, max: 8 } as const;
