// V2 card atlas (AET-32 step 1): per-card clump alpha tiles.
//
// The V1 strip (src/engine/cardBake.ts) holds 13 clumps across one wide strip and V2 stretched the whole strip across
// every card, so each card drew a full leaf of 13 clumps with hard side edges. Here every card samples ONE tile, and a
// tile holds one clump (one to three sub-clumps) whose strands thin out toward the tile's side edges and end at
// staggered lengths (tip breakup), so a card reads as a lock of hair rather than a leaf.
//
// Layout: a square atlas of cols x rows tiles. Each tile is tall (the long side runs root to tip, like a card) and
// keeps an empty margin of padPx on every side, so the content of two neighbouring tiles is 2 * padPx apart; the
// default 2048 atlas has 8 x 4 tiles of 256 x 512 with 16 px margins (32 px between tiles). Tiles are grouped by card
// layer (meshSchema.ts CardLayerId); a card picks a tile in its layer's group from its seed (UV1.w), constant per card,
// so the alpha UV stays continuous across the card and mip selection is unaffected.
//
// Card space inside a tile: u across the card (0..1 maps to the content width), v root (0) to tip (1). The buffer is
// stored the GL way, row 0 = v 0 = the BOTTOM of the image (tools flip rows when writing a PNG), which is how Unity
// samples a texture.
//
// Pixel rules the check (tools/cards/check_atlas.ts) measures on the baked pixels: every run of alpha >= 0.5 is at
// least 2 px wide (strands are drawn full-opacity and at least 2 px wide, with flat ends on whole rows, so no partial
// row or faded tip makes a 1 px sliver), and no tile's non-zero alpha comes within padPx of its tile border.
// Pure TypeScript, no DOM.

/** Card layers, as in meshSchema.ts / UV3.w. */
export const CARD_LAYER_COUNT = 5; // InnerMass 0, MainLocks 1, EdgeCards 2, StrandCards 3, FadeCaps 4

export interface ClumpTileStyle {
  /** Strands per tile (min, max). */
  strands: [number, number];
  /** Sub-clumps per tile (min, max): strands gather toward one to three tip points. */
  subClumps: [number, number];
  /** Std-dev of the strand roots across the content width (fraction of width): small = strands crowd the middle and
   *  the side edges thin out (side-edge falloff); large = an even spread. */
  rootSigma: number;
  /** How far strands gather toward their sub-clump's tip point by the tip (0 = stay parallel, 1 = meet in a point). */
  converge: number;
  /** Tip breakup: strand lengths are spread over [1 - tipStagger, 1] of the tile height, edge strands shorter. */
  tipStagger: number;
  /** Extra shortening of the strands near the side edges (0..1), so the lock's outline narrows toward the tip. */
  edgeShorten: number;
  /** Strand width in px at the root and at the tip (both clamped to >= 2). */
  widthPx: [number, number];
  /** Sideways wave amplitude (fraction of width) and per-strand wander (fraction of width). */
  wave: number;
  frizz: number;
  /** Opaque body per sub-clump under the strands: its width at the root (fraction of the content width, shared out
   *  between the sub-clumps), its length (fraction of the content height) and its taper (width ~ (1 - t)^power, so
   *  the body ends in a point). The body keeps the card's coverage; the strands break up its edges and tip. */
  bodyWidth: number;
  bodyLen: number;
  bodyPower: number;
  /** Height of the solid root band (fraction of the content height), so the card's root end is opaque. */
  rootBand: number;
  /** Width of the root band's soft side edges (fraction of the content width). */
  rootEdgeSoft: number;
}

export interface AtlasTileGroup {
  name: string;
  /** Card layers that sample this group. */
  layers: number[];
  first: number;
  count: number;
  style: ClumpTileStyle;
}

export interface CardAtlasSettings {
  size: number;
  cols: number;
  rows: number;
  /** Empty margin inside each tile on every side (px). Neighbouring tiles' content is 2 * padPx apart. */
  padPx: number;
  seed: number;
  groups: AtlasTileGroup[];
}

const LOCK: ClumpTileStyle = {
  strands: [95, 130], subClumps: [1, 2], rootSigma: 0.26, converge: 0.25, tipStagger: 0.6, edgeShorten: 0.12,
  widthPx: [3.2, 2.6], wave: 0.006, frizz: 0.0025, bodyWidth: 0.62, bodyLen: 0.7, bodyPower: 1.25, rootBand: 0.05, rootEdgeSoft: 0.12,
};

export const CARD_ATLAS_DEFAULTS: CardAtlasSettings = {
  size: 2048,
  cols: 8,
  rows: 4,
  padPx: 16,
  seed: 20261130,
  groups: [
    // InnerMass: under the visible locks; dense so it fills, still with broken tips.
    { name: 'mass', layers: [0], first: 0, count: 4, style: { ...LOCK, strands: [100, 130], rootSigma: 0.3, converge: 0.3, tipStagger: 0.35, bodyWidth: 0.85, bodyLen: 0.8 } },
    { name: 'lock', layers: [1], first: 4, count: 12, style: LOCK },
    // Edge cards: the silhouette; fewer strands and more breakup.
    { name: 'edge', layers: [2], first: 16, count: 4, style: { ...LOCK, strands: [50, 70], subClumps: [1, 3], rootSigma: 0.22, converge: 0.35, tipStagger: 0.6, edgeShorten: 0.25, bodyWidth: 0.6, bodyLen: 0.6 } },
    // Strand cards: wisps.
    { name: 'strand', layers: [3], first: 20, count: 4, style: { ...LOCK, strands: [24, 36], subClumps: [1, 2], rootSigma: 0.16, converge: 0.4, tipStagger: 0.6, edgeShorten: 0.25, widthPx: [2.6, 2.0], bodyWidth: 0.35, bodyLen: 0.5 } },
    // Fade caps: short stubble in the fade; more parallel, several small points, broad root.
    { name: 'fade', layers: [4], first: 24, count: 8, style: { ...LOCK, strands: [90, 120], subClumps: [2, 3], rootSigma: 0.3, converge: 0.3, tipStagger: 0.45, edgeShorten: 0.15, bodyWidth: 0.8, bodyLen: 0.6, rootBand: 0.08 } },
  ],
};

export interface CardAtlasLayout {
  size: number; cols: number; rows: number; padPx: number;
  tileW: number; tileH: number; contentW: number; contentH: number;
  /** Per layer: first tile and tile count (what the shader reads, _AtlasLayerStart / _AtlasLayerCount / _AtlasFadeTiles). */
  layerFirst: number[];
  layerCount: number[];
}

export function cardAtlasLayout(s: CardAtlasSettings = CARD_ATLAS_DEFAULTS): CardAtlasLayout {
  const tileW = Math.floor(s.size / s.cols), tileH = Math.floor(s.size / s.rows);
  if (tileW * s.cols !== s.size || tileH * s.rows !== s.size) throw new Error(`atlas ${s.size} does not split into ${s.cols} x ${s.rows} whole tiles`);
  const contentW = tileW - 2 * s.padPx, contentH = tileH - 2 * s.padPx;
  if (contentW < 16 || contentH < 16) throw new Error('padPx leaves no room for content');
  const layerFirst = new Array(CARD_LAYER_COUNT).fill(-1), layerCount = new Array(CARD_LAYER_COUNT).fill(0);
  const used = new Set<number>();
  for (const g of s.groups) {
    if (g.count < 1 || g.first < 0 || g.first + g.count > s.cols * s.rows) throw new Error(`group ${g.name} is outside the atlas`);
    for (let t = g.first; t < g.first + g.count; t++) { if (used.has(t)) throw new Error(`tile ${t} is in two groups`); used.add(t); }
    for (const l of g.layers) {
      if (layerFirst[l] !== -1) throw new Error(`layer ${l} is in two groups`);
      layerFirst[l] = g.first; layerCount[l] = g.count;
    }
  }
  for (let l = 0; l < CARD_LAYER_COUNT; l++) if (layerFirst[l] < 0) throw new Error(`layer ${l} has no tile group`);
  return { size: s.size, cols: s.cols, rows: s.rows, padPx: s.padPx, tileW, tileH, contentW, contentH, layerFirst, layerCount };
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function gauss(r: () => number) { return Math.sqrt(-2 * Math.log(Math.max(r(), 1e-12))) * Math.cos(2 * Math.PI * r()); }
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerpI = (r: () => number, [a, b]: [number, number]) => Math.round(a + (b - a) * r());

/** Draws one tile's clump into `alpha` (atlas-sized, row 0 = v 0) inside its content rect. */
function drawClumpTile(alpha: Float32Array, L: CardAtlasLayout, tile: number, style: ClumpTileStyle, seed: number) {
  const r = rng(seed);
  const col = tile % L.cols, row = Math.floor(tile / L.cols);
  const ox = col * L.tileW + L.padPx, oy = row * L.tileH + L.padPx;
  const cw = L.contentW, ch = L.contentH, W = L.size;
  const plot = (x: number, y: number, a: number) => {
    if (x < 0 || x >= cw || y < 0 || y >= ch || a <= 0) return;
    const i = (oy + y) * W + ox + x;
    alpha[i] = 1 - (1 - alpha[i]) * (1 - Math.min(a, 1));
  };

  // Sub-clumps: each has an axis at the root and a tip point; strands blend from their root toward their tip point.
  const nSub = lerpI(r, style.subClumps);
  const subs: { axis: number; tip: number; amp: number; freq: number; phase: number }[] = [];
  for (let k = 0; k < nSub; k++) {
    const axis = nSub === 1 ? 0.5 + (r() - 0.5) * 0.08 : 0.3 + 0.4 * (k + 0.5) / nSub + (r() - 0.5) * 0.08;
    subs.push({ axis, tip: 0.5 + (axis - 0.5) * (1.1 + r() * 0.4) + (r() - 0.5) * 0.06, amp: style.wave * (0.5 + r()), freq: 1 + r() * 1.5, phase: r() * 6.283 });
  }

  // Bodies: an opaque tapering core per sub-clump, from its root axis toward its tip point.
  const bodyHalf = 0.5 * style.bodyWidth / nSub;
  for (const sc of subs) {
    const rowsB = Math.round(style.bodyLen * (0.85 + 0.15 * r()) * ch);
    for (let y = 0; y < rowsB; y++) {
      const t = y / rowsB;
      const uc = sc.axis + (sc.tip - sc.axis) * Math.pow(smooth(t), 1.15) + sc.amp * Math.sin(sc.freq * 6.283 * (y / ch) + sc.phase) * (y / ch);
      const half = Math.max(1.0, bodyHalf * cw * Math.pow(1 - t, style.bodyPower));
      const xc = uc * cw;
      for (let x = Math.floor(xc - half - 1); x <= Math.ceil(xc + half + 1); x++) plot(x, y, Math.min(1, Math.max(0, half + 0.5 - Math.abs(x + 0.5 - xc))));
    }
  }

  const nStrands = lerpI(r, style.strands);
  const w0 = Math.max(2, style.widthPx[0]), w1 = Math.max(2, style.widthPx[1]);
  for (let s = 0; s < nStrands; s++) {
    // Root across the width: a truncated gaussian about the centre (side-edge falloff = fewer strands at the edges).
    let u0 = 0.5;
    for (let tries = 0; tries < 8; tries++) { u0 = 0.5 + gauss(r) * style.rootSigma; if (u0 > 0.02 && u0 < 0.98) break; }
    u0 = Math.min(0.98, Math.max(0.02, u0));
    let best = 0; for (let k = 1; k < nSub; k++) if (Math.abs(subs[k].axis - u0) < Math.abs(subs[best].axis - u0)) best = k;
    const sc = subs[best];
    const edge = Math.min(1, Math.abs(u0 - 0.5) / 0.5); // 0 centre .. 1 side edge
    const len = Math.max(0.2, 1 - style.tipStagger * Math.pow(r(), 1.4) - style.edgeShorten * edge * edge * (0.5 + 0.5 * r()));
    // Tip point: the sub-clump's tip plus what is left of the strand's offset after converging; kept inside the
    // content so splayed edge strands do not pile up along the clamp as a hard vertical line.
    const tipU = Math.min(0.96, Math.max(0.04, sc.tip + (u0 - sc.axis) * (1 - style.converge)));
    const frizzPhase = r() * 6.283, frizzFreq = 3 + r() * 4;
    const rows = Math.round(len * ch); // whole rows: a flat end, never a partial-coverage last row
    for (let y = 0; y < rows; y++) {
      const t = y / ch; // 0..len
      const k = smooth(Math.min(1, t / len));
      const uc = u0 + (tipU - u0) * Math.pow(k, 1.15)
        + sc.amp * Math.sin(sc.freq * 6.283 * t + sc.phase) * t
        + style.frizz * Math.sin(frizzFreq * 6.283 * t + frizzPhase);
      const half = 0.5 * (w0 + (w1 - w0) * (t / len));
      const xc = Math.min(cw - half - 0.5, Math.max(half + 0.5, uc * cw));
      for (let x = Math.floor(xc - half - 1); x <= Math.ceil(xc + half + 1); x++) {
        const d = Math.abs(x + 0.5 - xc);
        plot(x, y, Math.min(1, Math.max(0, half + 0.5 - d)));
      }
    }
  }

  // Solid root band with soft side edges, so the card's root end never shows a gap.
  const bandRows = Math.max(2, Math.round(style.rootBand * ch));
  const soft = Math.max(2, style.rootEdgeSoft * cw);
  for (let y = 0; y < bandRows; y++) {
    const fadeY = y < bandRows - 3 ? 1 : 1 - (y - (bandRows - 3)) / 3; // last rows ease out
    for (let x = 0; x < cw; x++) {
      const e = Math.min(x + 0.5, cw - x - 0.5) / soft;
      const a = Math.min(1, e) * fadeY;
      const i = (oy + y) * W + ox + x;
      if (a > alpha[i]) alpha[i] = a;
    }
  }
}

export interface CardAtlasBake {
  layout: CardAtlasLayout;
  /** Alpha 0..255, size * size, row 0 = v 0 (bottom of the image). */
  alpha: Uint8ClampedArray;
}

export function bakeCardAtlas(s: CardAtlasSettings = CARD_ATLAS_DEFAULTS): CardAtlasBake {
  const L = cardAtlasLayout(s);
  const f = new Float32Array(L.size * L.size);
  for (const g of s.groups) for (let t = g.first; t < g.first + g.count; t++) drawClumpTile(f, L, t, g.style, (s.seed ^ Math.imul(t + 1, 0x9e3779b1)) >>> 0);
  const alpha = new Uint8ClampedArray(f.length);
  for (let i = 0; i < f.length; i++) alpha[i] = Math.round(f[i] * 255);
  return { layout: L, alpha };
}

/** The shader's tile pick, mirrored for tools: tile index for a card's seed (UV1.w) and layer (UV3.w). */
export function atlasTileForCard(L: CardAtlasLayout, seed: number, layer: number): number {
  const l = Math.min(CARD_LAYER_COUNT - 1, Math.max(0, Math.round(layer)));
  const h = atlasHash(seed, l);
  return L.layerFirst[l] + Math.min(L.layerCount[l] - 1, Math.floor(h * L.layerCount[l]));
}

/** Same hash as AS_AtlasHash in AetherStrandHairV2Common.hlsl; the card seed alone is biased
 *  for fade caps (only seeds under the keep fraction emit a card), so the tile pick re-hashes it. */
export function atlasHash(seed: number, layer: number): number {
  // Sin-free so the shader (AS_AtlasHash) gives the same tile on every GPU; the layer offset de-biases fade-cap seeds.
  const v = (seed + layer * 0.1373) * 97.31;
  return v - Math.floor(v);
}
