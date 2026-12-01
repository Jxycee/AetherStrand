import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { planCardLods } from "./cardLod";
import { UniformTriangleGrid } from "./l1ShShadowBaker";
import { CardLayerId, validateCompiledMesh } from "./meshSchema";
import type { CompiledHairMesh } from "./meshSchema";
import { defaultWebBustScalpSurface, evalScalpSurface, sampleScalpFields } from "./scalpFields";
import { compileHairPresetV2, compileHairPresetV2Lods } from "./universalCompiler";
import type { HairPresetV2 } from "./universalCompiler";

const presetPath = "../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json";
const shipped: HairPresetV2 = JSON.parse(readFileSync(new URL(presetPath, import.meta.url), "utf8"));

function meshDigest(mesh: CompiledHairMesh): string {
  const hash = createHash("sha256");
  for (const value of Object.values(mesh)) {
    if (typeof value === "number") hash.update(String(value) + "\n");
    else hash.update(Buffer.from(value.buffer, value.byteOffset, value.byteLength));
  }
  return hash.digest("hex");
}

function cardRoots(mesh: CompiledHairMesh) {
  const roots: { vertex: number; identity: number[] }[] = [];
  for (let vertex = 0; vertex < mesh.vertexCount; vertex++) {
    const v4 = vertex * 4;
    // The preset's card vertices are emitted in order, with coordU restarting at each root ring.
    if (vertex > 0 && !(mesh.uv0[v4 + 1] === 0 && mesh.uv0[v4 - 3] > 0)) continue;
    roots.push({ vertex, identity: [mesh.uv1[v4], mesh.uv1[v4 + 1], mesh.uv1[v4 + 3], mesh.uv3[v4 + 3]] });
  }
  return roots;
}

function rootEdgeLength(mesh: CompiledHairMesh, vertex: number): number {
  const p = mesh.positions;
  const i = vertex * 3;
  return Math.hypot(p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]);
}

function rayCoverage(mesh: CompiledHairMesh) {
  const surface = shipped.useCustomScalpSurface === false
    ? defaultWebBustScalpSurface()
    : shipped.scalpSurface ?? defaultWebBustScalpSurface();
  const grid = new UniformTriangleGrid(mesh.positions, mesh.indices);
  const top = { hits: 0, samples: 0 };
  const fade = { hits: 0, samples: 0 };
  for (let i = 0; i < 128; i++) {
    for (let j = 0; j < 64; j++) {
      const u = (i + 0.5) / 128;
      const v = (j + 0.5) / 64;
      const field = sampleScalpFields(shipped.scalpFields, u, v);
      if (field.follicleMask < 0.5) continue;
      const zone = field.length >= shipped.ribbonStyle.lengthLayerThreshold ? top : fade;
      const { position: p, normal: n } = evalScalpSurface(u, v, surface);
      zone.samples++;
      if (grid.countRayHits(p.x, p.y, p.z, n.x, n.y, n.z, 0.0005, 0.2005, -1) > 0) zone.hits++;
    }
  }
  return { top, fade };
}

for (const [name, preset, baseline] of [
  ["shipped", shipped, "a87d8fb2c428fd23bb923e0624265e1931b458c5ffefe419faf8e79413a3d053"],
  ["fadeLayFlat", { ...shipped, ribbonStyle: { ...shipped.ribbonStyle, fadeLayFlat: true } },
    "f8949903c8b9c9a876673c81103fb804c2b0ff07500413a60e4a77af17b58545"],
] as const) {
  test(`${name} produces deterministic nested meshes and preserves the 49b8a4f LOD0 bytes`, t => {
    const plain = compileHairPresetV2(preset);
    const result = compileHairPresetV2Lods(preset);
    const { lods, ranks } = result;
    const repeated = compileHairPresetV2Lods(preset);
    assert.equal(meshDigest(plain.mesh), baseline);
    assert.equal(meshDigest(lods[0].mesh), baseline);
    assert.strictEqual(result.mesh, lods[0].mesh);
    assert.deepEqual(ranks, repeated.ranks);
    assert.deepEqual(lods.map(({ mesh }) => meshDigest(mesh)),
      repeated.lods.map(({ mesh }) => meshDigest(mesh)));
    assert.deepEqual(lods.map(lod => lod.keepFraction), [1, 0.75, 0.5, 0.25, 0]);

    const fullRoots = cardRoots(lods[0].mesh);
    assert.equal(ranks.length, fullRoots.length);
    assert.equal(new Set(ranks).size, ranks.length);
    let previous = new Set(lods[0].cardIndices);
    let baselineTopCoverage = 0;
    const sector = (index: number) => Math.min(7, Math.floor(fullRoots[index].identity[0] * 8));
    for (const [level, { keepFraction, cardIndices, mesh }] of lods.entries()) {
      assert.equal(cardIndices.length, Math.max(0, Math.ceil(keepFraction * ranks.length - 0.5)));
      assert.ok(cardIndices.every(index => previous.has(index)));
      assert.deepEqual(cardIndices, Array.from(ranks.keys()).filter(index => ranks[index] < keepFraction));
      previous = new Set(cardIndices);
      assert.deepEqual(validateCompiledMesh(mesh).errors, []);
      const roots = cardRoots(mesh);
      assert.deepEqual(roots.map(root => root.identity),
        cardIndices.map(index => fullRoots[index].identity));
      if (level === 4) assert.equal(mesh.indices.length, 0);
      if (level > 0 && level < 4) {
        assert.ok(roots.some(({ vertex }, i) =>
          rootEdgeLength(mesh, vertex) > rootEdgeLength(lods[0].mesh, fullRoots[cardIndices[i]].vertex) + 1e-6));
      }

      if (name === "shipped") {
        const { top, fade } = rayCoverage(mesh);
        const topCoverage = top.hits / top.samples;
        t.diagnostic(`LOD${level}  ${cardIndices.length} cards  ${mesh.indices.length / 3} triangles  ` +
          `top ${top.hits}/${top.samples}  fade ${fade.hits}/${fade.samples}`);
        if (level === 0) baselineTopCoverage = topCoverage;
        if (level > 0 && level < 4) {
          assert.ok(topCoverage >= baselineTopCoverage - 0.03);
          for (let i = 0; i < 8; i++) {
            const full = fullRoots.filter((_, index) => sector(index) === i).length;
            const kept = cardIndices.filter(index => sector(index) === i).length;
            assert.ok(Math.abs(kept / full - keepFraction) < 0.10, `LOD${level} sector ${i}`);
          }
        }
      }
    }
  });
}

test("layer priorities bias selection and survivor width scales stay bounded", () => {
  const layers = [CardLayerId.InnerMass, CardLayerId.MainLocks, CardLayerId.EdgeCards,
    CardLayerId.FadeCaps, CardLayerId.StrandCards];
  // Use identical seeds across layers and include ties within each layer.
  const cards = layers.flatMap(layerId => Array.from({ length: 100 }, (_, i) => ({ layerId, seed: (i % 50) / 50 })));
  const { levels, ranks } = planCardLods(cards);
  assert.deepEqual(ranks, planCardLods(cards).ranks);
  const { cardIndices, widthScales } = levels[2];
  const counts = layers.map(layerId => cardIndices.filter(index => cards[index].layerId === layerId).length);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] < counts[i - 1]);
  for (const [i, layer] of layers.entries()) {
    const limit = [2, 2, 1.5, 1.4, 1.5][i];
    assert.equal(widthScales.get(layer), Math.min(100 / counts[i], limit));
  }
  assert.ok(planCardLods([]).levels.every(level => level.cardIndices.length === 0));
});
