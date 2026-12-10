// Vite plugin: the viewer's HTTP API (M1). Every path goes through security.ts; production code only through contract.ts.
//
//   GET /api/presets            preset list (contentRoot-relative paths)
//   GET /api/head               Tobin head + body, AESV binary
//   GET /api/mesh?preset=       compiled hair, AESV binary (world space, per-card blocks, guide polylines)
//   GET /api/state?preset=      JSON: preset sha, stats, counts, guides, Unity-format card list, families
//   GET /api/atlas[?name=]      card atlas PNG (committed, or a named atlasOverrides entry)
//   GET /api/rig                light rig + background + camera anchors
//   POST /api/capture?name=     saves a PNG the page rendered into <viewer repo>/work/live-viewer/captures (gitignored)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import { compilePreset, type CompileOutput } from './compile';
import type { ViewerConfig } from './config';
import { loadContract } from './contract';
import { loadHeadAssets } from './headAssets';
import { viewerRepoRoot } from './config';
import { createGuard, Forbidden, type PathGuard } from './security';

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

export function createApi(config: ViewerConfig) {
  const guard = createGuard(config.contentRoot, config.blockedPaths);
  const contractP = loadContract(guard.root);
  const compiled = new Map<string, { mtimeMs: number; size: number; out: CompileOutput }>();

  async function context() {
    const contract = await contractP;
    guard.resolve(config.head.obj); guard.resolve(config.head.render);
    const head = loadHeadAssets(contract, config.head.obj, config.head.render);
    return { contract, head };
  }

  async function compileFor(presetParam: string | null) {
    if (!presetParam) throw new Forbidden('preset= is required');
    const abs = guard.resolve(presetParam);
    if (!abs.endsWith('.json') || !fs.existsSync(abs)) throw Object.assign(new Error('Preset not found'), { status: 404 });
    const st = fs.statSync(abs);
    const key = abs.toLowerCase();
    const hit = compiled.get(key);
    if (hit && hit.mtimeMs === st.mtimeMs && hit.size === st.size) return hit.out;
    const { contract, head } = await context();
    const out = compilePreset({
      contract, head: head.head, atlasLayout: contract.cardAtlasLayout(), presetPath: guard.relative(abs), presetAbs: abs,
      source: { contentRoot: guard.root, ...gitInfo(guard.root) },
    });
    compiled.set(key, { mtimeMs: st.mtimeMs, size: st.size, out });
    return out;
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
      switch (url.pathname) {
        case '/api/presets':
          return json(res, { contentRoot: guard.root, presets: listPresets(guard, config.presetRoots) }), true;
        case '/api/head': {
          const { head } = await context();
          return send(res, 200, 'application/octet-stream', head.message), true;
        }
        case '/api/mesh': {
          const out = await compileFor(url.searchParams.get('preset'));
          return send(res, 200, 'application/octet-stream', out.message), true;
        }
        case '/api/state': {
          const out = await compileFor(url.searchParams.get('preset'));
          return json(res, { ...out.summary, cards: out.cards }), true;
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
          return json(res, { source, lights, lookBg: config.lookBg, toneMapping: 'ACESFilmic', exposure: 1.16, anchors: head.anchors, atlases: ['default', ...Object.keys(config.atlasOverrides)] }), true;
        }
        default:
          return json(res, { error: 'Unknown route' }, 404), true;
      }
    } catch (err: any) {
      const status = err instanceof Forbidden ? 403 : err?.status ?? 500;
      return json(res, { error: String(err?.message ?? err) }, status), true;
    }
  }

  return { handle, guard, compileFor };
}

export function viewerApi(config: ViewerConfig): Plugin {
  let api: ReturnType<typeof createApi> | null = null;
  return {
    name: 'aetherstrand-live-viewer-api',
    configureServer(server) {
      api = createApi(config);
      server.middlewares.use((req, res, next) => { api!.handle(req, res).then(done => { if (!done) next(); }, next); });
    },
  };
}
