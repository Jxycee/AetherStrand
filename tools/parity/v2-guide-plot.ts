// Debug view for V2 presets: compiles a preset with the TypeScript compiler and draws every guide and child curve
// front-on and side-on over the preset's head SDF primitives (and body capsules, when the preset has them).
// Seconds per run instead of a Unity render, for checking guide shape (fall, drape, collisions, hem) before rendering.
//
// Usage: node node_modules/tsx/dist/cli.mjs tools/parity/v2-guide-plot.ts <preset.json> <out.png> [--curves guides|all]
//        [--hem-miss <y> [minLength]]: draw in red the curves at least minLength long (default 1) whose tip stays above y
import fs from 'node:fs';
import { compileHairPresetV2 } from '../../src/v2/universalCompiler';
import { defaultWebBustHeadSdf, evalHeadSdfDistance } from '../../src/v2/headSdf';
import { encodePng } from '../cards/png';

const [presetPath, outPath] = process.argv.slice(2);
const all = process.argv.includes('--curves') && process.argv[process.argv.indexOf('--curves') + 1] === 'all';
const hemArg = process.argv.indexOf('--hem-miss');
const hemMissY = hemArg > 0 ? Number(process.argv[hemArg + 1]) : NaN;
const hemMinLen = hemArg > 0 && Number.isFinite(Number(process.argv[hemArg + 2])) ? Number(process.argv[hemArg + 2]) : 1;
const preset = JSON.parse(fs.readFileSync(presetPath, 'utf8'));
const result = compileHairPresetV2(preset);
// Same resolution as the compiler: the flag when written, else whether the block is present.
const sdf = (preset.useCustomHeadSdf ?? preset.headSdf != null) && preset.headSdf ? preset.headSdf : defaultWebBustHeadSdf();

// Two panels (front: x right, side: z left = face on the left), world y up. Range fits long hair.
const S = 420, W = S * 2, H = Math.round(S * 1.6);
const yTop = 0.95, unit = S; // 1 web unit = S px; rows reach yTop - 1.6
const px = new Uint8Array(W * H * 4).fill(250);
const toPix = (panel: number, h: number, y: number) => [Math.round(panel * S + S / 2 + h * unit), Math.round((yTop - y) * unit)];
const put = (x: number, y: number, c: number[]) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
// head SDF fill (and body, via evalHeadSdfDistance when supported)
for (let py = 0; py < H; py++) for (let qx = 0; qx < S; qx++) {
  const h = (qx - S / 2) / unit, y = yTop - py / unit;
  let inFront = false, inSide = false;
  for (let d = -0.5; d <= 0.5 && !(inFront && inSide); d += 0.02) {
    if (!inFront && evalHeadSdfDistance({ x: h, y, z: d }, sdf) < 0) inFront = true;
    if (!inSide && evalHeadSdfDistance({ x: d, y, z: -h }, sdf) < 0) inSide = true;
  }
  if (inFront) put(qx, py, [215, 205, 195]);
  if (inSide) put(qx + S, py, [215, 205, 195]);
}
const line = (panel: number, a: number[], b: number[], c: number[]) => {
  const [x0, y0] = toPix(panel, a[0], a[1]), [x1, y1] = toPix(panel, b[0], b[1]);
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) put(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), c);
};
const curves0 = all ? [...result.guides, ...(result as any).children ?? []] : result.guides;
const isMiss = (g: { targetLength: number; points: { y: number }[] }) =>
  Number.isFinite(hemMissY) && g.targetLength >= hemMinLen && g.points[g.points.length - 1].y > hemMissY;
const curves = [...curves0.filter((g) => !isMiss(g)), ...curves0.filter(isMiss)]; // misses drawn on top
let maxLen = 0, minY = Infinity, hemMissCount = 0;
for (const g of curves) {
  const pts = g.points;
  // Near half dark, far half light: front panel looks from +z, side panel from -x (the head's right).
  const miss = Number.isFinite(hemMissY) && g.targetLength >= hemMinLen && pts[pts.length - 1].y > hemMissY;
  if (miss) hemMissCount++;
  const tone = (near: boolean) => miss ? (near ? [220, 30, 30] : [245, 160, 160])
    : g.parentIndex >= 0 ? (near ? [70, 100, 200] : [180, 195, 235]) : (near ? [25, 25, 25] : [175, 175, 175]);
  for (let i = 0; i + 1 < pts.length; i++) {
    line(0, [pts[i].x, pts[i].y], [pts[i + 1].x, pts[i + 1].y], tone(pts[i].z > 0));
    line(1, [-pts[i].z, pts[i].y], [-pts[i + 1].z, pts[i + 1].y], tone(pts[i].x < 0));
    minY = Math.min(minY, pts[i + 1].y);
  }
  let L = 0; for (let i = 0; i + 1 < pts.length; i++) L += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y, pts[i + 1].z - pts[i].z);
  maxLen = Math.max(maxLen, L);
}
for (let x = 0; x < W; x++) { const [, yy] = toPix(0, 0, 0); put(x, yy, [200, 120, 120]); }
for (let y = 0; y < H; y++) put(S, y, [160, 160, 160]);
fs.writeFileSync(outPath, encodePng(px, W, H, 3)); // RGBA buffer, alpha dropped
console.log(`guides ${result.guides.length} max arc ${maxLen.toFixed(3)} min y ${minY.toFixed(3)} (red line y=0)`
  + (Number.isFinite(hemMissY) ? ` hem misses (red) ${hemMissCount}` : ''));
