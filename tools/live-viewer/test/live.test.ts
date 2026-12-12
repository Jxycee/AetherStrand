// M2: compile worker, stale-job cancel, quick draft, live session (debounce, versions, broken JSON), and an end-to-end
// run through a real Vite server and WebSocket: preset edit, mid-save JSON, src/v2 edit (fresh worker), draft request.
// The end-to-end test edits only a throwaway copy of contentRoot in the OS temp folder, never guide-fit itself.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { createServer, type ViteDevServer } from 'vite';
import { compilePreset, sha256 } from '../server/compile';
import { loadConfig } from '../server/config';
import { loadContract } from '../server/contract';
import { loadHeadAssets } from '../server/headAssets';
import { decodeMessage } from '../server/meshCodec';
import { LiveSession, type LiveEvent } from '../server/live';
import { viewerApi, type ViewerApiPlugin } from '../server/plugin';
import { JobFailed, Superseded, WorkerPool } from '../server/workerPool';
import { config, exists, PRESETS, root } from './helpers';

const LOCKS = PRESETS + 'V2/undercutLocksV2Preset.json';
const pools: WorkerPool[] = [];
after(async () => { await Promise.all(pools.map(p => p.close())); });
const newPool = (contentRoot = root) => {
  const p = new WorkerPool({ contentRoot, headObj: config.head.obj, headRender: config.head.render });
  pools.push(p);
  return p;
};
const job = (rel: string, mode: 'full' | 'draft' = 'full', bytes?: Uint8Array) => {
  const abs = path.join(root, rel);
  return { presetAbs: abs, presetPath: rel, mode, bytes: bytes ?? fs.readFileSync(abs), source: { test: true } };
};

test('worker compile equals the in-process compile byte for byte; draft uses the analytic head, file untouched', async t => {
  if (!exists(LOCKS)) return t.skip('preset missing');
  const pool = newPool();
  const before = sha256(fs.readFileSync(path.join(root, LOCKS)));
  const full = await pool.compile(job(LOCKS));
  const c = await loadContract(root);
  const head = loadHeadAssets(c, config.head.obj, config.head.render);
  const local = compilePreset({ contract: c, head: head.head, atlasLayout: c.cardAtlasLayout(), presetPath: LOCKS, presetAbs: path.join(root, LOCKS), source: { test: true } });
  // Every geometry block identical (the header differs only by timing).
  const a = decodeMessage(full.message).blocks, b = decodeMessage(local.message).blocks;
  assert.deepEqual(Object.keys(a), Object.keys(b));
  for (const k of Object.keys(a)) assert.equal(sha256(new Uint8Array(a[k].buffer, a[k].byteOffset, a[k].byteLength)), sha256(new Uint8Array(b[k].buffer, b[k].byteOffset, b[k].byteLength)), k);
  const draft = await pool.compile(job(LOCKS, 'draft'));
  assert.equal(draft.summary.mode, 'draft');
  assert.match(String(draft.summary.draftNote), /analytic head/);
  assert.ok(Number(draft.summary.compileMs) < Number(full.summary.compileMs), 'draft is faster');
  assert.equal(sha256(fs.readFileSync(path.join(root, LOCKS))), before, 'preset file never changes');
  t.diagnostic(`undercutLocks full ${full.summary.compileMs} ms, draft ${draft.summary.compileMs} ms, worker load ${pool.lastLoadMs} ms`);
});

test('invalid JSON fails as a parse error with line and column', async t => {
  if (!exists(LOCKS)) return t.skip('preset missing');
  const pool = newPool();
  await assert.rejects(pool.compile(job(LOCKS, 'full', new TextEncoder().encode('{\n  "a": 1,\n  "b": \n'))), (e: unknown) => {
    assert.ok(e instanceof JobFailed);
    assert.equal(e.kind, 'parse');
    assert.equal(e.line, 4);
    return true;
  });
});

test('a newer job for the same preset kills the stale compile; respawn starts a fresh worker', async t => {
  if (!exists(LOCKS)) return t.skip('preset missing');
  const pool = newPool();
  await pool.compile(job(LOCKS, 'draft')); // warm
  const spawnedWarm = pool.spawned;
  const first = pool.compile(job(LOCKS));
  await new Promise(r => setTimeout(r, 100));
  const second = pool.compile(job(LOCKS));
  await assert.rejects(first, (e: unknown) => e instanceof Superseded);
  assert.equal((await second).summary.mode, 'full');
  assert.equal(pool.spawned, spawnedWarm + 1, 'the busy worker was replaced');
  pool.respawn();
  await pool.compile(job(LOCKS, 'draft'));
  assert.equal(pool.spawned, spawnedWarm + 2);
});

test('live session: debounce, newest version only, broken JSON keeps the last good mesh', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aether-live-'));
  const file = path.join(dir, 'p.json');
  fs.writeFileSync(file, '{"n": 1}');
  const events: LiveEvent[] = [];
  let compiles = 0;
  const live = new LiveSession({
    debounceMs: 60, progressive: 'off', emit: e => events.push(e),
    compile: async req => {
      compiles++;
      const n = JSON.parse(new TextDecoder().decode(req.bytes)).n; // throws on broken JSON, like the worker
      await new Promise(r => setTimeout(r, 20));
      return { message: new ArrayBuffer(4), summary: { n, compileMs: 20 }, cards: [] };
    },
  });
  live.subscribe('t', file, 'p.json', false);
  assert.equal((await live.get(file, 'p.json')).summary.n, 1);
  for (let i = 2; i <= 5; i++) { fs.writeFileSync(file, `{"n": ${i}}`); live.fileChanged(file); await new Promise(r => setTimeout(r, 10)); }
  await new Promise(r => setTimeout(r, 200));
  assert.equal(compiles, 2, 'four quick saves compile once');
  const r = await live.get(file, 'p.json');
  assert.equal(r.summary.n, 5);
  assert.equal(r.version, 2);
  fs.writeFileSync(file, '{"n": ');
  live.fileChanged(file);
  await new Promise(r2 => setTimeout(r2, 200));
  const err = events.find(e => e.type === 'error');
  assert.ok(err && err.type === 'error' && err.error.kind === 'compile');
  assert.equal((await live.get(file, 'p.json')).summary.n, 5, 'last good result still served');
  fs.rmSync(dir, { recursive: true, force: true });
});

// ---- end to end: Vite server + WebSocket on a throwaway contentRoot copy ----

function copyContentRoot(): string {
  const dst = fs.mkdtempSync(path.join(os.tmpdir(), 'aether-root-'));
  const cp = (rel: string) => fs.cpSync(path.join(root, rel), path.join(dst, rel), { recursive: true });
  cp('src/v2'); cp('tools/cards/png.ts'); cp(config.head.obj); cp(config.head.render);
  for (const f of fs.readdirSync(path.join(root, 'tools/scorer'))) if (f.endsWith('.ts')) cp(`tools/scorer/${f}`);
  fs.mkdirSync(path.join(dst, 'presets'));
  fs.copyFileSync(path.join(root, LOCKS), path.join(dst, 'presets/locks.json'));
  return dst;
}

test('end to end: preset edit, mid-save JSON, src/v2 edit, draft, all pushed over the WebSocket', { timeout: 240_000 }, async t => {
  if (!exists(LOCKS)) return t.skip('preset missing');
  const tmpRoot = copyContentRoot();
  const cfg = { ...loadConfig(), contentRoot: tmpRoot, presetRoots: ['presets'], rig: null, atlasOverrides: {}, progressive: 'off' as const };
  let server: ViteDevServer | null = null;
  let ws: WebSocket | null = null;
  try {
    server = await createServer({
      configFile: false, logLevel: 'silent', root: path.join(import.meta.dirname, '..', 'web'),
      server: { host: '127.0.0.1', port: 0, strictPort: false }, plugins: [viewerApi(cfg)],
    });
    await server.listen();
    const port = (server.httpServer!.address() as { port: number }).port;
    const base = `http://127.0.0.1:${port}`;
    const preset = 'presets/locks.json';
    const presetAbs = path.join(tmpRoot, preset);
    const getState = async (mode = '') => (await fetch(`${base}/api/state?preset=${preset}${mode}`)).json() as Promise<any>;

    const first = await getState();
    assert.equal(first.live.version, 1);
    assert.equal(first.live.mode, 'full');

    const events: any[] = [];
    const lists: string[][] = [];
    let waiter: { test: (e: any) => boolean; resolve: (e: any) => void } | null = null;
    ws = new WebSocket(`ws://127.0.0.1:${port}/`, 'vite-hmr');
    await new Promise<void>((res, rej) => { ws!.onopen = () => res(); ws!.onerror = () => rej(new Error('ws failed')); });
    ws.onmessage = m => {
      const msg = JSON.parse(String(m.data));
      if (msg.type === 'custom' && msg.event === 'aether:presets-changed') lists.push(msg.data.presets);
      if (msg.type !== 'custom' || msg.event !== 'aether:live') return;
      events.push({ ...msg.data, at: performance.now() });
      if (waiter?.test(msg.data)) { waiter.resolve({ ...msg.data, at: performance.now() }); waiter = null; }
    };
    const next = (testFn: (e: any) => boolean, ms = 60_000) => new Promise<any>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('no live event')), ms);
      waiter = { test: testFn, resolve: e => { clearTimeout(timer); resolve(e); } };
    });
    ws.send(JSON.stringify({ type: 'custom', event: 'aether:subscribe', data: { preset, draft: false } }));
    await new Promise(r => setTimeout(r, 1000)); // watcher picks up the preset

    // 1. a real edit: card width nudged; the full mesh arrives within compile time + debounce + 0.5 s
    const json = JSON.parse(fs.readFileSync(presetAbs, 'utf8'));
    const edited = { ...json, ribbonStyle: { ...json.ribbonStyle, lengthLayerThreshold: json.ribbonStyle.lengthLayerThreshold * 1.05 } };
    const t0 = performance.now();
    const meshEvent = next(e => e.type === 'mesh' && e.mode === 'full');
    fs.writeFileSync(presetAbs, JSON.stringify(edited, null, 2));
    const got = await meshEvent;
    const latency = got.at - t0;
    t.diagnostic(`edit to mesh event ${latency.toFixed(0)} ms (compile ${got.compileMs} ms, overhead ${(latency - got.compileMs).toFixed(0)} ms)`);
    assert.ok(latency - got.compileMs < 650, `overhead ${latency - got.compileMs} ms`);
    const after1 = await getState();
    assert.equal(after1.live.version, got.version);
    assert.notEqual(after1.presetSha256, first.presetSha256);

    // 2. mid-save JSON: an error event with line/column; the API keeps serving the last good mesh
    const errEvent = next(e => e.type === 'error');
    fs.writeFileSync(presetAbs, '{\n  "schemaVersion": 2,\n  "guides": [\n');
    const err = await errEvent;
    assert.equal(err.error.kind, 'parse');
    assert.ok(err.error.line >= 3, `line ${err.error.line}`);
    const kept = await fetch(`${base}/api/state?preset=${preset}`);
    assert.equal(kept.status, 200);
    const keptBody = await kept.json() as any;
    assert.equal(keptBody.presetSha256, after1.presetSha256, 'last good mesh');
    assert.equal(keptBody.live.error.kind, 'parse');
    const fixed = next(e => e.type === 'mesh' && e.mode === 'full');
    fs.writeFileSync(presetAbs, JSON.stringify(edited, null, 2));
    await fixed;

    // 3. rapid saves: one compile for the last version
    const before = events.length;
    const settled = next(e => e.type === 'mesh' && e.mode === 'full');
    for (let i = 0; i < 4; i++) { fs.writeFileSync(presetAbs, JSON.stringify(edited, null, i + 1)); await new Promise(r => setTimeout(r, 30)); }
    await settled;
    await new Promise(r => setTimeout(r, 300));
    const burst = events.slice(before).filter(e => e.type === 'compiling');
    assert.equal(burst.length, 1, `compiles for 4 quick saves: ${burst.length}`);

    // 4. compiler source edit: fresh worker, recompile pushed
    const api = (server.config.plugins.find(p => p.name === 'aetherstrand-live-viewer-api') as ViewerApiPlugin).api()!;
    const spawnedBefore = api.pool.spawned;
    const srcFile = path.join(tmpRoot, 'src/v2/cardAtlas.ts');
    const srcEvent = next(e => e.type === 'mesh' && e.mode === 'full');
    fs.appendFileSync(srcFile, '\n// live viewer test edit\n');
    const srcMesh = await srcEvent;
    assert.ok(srcMesh.version > got.version);
    assert.equal(api.pool.spawned, spawnedBefore + 1, 'src/v2 edit starts a fresh worker');
    t.diagnostic(`src/v2 edit: fresh worker loaded in ${api.pool.lastLoadMs} ms`);

    // 5. draft on request: analytic head, badge note, full stays the default
    const draft = await getState('&mode=draft');
    assert.equal(draft.live.mode, 'draft');
    assert.match(draft.draftNote, /analytic head/);
    assert.equal((await getState()).live.mode, 'full');

    // 6. preset list: a file added or removed is pushed; edits and .control.json files are not list changes
    assert.deepEqual(lists, [], 'saves so far never changed the list');
    const listAfter = async (n: number) => { for (let i = 0; i < 100 && lists.length < n; i++) await new Promise(r => setTimeout(r, 50)); return lists[n - 1]; };
    const extra = path.join(tmpRoot, 'presets/extra.json');
    fs.copyFileSync(presetAbs, path.join(tmpRoot, 'presets/extra.control.json'));
    await new Promise(r => setTimeout(r, 600));
    assert.equal(lists.length, 0, 'control files are not listed');
    fs.copyFileSync(presetAbs, extra);
    assert.deepEqual(await listAfter(1), ['presets/extra.json', preset]);
    fs.rmSync(extra);
    assert.deepEqual(await listAfter(2), [preset]);
  } finally {
    ws?.close();
    await server?.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
