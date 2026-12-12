// Headless capture CLI (plan §9.2, M3; Neon spec §2.3): renders the live viewer in headless Chromium (Playwright) and
// writes the fixed-name review sheets into work/live-viewer/captures/:
//   44-lv-6view.png            look pass: front, 3/4, side, back, top, under on #e8e2d8
//   45-lv-idsheet4.png         tools/v2-diagnostics/id_overlay.py sheet4, run unchanged on the viewer's id/family/look PNGs
//                              and a V2LookRender-format <tag>_id_legend.json (card list + projected tips)
//   46-lv-silhouette-light.png tools/v2-diagnostics/silhouette_sheet.py, run unchanged (front, side)
//   47-lv-ab-diff.png          A/B: this 6-view sheet against --ab <png> or the previous run's 44 (skipped when neither)
//   48-lv-manifest.json        preset path + sha256, contentRoot HEAD + dirtyTracked, cameras, mode "full", atlas, fade mode,
//                              viewer commit, renderer; repo-relative paths only (it is synced to Drive)
// With --close it also writes proof-camera close-ups (front, 3/4, side, back) for each fade mode, procedural and (when
// work/fade-pack is installed) PBR Fade Pack, plus lv-close-ab.png.
//
// Rules: always the full compile (never DRAFT: the page is opened with draft=0 and every shot waits for mode "full");
// private paths are refused (403) before anything is written; output only under the viewer repo's gitignored work/.
//
// Usage (from the viewer worktree root):
//   node --import tsx tools/live-viewer/cli/capture.ts [--preset <contentRoot-relative path>] [--tag mq17] [--atlas default|<name>]
//     [--fade-mode procedural|pbr] [--fade-tile 6] [--close] [--ab <png>] [--frame cx,cy,cz,sx,sy,sz] [--url http://127.0.0.1:5180]
//     [--out work/live-viewer/captures] [--gpu] [--card-shading m3|v3]
//   --atlas atlas3 | atlas3-hd | atlas3-hybrid picks a Track 1a atlas3 bake (work/atlas3/, tools/card-atlas3/bake.py); --card-shading v3
//   needs one of them.
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { AddressInfo } from 'node:net';
import { loadConfig, viewerDir, viewerRepoRoot, type ViewerConfig } from '../server/config';
import { createGuard, Forbidden, globToRegExp } from '../server/security';
import { FADE_PACK_TILING, type FadeMode } from '../server/fadePack';
import { ATLAS3_MAPS, ATLAS3_VARIANTS, atlas3File, availableAtlas3, isAtlas3, isPackedAtlas3, validateAtlas3Variant } from '../server/atlas3';
import { isCardShading, isV3CardShading, type CardShading } from '../web/passes/look';

export const SHEET_NAMES = {
  sixView: '44-lv-6view.png', idSheet: '45-lv-idsheet4.png', silhouette: '46-lv-silhouette-light.png',
  abDiff: '47-lv-ab-diff.png', manifest: '48-lv-manifest.json',
} as const;
const SIX_VIEWS = ['look:front', 'look:34', 'look:side', 'look:back', 'top', 'under'];
const ID_VIEWS = ['front', '34', 'side', 'back'] as const;
const CLOSE_VIEWS = ['front', '34', 'side', 'back'] as const;
const DEFAULT_PRESET = 'unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutMessyQuiffMq17Wip.json';
const SIZE = 1024; // id_overlay.py hard-codes 1024 px id frames

export interface CaptureOptions {
  preset?: string; tag?: string; atlas?: string; fadeMode?: FadeMode; fadeTile?: number; close?: boolean; cardShading?: CardShading; aniso?: number;
  ab?: string; frame?: string; url?: string; out?: string; gpu?: boolean; timeoutMs?: number;
  config?: ViewerConfig; log?: (msg: string) => void;
}
export interface CaptureResult { outDir: string; files: string[]; manifest: Record<string, unknown> }

export class CaptureRefused extends Error { constructor(msg: string, readonly status = 403) { super(msg); } }

const sha256 = (b: Buffer | string) => crypto.createHash('sha256').update(b).digest('hex');
const rel = (from: string, abs: string) => path.relative(from, abs).replaceAll('\\', '/');
const inside = (root: string, abs: string) => { const r = path.relative(root, abs); return r === '' || (!r.startsWith('..') && !path.isAbsolute(r)); };

function git(root: string, ...args: string[]): string | null {
  try { return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
}
function gitState(root: string) {
  return { branch: git(root, 'rev-parse', '--abbrev-ref', 'HEAD'), head: git(root, 'rev-parse', 'HEAD'),
    dirtyTracked: (git(root, 'status', '--porcelain', '--untracked-files=no') ?? '') !== '' };
}

/** playwright-core: viewer.local.json "playwrightCore" (a package folder reused from another checkout), else node resolution. */
async function loadPlaywright(config: ViewerConfig): Promise<{ chromium: any; version: string }> {
  if (config.playwrightCore) {
    const dir = path.resolve(config.playwrightCore);
    const mod = await import(pathToFileURL(path.join(dir, 'index.mjs')).href);
    return { chromium: mod.chromium, version: JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version };
  }
  const mod: any = await import('playwright-core' as string);
  return { chromium: mod.chromium, version: 'node_modules' };
}
export async function playwrightAvailable(config = loadConfig()): Promise<string | null> {
  try { await loadPlaywright(config); return null; } catch (err) { return String((err as Error).message ?? err); }
}

/** Refuses private or outside paths before any work: the same blocklist as every viewer route (plan L12). */
function checkPaths(config: ViewerConfig, opts: CaptureOptions) {
  const guard = createGuard(config.contentRoot, config.blockedPaths);
  const preset = opts.preset ?? DEFAULT_PRESET;
  let presetAbs: string;
  try { presetAbs = guard.resolve(preset); } catch (err) {
    throw new CaptureRefused(`403 ${err instanceof Forbidden ? err.message : 'Forbidden'}: ${preset}`);
  }
  if (!presetAbs.endsWith('.json') || !fs.existsSync(presetAbs)) throw new CaptureRefused(`404 Preset not found: ${preset}`, 404);
  const outDir = path.resolve(viewerRepoRoot, opts.out ?? 'work/live-viewer/captures');
  if (!inside(path.join(viewerRepoRoot, 'work'), outDir)) throw new CaptureRefused(`403 Output must stay under the viewer repo's work/: ${opts.out}`);
  let abAbs: string | null = null;
  if (opts.ab) {
    abAbs = path.resolve(viewerRepoRoot, opts.ab);
    const blocked = config.blockedPaths.map(globToRegExp);
    const root = inside(guard.root, abAbs) ? guard.root : inside(viewerRepoRoot, abAbs) ? viewerRepoRoot : null;
    if (!root) throw new CaptureRefused(`403 --ab must be inside contentRoot or the viewer repo: ${opts.ab}`);
    const r = rel(root, abAbs);
    if (blocked.some(re => re.test(r) || re.test('/' + r))) throw new CaptureRefused(`403 Private path: ${r}`);
    if (!abAbs.endsWith('.png') || !fs.existsSync(abAbs)) throw new CaptureRefused(`404 --ab image not found: ${opts.ab}`, 404);
  }
  return { guard, preset: guard.relative(presetAbs), outDir, abAbs };
}

/** Composes PNG data URLs into one labelled grid in the page (canvas 2D); returns a data URL. */
const composeInPage = `async ({ cells, cols, cell, title, bg }) => {
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const imgs = await Promise.all(cells.map(c => load(c.png)));
  const rows = Math.ceil(cells.length / cols), head = 28, lab = 20;
  const cv = document.createElement('canvas');
  cv.width = cols * cell; cv.height = head + rows * (cell + lab);
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#000000'; g.font = '14px sans-serif'; g.fillText(title, 8, 19);
  cells.forEach((c, k) => {
    const x = (k % cols) * cell, y = head + Math.floor(k / cols) * (cell + lab);
    g.fillStyle = '#000000'; g.font = '13px sans-serif'; g.fillText(c.label, x + 6, y + 15);
    g.fillStyle = bg; g.fillRect(x, y + lab, cell, cell);
    g.drawImage(imgs[k], x, y + lab, cell, cell);
  });
  return cv.toDataURL('image/png');
}`;

/** A | B | difference (max channel difference x4, grey), with simple statistics. */
const diffInPage = `async ({ a, b, title }) => {
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const [A, B] = await Promise.all([load(a), load(b)]);
  const w = A.width, h = A.height;
  const pix = img => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h); return g.getImageData(0, 0, w, h); };
  const pa = pix(A), pb = pix(B), d = new ImageData(w, h);
  let sum = 0, changed = 0;
  for (let i = 0; i < pa.data.length; i += 4) {
    const m = Math.max(Math.abs(pa.data[i] - pb.data[i]), Math.abs(pa.data[i + 1] - pb.data[i + 1]), Math.abs(pa.data[i + 2] - pb.data[i + 2]));
    sum += m; if (m > 8) changed++;
    const v = 255 - Math.min(255, m * 4); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  const s = 0.5, head = 28, cw = Math.round(w * s), ch = Math.round(h * s);
  const cv = document.createElement('canvas'); cv.width = cw * 3; cv.height = ch + head;
  const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
  const dc = document.createElement('canvas'); dc.width = w; dc.height = h; dc.getContext('2d').putImageData(d, 0, 0);
  g.drawImage(A, 0, head, cw, ch); g.drawImage(B, cw, head, cw, ch); g.drawImage(dc, cw * 2, head, cw, ch);
  const meanAbs = sum / (w * h), changedPct = 100 * changed / (w * h);
  g.fillStyle = '#000000'; g.font = '14px sans-serif';
  g.fillText(title + '   |   mean max-channel diff ' + meanAbs.toFixed(2) + ' levels, ' + changedPct.toFixed(2) + '% of pixels > 8 levels', 8, 19);
  return { png: cv.toDataURL('image/png'), meanAbs: +meanAbs.toFixed(3), changedPct: +changedPct.toFixed(3) };
}`;

const pngOf = (dataUrl: string) => Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');

function runPython(config: ViewerConfig, args: string[], cwd: string, log: (m: string) => void) {
  const py = config.python ?? 'python';
  const r = spawnSync(py, args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${py} ${args.map(a => path.basename(a)).join(' ')} failed (${r.status}): ${r.stderr || r.stdout}`);
  log(`python ${path.basename(args[0])} ${args[1] ?? ''}: ok`);
}

export async function runCapture(opts: CaptureOptions = {}): Promise<CaptureResult> {
  const log = opts.log ?? (m => console.log(m));
  const config = opts.config ?? loadConfig();
  const { guard, preset, outDir, abAbs } = checkPaths(config, opts); // refuses private paths before anything is written
  const tag = opts.tag ?? path.basename(preset, '.json').replace(/^Undercut|Wip$/g, '').replace(/[^A-Za-z0-9]+/g, '').toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,40}$/i.test(tag)) throw new CaptureRefused(`Bad tag ${tag}`, 400);
  const fadeTile = opts.fadeTile ?? FADE_PACK_TILING.default;
  const { chromium, version: pwVersion } = await loadPlaywright(config);

  // A dev server of our own (127.0.0.1, next free port from 5190), unless --url points at a running one.
  let server: any = null;
  let base = opts.url;
  if (base && !/^http:\/\/(127\.0\.0\.1|localhost):\d+\/?$/.test(base)) throw new CaptureRefused(`403 --url must be a localhost viewer: ${base}`);
  if (!base) {
    const { createServer } = await import('vite');
    server = await createServer({ configFile: path.join(viewerDir, 'vite.config.ts'), logLevel: 'error',
      server: { host: '127.0.0.1', port: 5190, strictPort: false, hmr: false } });
    await server.listen();
    base = `http://127.0.0.1:${(server.httpServer.address() as AddressInfo).port}`;
  }
  base = base.replace(/\/$/, '');
  if (opts.atlas && isAtlas3(opts.atlas)) {
    const meta = validateAtlas3Variant(config.atlas3Dir, opts.atlas);
    if (!availableAtlas3(config.atlas3Dir).includes(opts.atlas)) {
      throw new CaptureRefused(meta.ok ? `${opts.atlas} is not baked (python tools/card-atlas3/bake.py)` : (meta.reason ?? `${opts.atlas} metadata invalid`), meta.ok ? 404 : 409);
    }
  }
  const shading: CardShading = opts.cardShading ?? 'm3';
  if (isV3CardShading(shading) && !(opts.atlas && isAtlas3(opts.atlas))) {
    throw new CaptureRefused(`--card-shading ${shading} needs an atlas3 variant (--atlas atlas3|atlas3-hd|atlas3-hybrid|atlas3-hybrid-packed)`, 400);
  }
  if (shading === 'v3-packed' && !(opts.atlas && isPackedAtlas3(opts.atlas))) {
    throw new CaptureRefused('--card-shading v3-packed requires a packed-v1 atlas (--atlas atlas3-hybrid-packed); refusing mixed version', 400);
  }
  if ((shading === 'v3' || shading === 'v3-srgb') && opts.atlas && isPackedAtlas3(opts.atlas)) {
    throw new CaptureRefused(`--card-shading ${shading} cannot be paired with packed-v1 atlas (${opts.atlas}); use --card-shading v3-packed or a legacy atlas3`, 400);
  }
  const backend = opts.gpu ? 'gpu' : 'swiftshader';
  const browser = await chromium.launch({ headless: true, args: opts.gpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const written: string[] = [];
  try {
    const page = await browser.newPage({ viewport: { width: SIZE + 420, height: SIZE + 80 }, deviceScaleFactor: 1 });
    const pageErrors: string[] = [];
    page.on('pageerror', (e: Error) => pageErrors.push(String(e.message)));
    const q = new URLSearchParams({ preset, view: 'look:front', pass: 'look', draft: '0', w: String(SIZE) });
    if (opts.atlas && opts.atlas !== 'default') q.set('atlas', opts.atlas);
    if (opts.frame) q.set('frame', opts.frame);
    if (shading !== 'm3') q.set('cardShading', shading);
    if (opts.aniso && opts.aniso > 0) q.set('aniso', String(opts.aniso));
    await page.goto(`${base}/?${q}`);
    await page.waitForFunction(() => (window as any).__aetherReady && (window as any).__aetherState?.live?.mode === 'full' || document.querySelector('pre.fatal'),
      null, { timeout: opts.timeoutMs ?? 180_000, polling: 100 });
    const fatal = await page.evaluate(() => document.querySelector('pre.fatal')?.textContent ?? null);
    if (fatal) throw new Error(`viewer failed: ${fatal}`);
    const state: any = await page.evaluate(() => (window as any).__aetherState);
    if (state.live.mode !== 'full') throw new Error('capture refused: the mesh on screen is not the full compile');
    const packOk: boolean = await page.evaluate(() => (window as any).__aetherFadePack());
    const fadeMode: FadeMode = opts.fadeMode === 'pbr' ? 'pbr' : 'procedural';
    if (fadeMode === 'pbr' && !packOk) throw new CaptureRefused('PBR Fade Pack requested but work/fade-pack is not installed', 409);

    const cameras: Record<string, unknown> = {};
    const shot = async (r: { view: string; pass: string; fadeMode?: FadeMode; head?: boolean }) => {
      const s: any = await page.evaluate((req: any) => (window as any).__aetherShot(req), { fade: true, fadeMode, fadeTile, head: true, ...r });
      if (s.mode !== 'full') throw new Error(`capture refused: shot rendered in ${s.mode} mode`);
      const c = s.camera;
      cameras[r.view] = { yawDeg: c.yawDeg, pitchDeg: c.pitchDeg, radius: +c.radius.toFixed(6), fovDeg: c.fovDeg ?? 33, target: c.target.map((v: number) => +v.toFixed(6)),
        ...(r.head === false ? { tobin: 'hidden' } : {}) };
      return s.png as string;
    };
    fs.mkdirSync(outDir, { recursive: true });
    const write = (name: string, bytes: Buffer | string) => { const f = path.join(outDir, name); fs.writeFileSync(f, bytes); written.push(f); return f; };

    // 44: six look views.
    const cells = [];
    // under: from straight below Tobin's neck and jaw hide the hair, so that one view draws without Tobin.
    for (const v of SIX_VIEWS) cells.push({ png: await shot({ view: v, pass: 'look', head: v !== 'under' }), label: v === 'under' ? 'under (Tobin hidden)' : v });
    const title44 = `${tag}: viewer look pass (approx look, not URP), full compile, fade ${fadeMode}${fadeMode === 'pbr' ? ` x${fadeTile}` : ''}`;
    const six = pngOf(await page.evaluate(`(${composeInPage})(${JSON.stringify({ cells, cols: 3, cell: 512, title: title44, bg: '#e8e2d8' })})`));
    // The previous 6-view sheet of this tag (kept per tag: the captures folder is shared by every preset) is B for 47.
    const resultsDir = path.join(viewerRepoRoot, 'work', 'live-viewer', 'results', tag);
    fs.mkdirSync(resultsDir, { recursive: true });
    const lastKept = path.join(resultsDir, 'last-' + SHEET_NAMES.sixView);
    const previous = fs.existsSync(lastKept) ? fs.readFileSync(lastKept) : null;
    write(SHEET_NAMES.sixView, six);
    fs.writeFileSync(lastKept, six);

    // Raw id / family / look PNGs and the V2LookRender-format legend, then id_overlay.py sheet4 unchanged.
    for (const v of ID_VIEWS) {
      fs.writeFileSync(path.join(resultsDir, `${tag}_id_${v}.png`), pngOf(await shot({ view: `look:${v}`, pass: 'id' })));
      fs.writeFileSync(path.join(resultsDir, `${tag}_family_${v}.png`), pngOf(await shot({ view: `look:${v}`, pass: 'family' })));
      fs.writeFileSync(path.join(resultsDir, `${tag}_${v}.png`), pngOf(await shot({ view: `look:${v}`, pass: 'look' })));
    }
    const legendViews: any = await page.evaluate((vs: string[]) => (window as any).__aetherLegend(vs), ID_VIEWS.map(v => `look:${v}`));
    const legend = {
      tag, encoding: 'rgb = card + 1, R low byte; 0 = no hair', cutoff: 0.5, families: state.families,
      views: Object.fromEntries(ID_VIEWS.map(v => [v, { worldToClip: legendViews[`look:${v}`].worldToClip }])),
      cards: state.cards.map((c: any) => ({ card: c.card, rgb: [(c.card + 1) & 255, ((c.card + 1) >> 8) & 255, ((c.card + 1) >> 16) & 255],
        guideId: c.guideId, family: c.family, kind: c.kind, parent: c.parent, childIndex: c.childIndex, layer: c.layer })),
      tips: Object.fromEntries(ID_VIEWS.map(v => [v, legendViews[`look:${v}`].tips])),
    };
    fs.writeFileSync(path.join(resultsDir, `${tag}_id_legend.json`), JSON.stringify(legend) + '\n');
    const tools = path.join(guard.root, 'tools', 'v2-diagnostics');
    runPython(config, [path.join(tools, 'id_overlay.py'), 'sheet4', resultsDir, tag, path.join(outDir, SHEET_NAMES.idSheet)], resultsDir, log);
    written.push(path.join(outDir, SHEET_NAMES.idSheet));

    // 46: silhouette_sheet.py unchanged; it reads work/unity-results/<tag>/ from its working folder, so it gets a scratch
    // folder (under the viewer's ignored work/) holding copies laid out that way. guide-fit's work/ is never written.
    const stage = path.join(viewerRepoRoot, 'work', 'live-viewer', 'results', '_silhouette-stage');
    const stageTag = path.join(stage, 'work', 'unity-results', tag);
    fs.rmSync(stage, { recursive: true, force: true });
    fs.mkdirSync(stageTag, { recursive: true });
    for (const v of ['front', 'side']) for (const f of [`${tag}_${v}.png`, `${tag}_id_${v}.png`]) fs.copyFileSync(path.join(resultsDir, f), path.join(stageTag, f));
    runPython(config, [path.join(tools, 'silhouette_sheet.py'), path.join(outDir, SHEET_NAMES.silhouette), tag, `${tag} (live viewer, full compile)`], stage, log);
    written.push(path.join(outDir, SHEET_NAMES.silhouette));

    // 47: A/B against --ab or the previous 44.
    let abDiff: Record<string, unknown> | null = null;
    const bBytes = abAbs ? fs.readFileSync(abAbs) : previous;
    if (bBytes) {
      const b = 'data:image/png;base64,' + bBytes.toString('base64');
      const a = 'data:image/png;base64,' + six.toString('base64');
      const label = abAbs ? rel(inside(guard.root, abAbs) ? guard.root : viewerRepoRoot, abAbs) : `previous ${SHEET_NAMES.sixView}`;
      const d: any = await page.evaluate(`(${diffInPage})(${JSON.stringify({ a, b, title: `A: this ${SHEET_NAMES.sixView}   B: ${label}   right: difference` })})`);
      write(SHEET_NAMES.abDiff, pngOf(d.png));
      abDiff = { against: label, againstSha256: sha256(bBytes), meanAbsLevels: d.meanAbs, changedPct: d.changedPct };
    } else if (fs.existsSync(path.join(outDir, SHEET_NAMES.abDiff))) {
      fs.rmSync(path.join(outDir, SHEET_NAMES.abDiff)); // a stale 47 must not sit next to a new 44
    }

    // Close-ups for the review bundle: each fade mode, proof camera.
    const closeFiles: string[] = [];
    if (opts.close) {
      const modes: FadeMode[] = packOk ? ['procedural', 'pbr'] : ['procedural'];
      const cc = [];
      for (const m of modes) for (const v of CLOSE_VIEWS) {
        const png = await shot({ view: `proof:${v}`, pass: 'look', fadeMode: m });
        const name = `lv-close-${m}-${v}.png`;
        write(name, pngOf(png)); closeFiles.push(name);
        cc.push({ png, label: `${m === 'pbr' ? `PBR Fade Pack x${fadeTile}` : 'Procedural'}: proof:${v}` });
      }
      const t = `${tag}: ScalpFade close-ups, ${modes.length > 1 ? 'top row Procedural, bottom row PBR Fade Pack' : 'Procedural (fade pack not installed)'} (approx look, not URP)`;
      write('lv-close-ab.png', pngOf(await page.evaluate(`(${composeInPage})(${JSON.stringify({ cells: cc, cols: 4, cell: 512, title: t, bg: '#e8e2d8' })})`)));
      closeFiles.push('lv-close-ab.png');
    }
    if (pageErrors.length) throw new Error(`page errors: ${pageErrors.join('; ')}`);

    // 48: manifest, repo-relative and free of timestamps (unchanged inputs give unchanged bytes).
    const files: Record<string, { sha256: string; bytes: number }> = {};
    for (const f of [SHEET_NAMES.sixView, SHEET_NAMES.idSheet, SHEET_NAMES.silhouette, SHEET_NAMES.abDiff, ...closeFiles]) {
      const p = path.join(outDir, f);
      if (fs.existsSync(p) && written.includes(p)) { const b = fs.readFileSync(p); files[f] = { sha256: sha256(b), bytes: b.length }; }
    }
    const content = gitState(guard.root), viewer = gitState(viewerRepoRoot);
    const manifest = {
      schema: 'aetherstrand-live-viewer-capture/1',
      preset: { path: preset, sha256: state.presetSha256, presetId: state.presetId, displayName: state.displayName },
      contentRoot: content,
      viewer: { commit: viewer.head, branch: viewer.branch, dirtyTracked: viewer.dirtyTracked },
      mode: 'full',
      counts: state.counts,
      atlas: opts.atlas && isAtlas3(opts.atlas)
        ? { name: opts.atlas, path: `work/atlas3/${ATLAS3_VARIANTS[opts.atlas]}`, candidate: true,
            maps: Object.fromEntries(ATLAS3_MAPS.map(m => [m, sha256(fs.readFileSync(atlas3File(config.atlas3Dir, opts.atlas!, m)!))])) }
        : opts.atlas && opts.atlas !== 'default' ? { name: opts.atlas, path: config.atlasOverrides[opts.atlas] } : { name: 'default', path: config.atlas },
      cardShading: shading,
      aniso: opts.aniso ?? 9,
      fade: { scalpFade: true, mode: fadeMode, tilingU: fadeMode === 'pbr' ? fadeTile : null, fadePackInstalled: packOk },
      renderer: { backend, chromium: browser.version(), playwrightCore: pwVersion, size: SIZE, background: config.lookBg, toneMapping: 'ACESFilmic', exposure: 1.16,
        note: 'approx look, not URP; id/family passes unlit, no MSAA, alpha test 0.5' },
      frame: opts.frame ?? null,
      cameras,
      sheets: files,
      tools: { idSheet: 'tools/v2-diagnostics/id_overlay.py sheet4 (unchanged)', silhouette: 'tools/v2-diagnostics/silhouette_sheet.py (unchanged)' },
      abDiff,
    };
    write(SHEET_NAMES.manifest, JSON.stringify(manifest, null, 2) + '\n');
    log(`capture: ${Object.keys(files).length} sheets + manifest -> ${rel(viewerRepoRoot, outDir)} (${backend}, full compile v${state.live.version})`);
    return { outDir, files: written, manifest };
  } finally {
    await browser.close();
    if (server) await server.close();
  }
}

function argv(name: string) { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; }

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rawShading = argv('--card-shading') ?? 'm3';
  if (!isCardShading(rawShading)) {
    console.error(`Unknown --card-shading ${rawShading} (expected m3 | v3 | v3-srgb | v3-packed)`);
    process.exit(4);
  }
  runCapture({
    preset: argv('--preset'), tag: argv('--tag'), atlas: argv('--atlas'),
    fadeMode: argv('--fade-mode') as FadeMode | undefined, fadeTile: argv('--fade-tile') ? Number(argv('--fade-tile')) : undefined,
    close: process.argv.includes('--close'), ab: argv('--ab'), frame: argv('--frame'), url: argv('--url'), out: argv('--out'),
    gpu: process.argv.includes('--gpu'), cardShading: rawShading, aniso: argv('--aniso') ? Number(argv('--aniso')) : undefined,
  }).then(() => process.exit(0), err => {
    console.error(String(err?.message ?? err));
    process.exit(err instanceof CaptureRefused ? (err.status === 403 ? 3 : 4) : 1);
  });
}
