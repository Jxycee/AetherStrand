// Bakes the V2 card atlas (src/v2/cardAtlas.ts, AET-32) and checks it (tools/cards/check_atlas.ts).
//   npx tsx tools/cards/bake_atlas.ts --unity          writes unity-plugin/.../Textures/AetherStrand_V2CardAtlas.png
//                                                      (alpha in R, G and B; A = 255), after the check passes
//   npx tsx tools/cards/bake_atlas.ts --sheet out.png  a half-size preview of the whole atlas (root at the bottom of
//                                                      each tile), tile numbers and group names in the margins
import fs from 'node:fs';
import { bakeCardAtlas, CARD_ATLAS_DEFAULTS } from '../../src/v2/cardAtlas';
import { checkCardAtlas } from './check_atlas';
import { encodePng } from './png';

const args = process.argv.slice(2);
const arg = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const t0 = Date.now();
const bake = bakeCardAtlas();
const L = bake.layout, N = L.size;
console.error(`baked ${N}x${N} in ${Date.now() - t0} ms`);
const errs = checkCardAtlas(bake);
for (const e of errs.slice(0, 20)) console.error('FAIL', e);
if (errs.length) { console.error(`check FAILED (${errs.length}); nothing written`); process.exit(1); }
console.error('check PASS');

// Buffer row 0 = v 0 (bottom); PNG row 0 = top.
function toImage(scale: number): { px: Uint8ClampedArray; w: number; h: number } {
  const w = N / scale, h = N / scale, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) sum += bake.alpha[(N - 1 - (y * scale + dy)) * N + x * scale + dx];
    const v = Math.round(sum / (scale * scale)), o = (y * w + x) * 4;
    px[o] = v; px[o + 1] = v; px[o + 2] = v; px[o + 3] = 255;
  }
  return { px, w, h };
}

if (args.includes('--unity')) {
  const f = 'unity-plugin/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2CardAtlas.png';
  const im = toImage(1);
  fs.writeFileSync(f, encodePng(im.px, im.w, im.h, 4));
  console.error('wrote', f);
}
const sheet = arg('--sheet');
if (sheet) {
  const im = toImage(2);
  // Tile borders in dark red, so the margins can be seen.
  const tw = L.tileW / 2, th = L.tileH / 2;
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) if (x % tw === 0 || y % th === 0) { const o = (y * im.w + x) * 4; im.px[o] = 140; im.px[o + 1] = 20; im.px[o + 2] = 20; }
  fs.writeFileSync(sheet, encodePng(im.px, im.w, im.h, 3));
  console.error('wrote', sheet, '(groups:', CARD_ATLAS_DEFAULTS.groups.map((g) => `${g.name} ${g.first}-${g.first + g.count - 1}`).join(', '), '; tile 0 bottom-left)');
}
