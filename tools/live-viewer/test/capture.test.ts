// M3 headless capture (cli/capture.ts): runs headless Chromium against the viewer, waits for the full compile, writes the
// fixed-name sheets, and refuses private paths with 403 before writing anything. Skips with a reason when playwright-core
// can't be resolved (viewer.local.json "playwrightCore", or node resolution).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { viewerRepoRoot } from '../server/config';
import { CaptureRefused, playwrightAvailable, runCapture, SHEET_NAMES } from '../cli/capture';
import { config, PRESETS } from './helpers';

const OUT = 'work/live-viewer/captures/_test';
const outAbs = path.join(viewerRepoRoot, OUT);

test('private, outside and missing presets are refused (403/404) before anything is written', async () => {
  fs.rmSync(outAbs, { recursive: true, force: true });
  for (const preset of ['work/refs/messy-quiff-4view.json', 'work/scorer/private-held-out/shag.json', 'x/hime_ref_sheet.png', '../../outside.json', 'C:/Windows/win.ini']) {
    await assert.rejects(runCapture({ preset, out: OUT, config, log: () => {} }), (e: any) => e instanceof CaptureRefused && e.status === 403 && /^403/.test(e.message), preset);
  }
  await assert.rejects(runCapture({ preset: PRESETS + 'V2/nope.json', out: OUT, config, log: () => {} }), (e: any) => e instanceof CaptureRefused && e.status === 404);
  await assert.rejects(runCapture({ preset: PRESETS + 'V2GuideStudies/UndercutCenterClumpWip.json', out: '../../elsewhere', config, log: () => {} }), (e: any) => e.status === 403);
  await assert.rejects(runCapture({ preset: PRESETS + 'V2GuideStudies/UndercutCenterClumpWip.json', ab: 'work/refs/a.png', out: OUT, config, log: () => {} }), (e: any) => e.status === 403);
  assert.equal(fs.existsSync(outAbs), false, 'no output folder was created');
});

test('headless capture: full compile only, fixed-name sheets, repo-relative manifest', { timeout: 300_000 }, async t => {
  const missing = await playwrightAvailable(config);
  if (missing) { t.skip(`playwright-core not resolvable (${missing.split('\n')[0]}); set viewer.local.json "playwrightCore"`); return; }
  fs.rmSync(outAbs, { recursive: true, force: true });
  const preset = PRESETS + 'V2GuideStudies/UndercutCenterClumpWip.json';
  const r = await runCapture({ preset, tag: 'lvtest', out: OUT, config, log: () => {} });
  for (const f of [SHEET_NAMES.sixView, SHEET_NAMES.idSheet, SHEET_NAMES.silhouette, SHEET_NAMES.manifest]) assert.ok(fs.existsSync(path.join(outAbs, f)), f);
  const m = JSON.parse(fs.readFileSync(path.join(outAbs, SHEET_NAMES.manifest), 'utf8'));
  assert.equal(m.mode, 'full');
  assert.equal(m.preset.path, preset);
  assert.match(m.preset.sha256, /^[0-9a-f]{64}$/);
  assert.match(m.contentRoot.head, /^[0-9a-f]{40}$/);
  assert.equal(typeof m.contentRoot.dirtyTracked, 'boolean');
  assert.deepEqual(Object.keys(m.cameras).sort(), ['look:34', 'look:back', 'look:front', 'look:side', 'top', 'under'].sort());
  const text = JSON.stringify(m);
  assert.ok(!/[A-Za-z]:[\/]|\/Users\/|jayce/i.test(text), 'manifest holds no absolute path or user name');
  // id legend in V2LookRender format, card list equal to the full compile's
  const legend = JSON.parse(fs.readFileSync(path.join(viewerRepoRoot, 'work/live-viewer/results/lvtest/lvtest_id_legend.json'), 'utf8'));
  assert.equal(legend.cards.length, m.counts.cards);
  for (const v of ['front', '34', 'side', 'back']) assert.equal(legend.tips[v].length, m.counts.cards);
  // a second run has a previous 6-view sheet, so it writes the A/B diff
  await runCapture({ preset, tag: 'lvtest', out: OUT, config, log: () => {} });
  assert.ok(fs.existsSync(path.join(outAbs, SHEET_NAMES.abDiff)));
  const m2 = JSON.parse(fs.readFileSync(path.join(outAbs, SHEET_NAMES.manifest), 'utf8'));
  assert.equal(m2.abDiff.against, `previous ${SHEET_NAMES.sixView}`);
  assert.ok(r.files.length >= 4);
  fs.rmSync(outAbs, { recursive: true, force: true });
  fs.rmSync(path.join(viewerRepoRoot, 'work/live-viewer/results/lvtest'), { recursive: true, force: true });
});
