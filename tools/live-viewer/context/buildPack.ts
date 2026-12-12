// Neon context pack builder.
//
// Builds the folder that is mirrored to Google Drive for Neon web (Gemini in the browser), so Gemini reads real
// project files instead of whatever someone pastes. Rules:
//   * One fixed file name per item, never a version suffix. A changed file replaces the old one under the same name
//     (see driveState.ts and SYNC.md), so there is never a second copy to confuse anyone.
//   * The output folder is rebuilt every run: files that are no longer in the pack are deleted locally too.
//   * Private references are refused (pack.config.json "blocked"), and every PNG must come from a render folder.
//
//   * Live viewer captures (slots 44..48, cli/capture.ts) come from the viewer repo's work/live-viewer/captures/ under
//     the same rules: fixed names, blocklist refusal, skipped when absent.
//
// Usage (from the viewer worktree root):
//   node --import tsx tools/live-viewer/context/buildPack.ts [--preset <path>] [--tag <tag>] [--plan <plan.md>] [--renders-only]
// --renders-only: rebuilds only 00-README, 02-state.json, 03/04 and the renders 40..48; every other file (the plan copy
// and the static sources 10..37) is carried over from the previous pack-manifest.json without reading or hashing it.
// Reads tools/live-viewer/viewer.local.json for contentRoot and contextPack.out.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cardList, cardRanges, prepareWithFrames } from '../server/compile';
import { loadContract } from '../server/contract';
import { loadHeadAssets } from '../server/headAssets';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewerRoot = path.resolve(here, '../../..');

type Source = { path: string; as: string; what: string; root?: 'content' | 'start' };
type Config = {
  preset: { path: string; tag: string; layout?: string; params?: string };
  renders: Source[]; liveRenders?: Source[]; sources: Source[]; blocked: string[];
};
type Entry = { name: string; what: string; source: string; sha256: string; bytes: number; mime: string; convertToDoc: boolean };

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const sha256 = (b: Buffer | string) => crypto.createHash('sha256').update(b).digest('hex');

// Minimal glob for the blocklist: "**" = any path, "*" = any characters within one segment.
function globToRegExp(glob: string): RegExp {
  const re = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\/?/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*');
  return new RegExp('^' + re + '$', 'i');
}

const local = JSON.parse(fs.readFileSync(path.join(viewerRoot, 'tools/live-viewer/viewer.local.json'), 'utf8'));
const config: Config = JSON.parse(fs.readFileSync(path.join(here, 'pack.config.json'), 'utf8'));
const contentRoot = path.resolve(local.contentRoot ?? viewerRoot);
const startRoot = path.resolve(local.contextPack?.startRoot ?? 'C:/Dev/scratch/AetherStrand-v2');
const outDir = path.resolve(local.contextPack?.out ?? path.join(viewerRoot, 'work/live-viewer/neon-context'));
const blocked = [...config.blocked, ...(local.blockedPaths ?? [])].map(globToRegExp);

const presetPath = arg('--preset') ?? config.preset.path;
const tag = arg('--tag') ?? config.preset.tag;
const planFile = arg('--plan') ?? path.join(viewerRoot, 'work/live-viewer/plan.md');
const rendersOnly = process.argv.includes('--renders-only');
/** Names --renders-only rebuilds; everything else is carried from the previous manifest. */
const REBUILT = /^(00|02|03|04|4\d)-/;
const previousManifestPath = path.join(outDir, 'pack-manifest.json');
const previous: { files: Entry[] } | null = fs.existsSync(previousManifestPath) ? JSON.parse(fs.readFileSync(previousManifestPath, 'utf8')) : null;
if (rendersOnly && !previous) throw new Error('--renders-only needs a previous pack (pack-manifest.json); run a full build first');

function readChecked(root: string, rel: string): Buffer {
  const norm = rel.replaceAll('\\', '/');
  if (blocked.some(re => re.test(norm))) throw new Error(`Refusing private path: ${norm}`);
  const abs = path.resolve(root, rel);
  if (!abs.startsWith(root + path.sep)) throw new Error(`Path leaves its root: ${rel}`);
  return fs.readFileSync(abs);
}

function git(args: string[]): string {
  try { return execFileSync('git', ['-C', contentRoot, ...args], { encoding: 'utf8' }).trim(); } catch { return 'unknown'; }
}

const files = new Map<string, { data: Buffer; what: string; source: string }>();
function add(name: string, data: Buffer | string, what: string, source: string) {
  if (files.has(name)) throw new Error(`Duplicate pack name: ${name}`);
  if (/[\\/]/.test(name)) throw new Error(`Pack names are flat: ${name}`);
  files.set(name, { data: Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8'), what, source });
}

// 1. Plan (exported from the Linear doc by the syncing agent; see SYNC.md step 1).
if (!rendersOnly && fs.existsSync(planFile)) add('01-plan-live-viewer.md', fs.readFileSync(planFile), 'Live hair viewer build plan (copy of the Linear doc)', 'Linear doc 234a437cc68a');

// 2. State of the current preset: the viewer's compile path (contract.ts + prepareWithFrames, byte-equal to the frozen
// scorer's prepareHair, contract.test.ts), so no file here imports engine or scorer modules directly (Neon spec §3.1) and
// the Bishop frames and world positions are available for the guide telemetry.
const contract = await loadContract(contentRoot);
const { head } = loadHeadAssets(contract, 'tools/scorer/heads/tobin_rest.obj', 'tools/scorer/heads/tobin_render.bin');
const presetBytes = readChecked(contentRoot, presetPath);
const preset = JSON.parse(presetBytes.toString('utf8'));
const t0 = performance.now();
const hair = prepareWithFrames(contract, preset, head);
const compileMs = Math.round(performance.now() - t0);
const { mesh, guides, stats } = hair.compiled;
const cardCount = hair.emitted.length;
const { vertStart } = cardRanges(mesh.indices, hair.cardByTriangle, cardCount);
const cards = cardList(hair.compiled, hair.emitted, vertStart);
const M = head.headToWorld; // row-major head -> Unity world
const toWorld = (x: number, y: number, z: number): [number, number, number] =>
  [M[0] * x + M[1] * y + M[2] * z + M[3], M[4] * x + M[5] * y + M[6] * z + M[7], M[8] * x + M[9] * y + M[10] * z + M[11]];
const r4 = (v: number[]) => v.map(x => +x.toFixed(4));
const cardsPerGuide = new Map<number, number>();
const bishopWithChildren = new Map<number, number>();
hair.lockIds.forEach((id, k) => {
  cardsPerGuide.set(id, (cardsPerGuide.get(id) ?? 0) + 1);
  bishopWithChildren.set(id, Math.max(bishopWithChildren.get(id) ?? 0, hair.cardBishopMaxDeg[k]));
});
const ownCard = new Map(hair.emitted.map((curve, k) => [curve, k]));
const guideList = guides.map((g, i) => {
  const pts = g.points;
  let len = 0;
  for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y, pts[k].z - pts[k - 1].z);
  const a = g.authoredGuide as { id?: string; zone?: string; layer?: string } | undefined;
  const entry: Record<string, unknown> = { index: i, id: a?.id ?? `guide#${i}`, zone: a?.zone ?? null, layer: a?.layer ?? null,
    hairlineRow: (g as any).isHairlineRow === true, points: pts.length, length: +len.toFixed(4), cards: cardsPerGuide.get(i + 1) ?? 0 };
  if (a && pts.length >= 2) {
    // Telemetry (Neon spec §2.2), Unity world space: guide polyline through webToHead and headToWorld.
    const w = pts.map(p => toWorld(...contract.webToHead(head.fit, [p.x, p.y, p.z])));
    const t = w[w.length - 1].map((v, k) => v - w[w.length - 2][k]);
    const tl = Math.hypot(...t) || 1;
    const own = ownCard.get(g);
    Object.assign(entry, {
      tipElevDeg: +((Math.asin(Math.max(-1, Math.min(1, t[1] / tl))) * 180) / Math.PI).toFixed(2),
      maxBishopDeg: own === undefined ? null : +hair.cardBishopMaxDeg[own].toFixed(3),
      maxBishopDegWithChildren: +(bishopWithChildren.get(i + 1) ?? 0).toFixed(3),
      rootWorld: r4(w[0]), tipWorld: r4(w[w.length - 1]),
    });
  }
  return entry;
});
// Per-family world AABB over every card vertex (family names as in the id legend).
const familyBounds: Record<string, { min: number[]; max: number[]; extent: number[]; cards: number }> = {};
for (let k = 0; k < cardCount; k++) {
  const f = cards[k].family;
  const b = familyBounds[f] ??= { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], extent: [], cards: 0 };
  b.cards++;
  const end = k + 1 < cardCount ? vertStart[k + 1] : vertStart[cardCount];
  for (let v = vertStart[k]; v < end; v++) {
    const p = toWorld(mesh.positions[v * 3], mesh.positions[v * 3 + 1], mesh.positions[v * 3 + 2]);
    for (let a = 0; a < 3; a++) { b.min[a] = Math.min(b.min[a], p[a]); b.max[a] = Math.max(b.max[a], p[a]); }
  }
}
for (const b of Object.values(familyBounds)) { b.extent = r4(b.max.map((v, a) => v - b.min[a])); b.min = r4(b.min); b.max = r4(b.max); }
const sortedBounds = Object.fromEntries(Object.keys(familyBounds).sort().map(k => [k, familyBounds[k]]));
const untracked = (git(['ls-files', '--others', '--exclude-standard']) || '').split('\n').map(s => s.trim()).filter(s => s && s !== 'unknown').sort();
const builtAt = new Date().toISOString();
// No timestamps or timings in pack content: same inputs must give the same bytes, so an unchanged file is never re-uploaded.
const state = {
  contentRoot: { branch: git(['rev-parse', '--abbrev-ref', 'HEAD']), head: git(['rev-parse', '--short', 'HEAD']),
    // Tracked edits only; untracked files listed separately (sorted, at most 50), so a stray preview PNG never reads as a code change.
    dirtyTracked: git(['status', '--porcelain', '--untracked-files=no']).length > 0,
    untrackedFiles: untracked.slice(0, 50), untrackedCount: untracked.length },
  preset: { path: presetPath, tag, sha256: sha256(presetBytes), id: preset.id ?? preset.presetId ?? null, name: preset.displayName ?? preset.name ?? null },
  compile: { mode: 'full', vertices: mesh.positions.length / 3, triangles: mesh.indices.length / 3,
    guides: guides.length, cards: cardCount, maxCardBishopDeg: +Math.max(0, ...hair.cardBishopMaxDeg).toFixed(3), stats },
  telemetryNotes: {
    space: 'Unity world, metres (guide polylines through webToHead and headToWorld; card vertices after fitMeshToHead + 3 mm push-out)',
    tipElevDeg: 'elevation of the last guide segment above the horizontal plane, degrees (+ = tip rising)',
    maxBishopDeg: "largest normal step between neighbouring Bishop frames on the guide's own card (onCardFrames observer); WithChildren also covers its child cards",
    familyBounds: 'axis-aligned box of every card vertex per id-legend family',
  },
  guides: guideList,
  familyBounds: sortedBounds,
};
add('02-state.json', JSON.stringify(state, null, 2) + '\n', 'Current preset compiled now: stats, every guide with zone, layer, length, card count, authored-guide telemetry, family bounds', presetPath);

// 3. Generator inputs for the current preset, when it has them.
if (config.preset.params) add('03-preset-params.json', readChecked(contentRoot, config.preset.params), 'Generator knobs for the current preset (stage 1 input)', config.preset.params);
if (config.preset.layout) add('04-preset-layout.json', readChecked(contentRoot, config.preset.layout), 'Hand-authored lock layout for the current preset (stage 2 input)', config.preset.layout);

// 4. Source and docs (carried over unread with --renders-only).
if (!rendersOnly) for (const s of config.sources) add(s.as, readChecked(s.root === 'start' ? startRoot : contentRoot, s.path), s.what, s.path);

// 5. Renders: PNGs only from render folders, never a reference sheet.
for (const r of config.renders) {
  const rel = r.path.replaceAll('{tag}', tag);
  if (!/^docs\/previews\//.test(rel) && !/^work\/(unity-results|live-viewer\/results)\//.test(rel)) throw new Error(`Renders must come from a render folder: ${rel}`);
  if (!fs.existsSync(path.join(contentRoot, rel))) { console.warn(`skip missing render ${rel}`); continue; }
  add(r.as, readChecked(contentRoot, rel), r.what, rel);
}

// 5b. Live viewer captures (slots 44..48) from the viewer repo's gitignored captures folder.
const captureDir = path.join(viewerRoot, 'work', 'live-viewer', 'captures');
for (const r of config.liveRenders ?? []) {
  if (!/^4[4-8]-lv-[a-z0-9-]+\.(png|json)$/.test(r.as) || r.path !== r.as) throw new Error(`Live render slots are fixed names 44..48: ${r.as}`);
  if (!fs.existsSync(path.join(captureDir, r.path))) { console.warn(`skip missing live capture ${r.path}`); continue; }
  add(r.as, readChecked(captureDir, r.path), r.what, `live viewer capture ${r.path}`);
}

// 6. README and manifest last, so they describe exactly what was built.
const entries: Entry[] = [...files].map(([name, f]) => {
  const png = name.endsWith('.png');
  return { name, what: f.what, source: f.source, sha256: sha256(f.data), bytes: f.data.length,
    mime: png ? 'image/png' : 'text/plain', convertToDoc: !png };
});
// --renders-only: carry every file outside the rebuilt slots from the previous manifest, unread and unhashed.
const carried = new Set<string>();
if (rendersOnly) {
  for (const e of previous!.files) {
    if (REBUILT.test(e.name) || files.has(e.name)) continue;
    if (!fs.existsSync(path.join(outDir, e.name))) throw new Error(`--renders-only: ${e.name} is missing from the pack folder; run a full build`);
    entries.push(e); carried.add(e.name);
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
}
const readme = [
  '# AetherStrand: Neon context (live)',
  '',
  'This Drive folder is the single, current context for Neon web (Gemini). Every file here is the latest version.',
  'There are no old copies: when a file changes, the old one is trashed and the new one takes the same name.',
  '',
  `Source tree: ${state.contentRoot.branch} @ ${state.contentRoot.head}${state.contentRoot.dirtyTracked ? ' (uncommitted edits to tracked files)' : ''}${state.contentRoot.untrackedCount ? ` (${state.contentRoot.untrackedCount} untracked files, listed in 02-state.json)` : ''}.`,
  `Current preset: ${presetPath} (tag ${tag}): ${state.compile.guides} guides, ${state.compile.cards} cards.`,
  '',
  'Rules for anyone reading this: renders 40..43 show structure and look from Unity; 44..48 come from the live viewer',
  '(approx look, not URP; full compile only). Style approval belongs to Jaycee only.',
  'Never ask for or upload reference photos into this folder.',
  '',
  '| File | What it is | From |',
  '| -- | -- | -- |',
  ...entries.map(e => `| ${e.name} | ${e.what} | ${e.source} |`),
  '',
].join('\n');
add('00-README-START-HERE.md', readme, 'Start here: what each file is', 'generated');
entries.unshift({ name: '00-README-START-HERE.md', what: 'Start here: what each file is', source: 'generated', sha256: sha256(readme), bytes: Buffer.byteLength(readme), mime: 'text/plain', convertToDoc: true });

// Write the folder: exactly these files, nothing else left behind.
fs.mkdirSync(outDir, { recursive: true });
for (const old of fs.readdirSync(outDir)) if (!files.has(old) && !carried.has(old) && old !== 'pack-manifest.json') fs.rmSync(path.join(outDir, old));
for (const [name, f] of files) fs.writeFileSync(path.join(outDir, name), f.data);
const manifest = { version: 1, builtAt, compileMs, contentRoot: state.contentRoot, preset: state.preset, files: entries };
fs.writeFileSync(path.join(outDir, 'pack-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`pack: ${entries.length} files -> ${outDir} (compile ${compileMs} ms${rendersOnly ? `, renders-only: ${carried.size} carried over` : ''})`);
