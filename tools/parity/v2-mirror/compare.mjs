import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { applySmoothDomeDualNormals, defaultDomeNormalConfig } from "../../../src/v2/domeNormalTransfer.ts";
import { defaultWebBustHeadSdf, evalHeadSdfDistance, pushSplineOutsideHeadSdf } from "../../../src/v2/headSdf.ts";
import { CardLayerId, CrossSectionType, validateCompiledMesh } from "../../../src/v2/meshSchema.ts";
import { buildRibbonMesh, computeBishopFrames } from "../../../src/v2/ribbonGeometry.ts";
import { clampPointToGuideShell, clampSplineToGuideShell, defaultWebBustScalpSurface, evalScalpSurface, worldToScalpUv } from "../../../src/v2/scalpFields.ts";
import { applyModifierStack, compileHairPresetV2, estimateWeightedScalpArea, generateBaseGuides,
  sampleGuideRootsBridson } from "../../../src/v2/universalCompiler.ts";

const args = process.argv.slice(2);
if (args.length > 1) throw new Error("Usage: compare.mjs [preset.json]");
const defaultPreset = "../../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json";
const shippedPath = fileURLToPath(new URL(defaultPreset, import.meta.url));
const presetPath = args.length ? resolve(args[0]) : shippedPath;
const preset = JSON.parse(readFileSync(presetPath, "utf8"));

const vec = (x, y, z) => ({ x, y, z });
const xyz = ["x", "y", "z"];
const xyzw = [...xyz, "w"];
const fixtureCards = [
  CrossSectionType.Flat2, CrossSectionType.VShape3,
  CrossSectionType.Curved4, CrossSectionType.TaperedPrism3
].map((crossSection, i) => {
  const x = i / 16;
  const atlasU = [0.125, 0.75];
  return {
    points: [vec(x, 0.75, 0), vec(x, 0.8125, 0), vec(x + 0.0625, 0.875, 0.03125),
      vec(x + 0.0625, 0.90625, 0.09375), vec(x + 0.03125, 0.875, 0.125)],
    rootScalpNormal: vec(0, 1, 0), // parallel to the initial tangent, exercises fallback
    pointScalpNormals: [vec(0, 1, 0), vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1), vec(1, 0, 0)],
    width: 0.0625, archRatio: 0.25, scalpAlignBias: i % 2 ? 0.25 : 0,
    bluntTip: i % 2 === 1,
    crossSection, layerId: i % 2 ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
    rootUv: { x: x + 0.125, y: 0.75 }, seed: x + 0.25,
    atlasU, atlasURange: { x: atlasU[0], y: atlasU[1] }
  };
});

async function runCSharp() {
  const dll = fileURLToPath(new URL("./bin/Debug/net10.0/V2Mirror.dll", import.meta.url));
  return new Promise((resolveResult, reject) => {
    const child = spawn("dotnet", [dll, presetPath, shippedPath], { stdio: ["pipe", "pipe", "inherit"] });
    const chunks = [];
    child.stdout.on("data", chunk => chunks.push(chunk));
    child.stdin.on("error", reject);
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (code !== 0) {
        reject(new Error(`C# runner failed (${signal ?? code}). Build V2Mirror.csproj first.`));
        return;
      }
      try {
        resolveResult(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (error) {
        reject(error);
      }
    });
    child.stdin.end(JSON.stringify(fixtureCards));
  });
}

// Eight float32 epsilons at unit scale for values derived by several rounded operations.
// Absolute near zero, relative above one. Topology and enum IDs are exact.
const epsilon = 8 * 2 ** -23;
const failures = [];
const format = n => Number.isFinite(n) ? n.toExponential(6) : String(n);

function compare(field, ts, cs, { exact = false, angle = false } = {}) {
  if (ts.length !== cs.length) {
    console.log(`FAIL ${field.padEnd(34)} length TS=${ts.length} C#=${cs.length}; comparing shared prefix`);
    failures.push(`${field} length`);
  }
  let max = 0;
  let worst = -1;
  let outside = 0;
  for (let i = 0; i < Math.min(ts.length, cs.length); i++) {
    const a = ts[i], b = cs[i];
    const finite = Number.isFinite(a) && Number.isFinite(b);
    const error = finite ? Math.abs(a - b) : Infinity;
    if (error > max) {
      max = error;
      worst = i;
    }
    // acos is ill-conditioned near 0/180 degrees. Apply the float32 budget to its cosine.
    const metric = angle ? Math.abs(Math.cos(a * Math.PI / 180) - Math.cos(b * Math.PI / 180)) : error;
    const tolerance = exact ? 0 : angle ? epsilon : epsilon * Math.max(1, Math.abs(a), Math.abs(b));
    if (!finite || metric > tolerance) outside++;
  }
  if (outside) failures.push(field);
  const detail = worst === -1 ? "" : ` at ${worst} (TS=${format(ts[worst])}, C#=${format(cs[worst])})`;
  console.log(`${outside ? "FAIL" : " OK "} ${field.padEnd(34)} max ${format(max)}${detail}; outside=${outside}`);
}

const components = (vectors, axis) => vectors.map(v => v[axis]);
function compareVectors(field, ts, cs, axes = xyz) {
  for (const axis of axes) compare(`${field}.${axis}`, components(ts, axis), components(cs, axis));
}

function compareFrames(field, ts, cs) {
  compare(`${field}.frames per curve`, ts.map(f => f.length), cs.map(f => f.length), { exact: true });
  for (const key of ["tangent", "normal", "binormal"]) {
    compareVectors(`${field}.${key}`, ts.flatMap(f => f.map(v => v[key])), cs.flatMap(f => f.map(v => v[key])));
  }
}

function maxStep(frames) {
  let maximum = 0;
  for (const curve of frames) {
    for (let i = 1; i < curve.length; i++) {
      const a = curve[i - 1].normal, b = curve[i].normal;
      const cosine = a.x * b.x + a.y * b.y + a.z * b.z;
      maximum = Math.max(maximum, Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI);
    }
  }
  return maximum;
}

// Each emitted ribbon is a disconnected indexed component. Count the mesh cards,
// including CL-1 child cards when emitted, without assuming one card per guide.
function countCards(vertexCount, indices, layerAt) {
  const parent = Array.from({ length: vertexCount }, (_, i) => i);
  const find = i => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const used = new Set();
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i], indices[i + 1], indices[i + 2]];
    if (![a, b, c].every(v => Number.isInteger(v) && v >= 0 && v < vertexCount)) {
      throw new Error(`Invalid triangle at index ${i}`);
    }
    parent[find(b)] = find(a);
    parent[find(c)] = find(a);
    used.add(a).add(b).add(c);
  }
  const cards = new Map();
  for (const vertex of used) {
    const root = find(vertex), layer = layerAt(vertex);
    if (cards.has(root) && cards.get(root) !== layer) throw new Error(`Mixed layers on card at vertex ${root}`);
    cards.set(root, layer);
  }
  return { total: cards.size, layers: [...cards.values()] };
}

function compareMesh(field, ts, cs) {
  const tsCards = countCards(ts.vertexCount, ts.indices, i => ts.uv3[i * 4 + 3]);
  const csCards = countCards(cs.vertexCount, cs.indices, i => cs.uv3[i].w);
  console.log(`  ${field} card counts TS=${tsCards.total} C#=${csCards.total}`);
  compare(`${field}.cards`, [tsCards.total], [csCards.total], { exact: true });
  for (const layer of new Set([...tsCards.layers, ...csCards.layers])) {
    const count = cards => cards.layers.filter(id => id === layer).length;
    console.log(`  ${field} layer ${layer} card counts TS=${count(tsCards)} C#=${count(csCards)}`);
    compare(`${field}.cards layer ${layer}`, [count(tsCards)], [count(csCards)], { exact: true });
  }
  compare(`${field}.vertices`, [ts.vertexCount], [cs.vertexCount], { exact: true });
  compare(`${field}.indices`, ts.indices, cs.indices, { exact: true });
  for (const fieldName of ["positions", "normals", "tangents", "uv0", "uv1", "uv2", "uv3", "colors"]) {
    const axes = fieldName === "colors" ? ["r", "g", "b", "a"] :
      ["positions", "normals"].includes(fieldName) ? xyz : xyzw;
    for (const [index, axis] of axes.entries()) {
      const values = Array.from({ length: Math.ceil((ts[fieldName].length - index) / axes.length) },
        (_, i) => ts[fieldName][i * axes.length + index]);
      compare(`${field}.${fieldName}.${axis}`, values, components(cs[fieldName], axis),
        { exact: (fieldName === "uv3" || fieldName === "tangents") && axis === "w" });
    }
  }
}

function spacing(roots) {
  if (roots.length < 2) return {};
  const gaps = roots.map(({ position: p }, i) => roots.reduce((min, { position: q }, j) =>
    i === j ? min : Math.min(min, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z)), Infinity));
  const mean = gaps.reduce((sum, x) => sum + x, 0) / gaps.length;
  return { min: Math.min(...gaps), mean, max: Math.max(...gaps),
    cv: Math.sqrt(gaps.reduce((sum, x) => sum + (x - mean) ** 2, 0) / gaps.length) / mean };
}

function validate(field, tsErrors, csErrors) {
  for (const [language, errors] of [["TS", tsErrors], ["C#", csErrors]]) {
    if (!errors.length) continue;
    failures.push(`${field} ${language} validation`);
    console.log(`FAIL ${field} ${language} validation: ${errors.join("; ")}`);
  }
}

const cs = await runCSharp();
const surface = (preset.useCustomScalpSurface ?? (preset.scalpSurface != null)) && preset.scalpSurface != null
  ? preset.scalpSurface : defaultWebBustScalpSurface();
const ts = compileHairPresetV2(preset);
const tsRoots = sampleGuideRootsBridson(preset, surface);
console.log(`Preset ${preset.presetId} (seed ${preset.seed})`);
console.log(`Float32 epsilon budget ${epsilon.toExponential(4)}; counts, topology and IDs exact.`);
console.log(`Bridson roots TS=${tsRoots.length} C#=${cs.roots.length} (ordered comparison)`);
compare("roots.count", [tsRoots.length], [cs.roots.length], { exact: true });
compare("roots.weightedArea", [estimateWeightedScalpArea(preset, surface)], [cs.weightedArea]);
for (const key of ["u", "v", "radius"]) compare(`roots.${key}`, components(tsRoots, key), components(cs.roots, key));
compareVectors("roots.position", components(tsRoots, "position"), components(cs.roots, "position"));
console.log("Nearest-neighbor spacing (min/mean/max in preset units, cv = stddev / mean)");
const tsSpacing = spacing(tsRoots), csSpacing = spacing(cs.roots);
console.log("  TS", JSON.stringify(tsSpacing));
console.log("  C#", JSON.stringify(csSpacing));
for (const key of Object.keys(tsSpacing)) {
  compare(`roots.spacing.${key}`, [tsSpacing[key]], key in csSpacing ? [csSpacing[key]] : []);
}

console.log("\nEnd-to-end compiler (by emitted order)");
const stageGuides = generateBaseGuides(preset, surface);
compareVectors("stage.basePoints", stageGuides.flatMap(g => g.points), cs.basePoints);
applyModifierStack(stageGuides, preset.modifiers, preset.seed);
compareVectors("stage.modifiedPoints", stageGuides.flatMap(g => g.points), cs.modifiedPoints);
const shellPoints = stageGuides.flatMap(g => clampSplineToGuideShell(g.points, surface, preset.guideShell, true).points);
compareVectors("stage.shellPoints", shellPoints, cs.shellPoints);
for (const key of ["guideCount", "vertexCount", "triangleCount", "shellClampedPoints", "sdfPushedPoints",
  "minControlPointSdf", "minVertexSdf", "maxBishopNormalStepDeg"]) {
  if (key.startsWith("min") && ts.stats[key] === Infinity && cs.stats[key] === "Infinity") {
    console.log(`     compile.stats.${key} has no samples in either runtime`);
    continue;
  }
  compare(`compile.stats.${key}`, [ts.stats[key]], [cs.stats[key]], {
    exact: key.endsWith("Count") || key.endsWith("Points"), angle: key.endsWith("Deg")
  });
}
console.log(`  Compiler max Bishop normal step (degrees) TS=${ts.stats.maxBishopNormalStepDeg} C#=${cs.stats.maxBishopNormalStepDeg}`);
compareVectors("compile.guide.rootUv", components(ts.guides, "rootUv"), components(cs.guides, "rootUv"), ["x", "y"]);
compareVectors("compile.guide.rootNormal", components(ts.guides, "rootScalpNormal"), components(cs.guides, "rootScalpNormal"));
for (const key of ["seed", "targetLength", "clumpDensity"]) {
  compare(`compile.guide.${key}`, components(ts.guides, key), components(cs.guides, key));
}
compareVectors("compile.guide.points", ts.guides.flatMap(g => g.points), cs.guides.flatMap(g => g.points));

const frames = ts.guides.map(g => {
  const scalpNormals = g.points.map(p => {
    const uv = worldToScalpUv(p, surface);
    return evalScalpSurface(uv.x, uv.y, surface).normal;
  });
  return computeBishopFrames(g.points, g.rootScalpNormal, preset.ribbonStyle.scalpAlignBias, scalpNormals);
});
compareFrames("compile.frames", frames, cs.guideFrames);
compareMesh("compile.mesh", ts.mesh, cs.mesh);
validate("compile", ts.stats.validationErrors, cs.stats.validationErrors);

console.log("\nShared ribbon input (all cross sections, same curves in both runtimes)");
const head = defaultWebBustHeadSdf();
for (const [i, { points, margin }] of [
  { points: [vec(0.29, 0.415, -0.066), vec(0.249, 0.373, -0.021)], margin: 0.008 },
  { points: [vec(0.0485, 0.7257, -0.1268), vec(0.0408, 0.7098, -0.1359)], margin: 0.01 },
].entries()) {
  // Both mirrors start with exactly the same float32 inputs.
  const input = points.map(p => vec(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z)));
  const output = pushSplineOutsideHeadSdf(input, head, Math.fround(margin));
  const field = `fixture.push[${i}]`;
  const length = ([a, b]) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  compareVectors(field, output, cs.fixture.push[i].points);
  compare(`${field}.restLength`, [length(input), length(input)], [length(output), length(cs.fixture.push[i].points)]);
  const distances = [evalHeadSdfDistance(output[1], head), cs.fixture.push[i].distance];
  if (distances.some(d => !Number.isFinite(d) || d < margin - epsilon)) {
    failures.push(`${field}.clearance`);
    console.log(`FAIL ${field}.clearance TS=${distances[0]} C#=${distances[1]}`);
  }
}
const shellTest = JSON.parse(readFileSync(shippedPath, "utf8"));
const shellInput = cs.fixture.shellPush.input.map(p => vec(Math.fround(p.x), Math.fround(p.y), Math.fround(p.z)));
const excess = p => clampPointToGuideShell(p, shellTest.scalpSurface, shellTest.guideShell).excess;
const tips = [0.01, 0.0100001].map(m =>
  pushSplineOutsideHeadSdf(shellInput, shellTest.headSdf, Math.fround(m), 4, true, false, excess).at(-1));
const csTips = cs.fixture.shellPush.tips;
compareVectors("fixture.shellPush.tips", tips, csTips);
const tipShift = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
if (![tips, csTips].every(pair => tipShift(pair) <= epsilon)) {
  failures.push("fixture.shellPush.margin");
  console.log(`FAIL fixture.shellPush.margin TS=${tipShift(tips)} C#=${tipShift(csTips)}`);
}
const fixtureFrames = fixtureCards.map(c =>
  computeBishopFrames(c.points, c.rootScalpNormal, c.scalpAlignBias, c.pointScalpNormals));
const fixtureMesh = buildRibbonMesh(fixtureCards);
applySmoothDomeDualNormals(fixtureMesh, defaultDomeNormalConfig());
compareFrames("fixture.frames", fixtureFrames, cs.fixture.frames);
const tsStep = maxStep(fixtureFrames), csStep = maxStep(cs.fixture.frames);
compare("fixture.maxBishopStepDeg", [tsStep], [csStep], { angle: true });
console.log(`  Fixture max Bishop normal step (degrees) TS=${tsStep} C#=${csStep}`);
compareMesh("fixture.mesh", fixtureMesh, cs.fixture.mesh);
validate("fixture", validateCompiledMesh(fixtureMesh).errors, cs.fixture.validationErrors);

if (failures.length) {
  console.log(`\nFAIL: ${failures.length} checks outside parity: ${failures.join(", ")}`);
  process.exitCode = 1;
} else {
  console.log("\nPASS: all parity checks");
}
