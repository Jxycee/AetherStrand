import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { planCardLods } from "../../../src/v2/cardLod.ts";
import { applySmoothDomeDualNormals, defaultDomeNormalConfig } from "../../../src/v2/domeNormalTransfer.ts";
import { defaultWebBustHeadSdf, evalHeadSdf, evalHeadSdfDistance, projectOutsideRealHead, pushSplineOutsideHeadSdf } from "../../../src/v2/headSdf.ts";
import { CardLayerId, CrossSectionType, validateCompiledMesh } from "../../../src/v2/meshSchema.ts";
import { buildRibbonMesh, computeBishopFrames } from "../../../src/v2/ribbonGeometry.ts";
import { clampPointToGuideShell, clampSplineToGuideShell, defaultWebBustScalpSurface } from "../../../src/v2/scalpFields.ts";
import { applyModifierStack, blendCardBoneWeights, compileHairPresetV2, compileHairPresetV2Lods, estimateWeightedScalpArea, generateBaseGuides,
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
const influence = (boneIndex, weight) => ({ boneIndex, weight });
const headBoneIndex = 2;
const rigid = [influence(headBoneIndex, 1)];
const neckBlend = [0.80, 0.88, 0.92].map(weight => [influence(headBoneIndex, weight), influence(1, 1 - weight)]);
const manyBones = [influence(headBoneIndex, 0.55), influence(1, 0.15), influence(4, 0.10),
  influence(3, 0.10), influence(5, 0.06), influence(6, 0.04)];
const weightFixtures = [
  { id: "nape", triangle: neckBlend, expected: [influence(headBoneIndex, 0.88), influence(1, 0.12)] },
  { id: "headOnly", triangle: [rigid, rigid, rigid], expected: rigid },
  { id: "mainLock", layer: CardLayerId.MainLocks, triangle: neckBlend, expected: rigid },
  { id: "triangleCorner", bary: vec(0, 0, 1), triangle: [neckBlend[0], neckBlend[1], rigid], expected: rigid },
  { id: "topFour", triangle: [manyBones, manyBones, manyBones],
    expected: [influence(headBoneIndex, 0.55 / 0.9), influence(1, 0.15 / 0.9),
      influence(3, 0.10 / 0.9), influence(4, 0.10 / 0.9)] }
].map(fixture => ({ layer: CardLayerId.FadeCaps, headBoneIndex, bary: vec(0.25, 0.25, 0.5), ...fixture }));
const fixtureCards = [
  CrossSectionType.Flat2, CrossSectionType.VShape3,
  CrossSectionType.Curved4, CrossSectionType.TaperedPrism3, CrossSectionType.Flat2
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
    crossSection, layerId: [
      CardLayerId.InnerMass, CardLayerId.FadeCaps, CardLayerId.MainLocks,
      CardLayerId.EdgeCards, CardLayerId.StrandCards
    ][i],
    tipTaper: i === 4 ? 0 : undefined, // collapsed final row: retain and count the zero-area triangles
    rootUv: { x: x + 0.125, y: 0.75 }, seed: x + 0.25,
    atlasU, atlasURange: { x: atlasU[0], y: atlasU[1] }
  };
});

// Frozen pre-push data from the CL-1 reviews. The shipped preset can change independently.
const shellHead = {
  cranium: { center: vec(0, 0.445, -0.015), radii: vec(0.265, 0.295, 0.3) },
  jaw: { center: vec(0, 0.205, 0.055), radii: vec(0.175, 0.205, 0.2) },
  neck: { a: vec(0, 0.24, -0.045), b: vec(0, -0.08, -0.065), radius: 0.135 },
  earLeft: { a: vec(-0.265, 0.395, -0.025), b: vec(-0.26, 0.305, -0.035), radius: 0.042 },
  earRight: { a: vec(0.265, 0.395, -0.025), b: vec(0.26, 0.305, -0.035), radius: 0.042 },
  smoothK: 0.045
};
const shellSurface = {
  center: vec(0, 0.445, -0.015), radii: vec(0.265, 0.295, 0.3),
  phiMin: -0.565487, phiMax: 1.523672
};
const smallerShellSurface = {
  center: vec(0, 0.445, -0.015), radii: vec(0.23850000000000002, 0.2655, 0.27),
  phiMin: -0.565487, phiMax: 1.523672
};
const guideShell = {
  width: 16, height: 12, clampStrength: 1,
  maxOffset: [
    0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015, 0.015,
    0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153, 0.0153,
    0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162, 0.0162,
    0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184, 0.0184,
    0.022, 0.022, 0.022, 0.022, 0.022, 0.022, 0.0221, 0.0221, 0.0221, 0.0221, 0.0221, 0.022, 0.022, 0.022, 0.022, 0.022,
    0.028, 0.028, 0.028, 0.028, 0.0282, 0.0285, 0.0288, 0.029, 0.0291, 0.029, 0.0288, 0.0285, 0.0282, 0.028, 0.028, 0.028,
    0.0377, 0.0377, 0.0377, 0.0379, 0.0386, 0.0399, 0.0414, 0.0422, 0.0425, 0.0422, 0.0414, 0.0399, 0.0386, 0.0379, 0.0377, 0.0377,
    0.0494, 0.0494, 0.0494, 0.0498, 0.0514, 0.0547, 0.0582, 0.0603, 0.0609, 0.0603, 0.0582, 0.0547, 0.0514, 0.0498, 0.0494, 0.0494,
    0.0584, 0.0584, 0.0584, 0.059, 0.0616, 0.0668, 0.0723, 0.0758, 0.0767, 0.0758, 0.0723, 0.0668, 0.0616, 0.059, 0.0584, 0.0584,
    0.0622, 0.0622, 0.0623, 0.063, 0.0662, 0.0724, 0.0792, 0.0834, 0.0845, 0.0834, 0.0792, 0.0724, 0.0662, 0.063, 0.0623, 0.0622,
    0.063, 0.063, 0.063, 0.0638, 0.0672, 0.0737, 0.0808, 0.0852, 0.0864, 0.0852, 0.0808, 0.0737, 0.0671, 0.0638, 0.063, 0.063,
    0.063, 0.063, 0.063, 0.0639, 0.0672, 0.0738, 0.081, 0.0854, 0.0866, 0.0854, 0.081, 0.0738, 0.0672, 0.0638, 0.063, 0.063
  ]
};
const shellPushFixtures = [
  {
    id: "seed99", surface: shellSurface, margins: [0.01, 0.0100001],
    points: [
      vec(0.2696048924852395, 0.41847485975251086, -0.05523273293542919),
      vec(0.26949635405951416, 0.4155322550001231, -0.05615967403285524),
      vec(0.2691817294925683, 0.41251430337841694, -0.056663443186828456),
      vec(0.2686770928685148, 0.40958092944605484, -0.0573657999596862),
      vec(0.26782747407114965, 0.4068437042035076, -0.058477877003166145),
      vec(0.26684687594243794, 0.4042218161275092, -0.05965482944579626),
      vec(0.2668525880364947, 0.4016142957783171, -0.06129262260533195),
      vec(0.2669300895960649, 0.3993986302818298, -0.06344016916091032),
      vec(0.26753245824477456, 0.39648978592265177, -0.0642802284575443),
      vec(0.26742937352903695, 0.39349405692101475, -0.06497530929203707),
      vec(0.2670441937615724, 0.39047425716102596, -0.0654677469194483)
    ]
  },
  {
    id: "adjacentMargin", surface: shellSurface, margins: [0.019999902695417404, 0.019999904558062553],
    points: [
      vec(0.10010693670394326, 0.49148735434370083, -0.29763058202669224),
      vec(0.09964207648764527, 0.487970193051939, -0.2992404146765779),
      vec(0.09831676212059076, 0.48497732505244906, -0.3013008853564962),
      vec(0.09806235022502803, 0.4818705135610154, -0.303567498193011),
      vec(0.09841026910630646, 0.47817742893058546, -0.30473678964269263),
      vec(0.09870060141994055, 0.4742624267271014, -0.3048891976956994),
      vec(0.09849919362630219, 0.47037285430721826, -0.30479493473380453),
      vec(0.09716348165975391, 0.46669286502721247, -0.3051839586565799),
      vec(0.09551685305150587, 0.46313287296116973, -0.3053921829037005),
      vec(0.09382630711713194, 0.4598647380689687, -0.30679072300119886),
      vec(0.09286793756488361, 0.4563046896714696, -0.3081690873513916)
    ]
  },
  {
    id: "feasibleShell", surface: smallerShellSurface, margins: [0.01], maxTipExcess: 1e-7,
    points: [
      vec(-0.050483962973167915, 0.6398927500753796, -0.20154875670624278),
      vec(-0.050259420118580846, 0.6396816296745831, -0.21366377153569457),
      vec(-0.04751676013119026, 0.6392028101005809, -0.2254114050914635),
      vec(-0.04436084692190852, 0.6345735931423753, -0.23543553632734426),
      vec(-0.04336341949983157, 0.6262992837011795, -0.2438100861810896),
      vec(-0.04632180818114986, 0.6174222539470241, -0.25140016205237886),
      vec(-0.04977798119720249, 0.6092916887281214, -0.2591767546214535)
    ]
  },
  {
    id: "fallbackAcrossTolerance", surface: shellSurface, margins: [0.03488081321120262, 0.03488081693649292],
    points: [
      vec(0.04817808675895089, 0.5966292998041534, -0.2760638819511885),
      vec(0.04875993566988111, 0.5924327584260598, -0.28109294221067627),
      vec(0.04831545189194702, 0.5895420270055196, -0.2869526082170165),
      vec(0.049047655824676586, 0.585101565567586, -0.29176640176325835),
      vec(0.0502166809289109, 0.5801993400008623, -0.29601635534585785),
      vec(0.05235977251406733, 0.5742866102112644, -0.297717641692596),
      vec(0.05223701458012143, 0.5680682441717009, -0.2993885134554039),
      vec(0.05115143271346136, 0.5618107882435199, -0.301152993211843),
      vec(0.05001958256346394, 0.5556944501658576, -0.3033038901267953),
      vec(0.049144941632794335, 0.5501138970171616, -0.30653718441694094),
      vec(0.049244543769572206, 0.5450156470511414, -0.3105529980620558)
    ]
  },
  {
    // Only the first segment is needed for the improving-sample regression.
    id: "improvingSample", surface: shellSurface, margins: [0.03], maxTipExcess: 0.0004,
    points: [
      vec(0.12864393524516976, 0.5658828141893987, -0.2572955093882064),
      vec(0.12985240848799895, 0.5623830088138843, -0.2598925645535258)
    ]
  }
].map(fixture => ({ ...fixture, head: shellHead, shell: guideShell, iterations: 4 }));

// The locked root leaves a feasible cap narrower than the spacing of the sphere samples.
const far = vec(10, 0, 0);
const narrowCapFixture = {
  points: [vec(0, 0, 0.2), vec(0.11001, 0, 0.2)],
  margin: 0.01,
  head: {
    cranium: { center: vec(0, 0, 0), radii: vec(0.3, 0.3, 0.3) },
    jaw: { center: far, radii: vec(0.1, 0.1, 0.1) },
    neck: { a: far, b: far, radius: 0.01 },
    earLeft: { a: far, b: far, radius: 0.01 },
    earRight: { a: far, b: far, radius: 0.01 },
    smoothK: 0
  }
};

const planeGrid = {
  version: 1, origin: vec(-2,-2,-2), width: 9, height: 9, depth: 9,
  cell: .5, quantum: .00001, band: 3, inside: [],
  runs: [{ start:0, values:Array.from({length:729},(_,i)=>Math.round((-2+(Math.floor(i/9)%9)*.5)/.00001)) }]
};
const openPlane = { ...planeGrid, source: {vertices:[-2,0,-2,-2,0,2,2,0,-2],indices:[0,1,2],scale:vec(1,1,1),offset:vec(0,0,0),winding:1} };
const fixtureHead = {cranium:{center:far,radii:vec(.1,.1,.1)},jaw:{center:far,radii:vec(.1,.1,.1)},neck:{a:far,b:far,radius:.01},earLeft:{a:far,b:far,radius:.01},earRight:{a:far,b:far,radius:.01},smoothK:0};
const realHeadFixtures = [planeGrid,openPlane].map(realHead=>({head:{...fixtureHead,realHead},margin:.01,
  queries:[vec(.13,-1.8,.17),vec(.12,-.1,-.2),vec(.25,.2,.1),vec(.1,1.8,.2),vec(3,2,1)]}));
realHeadFixtures.push({head:{...fixtureHead,
  realHead:{...planeGrid,origin:vec(10,10,10),runs:[{start:0,values:Array(729).fill(300000)}]},
  body:[{a:vec(-.22,-.44,-.17),b:vec(-.22,-1.4,-.17),radius:.32}]},margin:.01,maxMove:.00001,
  queries:Array.from({length:64},(_,i)=>vec(-.22+(.33-3e-7)*Math.cos(i*.123),-.6,-.17+(.33-3e-7)*Math.sin(i*.123)))});
if(preset.realHead)realHeadFixtures.push({head:{...(preset.headSdf??defaultWebBustHeadSdf()),realHead:preset.realHead},margin:preset.guideGeneration.sdfMargin,
  queries:Array.from({length:125},(_,i)=>vec(-.25+(i%5)*.125,-.04+(Math.floor(i/5)%5)*.08,-.3+Math.floor(i/25)*.1))});

async function runCSharp() {
  const dll = fileURLToPath(new URL("./bin/Debug/net10.0/V2Mirror.dll", import.meta.url));
  return new Promise((resolveResult, reject) => {
    const child = spawn("dotnet", [dll, presetPath], { stdio: ["pipe", "pipe", "inherit"] });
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
    child.stdin.end(JSON.stringify({ cards: fixtureCards, shellPush: shellPushFixtures, narrowCap: narrowCapFixture,
      cardWeights: weightFixtures, realHeads: realHeadFixtures }));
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
    const card = cards.get(root);
    if (card && card.layerId !== layer) throw new Error(`Mixed layers on card at vertex ${root}`);
    if (card) card.firstVertex = Math.min(card.firstVertex, vertex);
    else cards.set(root, { firstVertex: vertex, layerId: layer });
  }
  const ordered = [...cards.values()].sort((a, b) => a.firstVertex - b.firstVertex);
  return { total: cards.size, layers: components(ordered, "layerId"), starts: components(ordered, "firstVertex") };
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

function compareLods(field, ts, cs) {
  const exact = { exact: true };
  compare(`${field}.ranks`, ts.ranks, cs.ranks, exact);
  compare(`${field}.keepFractions`, components(ts.lods, "keepFraction"), components(cs.levels, "keepFraction"), exact);
  const mesh = ts.mesh;
  const { starts } = countCards(mesh.vertexCount, mesh.indices, i => mesh.uv3[i * 4 + 3]);
  const plan = planCardLods(starts.map(i => ({ seed: mesh.uv1[i * 4 + 3], layerId: mesh.uv3[i * 4 + 3] })));
  for (let i = 0; i < Math.min(ts.lods.length, cs.levels.length); i++) {
    const name = `${field}.lod${i}`;
    const a = ts.lods[i], b = cs.levels[i];
    compare(`${name}.cardIndices`, a.cardIndices, b.cardIndices, exact);
    const widths = plan.levels[i].widthScales;
    const layers = [...widths.keys()].sort((x, y) => x - y);
    const csLayers = Object.keys(b.widthScales).map(key => CardLayerId[key]).sort((x, y) => x - y);
    compare(`${name}.widthLayers`, layers, csLayers, exact);
    compare(`${name}.widthScales`, layers.map(layer => widths.get(layer)),
      csLayers.map(layer => b.widthScales[CardLayerId[layer]]), exact);
    compareMesh(`${name}.mesh`, a.mesh, b.mesh);
    validate(name, validateCompiledMesh(a.mesh).errors, b.validationErrors);
  }
}

function checkWinding(field, mesh, position, normal, layerAt, requireAllLayers = false) {
  const byLayer = new Map();
  const { indices } = mesh;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const layer = layerAt(a);
    if (!byLayer.has(layer)) byLayer.set(layer, { facing: 0, degenerate: 0, against: 0 });
    const count = byLayer.get(layer);
    const p = position(a), q = position(b), r = position(c);
    const ux = q.x - p.x, uy = q.y - p.y, uz = q.z - p.z;
    const vx = r.x - p.x, vy = r.y - p.y, vz = r.z - p.z;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x === 0 && y === 0 && z === 0) {
      count.degenerate++;
      continue;
    }
    const n = normal(a), m = normal(b), k = normal(c);
    const dot = x * (n.x + m.x + k.x) + y * (n.y + m.y + k.y) + z * (n.z + m.z + k.z);
    if (Number.isFinite(dot) && dot > 0) count.facing++;
    else count.against++;
  }
  if (requireAllLayers) {
    for (const layer of Object.values(CardLayerId).filter(value => typeof value === "number")) {
      if (!byLayer.get(layer)?.facing) {
        failures.push(`${field} ${CardLayerId[layer]} missing non-degenerate triangles`);
        console.log(`FAIL ${failures.at(-1)}`);
      }
    }
  }
  for (const [layer, { facing, degenerate, against }] of byLayer) {
    const name = `${field} ${CardLayerId[layer]}`;
    if (against) failures.push(name);
    console.log(`${against ? "FAIL" : " OK "} ${name}: ${facing} facing, ${degenerate} degenerate, ${against} against or orthogonal`);
  }
}

function checkMirrorWinding(field, ts, cs, requireAllLayers = false) {
  const unpack = (channel, i) => vec(channel[i * 3], channel[i * 3 + 1], channel[i * 3 + 2]);
  // C# serializes float32 components as round-trip decimals. Restore the original float32 values.
  const restore = ({ x, y, z }) => vec(Math.fround(x), Math.fround(y), Math.fround(z));
  checkWinding(`${field} TS`, ts, i => unpack(ts.positions, i), i => unpack(ts.normals, i),
    i => ts.uv3[i * 4 + 3], requireAllLayers);
  checkWinding(`${field} C#`, cs, i => restore(cs.positions[i]), i => restore(cs.normals[i]),
    i => cs.uv3[i].w, requireAllLayers);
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
for (const [index, { id, layer, headBoneIndex, bary, triangle, expected }] of weightFixtures.entries()) {
  const tsWeights = blendCardBoneWeights(layer, headBoneIndex, bary, triangle);
  const csWeights = cs.fixture.cardWeights[index];
  compare(`cardWeights.${id}.bones`, components(tsWeights, "boneIndex"), components(csWeights, "boneIndex"), { exact: true });
  compare(`cardWeights.${id}.weights`, components(tsWeights, "weight"), components(csWeights, "weight"));
  compare(`cardWeights.${id}.expectedBones`, components(tsWeights, "boneIndex"), components(expected, "boneIndex"), { exact: true });
  compare(`cardWeights.${id}.expectedWeights`, components(tsWeights, "weight"), components(expected, "weight"));
}
const surface = (preset.useCustomScalpSurface ?? (preset.scalpSurface != null)) && preset.scalpSurface != null
  ? preset.scalpSurface : defaultWebBustScalpSurface();
const cardFrames = [];
const ts = compileHairPresetV2(preset, (_, frames) => cardFrames.push(frames));
const tsRoots = sampleGuideRootsBridson(preset, surface);
console.log(`Preset ${preset.presetId} (seed ${preset.seed})`);
console.log(`Float32 epsilon budget ${epsilon.toExponential(4)}; counts, topology and IDs exact.`);
console.log(`Bridson roots TS=${tsRoots.length} C#=${cs.roots.length} (ordered comparison)`);
compare("roots.count", [tsRoots.length], [cs.roots.length], { exact: true });
compare("roots.hairlineRow", tsRoots.map(root => Number(root.isHairlineRow === true)),
  cs.roots.map(root => Number(root.isHairlineRow === true)), { exact: true });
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
compare("compile.guide.hairlineRow", ts.guides.map(guide => Number(guide.isHairlineRow === true)),
  cs.guides.map(guide => Number(guide.isHairlineRow === true)), { exact: true });
compareVectors("compile.guide.rootNormal", components(ts.guides, "rootScalpNormal"), components(cs.guides, "rootScalpNormal"));
for (const key of ["seed", "targetLength", "clumpDensity"]) {
  compare(`compile.guide.${key}`, components(ts.guides, key), components(cs.guides, key));
}
compareVectors("compile.guide.points", ts.guides.flatMap(g => g.points), cs.guides.flatMap(g => g.points));

compareFrames("compile.frames", cardFrames, cs.cardFrames);
compare("compile.frames.maxStep TS", [maxStep(cardFrames)], [ts.stats.maxBishopNormalStepDeg], { angle: true });
compare("compile.frames.maxStep C#", [maxStep(cs.cardFrames)], [cs.stats.maxBishopNormalStepDeg], { angle: true });
compareMesh("compile.mesh", ts.mesh, cs.lods.levels[0].mesh);
checkMirrorWinding("compile.winding", ts.mesh, cs.lods.levels[0].mesh);
validate("compile", ts.stats.validationErrors, cs.stats.validationErrors);

console.log("\nCard LODs (preset and fadeLayFlat)");
compareLods("compile", compileHairPresetV2Lods(preset), cs.lods);
const flatPreset = { ...preset, ribbonStyle: { ...preset.ribbonStyle, fadeLayFlat: true } };
compareLods("fadeLayFlat", compileHairPresetV2Lods(flatPreset), cs.fadeLayFlatLods);

console.log("\nShared ribbon input (all cross sections, same curves in both runtimes)");
for(const [i,f] of realHeadFixtures.entries()){
  const ts=f.queries.map(p=>evalHeadSdf(p,f.head)),csRun=cs.fixture.realHeads[i];
  compare(`fixture.realHead.${i}.distance`,ts.map(s=>s.distance),csRun.samples.map(s=>s.distance));
  compareVectors(`fixture.realHead.${i}.gradient`,ts.map(s=>s.gradient),csRun.samples.map(s=>s.gradient));
  compareVectors(`fixture.realHead.${i}.projection`,f.queries.map(p=>projectOutsideRealHead(p,f.head,f.margin)),csRun.projected);
  if(f.maxMove)for(const [j,p] of f.queries.entries()){
    for(const [runtime,q] of [['TS',projectOutsideRealHead(p,f.head,f.margin)],['C#',csRun.projected[j]]]){
      if(Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)>f.maxMove||evalHeadSdfDistance(q,f.head)<f.margin)
        failures.push(`fixture.realHead.${i}.${runtime}.localClearance.${j}`);
    }
  }
}
const head = defaultWebBustHeadSdf();
for (const [i, { points, margin, head: fixtureHead }] of [
  { points: [vec(0.29, 0.415, -0.066), vec(0.249, 0.373, -0.021)], margin: 0.008, head },
  { points: [vec(0.0485, 0.7257, -0.1268), vec(0.0408, 0.7098, -0.1359)], margin: 0.01, head },
  narrowCapFixture
].entries()) {
  const output = pushSplineOutsideHeadSdf(points, fixtureHead, margin);
  const field = `fixture.push[${i}]`;
  const length = ([a, b]) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  compareVectors(field, output, cs.fixture.push[i].points);
  compare(`${field}.restLength`, [length(points), length(points)], [length(output), length(cs.fixture.push[i].points)]);
  const distances = [evalHeadSdfDistance(output[1], fixtureHead), cs.fixture.push[i].distance];
  if (distances.some(d => !Number.isFinite(d) || d < margin - epsilon)) {
    failures.push(`${field}.clearance`);
    console.log(`FAIL ${field}.clearance TS=${distances[0]} C#=${distances[1]}`);
  }
}
const tipShift = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
for (const [i, fixture] of shellPushFixtures.entries()) {
  const { id, points, head, surface, shell, iterations, margins, maxTipExcess } = fixture;
  const field = `fixture.shellPush.${id}`;
  const excess = p => clampPointToGuideShell(p, surface, shell).excess;
  const tsCurves = margins.map(m =>
    pushSplineOutsideHeadSdf(points, head, m, iterations, true, false, excess, shell.clampStrength));
  const csRuns = cs.fixture.shellPush[i];
  compareVectors(`${field}.points`, tsCurves.flat(), csRuns.flatMap(run => run.points));
  const tsTips = tsCurves.map(p => p.at(-1));
  const csTips = csRuns.map(run => run.points.at(-1));
  if (margins.length === 2) {
    const shifts = [tipShift(tsTips), tipShift(csTips)];
    if (!shifts.every(shift => shift <= epsilon)) {
      failures.push(`${field}.margin`);
      console.log(`FAIL ${field}.margin TS=${shifts[0]} C#=${shifts[1]}`);
    }
  }
  if (maxTipExcess !== undefined) {
    const excesses = [excess(tsTips[0]), csRuns[0].excess];
    const distances = [evalHeadSdfDistance(tsTips[0], head), csRuns[0].distance];
    if (!excesses.every(value => value <= maxTipExcess) || !distances.every(value => value >= margins[0])) {
      failures.push(`${field}.feasible`);
      console.log(`FAIL ${field}.feasible shell excess TS=${excesses[0]} C#=${excesses[1]}, head distance TS=${distances[0]} C#=${distances[1]}`);
    }
  }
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
checkMirrorWinding("fixture.winding", fixtureMesh, cs.fixture.mesh, true);
validate("fixture", validateCompiledMesh(fixtureMesh).errors, cs.fixture.validationErrors);

if (failures.length) {
  console.log(`\nFAIL: ${failures.length} checks outside parity: ${failures.join(", ")}`);
  process.exitCode = 1;
} else {
  console.log("\nPASS: all parity checks");
}
