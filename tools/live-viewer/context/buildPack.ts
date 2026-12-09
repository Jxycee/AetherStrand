// Neon context pack builder.
//
// Builds the folder that is mirrored to Google Drive for Neon web (Gemini in the browser), so Gemini reads real
// project files instead of whatever someone pastes. Rules:
//   * One fixed file name per item, never a version suffix. A changed file replaces the old one under the same name
//     (see driveState.ts and SYNC.md), so there is never a second copy to confuse anyone.
//   * The output folder is rebuilt every run: files that are no longer in the pack are deleted locally too.
//   * Private references are refused (pack.config.json "blocked"), and every PNG must come from a render folder.
//
// Usage (from the viewer worktree root):
//   node --import tsx tools/live-viewer/context/buildPack.ts [--preset <path>] [--tag <tag>] [--plan <plan.md>]
// Reads tools/live-viewer/viewer.local.json for contentRoot and contextPack.out.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const viewerRoot = path.resolve(here, '../../..');

type Source = { path: string; as: string; what: string; root?: 'content' | 'start' };
type Config = {
  preset: { path: string; tag: string; layout?: string; params?: string };
  renders: Source[]; sources: Source[]; blocked: string[];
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
if (fs.existsSync(planFile)) add('01-plan-live-viewer.md', fs.readFileSync(planFile), 'Live hair viewer build plan (copy of the Linear doc)', 'Linear doc 234a437cc68a');

// 2. State of the current preset, compiled with the real compiler and fitted exactly as the frozen scorer does.
const { loadHead, prepareHair } = await import(pathToFileURL(path.join(contentRoot, 'tools/scorer/raster.ts')).href);
const presetBytes = readChecked(contentRoot, presetPath);
const preset = JSON.parse(presetBytes.toString('utf8'));
const head = loadHead(path.join(contentRoot, 'tools/scorer/heads/tobin_rest.obj'), path.join(contentRoot, 'tools/scorer/heads/tobin_render.bin'));
const t0 = performance.now();
const hair = prepareHair(preset, head);
const compileMs = Math.round(performance.now() - t0);
const { mesh, guides, stats } = hair.compiled;
const cardsPerGuide = new Map<number, number>();
for (const id of hair.lockIds as number[]) cardsPerGuide.set(id, (cardsPerGuide.get(id) ?? 0) + 1);
const guideList = guides.map((g: any, i: number) => {
  const pts = g.points as { x: number; y: number; z: number }[];
  let len = 0;
  for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y, pts[k].z - pts[k - 1].z);
  const a = g.authoredGuide;
  return { index: i, id: a?.id ?? `guide#${i}`, zone: a?.zone ?? null, layer: a?.layer ?? null,
    hairlineRow: g.isHairlineRow === true, points: pts.length, length: +len.toFixed(4), cards: cardsPerGuide.get(i + 1) ?? 0 };
});
const builtAt = new Date().toISOString();
// No timestamps or timings in pack content: same inputs must give the same bytes, so an unchanged file is never re-uploaded.
const state = {
  contentRoot: { branch: git(['rev-parse', '--abbrev-ref', 'HEAD']), head: git(['rev-parse', '--short', 'HEAD']),
    dirty: git(['status', '--porcelain']).length > 0 },
  preset: { path: presetPath, tag, sha256: sha256(presetBytes), id: preset.id ?? preset.presetId ?? null, name: preset.displayName ?? preset.name ?? null },
  compile: { mode: 'full', vertices: mesh.positions.length / 3, triangles: mesh.indices.length / 3,
    guides: guides.length, cards: (hair.lockIds as number[]).length, stats },
  guides: guideList,
};
add('02-state.json', JSON.stringify(state, null, 2) + '\n', 'Current preset compiled now: stats, every guide with zone, layer, length, card count', presetPath);

// 3. Generator inputs for the current preset, when it has them.
if (config.preset.params) add('03-preset-params.json', readChecked(contentRoot, config.preset.params), 'Generator knobs for the current preset (stage 1 input)', config.preset.params);
if (config.preset.layout) add('04-preset-layout.json', readChecked(contentRoot, config.preset.layout), 'Hand-authored lock layout for the current preset (stage 2 input)', config.preset.layout);

// 4. Source and docs.
for (const s of config.sources) add(s.as, readChecked(s.root === 'start' ? startRoot : contentRoot, s.path), s.what, s.path);

// 5. Renders: PNGs only from render folders, never a reference sheet.
for (const r of config.renders) {
  const rel = r.path.replaceAll('{tag}', tag);
  if (!/^docs\/previews\//.test(rel) && !/^work\/(unity-results|live-viewer\/results)\//.test(rel)) throw new Error(`Renders must come from a render folder: ${rel}`);
  if (!fs.existsSync(path.join(contentRoot, rel))) { console.warn(`skip missing render ${rel}`); continue; }
  add(r.as, readChecked(contentRoot, rel), r.what, rel);
}

// 6. README and manifest last, so they describe exactly what was built.
const entries: Entry[] = [...files].map(([name, f]) => {
  const png = name.endsWith('.png');
  return { name, what: f.what, source: f.source, sha256: sha256(f.data), bytes: f.data.length,
    mime: png ? 'image/png' : 'text/plain', convertToDoc: !png };
});
const readme = [
  '# AetherStrand: Neon context (live)',
  '',
  'This Drive folder is the single, current context for Neon web (Gemini). Every file here is the latest version.',
  'There are no old copies: when a file changes, the old one is trashed and the new one takes the same name.',
  '',
  `Source tree: ${state.contentRoot.branch} @ ${state.contentRoot.head}${state.contentRoot.dirty ? ' (uncommitted changes present)' : ''}.`,
  `Current preset: ${presetPath} (tag ${tag}): ${state.compile.guides} guides, ${state.compile.cards} cards.`,
  '',
  'Rules for anyone reading this: renders show structure and look from Unity; style approval belongs to Jaycee only.',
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
for (const old of fs.readdirSync(outDir)) if (!files.has(old) && old !== 'pack-manifest.json') fs.rmSync(path.join(outDir, old));
for (const [name, f] of files) fs.writeFileSync(path.join(outDir, name), f.data);
const manifest = { version: 1, builtAt, compileMs, contentRoot: state.contentRoot, preset: state.preset, files: entries };
fs.writeFileSync(path.join(outDir, 'pack-manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`pack: ${entries.length} files -> ${outDir} (compile ${compileMs} ms)`);
