// Unity's ID pass encoding and family colours (tools/parity/V2LookRender.cs, IdPass and IdFamily), shared by the server
// (card metadata) and the browser (id and family passes). Pure functions only: no Node or DOM imports.

export type RGB = [number, number, number];

/** Card index to its ID colour: id = card + 1, R = low byte, G = middle, B = high. Black (0,0,0) = no hair. */
export function idColor(card: number): RGB {
  const id = card + 1;
  return [id & 255, (id >> 8) & 255, (id >> 16) & 255];
}

/** ID colour back to the card index, or -1 for black (background or occluder). */
export function cardFromColor(r: number, g: number, b: number): number {
  return (r | (g << 8) | (b << 16)) - 1;
}

export const FIXED_FAMILY_COLORS: Readonly<Record<string, RGB>> = {
  fringe: [255, 70, 70], base: [255, 220, 0], under: [255, 140, 0], crest: [60, 200, 255], mid: [60, 90, 255],
  flare: [200, 70, 255], crown: [40, 220, 90], top: [150, 255, 150], inner: [110, 110, 110],
};

/** CardLayerId names, as Unity prints the enum (used as the family of guides without an authored id). */
export const LAYER_NAMES = ['InnerMass', 'MainLocks', 'EdgeCards', 'StrandCards', 'FadeCaps'] as const;

/** Unity's IdFamily: the id without its last "_n", flare* grouped as "flare"; no id = layer name (InnerMass = "inner"). */
export function idFamily(id: string | null | undefined, layer: number): string {
  if (!id) return layer === 0 ? 'inner' : (LAYER_NAMES[layer] ?? String(layer));
  const cut = id.lastIndexOf('_');
  const f = cut > 0 ? id.substring(0, cut) : id;
  return f.startsWith('flare') ? 'flare' : f;
}

/** Unity Color.HSVToRGB, then the Color to Color32 conversion (rounded). */
export function hsvToRgb32(h: number, s: number, v: number): RGB {
  const toByte = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255);
  if (s === 0) return [toByte(v), toByte(v), toByte(v)];
  const h6 = h * 6, sector = Math.floor(h6), f = h6 - sector;
  const p = v * (1 - s), q = v * (1 - s * f), t = v * (1 - s * (1 - f));
  const table: [number, number, number][] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]];
  const [r, g, b] = table[((sector % 6) + 6) % 6];
  return [toByte(r), toByte(g), toByte(b)];
}

const ordinal = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Colour per family: fixed table first; every other family, in ordinal order, gets the next golden-step hue. */
export function familyColors(families: Iterable<string>): Record<string, RGB> {
  const sorted = [...new Set(families)].sort(ordinal);
  const out: Record<string, RGB> = {};
  let extra = 0;
  for (const f of sorted) {
    // Float32 arithmetic, as Unity computes (0.13f + 0.37f * k) % 1f.
    out[f] = FIXED_FAMILY_COLORS[f] ?? hsvToRgb32(Math.fround(Math.fround(0.13 + Math.fround(Math.fround(0.37) * extra++)) % 1), 0.55, 1);
  }
  return out;
}

/** Viewer-only colours for CardLayerId (the layer pass); not a Unity output. */
export const LAYER_COLORS: readonly RGB[] = [[110, 110, 110], [70, 130, 255], [255, 170, 40], [60, 210, 120], [235, 80, 200]];
