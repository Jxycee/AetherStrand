// Checks the V2 card atlas (src/v2/cardAtlas.ts) on its baked pixels (AET-32 acceptance):
//   - padding: no tile's non-zero alpha within padPx of its tile border, so the content of neighbouring tiles is at
//     least 2 * padPx (32 px by default) apart; reports the smallest gap measured between neighbours' pixels;
//   - strand width: every horizontal run of alpha >= 0.5 is at least 2 px wide (rows of each tile's content);
//   - every tile has content, and its root row (v = 0) is opaque across the middle of the card;
//   - the tile pick covers every tile of a layer's group for a spread of seeds.
//   npx tsx tools/cards/check_atlas.ts          exit 0 = pass
import { atlasTileForCard, bakeCardAtlas, CARD_LAYER_COUNT, type CardAtlasBake } from '../../src/v2/cardAtlas';

export function checkCardAtlas(b: CardAtlasBake): string[] {
  const L = b.layout, A = b.alpha, W = L.size;
  const errs: string[] = [];
  let minGapX = Infinity, minGapY = Infinity, minRun = Infinity, runs = 0;
  // Per tile: extent of non-zero alpha.
  const ext: { x0: number; x1: number; y0: number; y1: number }[] = [];
  for (let t = 0; t < L.cols * L.rows; t++) {
    const tx = (t % L.cols) * L.tileW, ty = Math.floor(t / L.cols) * L.tileH;
    let x0 = Infinity, x1 = -1, y0 = Infinity, y1 = -1;
    for (let y = ty; y < ty + L.tileH; y++) for (let x = tx; x < tx + L.tileW; x++) if (A[y * W + x] > 0) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) { errs.push(`tile ${t} is empty`); ext.push({ x0: tx, x1: tx, y0: ty, y1: ty }); continue; }
    ext.push({ x0, x1, y0, y1 });
    const m = Math.min(x0 - tx, tx + L.tileW - 1 - x1, y0 - ty, ty + L.tileH - 1 - y1);
    if (m < L.padPx) errs.push(`tile ${t}: alpha ${m} px from its border (needs ${L.padPx})`);
    // Root row opaque across the middle half of the card.
    const ry = ty + L.padPx, cx0 = tx + L.padPx + Math.floor(L.contentW / 4), cx1 = tx + L.padPx + Math.ceil(L.contentW * 3 / 4);
    for (let x = cx0; x < cx1; x++) if (A[ry * W + x] < 250) { errs.push(`tile ${t}: root row not opaque at x ${x - tx} (${A[ry * W + x]})`); break; }
    // Strand runs.
    for (let y = ty + L.padPx; y < ty + L.tileH - L.padPx; y++) {
      let run = 0;
      for (let x = tx; x <= tx + L.tileW; x++) {
        const on = x < tx + L.tileW && A[y * W + x] >= 128;
        if (on) run++;
        else if (run > 0) { runs++; if (run < minRun) minRun = run; if (run < 2) errs.push(`tile ${t}: ${run} px run at row ${y - ty}, x ${x - tx - run}`); run = 0; }
      }
    }
  }
  // Gaps between neighbours' pixels (right and upper neighbour).
  for (let t = 0; t < L.cols * L.rows; t++) {
    const c = t % L.cols, r = Math.floor(t / L.cols);
    if (c + 1 < L.cols) minGapX = Math.min(minGapX, ext[t + 1].x0 - ext[t].x1 - 1);
    if (r + 1 < L.rows) minGapY = Math.min(minGapY, ext[t + L.cols].y0 - ext[t].y1 - 1);
  }
  if (Math.min(minGapX, minGapY) < 2 * L.padPx) errs.push(`neighbour gap ${Math.min(minGapX, minGapY)} px < ${2 * L.padPx}`);
  // Tile pick spread.
  for (let l = 0; l < CARD_LAYER_COUNT; l++) {
    const hit = new Set<number>();
    for (let i = 0; i < 4000; i++) hit.add(atlasTileForCard(L, (i + 0.5) / 4000 * 0.35, l)); // low seeds only (fade-cap bias)
    if (hit.size !== L.layerCount[l]) errs.push(`layer ${l}: seeds in [0, 0.35) reach ${hit.size} of ${L.layerCount[l]} tiles`);
  }
  console.error(`atlas ${W}x${W}, ${L.cols}x${L.rows} tiles of ${L.tileW}x${L.tileH} (content ${L.contentW}x${L.contentH}); ` +
    `gap between neighbours x ${minGapX} px, y ${minGapY} px; ${runs} strand runs, narrowest ${minRun} px`);
  return errs;
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('tools/cards/check_atlas.ts')) {
  const errs = checkCardAtlas(bakeCardAtlas());
  for (const e of errs.slice(0, 40)) console.error('FAIL', e);
  if (errs.length > 40) console.error(`... ${errs.length - 40} more`);
  console.error(errs.length ? `FAILED (${errs.length})` : 'PASS');
  process.exit(errs.length ? 1 : 0);
}
