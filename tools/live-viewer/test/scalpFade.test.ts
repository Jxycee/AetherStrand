// ScalpFade (M2 A): the viewer's fade mirror equals the frozen scorer's fieldPaint (prepareHair().paint) on sampled
// scalp UVs at mip 0, for a preset with edge breakup (undercutLocks) and the two M2 visual presets.
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { loadContract } from '../server/contract';
import { bakeScalpFade, bilinearRepeatU, fadeAt, mipChain, round16, webToMmFor, wrappedNoise } from '../server/scalpFade';
import { config, exists, PRESETS, readJson, root } from './helpers';

const CASES = [
  ['undercutLocksV2Preset', PRESETS + 'V2/undercutLocksV2Preset.json'],
  ['UndercutCenterClumpWip', PRESETS + 'V2GuideStudies/UndercutCenterClumpWip.json'],
  ['UndercutMessyQuiffMq17Wip', PRESETS + 'V2GuideStudies/UndercutMessyQuiffMq17Wip.json'],
] as const;

// Deterministic sample points: a grid with u across the wrap seam, plus random points; w below, at and above 0.5.
function samples(n: number) {
  let s = 12345;
  const rnd = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296);
  const out: [number, number, number][] = [];
  for (const u of [-0.002, 0, 0.001, 0.4999, 0.5, 0.999, 1, 1.003]) for (const v of [0, 0.002, 0.25, 0.5, 0.75, 0.998, 1]) for (const w of [0.3, 0.5, 0.8, 1]) out.push([u, v, w]);
  for (let i = 0; i < n; i++) out.push([rnd() * 1.2 - 0.1, rnd(), rnd() < 0.15 ? rnd() * 0.5 : 0.5 + rnd() * 0.5]);
  return out;
}

for (const [name, rel] of CASES) {
  test(`fade mask equals the scorer's fieldPaint: ${name}`, async t => {
    if (!exists(rel)) return t.skip(`${rel} not in contentRoot`);
    const c = await loadContract(root);
    const head = c.loadHead(path.join(root, config.head.obj), path.join(root, config.head.render));
    const preset = readJson(rel);
    const ref = c.prepareHair(readJson(rel), head).paint;
    const bake = bakeScalpFade(preset, webToMmFor(head.fit.scale, head.headToWorld), c.sampleScalpFields);
    let worst = 0, nonzero = 0, partial = 0;
    for (const [u, v, w] of samples(4000)) {
      const p = { u, v, w, x: 0, y: 0, pixel: 0, q: 0 };
      const a = ref(p, p, p), b = fadeAt(bake, u, v, w);
      worst = Math.max(worst, Math.abs(a - b));
      if (a > 0) nonzero++;
      if (a > 0.02 && a < 0.98) partial++;
    }
    assert.ok(worst < 1e-9, `max difference ${worst}`);
    assert.ok(nonzero > 100 && partial > 10, `samples must cover painted and fading scalp (nonzero ${nonzero}, partial ${partial})`);
  });
}

test('fade helpers: half rounding, U wrap, noise wrap, mip chain size', () => {
  assert.equal(round16(1), 1);
  assert.equal(round16(0.1), 0.0999755859375);
  const m = { width: 4, height: 2, texels: Float32Array.from([0, 1, 2, 3, 4, 5, 6, 7]) };
  assert.equal(bilinearRepeatU(m, 0.25 + 1, 0.5), bilinearRepeatU(m, 0.25, 0.5));
  assert.ok(Math.abs(wrappedNoise(3.3, 2.2, 64) - wrappedNoise(3.3 + 64, 2.2, 64)) < 1e-9);
  const chain = mipChain({ width: 256, height: 128, texels: new Float32Array(256 * 128).fill(0.5) });
  assert.equal(chain.length, 9);
  assert.deepEqual([chain.at(-1)!.width, chain.at(-1)!.height, chain.at(-1)!.texels[0]], [1, 1, 0.5]);
});
