import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { CardLayerId } from "./meshSchema";
import { compileHairPresetV2, type HairPresetV2 } from "./universalCompiler";

test("only children of lock bodies use the strand atlas", () => {
  const path = new URL(
    "../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutLocksV2Preset.json",
    import.meta.url,
  );
  const preset = JSON.parse(readFileSync(path, "utf8")) as HairPresetV2;
  const { guides, children, mesh } = compileHairPresetV2(preset);
  const layersBySeed = new Map<number, CardLayerId>();
  for (let vertex = 0; vertex < mesh.vertexCount; vertex++) {
    const offset = vertex * 4 + 3;
    layersBySeed.set(mesh.uv1[offset], mesh.uv3[offset]);
  }

  let hairlineChildren = 0;
  let lockChildren = 0;
  for (const child of children) {
    const layer = layersBySeed.get(Math.fround(child.seed));
    if (layer === undefined || layer === CardLayerId.FadeCaps) continue;
    const parent = guides[child.parentIndex];
    if (parent.isHairlineRow) {
      assert.equal(layer, CardLayerId.MainLocks);
      hairlineChildren++;
    } else if (parent.isShortLock) {
      assert.equal(layer, CardLayerId.StrandCards);
      lockChildren++;
    }
  }
  assert.ok(hairlineChildren > 0 && lockChildren > 0);
});
