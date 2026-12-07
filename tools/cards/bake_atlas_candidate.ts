// Bakes a CANDIDATE V2 card atlas next to the canonical one, for an opt-in look/scorer comparison (AET-59 step 1b).
// The canonical AetherStrand_V2CardAtlas.png and CARD_ATLAS_DEFAULTS are not touched: this copies the defaults, changes
// only the lock group's opaque body (thinner, shorter, narrowing faster into the strands), and keeps the 8x4 layout,
// padding, seed and every other group, so mass, edge, strand and fade tiles bake byte-identical.
//   node --import tsx tools/cards/bake_atlas_candidate.ts [--check-canonical] [--name 1b] [--lock '{"strands":[45,55]}'] [--out file.png]
// --check-canonical also rebakes the defaults and confirms they reproduce the canonical PNG's pixels.
// --lock replaces the lock-style fields it names (default: the step 1b body change); --name sets the file suffix.
import fs from 'node:fs';
import { bakeCardAtlas, CARD_ATLAS_DEFAULTS, type CardAtlasSettings } from '../../src/v2/cardAtlas';
import { checkCardAtlas } from './check_atlas';
import { encodePng } from './png';

export const CANDIDATE_1B_LOCK_BODY = { bodyWidth: 0.34, bodyLen: 0.45, bodyPower: 2.0 };
const argv = process.argv.slice(2);
const opt = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
const LOCK_OVERRIDE = opt('--lock') ? JSON.parse(opt('--lock')!) : CANDIDATE_1B_LOCK_BODY;
const OUT = opt('--out') ?? `unity-plugin/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2CardAtlas_Candidate${opt('--name') ?? '1b'}.png`;

const settings: CardAtlasSettings = {
  ...CARD_ATLAS_DEFAULTS,
  groups: CARD_ATLAS_DEFAULTS.groups.map((g) => (g.name === 'lock' ? { ...g, style: { ...g.style, ...LOCK_OVERRIDE } } : g)),
};

function toPng(alpha: ArrayLike<number>, N: number): Buffer {
  // Same encoding as bake_atlas.ts --unity: alpha in R, G and B, A = 255; buffer row 0 = v 0 (bottom), PNG row 0 = top.
  const px = new Uint8ClampedArray(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = Math.round(alpha[(N - 1 - y) * N + x]), o = (y * N + x) * 4;
    px[o] = v; px[o + 1] = v; px[o + 2] = v; px[o + 3] = 255;
  }
  return encodePng(px, N, N, 4);
}

if (process.argv.includes('--check-canonical')) {
  const canon = bakeCardAtlas();
  const fresh = toPng(canon.alpha, canon.layout.size);
  const disk = fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2CardAtlas.png');
  console.error('canonical rebake', fresh.equals(disk) ? 'matches the canonical PNG byte for byte' : 'DIFFERS from the canonical PNG (compare pixels before trusting tile deltas)');
}
const bake = bakeCardAtlas(settings);
const errs = checkCardAtlas(bake);
for (const e of errs.slice(0, 20)) console.error('FAIL', e);
if (errs.length) { console.error(`check FAILED (${errs.length}); nothing written`); process.exit(1); }
fs.writeFileSync(OUT, toPng(bake.alpha, bake.layout.size));
console.error('check PASS; wrote', OUT, 'lock style override', JSON.stringify(LOCK_OVERRIDE));
