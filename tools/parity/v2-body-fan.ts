// Debug view for long hair on a body (AET-5 shoulder fan): compiles a preset with and without its headSdf.body and,
// for side-rooted curves (|root x| >= 0.25, target length >= 1), prints percentiles of |x| at the root, at y = 0 and
// y = -0.15, at first body contact, and at the tip, with the capsule each contact is nearest. Spread that is the same
// with and without the body comes from growth (flow, drape); spread that appears only with it comes from contact.
//
// Usage: node node_modules/tsx/dist/cli.mjs tools/parity/v2-body-fan.ts <preset.json>
import fs from 'node:fs';
import { compileHairPresetV2 } from '../../src/v2/universalCompiler';

type V = { x: number; y: number; z: number };
type Cap = { a: V; b: V; radius: number };
const preset = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const body: Cap[] = preset.headSdf?.body ?? [];
if (!body.length) throw new Error('preset has no headSdf.body');
const margin = preset.guideGeneration.sdfMargin ?? 0.01;

function capDistance(p: V, c: Cap) {
  const ba = { x: c.b.x - c.a.x, y: c.b.y - c.a.y, z: c.b.z - c.a.z };
  const dd = ba.x * ba.x + ba.y * ba.y + ba.z * ba.z;
  const h = dd > 1e-10 ? Math.max(0, Math.min(1, ((p.x - c.a.x) * ba.x + (p.y - c.a.y) * ba.y + (p.z - c.a.z) * ba.z) / dd)) : 0;
  return Math.hypot(p.x - c.a.x - ba.x * h, p.y - c.a.y - ba.y * h, p.z - c.a.z - ba.z * h) - c.radius;
}
const nearest = (p: V) => body.reduce((best, c, i) => { const d = capDistance(p, c); return d < best.d ? { d, i } : best; }, { d: Infinity, i: -1 });
function xAtY(pts: V[], y: number) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) return Math.abs(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y));
  }
  return NaN;
}
function stats(label: string, curves: { points: V[]; targetLength: number }[]) {
  const rows: number[][] = [];
  const capHits = new Map<number, number>();
  for (const g of curves) {
    const pts = g.points;
    if (g.targetLength < 1 || Math.abs(pts[0].x) < 0.25) continue;
    const ci = pts.findIndex((p) => nearest(p).d < margin + 0.02);
    if (ci >= 0) { const k = nearest(pts[ci]).i; capHits.set(k, (capHits.get(k) ?? 0) + 1); }
    rows.push([Math.abs(pts[0].x), xAtY(pts, 0), xAtY(pts, -0.15), ci >= 0 ? Math.abs(pts[ci].x) : NaN, ci >= 0 ? pts[ci].y : NaN,
      Math.max(...pts.map((p) => Math.abs(p.x))), Math.abs(pts[pts.length - 1].x)]);
  }
  const q = (k: number, f: number) => {
    const a = rows.map((r) => r[k]).filter(Number.isFinite).sort((p, r) => p - r);
    return a.length ? a[Math.floor(f * (a.length - 1))].toFixed(3) : 'na';
  };
  console.log(`${label}: n=${rows.length} contact capsules ${[...capHits].map(([k, v]) => `${k}:${v}`).join(' ')}`);
  ['root|x|', '|x|@y0', '|x|@y-.15', '|x|contact', 'y contact', 'max|x|', 'tip|x|']
    .forEach((nm, k) => console.log(`  ${nm.padEnd(11)} p10 ${q(k, 0.1)} p50 ${q(k, 0.5)} p90 ${q(k, 0.9)} max ${q(k, 1)}`));
}
const withBody = compileHairPresetV2(preset);
stats('guides body', withBody.guides); stats('children body', withBody.children);
const noBody = JSON.parse(JSON.stringify(preset)); noBody.headSdf.body = [];
const without = compileHairPresetV2(noBody);
stats('guides nobody', without.guides); stats('children nobody', without.children);
