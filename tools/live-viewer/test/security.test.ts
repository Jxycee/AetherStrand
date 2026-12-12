// Plan L12 / C10: no route serves outside contentRoot, private references are refused whatever asks, and the server
// binds 127.0.0.1 only. Includes the HTTP-level 403 check through the real request handler.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { loadConfig } from '../server/config';
import { createApi, listPresets } from '../server/plugin';
import { createGuard, Forbidden, globToRegExp } from '../server/security';
import { FADE_PACK_FILES } from '../server/fadePack';
import { config, root } from './helpers';

const guard = createGuard(root, config.blockedPaths);

test('globs: ** spans folders, * stays in one segment, case-insensitive', () => {
  assert.ok(globToRegExp('work/refs/**').test('work/refs/a/b.png'));
  assert.ok(globToRegExp('**/*_ref_sheet.png').test('x/y/hair_REF_SHEET.png'));
  assert.ok(!globToRegExp('work/*.png').test('work/a/b.png'));
});

test('traversal and absolute paths outside contentRoot are refused', () => {
  for (const p of ['../outside.json', '..\\..\\Windows\\win.ini', '%2e%2e/%2e%2e/x.json', 'C:/Windows/win.ini', '/etc/passwd', 'a\0b'])
    assert.throws(() => guard.resolve(p), Forbidden, p);
  const sibling = root + '-evil/x.json'; // prefix trick: same start, different folder
  assert.throws(() => guard.resolve(sibling), Forbidden);
});

test('paths inside contentRoot resolve, case-insensitively on Windows', () => {
  const rel = 'unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutLocksV2Preset.json';
  assert.equal(guard.resolve(rel), path.resolve(root, rel));
  if (process.platform === 'win32') assert.ok(guard.resolve(path.resolve(root, rel).toUpperCase()));
});

test('private references are refused (403) even inside contentRoot', () => {
  for (const p of ['work/refs/messy-quiff-4view.jpg', 'WORK/Refs/x.png', 'work/scorer/private-held-out/shag.png', 'work/a/hime_ref_sheet.png', 'b_ref_sheet.png'])
    assert.throws(() => guard.resolve(p), Forbidden, p);
});

test('the preset list never includes a blocked path', () => {
  const list = listPresets(guard, [...config.presetRoots, 'work/refs', 'work/scorer/private-held-out']);
  assert.ok(list.length > 0);
  for (const p of list) assert.ok(!guard.isBlocked(p) && p.endsWith('.json') && !p.endsWith('.control.json'), p);
});

async function call(api: ReturnType<typeof createApi>, url: string) {
  let status = 0, body = '';
  const res: any = { statusCode: 200, setHeader() {}, end(b: any) { status = this.statusCode; body = String(b); } };
  const handled = await api.handle({ url, method: 'GET' } as any, res);
  return { handled, status, body };
}

test('HTTP: private and outside paths get 403, unknown routes 404, non-API falls through', async () => {
  const api = createApi(config);
  for (const u of ['/api/mesh?preset=work%2Frefs%2Fmessy-quiff-4view.json', '/api/state?preset=..%2F..%2Fx.json', '/api/state?preset=C%3A%2FWindows%2Fwin.ini', '/api/mesh'])
    assert.equal((await call(api, u)).status, 403, u);
  assert.equal((await call(api, '/api/nope')).status, 404);
  assert.equal((await call(api, '/api/state?preset=unity-plugin%2Fnot-there.json')).status, 404);
  assert.equal((await call(api, '/index.html')).handled, false);
  const presets = await call(api, '/api/presets');
  assert.equal(presets.status, 200);
  assert.ok(JSON.parse(presets.body).presets.length > 0);
});

test('binds to 127.0.0.1 only, with no LAN switch', () => {
  const dir = fs.mkdtempSync(path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', '.tmp-cfg-'));
  try {
    fs.writeFileSync(path.join(dir, 'viewer.config.json'), JSON.stringify({ host: '0.0.0.0', lan: true, port: 5180, blockedPaths: ['a/**'] }));
    fs.writeFileSync(path.join(dir, 'viewer.local.json'), JSON.stringify({ host: '0.0.0.0', lan: true, blockedPaths: ['b/**'] }));
    const c = loadConfig(dir);
    assert.equal(c.host, '127.0.0.1');
    assert.equal(c.lan, false);
    assert.deepEqual(c.blockedPaths, ['a/**', 'b/**']); // local adds to the committed blocklist, never replaces it
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const viteConfig = fs.readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
  assert.match(viteConfig, /host: '127\.0\.0\.1'/);
  assert.doesNotMatch(viteConfig, /0\.0\.0\.0|host: true/);
});

test('capture route: POST only, PNG bytes only, safe names only, writes only into the captures folder', async () => {
  const { captureDir } = await import('../server/plugin');
  const api = createApi(config);
  const { Readable } = await import('node:stream');
  const post = async (url: string, body: Buffer, method = 'POST') => {
    let status = 0, text = '';
    const req: any = Object.assign(Readable.from([body]), { url, method });
    const res: any = { statusCode: 200, setHeader() {}, end(b: any) { status = this.statusCode; text = String(b); } };
    await api.handle(req, res);
    return { status, text };
  };
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16)]);
  for (const bad of ['..%2Fevil.png', '%2E%2E%5Cevil.png', 'a%2Fb.png', 'x.exe', '.hidden.png', ''])
    assert.equal((await post(`/api/capture?name=${bad}`, png)).status, 403, bad);
  assert.equal((await post('/api/capture?name=ok.png', Buffer.from('not a png'))).status, 403);
  assert.equal((await post('/api/capture?name=ok.png', png, 'GET')).status, 405);
  const ok = await post('/api/capture?name=security-test.png', png);
  assert.equal(ok.status, 200);
  const saved = JSON.parse(ok.text).saved as string;
  assert.equal(path.dirname(saved), captureDir);
  fs.rmSync(saved);
});

test('fade pack route: fixed allowlist of four maps, everything else 403, absent pack is a clean 404 / available false', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aether-fadepack-'));
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16)]);
  try {
    const empty = createApi({ ...config, fadePackDir: dir });
    assert.deepEqual(JSON.parse((await call(empty, '/api/fade-pack')).body), { available: false, files: [] });
    assert.equal((await call(empty, '/api/fade-pack/hair_fade_alpha.png')).status, 404);
    for (const f of FADE_PACK_FILES) fs.writeFileSync(path.join(dir, f), png);
    fs.writeFileSync(path.join(dir, 'hair_fade_albedo.png'), png);
    const api = createApi({ ...config, fadePackDir: dir });
    assert.equal(JSON.parse((await call(api, '/api/fade-pack')).body).available, true);
    for (const f of FADE_PACK_FILES) assert.equal((await call(api, `/api/fade-pack/${f}`)).status, 200, f);
    for (const bad of ['hair_fade_albedo.png', 'hair_fade_rgba.png', '..%2F..%2Fpackage.json', '%2E%2E%5Cx.png', 'sub%2Fhair_fade_alpha.png',
      'HAIR_FADE_ALPHA.PNG', 'x_ref_sheet.png', ''])
      assert.equal((await call(api, `/api/fade-pack/${bad}`)).status, 403, bad);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
