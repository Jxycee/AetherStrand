// V3 PBR Fade Pack: the V coordinate is height along head-up times the fitted scalp-V slope, because Tobin's scalp V is
// clamped to 0 below the scalp region (where a constant V smeared the tile into vertical streaks at the nape).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FADE_PACK_TILING } from '../server/fadePack';
import { loadContract } from '../server/contract';
import { loadHeadAssets } from '../server/headAssets';
import { fitScalpVPerMetre } from '../web/passes/scalp';
import { config } from './helpers';

test('tiling is whole-number U repeats (exact seam at the back of the head)', () => {
  for (const t of [FADE_PACK_TILING.default, FADE_PACK_TILING.min, FADE_PACK_TILING.max]) assert.equal(t % 1, 0);
});

test('fitScalpVPerMetre: exact on synthetic data, ignores clamped and crown vertices, 0 when too few', () => {
  const pos: number[] = [], sc: number[] = [];
  for (let i = 0; i < 200; i++) { const h = i * 0.001; pos.push(0, h, 0); sc.push(0.5, 0.02 + 3 * h, 1); }
  for (let i = 0; i < 300; i++) { pos.push(0, -0.1 - i * 0.001, 0); sc.push(0.5, 0, 0); } // clamped neck
  for (let i = 0; i < 50; i++) { pos.push(0, 0.5, 0); sc.push(0.5, 0.9, 1); } // crown, outside the fit band
  assert.ok(Math.abs(fitScalpVPerMetre(pos, sc, [0, 2, 0]) - 3) < 1e-9);
  assert.equal(fitScalpVPerMetre(pos.slice(0, 30), sc.slice(0, 30), [0, 1, 0]), 0);
});

test("Tobin's painted scalp: V clamped to 0 on most low vertices, fitted slope about 4.4 per metre", async () => {
  const c = await loadContract(config.contentRoot);
  const { head, anchors } = loadHeadAssets(c, 'tools/scorer/heads/tobin_rest.obj', 'tools/scorer/heads/tobin_render.bin');
  const d = head.draws.find(x => x.groups.some(g => g.paint))!;
  let clamped = 0; for (let i = 1; i < d.scalp.length; i += 3) if (d.scalp[i] === 0) clamped++;
  assert.ok(clamped > d.scalp.length / 6, 'the clamp the height-based V works around is still there');
  const k = fitScalpVPerMetre(d.positions, d.scalp, anchors.up);
  assert.ok(k > 3.5 && k < 5.5, `slope ${k}`);
});
