/**
 * AetherStrand 2.0 — Universal Hair Mesh Compiler & Modifier Stack (AET-27 + AET-18)
 *
 * Compiles a portable, data-driven `HairPresetV2` JSON into a canonical AET-24 `CompiledHairMesh`:
 *   1. Deterministic Scalp-UV root spawn (seeded Mulberry32 PRNG)
 *   2. Continuous Flow / Length / Lift spline synthesis
 *   3. Composable Modifier Stack (`clump`, `cut`, `coil`, `frizz`, `noise`)
 *   4. Smooth Guide-Shell silhouette clamp (prevents back ledges & zone shelves)
 *   5. Analytical Head SDF push-out (AET-23, zero skull/forehead/ear/jaw penetrations)
 *   6. Flip-free Parallel Transport (Bishop) ribbon meshing (AET-25)
 *   7. Smooth-Dome Dual Normal Transfer into UV2 (AET-26)
 *
 * Clean-room, IP-free, deterministic, bit-matched with AetherStrandUniversalCompiler.cs.
 */

import {
  CardLayerId,
  CompiledHairMesh,
  CrossSectionType,
  validateCompiledMesh,
  Vec2,
  Vec3,
} from "./meshSchema";
import {
  defaultWebBustHeadSdf,
  evalHeadSdfDistance,
  HeadSdfConfig,
  pushSplineOutsideHeadSdf,
} from "./headSdf";
import {
  buildRibbonMesh,
  computeBishopFrames,
  RibbonCardInput,
} from "./ribbonGeometry";
import {
  applySmoothDomeDualNormals,
  defaultDomeNormalConfig,
  DomeNormalConfig,
} from "./domeNormalTransfer";
import {
  clampSplineToGuideShell,
  defaultWebBustScalpSurface,
  evalScalpSurface,
  GuideShellGrid,
  sampleScalpFields,
  ScalpFieldGrid2D,
  ScalpSurfaceConfig,
  worldToScalpUv,
} from "./scalpFields";

/**
 * Deterministic 32-bit Mulberry32 PRNG (bit-matched across TypeScript, C#, and Python).
 */
export class DeterministicRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  nextU32(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextFloat(): number {
    return this.nextU32() / 4294967296.0;
  }

  nextRange(min: number, max: number): number {
    return min + (max - min) * this.nextFloat();
  }
}

export interface ClumpModifierConfig {
  type: "clump";
  enabled: boolean;
  clumpCount: number;
  strength: number;
  tipTightness: number;
  radius: number;
  seedOffset?: number;
}

export interface CutModifierConfig {
  type: "cut";
  enabled: boolean;
  minLengthScale: number;
  maxLengthScale: number;
  tipTrimPlaneY?: number | null;
  seedOffset?: number;
}

export interface CoilModifierConfig {
  type: "coil";
  enabled: boolean;
  amplitude: number;
  frequency: number;
  rootFade: number;
  tipFade: number;
  seedOffset?: number;
}

export interface FrizzModifierConfig {
  type: "frizz";
  enabled: boolean;
  amplitude: number;
  frequency: number;
  rootFade: number;
  seedOffset?: number;
}

export interface NoiseModifierConfig {
  type: "noise";
  enabled: boolean;
  amplitude: number;
  spatialFrequency: number;
  rootFade: number;
  seedOffset?: number;
}

export type HairModifierConfig =
  | ClumpModifierConfig
  | CutModifierConfig
  | CoilModifierConfig
  | FrizzModifierConfig
  | NoiseModifierConfig;

export interface GuideGenerationConfig {
  /** Target guide curve count (recommended 128–256) */
  guideCount: number;
  /** Segments per guide spline (control points = segmentsPerGuide + 1) */
  segmentsPerGuide: number;
  /** Initial root clearance outside cranium surface */
  rootOffset: number;
  /** Downward gravity pull per unit arc length */
  gravity: number;
  /** 0..1 stiffness resisting gravity */
  stiffness: number;
  /** Minimum follicleMask value required to spawn a root */
  minFollicleMask: number;
  /** Head SDF push-out clearance margin */
  sdfMargin: number;
  /** Head SDF push-out solver iterations */
  sdfIterations: number;
}

export interface RibbonStyleConfig {
  baseWidth: number;
  shortWidthScale: number;
  archRatio: number;
  rootTaper: number;
  tipTaper: number;
  bluntTip: boolean;
  scalpAlignBias: number;
  crossSection: CrossSectionType;
  /** Strands shorter than this threshold are tagged CardLayerId.FadeCaps (4) */
  lengthLayerThreshold: number;
}

export interface HairPresetV2 {
  schemaVersion: number;
  presetId: string;
  displayName: string;
  description: string;
  seed: number;
  scalpSurface?: ScalpSurfaceConfig;
  headSdf?: HeadSdfConfig;
  domeNormals?: DomeNormalConfig;
  scalpFields: ScalpFieldGrid2D;
  guideShell: GuideShellGrid;
  guideGeneration: GuideGenerationConfig;
  modifiers: HairModifierConfig[];
  ribbonStyle: RibbonStyleConfig;
}

export interface CompiledGuideCurve {
  rootUv: Vec2;
  rootScalpNormal: Vec3;
  seed: number;
  targetLength: number;
  clumpDensity: number;
  points: Vec3[];
}

export interface CompilerStats {
  guideCount: number;
  vertexCount: number;
  triangleCount: number;
  shellClampedPoints: number;
  sdfPushedPoints: number;
  minControlPointSdf: number;
  minVertexSdf: number;
  maxBishopNormalStepDeg: number;
  validationErrors: string[];
}

export interface HairCompileResult {
  mesh: CompiledHairMesh;
  guides: CompiledGuideCurve[];
  stats: CompilerStats;
}

function clamp01(v: number): number {
  return v < 0.0 ? 0.0 : v > 1.0 ? 1.0 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const span = Math.max(edge1 - edge0, 1e-6);
  const t = clamp01((x - edge0) / span);
  return t * t * (3.0 - 2.0 * t);
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return { x: 0.0, y: 1.0, z: 0.0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function resamplePolyline(points: readonly Vec3[], targetCount: number): Vec3[] {
  const n = points.length;
  if (n === 0 || targetCount <= 0) return [];
  if (n === 1 || targetCount === 1) return [{ ...points[0] }];

  const cum = new Float64Array(n);
  let total = 0.0;
  for (let i = 1; i < n; i++) {
    total += dist3(points[i - 1], points[i]);
    cum[i] = total;
  }

  if (total < 1e-8) {
    const out: Vec3[] = [];
    for (let k = 0; k < targetCount; k++) out.push({ ...points[0] });
    return out;
  }

  const out: Vec3[] = new Array(targetCount);
  let seg = 0;
  for (let k = 0; k < targetCount; k++) {
    const targetDist = (k / (targetCount - 1)) * total;
    while (seg < n - 2 && cum[seg + 1] < targetDist) {
      seg++;
    }
    const segLen = Math.max(cum[seg + 1] - cum[seg], 1e-8);
    const alpha = clamp01((targetDist - cum[seg]) / segLen);
    out[k] = {
      x: points[seg].x + (points[seg + 1].x - points[seg].x) * alpha,
      y: points[seg].y + (points[seg + 1].y - points[seg].y) * alpha,
      z: points[seg].z + (points[seg + 1].z - points[seg].z) * alpha,
    };
  }
  return out;
}

/**
 * Step 1 + 2: Spawns deterministic Scalp-UV roots and synthesizes guide splines
 * by continuously marching through the 2D Flow, Length, and Lift fields.
 */
export function generateBaseGuides(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig
): CompiledGuideCurve[] {
  const gen = preset.guideGeneration;
  const targetCount = Math.max(1, Math.floor(gen.guideCount));
  const segs = Math.max(2, Math.floor(gen.segmentsPerGuide));
  const rng = new DeterministicRng(preset.seed);

  const guides: CompiledGuideCurve[] = [];
  const maxAttempts = targetCount * 64;
  let attempts = 0;

  while (guides.length < targetCount && attempts < maxAttempts) {
    attempts++;
    const u = rng.nextFloat();
    const v = rng.nextFloat();

    const field = sampleScalpFields(preset.scalpFields, u, v);
    if (field.follicleMask < gen.minFollicleMask || field.length < 0.008) {
      continue;
    }

    const sp = evalScalpSurface(u, v, surface);
    // Area-corrected acceptance (cosElevation prevents crown-apex over-clustering)
    const acceptProb = clamp01(field.follicleMask * (0.25 + 0.75 * sp.cosElevation));
    if (rng.nextFloat() > acceptProb) {
      continue;
    }

    const strandSeed = rng.nextFloat();
    const points: Vec3[] = new Array(segs + 1);

    // Root position just outside scalp surface
    let curr: Vec3 = {
      x: sp.position.x + sp.normal.x * gen.rootOffset,
      y: sp.position.y + sp.normal.y * gen.rootOffset,
      z: sp.position.z + sp.normal.z * gen.rootOffset,
    };
    points[0] = curr;

    const ds = field.length / segs;
    const gravityFactor = gen.gravity * (1.0 - clamp01(gen.stiffness));

    for (let s = 1; s <= segs; s++) {
      const t = (s - 1) / segs;
      const curUv = worldToScalpUv(curr, surface);
      const curSp = evalScalpSurface(curUv.x, curUv.y, surface);
      const curField = sampleScalpFields(preset.scalpFields, curUv.x, curUv.y);

      // Tangential comb direction on local scalp frame
      let flowX = curField.flowX;
      let flowY = curField.flowY;
      const flowLen = Math.hypot(flowX, flowY);
      if (flowLen > 1e-6) {
        flowX /= flowLen;
        flowY /= flowLen;
      } else {
        flowX = 0.0;
        flowY = -1.0;
      }

      const tanDir: Vec3 = {
        x: curSp.tangentU.x * flowX + curSp.tangentV.x * flowY,
        y: curSp.tangentU.y * flowX + curSp.tangentV.y * flowY,
        z: curSp.tangentU.z * flowX + curSp.tangentV.z * flowY,
      };

      // Smoothly decaying root lift (strong near root, relaxes along strand)
      const liftWeight = field.lift * (1.0 - t) * (1.0 - t);
      const gravPull = gravityFactor * t;

      const stepDir = normalize3({
        x: tanDir.x * (1.0 - liftWeight * 0.5) + curSp.normal.x * liftWeight,
        y: tanDir.y * (1.0 - liftWeight * 0.5) + curSp.normal.y * liftWeight - gravPull,
        z: tanDir.z * (1.0 - liftWeight * 0.5) + curSp.normal.z * liftWeight,
      });

      curr = {
        x: curr.x + stepDir.x * ds,
        y: curr.y + stepDir.y * ds,
        z: curr.z + stepDir.z * ds,
      };
      points[s] = curr;
    }

    guides.push({
      rootUv: { x: u, y: v },
      rootScalpNormal: sp.normal,
      seed: strandSeed,
      targetLength: field.length,
      clumpDensity: field.clumpDensity,
      points,
    });
  }

  return guides;
}

function applyClumpModifier(
  guides: CompiledGuideCurve[],
  mod: ClumpModifierConfig,
  rng: DeterministicRng
): void {
  const nGuides = guides.length;
  if (nGuides < 2 || mod.clumpCount <= 0 || mod.strength <= 0.0) return;

  const k = Math.min(nGuides, Math.max(1, Math.floor(mod.clumpCount)));
  // Deterministic farthest-point sampling in 3D root space for uniform clump coverage
  const leaders: number[] = [];
  const firstIdx = rng.nextU32() % nGuides;
  leaders.push(firstIdx);

  const minDistSq = new Float64Array(nGuides).fill(Infinity);
  for (let c = 1; c < k; c++) {
    const lastRoot = guides[leaders[leaders.length - 1]].points[0];
    let bestIdx = 0;
    let bestD = -1.0;
    for (let i = 0; i < nGuides; i++) {
      const r = guides[i].points[0];
      const dx = r.x - lastRoot.x;
      const dy = r.y - lastRoot.y;
      const dz = r.z - lastRoot.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < minDistSq[i]) minDistSq[i] = dSq;
      if (minDistSq[i] > bestD) {
        bestD = minDistSq[i];
        bestIdx = i;
      }
    }
    leaders.push(bestIdx);
  }

  const leaderSet = new Set<number>(leaders);
  const leaderSnapshots = new Map<number, Vec3[]>();
  for (const li of leaders) {
    leaderSnapshots.set(
      li,
      guides[li].points.map((p) => ({ x: p.x, y: p.y, z: p.z }))
    );
  }

  const radius = Math.max(mod.radius, 1e-5);
  const tightness = Math.max(mod.tipTightness, 0.1);

  for (let i = 0; i < nGuides; i++) {
    if (leaderSet.has(i)) continue;
    const g = guides[i];
    const gRoot = g.points[0];

    let nearestLeader = leaders[0];
    let nearestDist = Infinity;
    for (const li of leaders) {
      const d = dist3(gRoot, guides[li].points[0]);
      if (d < nearestDist) {
        nearestDist = d;
        nearestLeader = li;
      }
    }

    if (nearestDist >= radius) continue;
    const falloff = 1.0 - nearestDist / radius;
    const lPts = leaderSnapshots.get(nearestLeader)!;
    const nPts = Math.min(g.points.length, lPts.length);

    for (let pIdx = 1; pIdx < nPts; pIdx++) {
      const t = pIdx / (nPts - 1);
      const w = clamp01(mod.strength * falloff * g.clumpDensity * Math.pow(t, tightness));
      g.points[pIdx] = {
        x: g.points[pIdx].x + (lPts[pIdx].x - g.points[pIdx].x) * w,
        y: g.points[pIdx].y + (lPts[pIdx].y - g.points[pIdx].y) * w,
        z: g.points[pIdx].z + (lPts[pIdx].z - g.points[pIdx].z) * w,
      };
    }
  }
}

function applyCutModifier(
  guides: CompiledGuideCurve[],
  mod: CutModifierConfig,
  rng: DeterministicRng
): void {
  const minS = clamp01(mod.minLengthScale);
  const maxS = Math.max(minS, clamp01(mod.maxLengthScale));
  const hasPlane = typeof mod.tipTrimPlaneY === "number" && Number.isFinite(mod.tipTrimPlaneY);
  const planeY = hasPlane ? (mod.tipTrimPlaneY as number) : -Infinity;

  for (const g of guides) {
    const pts = g.points;
    const n = pts.length;
    if (n < 2) continue;

    const scale = rng.nextRange(minS, maxS);
    let totalArc = 0.0;
    const segLens: number[] = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
      segLens[i] = dist3(pts[i], pts[i + 1]);
      totalArc += segLens[i];
    }
    const targetArc = Math.max(totalArc * scale, totalArc * 0.2);

    const trimmed: Vec3[] = [{ ...pts[0] }];
    let acc = 0.0;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const sl = segLens[i];

      let frac = 1.0;
      if (acc + sl > targetArc && sl > 1e-8) {
        frac = clamp01((targetArc - acc) / sl);
      }

      if (hasPlane && p0.y >= planeY && p1.y < planeY && acc > totalArc * 0.2) {
        const planeFrac = clamp01((p0.y - planeY) / Math.max(p0.y - p1.y, 1e-8));
        frac = Math.min(frac, planeFrac);
      }

      trimmed.push({
        x: p0.x + (p1.x - p0.x) * frac,
        y: p0.y + (p1.y - p0.y) * frac,
        z: p0.z + (p1.z - p0.z) * frac,
      });

      acc += sl * frac;
      if (frac < 1.0) break;
    }

    g.points = resamplePolyline(trimmed, n);
  }
}

function applyCoilModifier(
  guides: CompiledGuideCurve[],
  mod: CoilModifierConfig,
  rng: DeterministicRng
): void {
  if (Math.abs(mod.amplitude) < 1e-7) return;
  for (const g of guides) {
    const n = g.points.length;
    if (n < 2) continue;
    const phase = rng.nextFloat() * 2.0 * Math.PI;
    const frames = computeBishopFrames(g.points, g.rootScalpNormal, 0.0);
    for (let i = 1; i < n; i++) {
      const t = i / (n - 1);
      const lenScale = Math.min(1.0, g.targetLength / 0.12);
      const env = smoothstep(0.0, Math.max(mod.rootFade, 1e-4), t) * (1.0 - clamp01(mod.tipFade) * t) * lenScale;
      const ang = 2.0 * Math.PI * mod.frequency * t + phase;
      const cn = Math.cos(ang) * mod.amplitude * env;
      const sn = Math.sin(ang) * mod.amplitude * env;
      const f = frames[i];
      g.points[i] = {
        x: g.points[i].x + f.normal.x * cn + f.binormal.x * sn,
        y: g.points[i].y + f.normal.y * cn + f.binormal.y * sn,
        z: g.points[i].z + f.normal.z * cn + f.binormal.z * sn,
      };
    }
  }
}

function applyFrizzModifier(
  guides: CompiledGuideCurve[],
  mod: FrizzModifierConfig,
  rng: DeterministicRng
): void {
  if (Math.abs(mod.amplitude) < 1e-7) return;
  for (const g of guides) {
    const n = g.points.length;
    if (n < 2) continue;
    const phase = rng.nextFloat() * 2.0 * Math.PI;
    const frames = computeBishopFrames(g.points, g.rootScalpNormal, 0.0);
    for (let i = 1; i < n; i++) {
      const t = i / (n - 1);
      const lenScale = Math.min(1.0, g.targetLength / 0.12);
      const env = smoothstep(0.0, Math.max(mod.rootFade, 1e-4), t) * lenScale;
      const jn = (rng.nextFloat() * 2.0 - 1.0) * Math.sin(t * mod.frequency * Math.PI + phase);
      const jb = (rng.nextFloat() * 2.0 - 1.0) * Math.cos(t * mod.frequency * Math.PI + phase);
      const f = frames[i];
      g.points[i] = {
        x: g.points[i].x + (f.normal.x * jn + f.binormal.x * jb) * mod.amplitude * env,
        y: g.points[i].y + (f.normal.y * jn + f.binormal.y * jb) * mod.amplitude * env,
        z: g.points[i].z + (f.normal.z * jn + f.binormal.z * jb) * mod.amplitude * env,
      };
    }
  }
}

function applyNoiseModifier(
  guides: CompiledGuideCurve[],
  mod: NoiseModifierConfig,
  rng: DeterministicRng
): void {
  if (Math.abs(mod.amplitude) < 1e-7) return;
  const phaseOffset = rng.nextFloat() * 2.0 * Math.PI;
  const freq = mod.spatialFrequency;

  for (const g of guides) {
    const n = g.points.length;
    for (let i = 1; i < n; i++) {
      const t = i / (n - 1);
      const lenScale = Math.min(1.0, g.targetLength / 0.12);
      const env = smoothstep(0.0, Math.max(mod.rootFade, 1e-4), t) * lenScale;
      const p = g.points[i];
      const dx = Math.sin(p.y * freq + p.z * freq * 0.73 + phaseOffset) * Math.cos(p.x * freq * 0.61 + 1.1);
      const dy = Math.sin(p.z * freq * 0.89 + p.x * freq * 0.67 + phaseOffset + 2.3) * Math.cos(p.y * freq * 0.53 + 0.7);
      const dz = Math.sin(p.x * freq * 0.97 + p.y * freq * 0.59 + phaseOffset + 4.1) * Math.cos(p.z * freq * 0.71 + 1.9);
      const amp = mod.amplitude * env;
      g.points[i] = {
        x: p.x + dx * amp,
        y: p.y + dy * amp,
        z: p.z + dz * amp,
      };
    }
  }
}

/**
 * Step 3: Executes the ordered composable Modifier Stack deterministically.
 */
export function applyModifierStack(
  guides: CompiledGuideCurve[],
  modifiers: readonly HairModifierConfig[],
  baseSeed: number
): void {
  for (let idx = 0; idx < modifiers.length; idx++) {
    const mod = modifiers[idx];
    if (!mod.enabled) continue;
    const modSeed = ((baseSeed >>> 0) + ((mod.seedOffset ?? (idx + 1) * 1013) >>> 0)) >>> 0;
    const rng = new DeterministicRng(modSeed);

    switch (mod.type) {
      case "clump":
        applyClumpModifier(guides, mod, rng);
        break;
      case "cut":
        applyCutModifier(guides, mod, rng);
        break;
      case "coil":
        applyCoilModifier(guides, mod, rng);
        break;
      case "frizz":
        applyFrizzModifier(guides, mod, rng);
        break;
      case "noise":
        applyNoiseModifier(guides, mod, rng);
        break;
    }
  }
}

/**
 * End-to-end Universal Hair Compiler (AET-27 + AET-18):
 *   Scalp-UV root spawn -> Flow/Length/Lift synthesis -> Modifier Stack ->
 *   Guide-Shell clamp -> Analytical Head SDF push-out -> Bishop ribbon mesh ->
 *   Smooth-Dome dual normal transfer.
 */
export function compileHairPresetV2(preset: HairPresetV2): HairCompileResult {
  const surface = preset.scalpSurface ?? defaultWebBustScalpSurface();
  const headSdf = preset.headSdf ?? defaultWebBustHeadSdf();
  const domeNormals = preset.domeNormals ?? defaultDomeNormalConfig();
  const gen = preset.guideGeneration;
  const style = preset.ribbonStyle;

  // Steps 1 & 2: Root spawn + Flow/Length/Lift spline synthesis
  const guides = generateBaseGuides(preset, surface);

  // Step 3: Composable Modifier Stack
  applyModifierStack(guides, preset.modifiers, preset.seed);

  // Step 4 & 5: Guide-Shell silhouette clamp + Analytical Head SDF push-out
  let shellClampedPoints = 0;
  let sdfPushedPoints = 0;
  let minControlPointSdf = Infinity;
  let maxBishopNormalStepDeg = 0.0;

  const cards: RibbonCardInput[] = [];

  for (const g of guides) {
    // Guide-Shell clamp
    const shellRes = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
    shellClampedPoints += shellRes.clampedCount;

    // Count points inside SDF margin before push-out
    for (const pt of shellRes.points) {
      if (evalHeadSdfDistance(pt, headSdf) < gen.sdfMargin) {
        sdfPushedPoints++;
      }
    }

    // Analytical Head SDF push-out (lockRoot = false guarantees zero root penetration near ears/jaw)
    g.points = pushSplineOutsideHeadSdf(
      shellRes.points,
      headSdf,
      gen.sdfMargin,
      gen.sdfIterations,
      true,
      false
    );

    // Measure post-push SDF clearance + per-point scalp normals for Bishop alignment
    const pointScalpNormals: Vec3[] = new Array(g.points.length);
    for (let i = 0; i < g.points.length; i++) {
      const d = evalHeadSdfDistance(g.points[i], headSdf);
      if (d < minControlPointSdf) minControlPointSdf = d;
      const uv = worldToScalpUv(g.points[i], surface);
      pointScalpNormals[i] = evalScalpSurface(uv.x, uv.y, surface).normal;
    }

    // Track Bishop frame continuity (max adjacent normal step angle)
    const frames = computeBishopFrames(
      g.points,
      g.rootScalpNormal,
      style.scalpAlignBias,
      pointScalpNormals
    );
    for (let i = 1; i < frames.length; i++) {
      const prevN = frames[i - 1].normal;
      const currN = frames[i].normal;
      const cosA = Math.max(-1.0, Math.min(1.0, prevN.x * currN.x + prevN.y * currN.y + prevN.z * currN.z));
      const deg = (Math.acos(cosA) * 180.0) / Math.PI;
      if (deg > maxBishopNormalStepDeg) maxBishopNormalStepDeg = deg;
    }

    const isFade = g.targetLength < style.lengthLayerThreshold;
    const cardWidth = isFade ? style.baseWidth * style.shortWidthScale : style.baseWidth;

    cards.push({
      points: g.points,
      rootScalpNormal: g.rootScalpNormal,
      pointScalpNormals,
      width: cardWidth,
      archRatio: style.archRatio,
      rootTaper: style.rootTaper,
      tipTaper: style.tipTaper,
      bluntTip: style.bluntTip,
      scalpAlignBias: style.scalpAlignBias,
      crossSection: style.crossSection,
      layerId: isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
      rootUv: g.rootUv,
      seed: g.seed,
    });
  }

  // Step 6: Bishop ribbon meshing (AET-25)
  const mesh = buildRibbonMesh(cards);

  // Step 7: Smooth-Dome dual normal transfer into UV2 (AET-26)
  applySmoothDomeDualNormals(mesh, domeNormals);

  // Step 8: Verification stats
  let minVertexSdf = Infinity;
  for (let i = 0; i < mesh.vertexCount; i++) {
    const v3 = i * 3;
    const d = evalHeadSdfDistance(
      { x: mesh.positions[v3], y: mesh.positions[v3 + 1], z: mesh.positions[v3 + 2] },
      headSdf
    );
    if (d < minVertexSdf) minVertexSdf = d;
  }

  const validation = validateCompiledMesh(mesh);

  return {
    mesh,
    guides,
    stats: {
      guideCount: guides.length,
      vertexCount: mesh.vertexCount,
      triangleCount: mesh.indices.length / 3,
      shellClampedPoints,
      sdfPushedPoints,
      minControlPointSdf,
      minVertexSdf,
      maxBishopNormalStepDeg,
      validationErrors: validation.errors,
    },
  };
}
