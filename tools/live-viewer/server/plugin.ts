// Vite plugin: the viewer's HTTP API and live reload (M1, M2). Every path goes through security.ts; production code only
// through contract.ts. Compiles run in a worker (workerPool.ts); live.ts keeps versions and pushes events to every tab
// over Vite's WebSocket as custom 'aether:live' events (small JSON; tabs then fetch the mesh over HTTP).
//
//   GET /api/presets            preset list (contentRoot-relative paths); changes are pushed as 'aether:presets-changed'
//   GET /api/head               Tobin head + body, AESV binary (positions, scalp uv+weight, indices, painted range)
//   GET /api/mesh?preset=[&mode=draft]  compiled hair, AESV binary; full unless mode=draft (captures always use full)
//   GET /api/state?preset=[&mode=draft] JSON: preset sha, stats, counts, guides, Unity card list, families, scalpFade, live
//   GET /api/atlas[?name=]      card atlas PNG (committed, or a named atlasOverrides entry)
//   GET /api/rig                light rig + background + camera anchors
//   POST /api/capture?name=     saves a PNG the page rendered into <viewer repo>/work/live-viewer/captures (gitignored)
//   GET /api/fade-pack          {available, files}: is the optional PBR Fade Pack on disk (config.fadePackDir)
//   GET /api/fade-pack/<file>   one of the four pack maps; any other name is 403 (fixed allowlist)
//   GET /api/atlas3/<name>/<map> a Track 1a atlas3 map (atlas3 | atlas3-hd; color, normal or data); anything else is 403
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import type { CompileMode } from './compile';
import type { ViewerConfig } from './config';
import { loadContract } from './contract';
import { loadHeadAssets } from './headAssets';
import { viewerRepoRoot } from './config';
import { LiveSession, type LiveEvent } from './live';
import { FADE_PACK_FILES } from './fadePack';
import { atlas3File, availableAtlas3, isAtlas3, validateAtlas3Variant } from './atlas3';
import { createGuard, Forbidden, type PathGuard } from './security';
import { WorkerPool } from './workerPool';

export const captureDir = path.join(viewerRepoRoot, 'work', 'live-viewer', 'captures');
const CAPTURE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}\.png$/;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);


function readBody(req: IncomingMessage, limit: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = [];
    let size = 0;
    req.on('data', (b: Buffer) => { size += b.length; if (size > limit) { reject(Object.assign(new Error('Body too large'), { status: 413 })); req.destroy(); } else parts.push(b); });
    req.on('end', () => resolve(Buffer.concat(parts)));
    req.on('error', reject);
  });
}

function gitInfo(root: string) {
  const git = (...args: string[]) => {
    try { return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
    catch { return null; }
  };
  return { head: git('rev-parse', 'HEAD'), branch: git('rev-parse', '--abbrev-ref', 'HEAD'), dirty: (git('status', '--porcelain', '--untracked-files=no') ?? '') !== '' };
}

export function listPresets(guard: PathGuard, roots: readonly string[]): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, e.name);
      const rel = guard.relative(abs);
      if (guard.isBlocked(rel)) continue;
      if (e.isDirectory()) walk(abs);
      else if (e.name.endsWith('.json') && !e.name.endsWith('.control.json')) out.push(rel);
    }
  };
  for (const r of roots) {
    let abs: string;
    try { abs = guard.resolve(r); } catch { continue; }
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) walk(abs);
  }
  return [...new Set(out)].sort();
}

const DEFAULT_RIG = {
  keyC: '#fff9f0', fillC: '#dfe7f2', rimC: '#f5efe6', skyC: '#dde2ea', gndC: '#4a4642',
  keyD: { x: 1.7, y: 3.8, z: 3.2 }, fillD: { x: -2.8, y: 1.8, z: 2.4 }, rimD: { x: -1.1, y: 2.4, z: -3.2 },
  keyI: 2.55, fillI: 1.38, rimI: 1.78, hemiI: 1.12,
};

export function createApi(config: ViewerConfig, emit: (e: LiveEvent) => void = () => {}) {
  const guard = createGuard(config.contentRoot, config.blockedPaths);
  const contractP = loadContract(guard.root);
  guard.resolve(config.head.obj); guard.resolve(config.head.render);
  const pool = new WorkerPool({ contentRoot: guard.root, headObj: config.head.obj, headRender: config.head.render });
  let source = { contentRoot: guard.root, ...gitInfo(guard.root) };
  const live = new LiveSession({
    progressive: config.progressive,
    emit,
    compile: async req => {
      const r = await pool.compile({ ...req, source });
      return { message: r.message, summary: r.summary, cards: r.cards };
    },
  });

  /** Head and anchors only (the hair compile never runs on this thread). */
  async function context() {
    const contract = await contractP;
    const head = loadHeadAssets(contract, config.head.obj, config.head.render);
    return { contract, head };
  }

  function presetFile(presetParam: string | null) {
    if (!presetParam) throw new Forbidden('preset= is required');
    const abs = guard.resolve(presetParam);
    if (!abs.endsWith('.json') || !fs.existsSync(abs)) throw Object.assign(new Error('Preset not found'), { status: 404 });
    return { abs, rel: guard.relative(abs) };
  }

  async function compileFor(presetParam: string | null, mode: CompileMode = 'full') {
    const { abs, rel } = presetFile(presetParam);
    return live.get(abs, rel, mode);
  }

  /** A src/v2 file changed: fresh worker (fresh module cache), fresh git info, recompile what tabs watch. */
  function sourceChanged() {
    source = { contentRoot: guard.root, ...gitInfo(guard.root) };
    pool.respawn();
    live.sourceChanged();
  }

  const send = (res: ServerResponse, status: number, type: string, body: string | Buffer | ArrayBuffer) => {
    res.statusCode = status;
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'no-store');
    res.end(body instanceof ArrayBuffer ? Buffer.from(body) : body);
  };
  const json = (res: ServerResponse, value: unknown, status = 200) => send(res, status, 'application/json', JSON.stringify(value, null, 1));

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (!url.pathname.startsWith('/api/')) return false;
    try {
      if (url.pathname === '/api/capture') {
        // Writes only PNG bytes, only under captureDir, only from a localhost page (the server binds 127.0.0.1).
        if (req.method !== 'POST') return json(res, { error: 'POST only' }, 405), true;
        const name = url.searchParams.get('name') ?? '';
        if (!CAPTURE_NAME.test(name)) throw new Forbidden('Bad capture name');
        const body = await readBody(req, 32 * 1024 * 1024);
        if (!body.subarray(0, 8).equals(PNG_MAGIC)) throw new Forbidden('Not a PNG');
        fs.mkdirSync(captureDir, { recursive: true });
        const file = path.join(captureDir, name);
        fs.writeFileSync(file, body);
        return json(res, { saved: file, bytes: body.length }), true;
      }
      if (req.method !== 'GET') return json(res, { error: 'GET only' }, 405), true;
      if (url.pathname === '/api/fade-pack' || url.pathname.startsWith('/api/fade-pack/')) {
        const present = FADE_PACK_FILES.filter(f => fs.existsSync(path.join(config.fadePackDir, f)));
        if (url.pathname === '/api/fade-pack') return json(res, { available: present.length === FADE_PACK_FILES.length, files: present }), true;
        let name = url.pathname.slice('/api/fade-pack/'.length);
        try { name = decodeURIComponent(name); } catch { throw new Forbidden('Bad name'); }
        // Allowlist first (no paths, no other files), then the private blocklist on top, whatever the name.
        if (!(FADE_PACK_FILES as readonly string[]).includes(name) || guard.isBlocked(`work/fade-pack/${name}`)) throw new Forbidden('Not a fade pack map');
        const file = path.join(config.fadePackDir, name);
        if (!fs.existsSync(file)) return json(res, { error: 'Fade pack not installed' }, 404), true;
        const bytes = fs.readFileSync(file);
        if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) throw new Forbidden('Not a PNG');
        return send(res, 200, 'image/png', bytes), true;
      }
      if (url.pathname.startsWith('/api/atlas3/')) {
        let parts: string[];
        try { parts = url.pathname.slice('/api/atlas3/'.length).split('/').map(decodeURIComponent); } catch { throw new Forbidden('Bad name'); }
        const file = parts.length === 2 ? atlas3File(config.atlas3Dir, parts[0], parts[1]) : null; // allowlist: no paths
        if (!file || !isAtlas3(parts[0])) throw new Forbidden('Not an atlas3 map');
        if (!fs.existsSync(file)) return json(res, { error: 'atlas3 not baked (tools/card-atlas3/bake.py)' }, 404), true;
        const metaCheck = validateAtlas3Variant(config.atlas3Dir, parts[0]);
        if (!metaCheck.ok) return json(res, { error: metaCheck.reason ?? 'atlas3 metadata version mismatch' }, 409), true;
        const bytes = fs.readFileSync(file);
        if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) throw new Forbidden('Not a PNG');
        return send(res, 200, 'image/png', bytes), true;
      }
      switch (url.pathname) {
        case '/api/presets':
          return json(res, { contentRoot: guard.root, presets: listPresets(guard, config.presetRoots) }), true;
        case '/api/head': {
          const { head } = await context();
          return send(res, 200, 'application/octet-stream', head.message), true;
        }
        case '/api/mesh': {
          const out = await compileFor(url.searchParams.get('preset'), modeParam(url));
          res.setHeader('X-Aether-Version', String(out.version));
          res.setHeader('X-Aether-Mode', out.mode);
          return send(res, 200, 'application/octet-stream', out.message), true;
        }
        case '/api/state': {
          const preset = url.searchParams.get('preset');
          const out = await compileFor(preset, modeParam(url));
          const { abs } = presetFile(preset);
          const error = live.errorFor(abs);
          return json(res, {
            ...out.summary, cards: out.cards,
            live: { version: out.version, currentVersion: live.versionFor(abs), mode: out.mode, error, progressive: live.progressive },
          }), true;
        }
        case '/api/atlas': {
          const name = url.searchParams.get('name');
          const rel = name ? config.atlasOverrides[name] : config.atlas;
          if (!rel) return json(res, { error: `Unknown atlas ${name}` }, 404), true;
          return send(res, 200, 'image/png', fs.readFileSync(guard.resolve(rel))), true;
        }
        case '/api/rig': {
          let rig: Record<string, unknown> = DEFAULT_RIG;
          let source = 'built-in';
          if (config.rig && fs.existsSync(config.rig)) { rig = JSON.parse(fs.readFileSync(config.rig, 'utf8')); source = path.basename(config.rig); }
          const { head } = await context();
          const { bg: _ignoredRigBg, ...lights } = rig as Record<string, unknown>;
          return json(res, { source, lights, lookBg: config.lookBg, toneMapping: 'ACESFilmic', exposure: 1.16, anchors: head.anchors, atlases: ['default', ...Object.keys(config.atlasOverrides), ...availableAtlas3(config.atlas3Dir)] }), true;
        }
        default:
          return json(res, { error: 'Unknown route' }, 404), true;
      }
    } catch (err: any) {
      const status = err instanceof Forbidden ? 403 : err?.status ?? 500;
      return json(res, { error: String(err?.message ?? err), ...(err?.detail ? { detail: err.detail } : {}) }, status), true;
    }
  }

  return { handle, guard, compileFor, live, pool, presetFile, sourceChanged };
}

const modeParam = (url: URL): CompileMode => (url.searchParams.get('mode') === 'draft' ? 'draft' : 'full');

export type ViewerApiPlugin = Plugin & { api(): ReturnType<typeof createApi> | null };

export function viewerApi(config: ViewerConfig): ViewerApiPlugin {
  let api: ReturnType<typeof createApi> | null = null;
  return {
    name: 'aetherstrand-live-viewer-api',
    api: () => api,
    configureServer(server) {
      api = createApi(config, event => server.ws.send({ type: 'custom', event: 'aether:live', data: event }));
      const a = api;
      server.middlewares.use((req, res, next) => { a.handle(req, res).then(done => { if (!done) next(); }, next); });

      // Watch the compiler sources (plan §6.2); presets are added when a tab subscribes.
      const srcDir = path.join(a.guard.root, 'src', 'v2');
      server.watcher.add(srcDir);
      const inSrc = (file: string) => path.resolve(file).toLowerCase().startsWith(srcDir.toLowerCase() + path.sep);
      let srcTimer: ReturnType<typeof setTimeout> | null = null;
      const onFile = (file: string) => {
        const abs = path.resolve(file);
        if (inSrc(abs) && /\.(ts|tsx|js|mjs|json)$/.test(abs)) {
          if (srcTimer) clearTimeout(srcTimer);
          srcTimer = setTimeout(() => { srcTimer = null; a.sourceChanged(); }, 150);
        } else if (a.live.isWatched(abs)) a.live.fileChanged(abs); // 'add' covers editors that save by rename
      };
      server.watcher.on('change', onFile);
      server.watcher.on('add', onFile);

      // Watch the preset folders: a .json added or removed pushes the new list, so every tab's dropdown follows.
      // listPresets applies the blocklist and the .control.json rule; nothing is sent unless the list really changed.
      const rootDirs = config.presetRoots.flatMap(r => { try { return [a.guard.resolve(r)]; } catch { return []; } });
      for (const dir of rootDirs) server.watcher.add(dir);
      const inRoots = (file: string) => rootDirs.some(d => path.resolve(file).toLowerCase().startsWith(d.toLowerCase() + path.sep));
      let listed = listPresets(a.guard, config.presetRoots).join('\n');
      let listTimer: ReturnType<typeof setTimeout> | null = null;
      const onListChange = (file: string) => {
        if (!inRoots(file) || !file.toLowerCase().endsWith('.json')) return;
        if (listTimer) clearTimeout(listTimer);
        listTimer = setTimeout(() => {
          listTimer = null;
          const presets = listPresets(a.guard, config.presetRoots);
          if (presets.join('\n') === listed) return; // e.g. an editor that saves by delete + rename
          listed = presets.join('\n');
          server.ws.send({ type: 'custom', event: 'aether:presets-changed', data: { presets } });
        }, 200);
      };
      server.watcher.on('add', onListChange);
      server.watcher.on('unlink', onListChange);

      // Tabs say which preset they show; Vite's client object identifies the tab until it disconnects.
      const ids = new WeakMap<object, string>();
      let nextClient = 1;
      const idFor = (client: object) => { let id = ids.get(client); if (!id) ids.set(client, (id = `tab${nextClient++}`)); return id; };
      server.ws.on('aether:subscribe', (data: { preset?: string; draft?: boolean }, client) => {
        try {
          const { abs, rel } = a.presetFile(data?.preset ?? null);
          a.live.subscribe(idFor(client), abs, rel, !!data.draft);
          server.watcher.add(abs);
        } catch { /* blocked or missing preset: nothing to watch */ }
      });
      server.ws.on('vite:client:disconnect', (_data, client) => a.live.unsubscribe(idFor(client)));
      server.httpServer?.once('close', () => { if (listTimer) clearTimeout(listTimer); void a.pool.close(); });
    },
  };
}
