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
 * Clean-room, IP-free, deterministic, mirrors AetherStrandUniversalCompiler.cs within float32 tolerance.
 */

import {createLockGuides,interpolateGuideChildren,interpolateHairlineRows,guideWidth,guideArc,pointOnGuide,type LockGuidesConfig} from './lockGuides';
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
  evalHeadSdf,
  evalHeadSdfDistance,
  HeadSdfConfig,
  pushSplineOutsideHeadSdf,
  projectOutsideRealHead,
  conformMeshToRealHead,
} from "./headSdf";
import {
  buildRibbonMesh,
  orientMeshTriangles,
  computeBishopFrames,
  RibbonCardInput,
  RibbonFrame,
} from "./ribbonGeometry";
import {
  applySmoothDomeDualNormals,
  defaultDomeNormalConfig,
  DomeNormalConfig,
} from "./domeNormalTransfer";
import { planCardLods } from "./cardLod";
import {
  clampPointToGuideShell,
  clampSplineToGuideShell,
  defaultWebBustScalpSurface,
  evalScalpSurface,
  GuideShellGrid,
  sampleGridBilinear,
  sampleScalpFields,
  ScalpFieldGrid2D,
  ScalpSurfaceConfig,
  worldToScalpUv,
} from "./scalpFields";

/**
 * Deterministic 32-bit Mulberry32 PRNG (same integer stream in TypeScript, C# and Python).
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

  /** Mirrors C# DeterministicRng.NextInt (floor of nextFloat * n, never n). */
  nextInt(maxExclusive: number): number {
    return Math.min(maxExclusive - 1, Math.floor(this.nextFloat() * maxExclusive));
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
  /** Opt-in: scale the pull by max(0, cos)^directionPower of the angle between the strand's and its leader's
   * root-to-tip chords, so strands never clump into a leader heading another way (no U-turns across locks).
   * Absent or 0 keeps the plain clump. */
  directionPower?: number;
  /** Opt-in (AET-64): when a strand and its leader have different point counts, pair them by normalized arc
   * fraction along both paths instead of by index (which stops at the shorter count and leaves the longer strand's
   * tail unclumped, a kink). Equal counts always use the index path. Absent or false keeps the index pairing. */
  arcPairing?: boolean;
}

export interface CutModifierConfig {
  type: "cut";
  enabled: boolean;
  minLengthScale: number;
  maxLengthScale: number;
  tipTrimPlaneY?: number | null;
  /**
   * Trim at tipTrimPlaneY after the head and body push-out instead of in the modifier stack: hair draped over the
   * shoulders rises, so a hem cut before the collision ends above the plane. Guides and children; InnerMass never.
   */
  planeAfterCollision?: boolean;
  seedOffset?: number;
}

export interface CoilModifierConfig {
  type: "coil";
  enabled: boolean;
  amplitude: number;
  frequency: number;
  rootFade: number;
  tipFade: number;
  /**
   * 0..1: share of the displacement along the guide's root scalp normal that is removed (0 = full 3D
   * wobble, as before; 1 = waves only sideways along the scalp). Out-of-scalp wobble makes neighbouring
   * shingled cards swap depth order along their length, which cuts each visible card into flakes.
   */
  flattenToScalp?: number;
  seedOffset?: number;
}

export interface FrizzModifierConfig {
  type: "frizz";
  enabled: boolean;
  amplitude: number;
  frequency: number;
  rootFade: number;
  /**
   * 0..1: share of the displacement along the guide's root scalp normal that is removed (0 = full 3D
   * wobble, as before; 1 = waves only sideways along the scalp). Out-of-scalp wobble makes neighbouring
   * shingled cards swap depth order along their length, which cuts each visible card into flakes.
   */
  flattenToScalp?: number;
  seedOffset?: number;
}

export interface NoiseModifierConfig {
  type: "noise";
  enabled: boolean;
  amplitude: number;
  spatialFrequency: number;
  rootFade: number;
  /**
   * 0..1: share of the displacement along the guide's root scalp normal that is removed (0 = full 3D
   * wobble, as before; 1 = waves only sideways along the scalp). Out-of-scalp wobble makes neighbouring
   * shingled cards swap depth order along their length, which cuts each visible card into flakes.
   */
  flattenToScalp?: number;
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
  /**
   * Exponent of the root-lift falloff along the strand: liftWeight = lift * (1 - t)^liftFalloff.
   * Absent or 0 means 2 (the slice 1 curve). Lower keeps the lift further up the strand (crown
   * volume); higher lays it down sooner.
   */
  liftFalloff?: number;
  /** Crown whorl in the growth flow (AET-45). Absent or radius <= 0 = none. */
  crownWhorl?: CrownWhorlConfig;
  /**
   * 0..1: how far a downward-combed strand stops following the skull once the skull turns under it. The comb
   * direction's horizontal component toward the head's vertical axis is removed by this share, so long hair falls
   * from the widest point of the head instead of wrapping under it. Absent or 0 = none (short styles hug the head).
   */
  drape?: number;
  /**
   * 0..1: how much less hair spreads sideways where it rests on the body (headSdf.body). The collision push-out turns a
   * strand that hits a body capsule toward the surface; this scales the sideways part of that turn, so long hair goes
   * over the front or back of the shoulders instead of fanning out along them. Absent or 0 = full spread; 1 = none.
   */
  bodySpreadTaper?: number;
  /**
   * Layer stacking: locks combed over other locks' roots lie on top of them. Absent or perArc <= 0 = every card
   * clears the head by sdfMargin alone, so locks from neighbouring rows that comb the same way share one surface and
   * cut through each other (the bang "chips", AET-45).
   */
  layerStack?: LayerStackConfig;
  /** Optional protected boundary guides on the frontal paint contour. */
  hairlineRow?: HairlineRowConfig;
}

export interface HairlineRowConfig {
  enabled?: boolean;
  /** Defaults to minFollicleMask. */
  mask?: number;
  /** Row-to-row spacing relative to the initial Bridson radius at the contour mask. Defaults to 1. */
  spacing?: number;
  /** Azimuth half-width about u = 0.5 in turns. Defaults to 0.125 (45 degrees). */
  halfWidth?: number;
  /** Minimum fade-card keep at a boundary root. Defaults to 0.5. */
  minKeep?: number;
}

/**
 * Crown whorl (AET-45): the point at the back-top of the head that crown hair grows out from, as game grooms place it.
 * Within radius of the centre each guide step turns the scalp flow field toward the direction away from the centre,
 * rotated by turnDeg about the scalp normal (a slight spiral), fully inside innerRadius and fading to the plain field
 * at radius. Where that direction opposes the field (the whorl's front side, under the hair combed back from the
 * hairline) the turn yields, so the top flows back over the whorl and the crown fans out down and to the sides.
 * Root lift is scaled toward liftScale by the same weight, so crown locks lie flat and shingle.
 */
/**
 * Before the head push-out, each card point sinks toward the head along the head SDF gradient by
 * max - min(max, perArc * arc), where arc is the length the card has run over hair-bearing scalp (rootIsValid at the
 * point's scalp projection) since its root. Hair from a root further up the comb has crossed more scalp and sinks
 * less, so at any spot it lies over the hair rooted below it, as real layers do. The top layer (arc >= max / perArc)
 * keeps its place, so the outer volume is unchanged; the push-out still holds every point at sdfMargin. A minimum
 * clearance cannot do this: lifted locks float above the margin and cross each other there. The arc stops growing where
 * the strand leaves the scalp (forehead, below the low ring), so long lengths keep a constant offset. The root and the
 * first point past it do not move (the root sits on the scalp; the first segment keeps its root angle).
 */
export interface LayerStackConfig {
  /** Rise per unit of arc over hair-bearing scalp, from max below the top layer up to it (preset units per unit). */
  perArc: number;
  /** Depth of the stack: how far the hair with the shortest scalp run sinks (preset units). */
  max: number;
}

/** Layer stacking (see LayerStackConfig): the points moved out, or the input itself when it is off. */
export function applyLayerStack(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig,
  headSdf: HeadSdfConfig,
  points: Vec3[],
): Vec3[] {
  const cfg = preset.guideGeneration.layerStack;
  if (!cfg || !(cfg.perArc > 0) || points.length < 2) return points;
  const cap = Math.max(0, cfg.max);
  const out: Vec3[] = [{ ...points[0] }];
  let arc = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const uv = worldToScalpUv({ x: 0.5 * (a.x + b.x), y: 0.5 * (a.y + b.y), z: 0.5 * (a.z + b.z) }, surface);
    if (rootIsValid(preset, uv.x, uv.y) >= 0) arc += dist3(a, b);
    const sink = i < 2 ? 0 : cap - Math.min(cap, cfg.perArc * arc);
    const n = evalHeadSdf(b, headSdf, LAYER_STACK_GRADIENT_EPS).gradient;
    out.push({ x: b.x - n.x * sink, y: b.y - n.y * sink, z: b.z - n.z * sink });
  }
  return out;
}

const LAYER_STACK_GRADIENT_EPS = 1e-3;

export interface CrownWhorlConfig {
  /** Centre in canonical scalp coordinates (u 0/1 = back, 0.5 = front; v 1 = near the crown pole). */
  u: number;
  v: number;
  /** Distance (web units, straight line) where the whorl's pull reaches zero. */
  radius: number;
  /** Distance inside which the pull is full. Omitted = 0. */
  innerRadius?: number;
  /** Spiral turn of the outward direction about the scalp normal, degrees (+ = counter-clockwise seen from outside). Omitted = 0. */
  turnDeg?: number;
  /** Root lift multiplier at the centre (1 = unchanged). Omitted = 1. */
  liftScale?: number;
}

/**
 * Child cards per guide (coverage, AET-27). Each child copies its guide's final shape (after the
 * modifier stack), starts from its own root on the scalp near the guide root, and converges onto
 * the guide toward the tip so children and guide read as one clumped lock. Absent or all zero =
 * no children, so presets without this block compile exactly as before.
 */
export interface ChildCardConfig {
  /** Children per main-lock guide (guide length at or above lengthLayerThreshold). */
  mainCount: number;
  /** Children per fade-zone guide (shorter than lengthLayerThreshold). */
  fadeCount: number;
  /** Root offset from the guide root, as a fraction of the guide's blue-noise radius. */
  spread: number;
  /** 0..1: share of the root offset removed at the tip (1 = tips meet the guide). Capped per child so a
   * root offset large against a short guide cannot fold the child back on itself. */
  tipClump: number;
  /** 0..1: child length = guide length * (1 - lengthJitter * random). */
  lengthJitter: number;
  /** Child card width relative to its guide's card. 0 means 1. */
  widthScale: number;
}

/**
 * Lock stage (AET-45): how a main-lock guide and its children read at the silhouette. Absent or cleanTips 0 = stray
 * tips (the guide and each child are thin cards with their own tips, as before).
 */
export interface LockStageConfig {
  /**
   * 0..1 tip style. 0 = stray tips; 1 = clean locks: the children of each main-lock guide are merged into the guide's
   * own card, which widens by the clump it replaces (2 x childCards.spread x the guide's blue-noise radius), so the
   * lock is one wide card with one tip (shape from ribbonStyle tipTaper / bluntTip). Between, that share of the
   * children is merged and the card widens by the same share. Fade-zone guides and InnerMass are unchanged.
   */
  cleanTips: number;
  /** Lock bodies: each main lock reads as one solid shape over its neighbours. Absent = off. */
  body?: LockBodyConfig;
  /** Lock shading: each lock shades as one rounded body with its own highlight. Absent = off. */
  shade?: LockShadeConfig;
}

/**
 * Lock bodies (AET-45), the way stylised game hair builds a lock: one wide card whose alpha is a solid body with
 * strand breakup only at its edges and tip, laid over its neighbours, with thin strand cards as detail under it.
 */
export interface LockBodyConfig {
  /**
   * A main-lock card is at least overlap x its blue-noise root radius wide (the radius is the root spacing, so 1
   * meets the neighbouring lock at the root and above 1 overlaps it). Narrower authored widths grow to it; wider
   * ones are kept. 0 or below = widths as authored.
   */
  overlap: number;
  /** Children of main locks draw from the strand tiles (StrandCards layer) instead of the lock tiles. */
  strandChildren?: boolean;
  /**
   * Solid core, as a fraction of the card's width (0..0.95, in steps of 0.05): the hair shader fills that middle band
   * of a main-lock card opaque under the tile's strands. Its edges run along the card's edges to 60 % of its length
   * (the mesh's taper makes the lock's outline there), then it narrows to a point at 95 %, so each lock ends in one
   * point and the tile only breaks up the edges and the tip. Carried in UV0.w (ribbonGeometry encodeLockStyle).
   * 0 or absent = the tile's alpha only.
   */
  core?: number;
}

/**
 * Lock shading (AET-26): the smooth shading normal (UV2.xy, which drives diffuse, ambient and the angel ring) of a
 * main-lock card turns across the card's width, from roundDeg toward one edge to roundDeg
 * toward the other about the card's centre normal, before the dome blend. Each lock then shades as a rounded body
 * (lit along its middle, darker at the edges that tuck under its neighbours) instead of taking the head's smooth
 * shading across its whole width. The real card normal and the flow tangent are unchanged.
 */
export interface LockShadeConfig {
  /** Turn of the shading normal at the card's edges, degrees (0 = off). */
  roundDeg: number;
  /** Dome blend for these cards; 0 or below = the preset's domeNormals.domeBlend. */
  domeBlend?: number;
  /**
   * 0..1 (absent = 0), written to UV0.w of these cards: the hair shader's highlights (Kajiya-Kay and angel ring) take
   * the rounded smooth normal and fade toward the card's side edges, so each lock carries one highlight shaped to it
   * instead of breaking up with every card's tilt. 0 = the shading normal is rounded, the highlights are not.
   */
  highlight?: number;
}

/**
 * Short-hair lock stage (AET-45): the main-lock zone as a few wide locks, the way stylised game hair builds short cuts
 * (one wide-root card per lock that tapers to a point, lifted off the scalp) instead of many thin ribbons combed flat
 * onto the head. The main-lock guides (length at or above lengthLayerThreshold, after the modifier stack) are thinned
 * to lockCount by blue-noise gap; each kept root grows a lock along a sweep field out of a whorl, pitched off the
 * scalp by lift. Fade-zone guides are unchanged. Child cards copy the locks as thin strands and lie childSink under
 * them, so they read as detail under and between locks. Absent or lockCount < 1 = off (presets compile as before).
 */
export interface ShortLockStageConfig {
  /** Main locks over the main-lock zone. */
  lockCount: number;
  /** Lock card width at the root (preset units); the card keeps it through the root (no root swell). */
  rootWidth: number;
  /** 0..1 tip point: the card's width at the tip is (1 - tipPoint) x rootWidth (1 = a point). */
  tipPoint: number;
  /** Lock length relative to the length of the main-lock guide it regrows (after the modifier stack). 0 means 1. */
  lengthScale: number;
  lift: ShortLockLiftConfig;
  sweep: ShortLockSweepConfig;
  /** Random turn of each lock about the scalp normal (+/- jitterDeg) and of its pitch (+/- half that), degrees. */
  jitterDeg: number;
  /** How far a lock's child strands lie under it (preset units, along the head SDF gradient). */
  childSink: number;
  /**
   * True: hairline-row guides keep the shape the guide stack gave them. Absent or false: they follow the sweep field
   * and region lift too (own length, own seed, every row guide kept), so the fringe row rises with the fringe locks
   * instead of hanging over the forehead.
   */
  keepRow?: boolean;
  /**
   * Arc length (preset units) a lock may run past the edge of the main-lock zone before it ends, so locks at the
   * edge of an undercut stop at the ledge above the fade instead of hanging over it. Fringe locks are exempt in
   * proportion to their fringe weight (the allowance is ledge / (1 - wFringe)), so the fringe still juts over the
   * forehead. The rest of the lock keeps its
   * shape and is resampled to the same point count. Absent = off (a lock keeps its full length wherever it runs).
   */
  ledge?: number;
  /**
   * Shell height of the locks by region (preset units above the scalp). A lock rises off the root at its lift, and
   * its pitch eases to zero as it reaches this height, so it then lies along the head at that height, like the
   * layered shell of stylised short hair, instead of climbing for its whole length and ending as a spike. Above the
   * height it pitches back down (at most half its lift). Absent = off (the pitch only follows lift and bend).
   */
  height?: ShortLockHeightConfig;
}

/** Lock shell height by region (preset units), blended like lift. */
export interface ShortLockHeightConfig {
  fringe: number;
  crown: number;
  nape: number;
}

/**
 * Pitch of a lock off the scalp tangent toward the scalp normal at its root, degrees (above 90 turns it back over its
 * own sweep: a fringe at 110 juts up and forward off a forehead the sweep runs down). The region: the front of the
 * head with a sweep not running back = fringe, the back of the head sweeping down = nape, the rest = crown; between,
 * the pitch blends.
 */
export interface ShortLockLiftConfig {
  fringe: number;
  crown: number;
  nape: number;
  /** 0..1: share of the pitch the lock has lost by its tip (it bends back toward the head). */
  bend: number;
  /**
   * Fringe width: the fringe weight fades out between this angle and 20 degrees past it, measured round the head from
   * straight ahead (the root's scalp normal seen from above), so the temples take crown lift and height instead of
   * rising sideways with the fringe. Absent or <= 0 = no limit.
   */
  fringeHalfAngle?: number;
}

/** Sweep field: locks run outward from the whorl at (u, v) in canonical scalp coordinates, turned turnDeg about the scalp normal. */
export interface ShortLockSweepConfig {
  u: number;
  v: number;
  turnDeg: number;
  /** Follow the authored scalp flow along each lock. The whorl still defines the lift and height regions. */
  useScalpFlow?: boolean;
}

/** The short-lock stage when it is on (lockCount >= 1), else null. */
export function resolveShortLockStage(preset: HairPresetV2): ShortLockStageConfig | null {
  const s = preset.shortLocks;
  return s && Math.floor(s.lockCount) >= 1 ? s : null;
}

/** Main-lock tip taper from ribbonStyle.tipTaperGrid at a guide root (never below 0). */
function lockTipTaper(grid: number[], sf: ScalpFieldGrid2D, rootUv: { x: number; y: number }): number {
  return Math.max(0, sampleGridBilinear(grid, sf.width, sf.height, rootUv.x, rootUv.y));
}

/** Lock-body stage (lockStage.body), or null when absent or overlap <= 0. */
export function resolveLockBody(preset: HairPresetV2): LockBodyConfig | null {
  const b = preset.lockStage?.body;
  return b && b.overlap > 0 ? b : null;
}

/** Lock-shade stage (lockStage.shade), or null when absent or roundDeg <= 0. */
export function resolveLockShade(preset: HairPresetV2): LockShadeConfig | null {
  const s = preset.lockStage?.shade;
  return s && s.roundDeg > 0 ? s : null;
}

/** Share of a main-lock guide's children merged into its card (lockStage.cleanTips, clamped). */
export function lockCleanShare(preset: HairPresetV2): number {
  return clamp01(preset.lockStage?.cleanTips ?? 0);
}

/**
 * InnerMass cards (CardLayerId.InnerMass): the flat under-layer of game hair cards. Per main-lock
 * guide, wide cards root on the scalp, follow the guide's flow laid onto the head at the push-out
 * margin, and stop at the edge of the main-lock zone. They hide the scalp under lifted outer locks,
 * so the outer layer keeps its lift. Absent or perGuide 0 = none, so presets without this block
 * compile exactly as before.
 */
/**
 * Optional look settings the compiler ignores: they go to the hair material, not the mesh.
 * baseColor is an sRGB hex string ("#RRGGBB"). Absent = the material's own default.
 */
export interface HairAppearanceConfig {
  baseColor?: string;
  /** Primary (tip-shifted) highlight tint, sRGB hex. Dark hair needs a dim tint or highlights read silver. */
  highlightColor?: string;
  /** Secondary (root-shifted) highlight tint, sRGB hex. */
  secondaryHighlightColor?: string;
  /** Procedural angel-ring weight (shader default 0.55). Omitted or negative = shader default. */
  angelRingWeight?: number;
  /** CL-6 scalp fade paint colour, sRGB hex. Omitted = baseColor. */
  scalpColor?: string;
  /** Hair length (preset units, like scalpFields.length) where the scalp paint starts. Omitted = 0. */
  scalpFadeStart?: number;
  /** Hair length at full scalp paint. Omitted = ribbonStyle.lengthLayerThreshold. */
  scalpFadeFull?: number;
  /** Exponent on the paint ramp (below 1 keeps the fade darker for longer). Omitted = 1. */
  scalpFadeCurve?: number;
  /**
   * Width of the paint's edge at the follicle-mask boundary where the hair is short, in follicle-mask units
   * (0.5 = the paint grades in over the mask's whole 0.5..1 ramp), like a barber tapering a fade into the skin around
   * the ears and nape. It blends to the crisp shader hairline softness as the length reaches scalpFadeFull, so a long
   * front hairline stays a clean line. Omitted = the hairline softness everywhere.
   */
  scalpFadeEdgeSoftness?: number;
  /** Paint edge width where the hair is long (front hairline), follicle-mask units. Omitted = shader default (0.065). */
  scalpHairlineSoftness?: number;
  /** Feathered paint edge: how far value noise moves the follicle-mask edge, mask units. Omitted = 0 (a smooth edge). */
  scalpEdgeBreakup?: number;
  /**
   * Where the paint edge ramp sits against the root threshold (guideGeneration.minFollicleMask): 1 = paint full at every
   * root and fading out beyond them, 0 = paint starting at the threshold and full only further in. Omitted = 1.
   */
  scalpEdgeOutward?: number;
}

export interface InnerMassConfig {
  /**
   * InnerMass cards per main-lock guide. 0 = off. A short lock stands for the scalp of the guides it replaced, so it
   * lays perGuide x that share (rounded), spread evenly over its root disc instead of one ring.
   */
  perGuide: number;
  /** Card length as a share of its guide's arc length (cut shorter at the main-lock zone edge). */
  lengthScale: number;
  /** Card width relative to ribbonStyle.baseWidth. */
  widthScale: number;
  /** Root offset from the guide root, as a fraction of the guide's blue-noise radius. */
  spread: number;
  /** Width at the tip relative to full width. 0 means ribbonStyle.tipTaper. */
  tipTaper: number;
}

export interface RibbonStyleConfig {
  baseWidth: number;
  shortWidthScale: number;
  archRatio: number;
  rootTaper: number;
  tipTaper: number;
  /** Exponent of the narrowing toward the tip (see RibbonCardInput.tipTaperPower). Omitted = 1.35. */
  tipTaperPower?: number;
  /** Tip taper for fade-cap cards (CardLayerId.FadeCaps). Omitted = tipTaper, so main locks can point
   * while the short fade cards keep their own shape. */
  fadeTipTaper?: number;
  /** Taper exponent for fade-cap cards. Omitted = tipTaperPower. */
  fadeTipTaperPower?: number;
  /**
   * Optional per-region tip taper for main-lock cards, on the scalpFields grid layout (scalpFields.width x height,
   * row-major, bilinear like the scalp fields). Sampled at the lock's guide root, so a guide and its children share one
   * tip shape. Omitted, empty or the wrong size = tipTaper everywhere. Fade caps and InnerMass keep their own taper.
   */
  tipTaperGrid?: number[];
  /**
   * Fade-cap thinning where the scalp paint carries the fade (CL-6). A fade-cap card (guide or child, not
   * InnerMass) is kept with probability smoothstep(fadeCardKeepStart, fadeCardKeepFull, its target length),
   * decided by its own seed, so the choice is deterministic and per card. Lengths in preset units.
   * fadeCardKeepFull omitted or <= 0 keeps every card; start >= full is a hard cut at full.
   */
  fadeCardKeepStart?: number;
  fadeCardKeepFull?: number;
  /**
   * Fade-cap cards lie flat on the head like InnerMass: flat section, no arch, frames fully aligned to the
   * head SDF normal. Short hair in a fade lies against the skin; an arched card standing off the head reads as a
   * separate chip over the scalp paint (AET-46). Omitted = false (fade caps keep the main-lock section).
   */
  fadeLayFlat?: boolean;
  bluntTip: boolean;
  scalpAlignBias: number;
  crossSection: CrossSectionType;
  /** Strands shorter than this threshold are tagged CardLayerId.FadeCaps (4) */
  lengthLayerThreshold: number;
}

export interface HairPresetV2 {
  useLockGuides?: boolean;
  lockGuides?: LockGuidesConfig;
  schemaVersion: number;
  presetId: string;
  displayName: string;
  description: string;
  seed: number;
  /**
   * Explicit switches for the custom blocks below. C# (JsonUtility) cannot tell a missing
   * object from a default one, so it only uses a custom block when its flag is true. Exporters
   * must write these flags. When a flag is absent here, TS falls back to "use the block if it
   * is present" so older presets still load in the web tool.
   */
  useCustomScalpSurface?: boolean;
  useCustomHeadSdf?: boolean;
  useCustomDomeNormals?: boolean;
  scalpSurface?: ScalpSurfaceConfig;
  headSdf?: HeadSdfConfig;
  useCustomRealHead?: boolean;
  realHead?: import('./realHead').RealHeadGrid;
  domeNormals?: DomeNormalConfig;
  scalpFields: ScalpFieldGrid2D;
  guideShell: GuideShellGrid;
  guideGeneration: GuideGenerationConfig;
  modifiers: HairModifierConfig[];
  ribbonStyle: RibbonStyleConfig;
  childCards?: ChildCardConfig;
  /** Lock stage (AET-45): stray tips vs clean locks. Absent = stray tips. */
  lockStage?: LockStageConfig;
  /** Short-hair lock stage (AET-45). Absent = off. */
  shortLocks?: ShortLockStageConfig;
  innerMass?: InnerMassConfig;
  appearance?: HairAppearanceConfig;
}

export interface CompiledGuideCurve {
  /** Runtime authoring provenance; absent on the legacy field-generated path. */
  authoredGuide?: import('./lockGuides').LockGuide;
  usesGuidePath?: boolean;
  rootUv: Vec2;
  rootScalpNormal: Vec3;
  seed: number;
  targetLength: number;
  clumpDensity: number;
  /** Blue-noise radius of the guide root (m, preset space); sizes child offsets. */
  rootRadius: number;
  isHairlineRow?: boolean;
  /** Index of the parent guide for a child card, -1 for a guide. */
  parentIndex: number;
  /** A lock of the short-lock stage (shortLocks). */
  isShortLock?: boolean;
  /** A hairline-row guide the short-lock stage regrew along its sweep field (shortLocks.keepRow off). */
  isSweptRow?: boolean;
  /** Main-lock guides whose scalp a short lock covers (main guides / locks kept); absent = 1. */
  areaShare?: number;
  /**
   * Main-lock guides the short-lock stage dropped just before this curve. Child generation draws their child slots
   * anyway, so turning the stage on never moves the roots of other guides' children (fade ones included).
   */
  childRngSkip?: number;
  points: Vec3[];
}

export interface CompilerStats {
  guideCount: number;
  childCount: number;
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
  /** Child cards (empty when childCards is off). Meshed after the guides, in this order. */
  children: CompiledGuideCurve[];
  /** InnerMass cards (empty when innerMass is off). Meshed after the children, in this order. */
  innerMass: CompiledGuideCurve[];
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

export interface CardBoneInfluence {
  boneIndex: number;
  weight: number;
}

/** The web compiler has no rig data. A head binding can supply the triangle's skin weights here. */
export function blendCardBoneWeights(
  layer: CardLayerId,
  headBoneIndex: number,
  bary: Vec3,
  triangle: readonly [readonly CardBoneInfluence[], readonly CardBoneInfluence[], readonly CardBoneInfluence[]],
): CardBoneInfluence[] {
  const rigid = [{ boneIndex: headBoneIndex, weight: 1 }];
  if (layer !== CardLayerId.FadeCaps) return rigid;

  const byBone = new Map<number, number>();
  const fractions = [bary.x, bary.y, bary.z];
  for (const [vertex, influences] of triangle.entries()) {
    const fraction = fractions[vertex];
    if (!(fraction > 0)) continue;
    for (const influence of influences) {
      const weight = fraction * influence.weight;
      if (!(weight > 0 && Number.isFinite(weight))) continue;
      byBone.set(influence.boneIndex, (byBone.get(influence.boneIndex) ?? 0) + weight);
    }
  }
  if (byBone.size === 0) return rigid;

  const strongest = Array.from(byBone, ([boneIndex, weight]) => ({ boneIndex, weight }))
    .sort((a, b) => b.weight - a.weight || a.boneIndex - b.boneIndex)
    .slice(0, 4);
  const total = strongest.reduce((sum, influence) => sum + influence.weight, 0);
  return strongest.map(({ boneIndex, weight }) => ({ boneIndex, weight: weight / total }));
}

/** Keep probability of a fade-cap card of this target length (see RibbonStyleConfig.fadeCardKeepFull). */
export function fadeCardKeep(style: RibbonStyleConfig, length: number): number {
  const full = style.fadeCardKeepFull;
  if (full === undefined || !(full > 0)) return 1.0;
  if (length >= full) return 1.0;
  const start = style.fadeCardKeepStart ?? 0.0;
  if (start >= full || length <= start) return 0.0;
  return smoothstep(start, full, length);
}

/**
 * Whether a compiled curve becomes a card. Every curve does except fade-cap curves thinned by
 * fadeCardKeepStart/Full. Cards are meshed in curve order (guides, children, InnerMass), so tools that
 * walk the mesh per card skip the curves this rejects.
 */
export function curveMeshesCard(style: RibbonStyleConfig, g: CompiledGuideCurve, isInner: boolean): boolean {
  return isInner || g.isHairlineRow === true || g.targetLength >= style.lengthLayerThreshold || g.seed < fadeCardKeep(style, g.targetLength);
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return { x: 0.0, y: 1.0, z: 0.0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Hem after collision: cuts a curve where it first crosses below planeY past 20% of its arc (the modifier-stack
 * rule), then resamples to the same point count. A curve that never crosses is returned unchanged.
 */
export function trimAtPlane(pts: readonly Vec3[], planeY: number): Vec3[] {
  const n = pts.length;
  if (n < 2) return pts.slice();
  let totalArc = 0.0;
  for (let i = 0; i < n - 1; i++) totalArc += dist3(pts[i], pts[i + 1]);
  let acc = 0.0;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const sl = dist3(p0, p1);
    if (p0.y >= planeY && p1.y < planeY && acc > totalArc * 0.2) {
      const f = clamp01((p0.y - planeY) / Math.max(p0.y - p1.y, 1e-8));
      const trimmed = pts.slice(0, i + 1).map(p => ({ ...p }));
      trimmed.push({ x: p0.x + (p1.x - p0.x) * f, y: p0.y + (p1.y - p0.y) * f, z: p0.z + (p1.z - p0.z) * f });
      return resamplePolyline(trimmed, n);
    }
    acc += sl;
  }
  return pts.slice();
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
function resolveCustomBlock<T>(flag: boolean | undefined, block: T | undefined, fallback: () => T): T {
  const use = flag ?? block != null;
  return use && block != null ? block : fallback();
}

// ---------------------------------------------------------------------------
// Blue-noise guide roots (Bridson variable-radius Poisson disk on the scalp surface)
// Mirrors AetherStrandUniversalCompiler.SampleGuideRootsBridson in C#. Distances are measured
// in 3D on the scalp, so no cos(elevation) area correction is needed. Local radius grows as
// 1/sqrt(follicleMask), so root density follows the mask. The exact guide count is reached by
// tuning the base radius, then thinning the closest roots, which keeps the blue-noise spacing.
// Parity with C# is statistical (count, spacing), not point-by-point: float32 vs float64 can
// flip an accept/reject at a threshold and the sequences then diverge.
// ---------------------------------------------------------------------------

export interface GuideRootSample {
  u: number;
  v: number;
  position: Vec3;
  radius: number;
  isHairlineRow?: boolean;
}

const BRIDSON_ATTEMPTS = 24;
const BRIDSON_SEED_GRID = 16;
const BRIDSON_AREA_GRID = 64;
const BRIDSON_MAX_TUNING_RUNS = 8;
const BRIDSON_MIN_MASK_FOR_RADIUS = 0.05;
/** Random close packing of Poisson disks: N ≈ 0.891 · A / r² (disk radius r/2, ~70% fill). */
const BRIDSON_PACKING = 0.891;
const MIN_ROOT_LENGTH = 0.008;

function rootIsValid(preset: HairPresetV2, u: number, v: number): number {
  if (v < 0 || v > 1) return -1;
  const field = sampleScalpFields(preset.scalpFields, u, v);
  if (field.follicleMask < preset.guideGeneration.minFollicleMask || field.length < MIN_ROOT_LENGTH) return -1;
  return field.follicleMask;
}

/**
 * Guide placement (Bridson and its area estimate): rootIsValid, minus the fade zone that fade-cap thinning
 * always drops (fadeCardKeep 0 at the field length; a guide's targetLength is its field length and its children
 * keep it), so the fixed guide count is spent where cards mesh. Children still root by rootIsValid.
 */
function guideRootIsValid(preset: HairPresetV2, u: number, v: number): number {
  const mask = rootIsValid(preset, u, v);
  if (mask < 0) return -1;
  const style = preset.ribbonStyle;
  const length = sampleScalpFields(preset.scalpFields, u, v).length;
  if (length < style.lengthLayerThreshold && !(fadeCardKeep(style, length) > 0)) return -1;
  return mask;
}

function resolveHairlineRow(gen: GuideGenerationConfig): Required<HairlineRowConfig> | null {
  const row = gen.hairlineRow;
  if (row?.enabled !== true) return null;
  const mask = Math.max(gen.minFollicleMask, row.mask ?? gen.minFollicleMask);
  const spacing = row.spacing ?? 1;
  const minKeep = row.minKeep ?? 0.5;
  const halfWidth = row.halfWidth ?? 0.125;
  return mask > 0 && mask <= 1 && Number.isFinite(spacing) && spacing > 0 && Number.isFinite(minKeep)
    && halfWidth > 0 && halfWidth <= 0.5
    ? { enabled: true, mask, spacing, halfWidth, minKeep: clamp01(minKeep) } : null;
}

function hairlineAllowsRoot(u: number, length: number, style: RibbonStyleConfig, row: Required<HairlineRowConfig>): boolean {
  return u >= 0.5 - row.halfWidth && u <= 0.5 + row.halfWidth
    && (length >= style.lengthLayerThreshold || fadeCardKeep(style, length) >= row.minKeep);
}

function frontHairlineRoots(
  preset: HairPresetV2, surface: ScalpSurfaceConfig, row: Required<HairlineRowConfig>, baseRadius: number, target: number
): GuideRootSample[] {
  const grid = preset.scalpFields;
  const rows = grid.height - 1;
  const { mask, halfWidth, spacing } = row;
  const roots: GuideRootSample[] = [];
  const radius = baseRadius / Math.sqrt(Math.max(mask, BRIDSON_MIN_MASK_FOR_RADIUS));
  const minDistance = radius * spacing;
  const maskAt = (u: number, v: number): number => sampleGridBilinear(grid.follicleMask, grid.width, grid.height, u, v);
  // Oversample the authored front columns so the 3D distance test can space
  // the row. Scale the sampling density with the guide budget as well.
  const steps = Math.max(4 * grid.width, target);
  const sampleColumn = (u: number): void => {
    let low = maskAt(u, 0);
    if (low >= mask) return; // This column enters the scalp domain already inside the paint.
    for (let j = 1; j <= rows; j++) {
      const high = maskAt(u, j / rows);
      if (low < mask && high >= mask) {
        // At fixed U the field is linear within a grid row. Round to the inside
        // by a few binary64 ULPs so a threshold-equal root survives resampling.
        const v = Math.min(j / rows, (j - 1 + (mask - low) / (high - low)) / rows + 4 * Number.EPSILON);
        const field = sampleScalpFields(grid, u, v);
        if (field.follicleMask >= mask && field.length >= MIN_ROOT_LENGTH && hairlineAllowsRoot(u, field.length, preset.ribbonStyle, row)) {
          const position = evalScalpSurface(u, v, surface).position;
          if (!roots.some(root => dist3(position, root.position) < minDistance))
            roots.push({ u, v, position, radius, isHairlineRow: true });
        }
        return; // Use the first paint edge, never a higher hole or secondary band.
      }
      low = high;
    }
  };
  sampleColumn(0.5);
  for (let i = 1; i <= steps; i++) {
    const offset = halfWidth * (i / steps);
    sampleColumn(0.5 - offset);
    sampleColumn(0.5 + offset);
  }
  return roots;
}

type FieldCell = readonly [number, number, number, number];

/** Probe authored nodes first, then look for overlap of the mask and length thresholds inside cells. */
function findBridsonSeeds(preset: HairPresetV2): Vec2[] {
  const { width, height, length, follicleMask } = preset.scalpFields;
  const rows = Math.max(1, height - 1);
  const seeds: Vec2[] = [];
  if (width <= 0 || height <= 0 || length.length < width * height) return seeds;
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const u = i / width, v = j / rows;
      if (guideRootIsValid(preset, u, v) >= 0) seeds.push({ x: u, y: v });
    }
  }
  if (seeds.length > 0) return seeds;

  const style = preset.ribbonStyle;
  const full = style.fadeCardKeepFull ?? 0;
  const minLength = full > 0
    ? Math.max(MIN_ROOT_LENGTH, Math.min(style.lengthLayerThreshold, full, style.fadeCardKeepStart ?? 0))
    : MIN_ROOT_LENGTH;
  const minMask = preset.guideGeneration.minFollicleMask;
  if (minMask > 1 || (minMask > 0 && follicleMask.length < width * height)) return seeds;
  for (let j = 0; j < rows; j++) {
    const nextRow = Math.min(j + 1, height - 1);
    for (let i = 0; i < width; i++) {
      const nextCol = (i + 1) % width;
      const a = j * width + i, b = j * width + nextCol;
      const c = nextRow * width + i, d = nextRow * width + nextCol;
      const mask: FieldCell = minMask <= 0 ? [1, 1, 1, 1] : [
        follicleMask[a] - minMask, follicleMask[b] - minMask,
        follicleMask[c] - minMask, follicleMask[d] - minMask,
      ];
      const len: FieldCell = [length[a] - minLength, length[b] - minLength, length[c] - minLength, length[d] - minLength];
      if (Math.max(...mask) < 0 || Math.max(...len) < 0) continue;
      const seed = findSeedInFieldCell(mask, len, (x, y) => {
        const u = ((i + x) / width) % 1, v = (j + y) / rows;
        // The geometric test includes the contour itself. The actual gate also handles strict fade cutoffs.
        return guideRootIsValid(preset, u, v) >= 0 ? { x: u, y: v } : undefined;
      });
      if (seed) seeds.push(seed);
    }
  }
  return seeds;
}

function findSeedInFieldCell(mask: FieldCell, len: FieldCell, validAt: (x: number, y: number) => Vec2 | undefined): Vec2 | undefined {
  const rows = [0, 1];
  const addRatioRow = (numerator: number, denominator: number): void => {
    // Avoid division by zero or a subnormal divisor. A small normal coefficient
    // can still give a valid interior row when the numerator is smaller.
    const magnitude = Math.abs(denominator);
    if (!(magnitude >= 2.2250738585072014e-308 && Math.abs(numerator) < magnitude)) return;
    if ((numerator > 0 && denominator > 0) || (numerator < 0 && denominator < 0)) {
      const y = numerator / denominator;
      if (y > 0 && y < 1) rows.push(y);
    }
  };
  const [ml, mr, ml1, mr1] = mask, [ll, lr, ll1, lr1] = len;
  const dmL = ml1 - ml, dmR = mr1 - mr, dlL = ll1 - ll, dlR = lr1 - lr;
  // On each row both thresholds bound x linearly. Their overlap can change only when a
  // contour hits a side of the cell or the two contours cross (the determinant is zero).
  addRatioRow(-ml, dmL); addRatioRow(-mr, dmR);
  addRatioRow(-ll, dlL); addRatioRow(-lr, dlR);
  const a = dmL * dlR - dmR * dlL;
  const b = ml * dlR + dmL * lr - mr * dlL - dmR * ll;
  const c = ml * lr - mr * ll;
  if (a === 0) addRatioRow(-c, b);
  else {
    const discriminant = b * b - 4 * a * c;
    if (discriminant >= 0) {
      const root = Math.sqrt(discriminant);
      const q = -0.5 * (b + (b >= 0 ? root : -root));
      addRatioRow(q, a); addRatioRow(c, q);
    }
  }
  rows.sort((x, y) => x - y);

  const tryRow = (y: number): Vec2 | undefined => {
    let lo = 0, hi = 1;
    for (const [left, right] of [[ml + dmL * y, mr + dmR * y], [ll + dlL * y, lr + dlR * y]]) {
      if (left < 0 && right < 0) return undefined;
      if (left < 0) lo = Math.max(lo, -left / (right - left));
      else if (right < 0) hi = Math.min(hi, left / (left - right));
    }
    if (lo > hi) return undefined;
    return validAt((lo + hi) * 0.5, y) ?? validAt(lo, y) ?? validAt(hi, y);
  };
  for (let i = 1; i < rows.length; i++) {
    const seed = tryRow((rows[i - 1] + rows[i]) * 0.5) ?? tryRow(rows[i - 1]);
    if (seed) return seed;
  }
  return tryRow(1);
}

function weightedScalpPatch(u: number, v: number, du: number, dv: number, mask: number, surface: ScalpSurfaceConfig): number {
  const p = evalScalpSurface(u, v, surface).position;
  const pu = evalScalpSurface(u + du * 0.5, v, surface).position;
  const nextV = v + dv * 0.5;
  const pv = evalScalpSurface(u, nextV <= 1 ? nextV : v - dv * 0.5, surface).position;
  const ax = (pu.x - p.x) * 2, ay = (pu.y - p.y) * 2, az = (pu.z - p.z) * 2;
  const bx = (pv.x - p.x) * 2, by = (pv.y - p.y) * 2, bz = (pv.z - p.z) * 2;
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
  return Math.hypot(cx, cy, cz) * Math.max(mask, BRIDSON_MIN_MASK_FOR_RADIUS);
}

function forEachBridsonMidpoint(preset: HairPresetV2, visit: (u: number, v: number, mask: number) => void): void {
  const n = BRIDSON_AREA_GRID;
  const du = 1.0 / n;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * du;
      const v = (j + 0.5) * du;
      const mask = guideRootIsValid(preset, u, v);
      if (mask >= 0) visit(u, v, mask);
    }
  }
}

function estimateBridsonArea(preset: HairPresetV2, surface: ScalpSurfaceConfig): { area: number; authoredSeeds?: Vec2[] } {
  const n = BRIDSON_AREA_GRID;
  const du = 1.0 / n;
  let area = 0.0;
  forEachBridsonMidpoint(preset, (u, v, mask) => { area += weightedScalpPatch(u, v, du, du, mask, surface); });
  if (area > 0) return { area };

  // Use a local patch per valid seed as a starting estimate. Radius tuning uses the actual roots.
  const authoredSeeds = findBridsonSeeds(preset);
  const patchU = 1 / Math.max(n, preset.scalpFields.width);
  const patchV = 1 / Math.max(n, preset.scalpFields.height - 1);
  for (const { x: u, y: v } of authoredSeeds) {
    area += weightedScalpPatch(u, v, patchU, patchV, guideRootIsValid(preset, u, v), surface);
  }
  if (authoredSeeds.length > 0) area = Math.max(area, 1e-12);
  return { area, authoredSeeds };
}

/** Follicle-mask-weighted scalp area (m²) over the canonical UV square. */
export function estimateWeightedScalpArea(preset: HairPresetV2, surface: ScalpSurfaceConfig): number {
  return estimateBridsonArea(preset, surface).area;
}

class RootHash {
  private readonly cells = new Map<string, number[]>();
  constructor(private readonly cellSize: number) {}
  private key(x: number, y: number, z: number): string {
    return `${x},${y},${z}`;
  }
  insert(idx: number, p: Vec3): void {
    const k = this.key(Math.floor(p.x / this.cellSize), Math.floor(p.y / this.cellSize), Math.floor(p.z / this.cellSize));
    const list = this.cells.get(k);
    if (list) list.push(idx);
    else this.cells.set(k, [idx]);
  }
  /** Calls fn for every stored index within `range` cells of p. */
  forEachNear(p: Vec3, range: number, fn: (idx: number) => void): void {
    const cx = Math.floor(p.x / this.cellSize), cy = Math.floor(p.y / this.cellSize), cz = Math.floor(p.z / this.cellSize);
    for (let dz = -range; dz <= range; dz++)
      for (let dy = -range; dy <= range; dy++)
        for (let dx = -range; dx <= range; dx++) {
          const list = this.cells.get(this.key(cx + dx, cy + dy, cz + dz));
          if (list) for (const i of list) fn(i);
        }
  }
}

function runBridson(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig,
  baseRadius: number,
  seeds?: readonly Vec2[]
): GuideRootSample[] {
  const rng = new DeterministicRng((preset.seed ^ 0x5bd1e995) >>> 0);
  const roots: GuideRootSample[] = [];
  const active: number[] = [];
  const maxRadius = baseRadius / Math.sqrt(BRIDSON_MIN_MASK_FOR_RADIUS);
  const hash = new RootHash(maxRadius);
  const maxRoots = Math.max(64, Math.floor(preset.guideGeneration.guideCount) * 4);

  const tryAccept = (uIn: number, v: number): boolean => {
    if (roots.length >= maxRoots) return false;
    const u = uIn - Math.floor(uIn);
    const mask = guideRootIsValid(preset, u, v);
    if (mask < 0) return false;
    const position = evalScalpSurface(u, v, surface).position;
    const radius = baseRadius / Math.sqrt(Math.max(mask, BRIDSON_MIN_MASK_FOR_RADIUS));
    let conflict = false;
    hash.forEachNear(position, 1, (i) => {
      if (conflict) return;
      const q = roots[i];
      if (dist3(position, q.position) < 0.5 * (radius + q.radius)) conflict = true;
    });
    if (conflict) return false;
    roots.push({ u, v, position, radius });
    hash.insert(roots.length - 1, position);
    active.push(roots.length - 1);
    return true;
  };

  const expand = (): void => {
    while (active.length > 0 && roots.length < maxRoots) {
      const ai = rng.nextInt(active.length);
      const base = roots[active[ai]];
      const sp = evalScalpSurface(base.u, base.v, surface);
      let spawned = false;
      for (let k = 0; k < BRIDSON_ATTEMPTS; k++) {
        const d = rng.nextRange(base.radius, 2.0 * base.radius);
        const ang = rng.nextRange(0.0, 2.0 * Math.PI);
        const su = Math.cos(ang) * d;
        const sv = Math.sin(ang) * d;
        const cand: Vec3 = {
          x: sp.position.x + sp.tangentU.x * su + sp.tangentV.x * sv,
          y: sp.position.y + sp.tangentU.y * su + sp.tangentV.y * sv,
          z: sp.position.z + sp.tangentU.z * su + sp.tangentV.z * sv,
        };
        const uv = worldToScalpUv(cand, surface);
        if (tryAccept(uv.x, uv.y)) {
          spawned = true;
          break;
        }
      }
      if (!spawned) {
        active[ai] = active[active.length - 1];
        active.pop();
      }
    }
  };

  if (seeds) {
    for (const { x: u, y: v } of seeds) if (tryAccept(u, v)) expand();
  }
  // Jittered seed grid so disconnected islands (sideburns, nape) each get a seed.
  const g = BRIDSON_SEED_GRID;
  for (let j = g - 1; j >= 0; j--) {
    for (let i = 0; i < g; i++) {
      const u = (i + rng.nextFloat()) / g;
      const v = (j + rng.nextFloat()) / g;
      if (tryAccept(u, v)) expand();
    }
  }
  return roots;
}

/** Removes the root with the smallest normalised nearest-neighbour gap until `target` remain. */
function thinToCount<T extends { position: Vec3; radius: number }>(roots: T[], target: number): T[] {
  const alive = roots.map(() => true);
  let count = roots.length;
  while (count > target) {
    let worst = -1;
    let worstGap = Infinity;
    for (let i = 0; i < roots.length; i++) {
      if (!alive[i]) continue;
      let gap = Infinity;
      for (let j = 0; j < roots.length; j++) {
        if (i === j || !alive[j]) continue;
        const d = dist3(roots[i].position, roots[j].position) / (0.5 * (roots[i].radius + roots[j].radius));
        if (d < gap) gap = d;
      }
      if (gap < worstGap) {
        worstGap = gap;
        worst = i;
      }
    }
    if (worst < 0) break;
    alive[worst] = false;
    count--;
  }
  return roots.filter((_, i) => alive[i]);
}

export function sampleGuideRootsBridson(preset: HairPresetV2, surface: ScalpSurfaceConfig): GuideRootSample[] {
  const target = Math.max(1, Math.floor(preset.guideGeneration.guideCount));
  const { area, authoredSeeds } = estimateBridsonArea(preset, surface);
  if (area <= 0) return [];

  const baseRadius = Math.sqrt((BRIDSON_PACKING * area) / target);
  let radius = baseRadius;
  let best: GuideRootSample[] | null = null;
  let largest: GuideRootSample[] = [];
  let seeds = authoredSeeds;

  for (let run = 0; run < BRIDSON_MAX_TUNING_RUNS; run++) {
    let roots = runBridson(preset, surface, radius, seeds);
    if (roots.length === 0 && !seeds) {
      // The area grid can hit a band that the jittered seed grid misses.
      const midpointSeeds: Vec2[] = [];
      forEachBridsonMidpoint(preset, (u, v) => midpointSeeds.push({ x: u, y: v }));
      seeds = midpointSeeds;
      roots = runBridson(preset, surface, radius, seeds);
    }
    if (roots.length > largest.length) largest = roots;
    if (roots.length >= target && (best === null || roots.length < best.length)) best = roots;
    if (roots.length >= target && roots.length <= Math.ceil(target * 1.05)) break;
    const ratio = roots.length > 0 ? roots.length / (target * 1.02) : 0.25;
    radius *= Math.sqrt(Math.max(ratio, 0.25));
  }

  // If tuning never reached the target the mask has too little valid area; return what fits.
  const roots = best ? thinToCount(best, target) : largest;
  // Append the independent row after thinning to preserve the base roots and guide RNG order.
  const row = resolveHairlineRow(preset.guideGeneration);
  return row ? roots.concat(frontHairlineRoots(preset, surface, row, baseRadius, target)) : roots;
}

interface ResolvedCrownWhorl {
  center: Vec3;
  inner: number;
  outer: number;
  cosT: number;
  sinT: number;
  liftScale: number;
}

function resolveCrownWhorl(gen: GuideGenerationConfig, surface: ScalpSurfaceConfig): ResolvedCrownWhorl | null {
  const cw = gen.crownWhorl;
  if (!cw || !(cw.radius > 0)) return null;
  const turn = ((cw.turnDeg ?? 0.0) * Math.PI) / 180.0;
  return {
    center: evalScalpSurface(cw.u, cw.v, surface).position,
    inner: Math.min(Math.max(cw.innerRadius ?? 0.0, 0.0), cw.radius * 0.999),
    outer: cw.radius,
    cosT: Math.cos(turn),
    sinT: Math.sin(turn),
    liftScale: cw.liftScale ?? 1.0,
  };
}

function crownWhorlWeight(w: ResolvedCrownWhorl, p: Vec3): number {
  const dx = p.x - w.center.x, dy = p.y - w.center.y, dz = p.z - w.center.z;
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (distance >= w.outer) return 0.0;
  if (distance <= w.inner) return 1.0;
  const t = (distance - w.inner) / (w.outer - w.inner);
  return 1.0 - t * t * (3.0 - 2.0 * t);
}

/** Field direction f (unit, tangent at normal n) turned toward the whorl's outward spiral at point p. */
function crownWhorlFlow(w: ResolvedCrownWhorl, p: Vec3, n: Vec3, f: Vec3): Vec3 {
  const weight = crownWhorlWeight(w, p);
  if (!(weight > 0.0)) return f;
  let dx = p.x - w.center.x, dy = p.y - w.center.y, dz = p.z - w.center.z;
  const dn = dx * n.x + dy * n.y + dz * n.z;
  dx -= n.x * dn; dy -= n.y * dn; dz -= n.z * dn;
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (len < 1e-9) return f;
  dx /= len; dy /= len; dz /= len;
  // Outward direction turned about n: r cos + (n x r) sin.
  const rx = dx * w.cosT + (n.y * dz - n.z * dy) * w.sinT;
  const ry = dy * w.cosT + (n.z * dx - n.x * dz) * w.sinT;
  const rz = dz * w.cosT + (n.x * dy - n.y * dx) * w.sinT;
  const align = f.x * rx + f.y * ry + f.z * rz;
  // Front side yields: no pull from ~127 degrees apart (outward against the field), full from 90 degrees, so the hair combed back from the hairline passes over the whorl instead of turning sideways across it (a 90-degree band showed at half pull).
  const pull = weight * smoothstep(-0.6, 0.0, align);
  if (!(pull > 0.0)) return f;
  // Rotate f about n toward r by pull * (signed angle f -> r); n x f is the in-plane perpendicular.
  const nfx = n.y * f.z - n.z * f.y, nfy = n.z * f.x - n.x * f.z, nfz = n.x * f.y - n.y * f.x;
  const theta = Math.atan2(nfx * rx + nfy * ry + nfz * rz, align) * pull;
  const c = Math.cos(theta), s = Math.sin(theta);
  return normalize3({ x: f.x * c + nfx * s, y: f.y * c + nfy * s, z: f.z * c + nfz * s });
}

/**
 * Drape: removes `drape` of a downward comb direction's horizontal component toward the head's vertical axis (through
 * the scalp centre). Above the skull's widest point the downward comb points outward and is unchanged; below it the
 * skull turns under and the strand falls instead of wrapping inward.
 */
export function drapeFlow(dir: Vec3, p: Vec3, surface: ScalpSurfaceConfig, drape: number): Vec3 {
  // Only a clearly downward comb drapes: a level comb (flowX only, or a whorl) has dir.y ~ 0 and keeps its course.
  const k = drape * smoothstep(DRAPE_DOWN_START, DRAPE_DOWN_FULL, -dir.y);
  if (k <= 0) return dir;
  const ox = p.x - surface.center.x;
  const oz = p.z - surface.center.z;
  const ol = Math.hypot(ox, oz);
  if (ol < 1e-6) return dir;
  const hx = ox / ol;
  const hz = oz / ol;
  const outward = dir.x * hx + dir.z * hz;
  if (outward >= 0) return dir;
  return normalize3({ x: dir.x - k * outward * hx, y: dir.y, z: dir.z - k * outward * hz });
}

/** Downward share of the comb direction (-dir.y) where drape starts and reaches full strength. */
export const DRAPE_DOWN_START = 0.05;
export const DRAPE_DOWN_FULL = 0.25;

export function generateBaseGuides(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig
): CompiledGuideCurve[] {
  const gen = preset.guideGeneration;
  const segs = Math.max(2, Math.floor(gen.segmentsPerGuide));
  const rng = new DeterministicRng(preset.seed);

  const guides: CompiledGuideCurve[] = [];
  // Blue-noise roots replace the old uniform rejection sampler, which clumped and left gaps
  // (random clumps and gaps between neighbouring roots).
  const roots = sampleGuideRootsBridson(preset, surface);
  const whorl = resolveCrownWhorl(gen, surface);

  for (const root of roots) {
    const u = root.u;
    const v = root.v;
    const field = sampleScalpFields(preset.scalpFields, u, v);
    const sp = evalScalpSurface(u, v, surface);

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
    const drape = clamp01(gen.drape ?? 0);
    const gravityFactor = gen.gravity * (1.0 - clamp01(gen.stiffness));
    const rootLift = whorl
      ? field.lift * (1.0 + (whorl.liftScale - 1.0) * crownWhorlWeight(whorl, sp.position))
      : field.lift;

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

      let tanDir: Vec3 = {
        x: curSp.tangentU.x * flowX + curSp.tangentV.x * flowY,
        y: curSp.tangentU.y * flowX + curSp.tangentV.y * flowY,
        z: curSp.tangentU.z * flowX + curSp.tangentV.z * flowY,
      };
      if (whorl) tanDir = crownWhorlFlow(whorl, curr, curSp.normal, tanDir);
      if (drape > 0) tanDir = drapeFlow(tanDir, curr, surface, drape);

      // Smoothly decaying root lift (strong near root, relaxes along strand)
      const oneMinusT = 1.0 - t;
      const liftFalloff = gen.liftFalloff ?? 0;
      const liftWeight = liftFalloff > 0
        ? rootLift * Math.pow(oneMinusT, liftFalloff)
        : rootLift * oneMinusT * oneMinusT;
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
      rootRadius: root.radius,
      ...(root.isHairlineRow ? { isHairlineRow: true } : {}),
      parentIndex: -1,
      points,
    });
  }

  return guides;
}

const SHORT_LOCK_SEED_SALT = 0x5ec7105b;

/** A curve whose height the short-lock stage set (a lock or a swept row guide): no guide shell, no shell excess. */
function isStageShaped(g: CompiledGuideCurve): boolean {
  return g.usesGuidePath === true || g.authoredGuide !== undefined || g.isShortLock === true || g.isSweptRow === true;
}

/**
 * Short-lock stage (ShortLockStageConfig): main-lock guides thinned to lockCount, each kept root regrown as a lock.
 * Hairline-row guides are regrown along the same sweep field unless keepRow is set. Fade-zone guides and the order of
 * everything kept are unchanged.
 */
export function generateShortLocks(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig,
  guides: readonly CompiledGuideCurve[],
): CompiledGuideCurve[] {
  const sl = resolveShortLockStage(preset);
  if (!sl) return guides.slice();
  const threshold = preset.ribbonStyle.lengthLayerThreshold;
  // Hairline-row guides are never locks: they keep their protected row (child-root limits, no InnerMass).
  const isMain = (g: CompiledGuideCurve) => !g.isHairlineRow && g.targetLength >= threshold && g.points.length >= 2;
  const main = guides
    .map((g, i) => ({ i, position: g.points[0], radius: g.rootRadius }))
    .filter((c) => isMain(guides[c.i]));
  const sweepRow = sl.keepRow !== true;
  if (main.length === 0 && !(sweepRow && guides.some((g) => g.isHairlineRow === true && g.points.length >= 2))) return guides.slice();
  const keep = new Set(main.length > 0 ? thinToCount(main, Math.floor(sl.lockCount)).map((c) => c.i) : []);
  // A lock covers the scalp of the guides it replaces: its blue-noise radius grows by sqrt(area share).
  const areaShare = keep.size > 0 ? main.length / keep.size : 1;
  const radiusScale = Math.sqrt(areaShare);

  const segs = Math.max(2, Math.floor(preset.guideGeneration.segmentsPerGuide));
  const rng = new DeterministicRng((preset.seed ^ SHORT_LOCK_SEED_SALT) >>> 0);
  const whorl = evalScalpSurface(sl.sweep?.u ?? 0, sl.sweep?.v ?? 0, surface).position;
  const turn = ((sl.sweep?.turnDeg ?? 0) * Math.PI) / 180;
  const lengthScale = sl.lengthScale > 0 ? sl.lengthScale : 1;
  // Omitted lift or sweep fields read as 0, as the C# struct defaults do.
  const lift = { fringe: sl.lift?.fringe ?? 0, crown: sl.lift?.crown ?? 0, nape: sl.lift?.nape ?? 0, bend: clamp01(sl.lift?.bend ?? 0) };
  const out: CompiledGuideCurve[] = [];
  let dropped = 0;
  const emit = (c: CompiledGuideCurve) => {
    out.push(dropped > 0 ? { ...c, childRngSkip: (c.childRngSkip ?? 0) + dropped } : c);
    dropped = 0;
  };
  for (let gi = 0; gi < guides.length; gi++) {
    const g = guides[gi];
    const isRow = sweepRow && g.isHairlineRow === true && g.points.length >= 2;
    if (!isMain(g) && !isRow) { emit(g); continue; }
    if (!isRow && !keep.has(gi)) { dropped++; continue; }
    const rYaw = rng.nextFloat();
    const rPitch = rng.nextFloat();
    const seed = isRow ? g.seed : rng.nextFloat();
    const sp = evalScalpSurface(g.rootUv.x, g.rootUv.y, surface);
    const n0 = sp.normal;
    // Outward from the whorl in the root's tangent plane (the guide's first segment at the whorl itself).
    let r = sub3(g.points[0], whorl);
    r = sub3(r, scale3(n0, dot3(r, n0)));
    if (len3(r) < 1e-6) {
      r = sub3(g.points[1], g.points[0]);
      r = sub3(r, scale3(n0, dot3(r, n0)));
    }
    // A root on the whorl with a guide leaving straight out: the scalp's own tangent (never the normal).
    if (len3(r) < 1e-6) r = sp.tangentV;
    r = normalize3(r);
    const yaw = turn + ((rYaw - 0.5) * 2 * sl.jitterDeg * Math.PI) / 180;
    r = normalize3(add3(scale3(r, Math.cos(yaw)), scale3(cross3(n0, r), Math.sin(yaw))));
    // Region by root and sweep: the front of the head (scalp normal facing forward) with a sweep that is not running
    // back = fringe, the forehead included, where the sweep runs down it; the back of the head (normal facing back)
    // with a sweep running down = nape; the rest = crown. On top of the head a forward sweep is crown hair running
    // toward the fringe.
    const halfAngle = sl.lift?.fringeHalfAngle ?? 0;
    const aroundDeg = (Math.atan2(Math.abs(n0.x), n0.z) * 180) / Math.PI;
    const wFringe = smoothstep(0.25, 0.6, n0.z) * smoothstep(-0.2, 0.3, r.z)
      * (halfAngle > 0 ? 1 - smoothstep(halfAngle, halfAngle + 20, aroundDeg) : 1);
    const wNape = smoothstep(0.2, 0.8, -r.y) * smoothstep(0.1, 0.4, -n0.z) * (1 - wFringe);
    const pitchDeg = lift.fringe * wFringe + lift.nape * wNape + lift.crown * (1 - wFringe - wNape)
      + (rPitch - 0.5) * sl.jitterDeg;
    const pitch0 = (pitchDeg * Math.PI) / 180;
    // Shell height for this root (blended like lift); <= 0 or absent = no shell.
    const shellH = sl.height
      ? (sl.height.fringe ?? 0) * wFringe + (sl.height.nape ?? 0) * wNape + (sl.height.crown ?? 0) * (1 - wFringe - wNape)
      : 0;
    // The guide's own length after the modifier stack (a cut or trim plane shortens it), not the raw length field.
    // A row guide keeps its own length (lengthScale sizes the locks).
    const ds = (arcLength(g.points) * (isRow ? 1 : lengthScale)) / segs;

    const points: Vec3[] = new Array(segs + 1);
    let curr = g.points[0];
    points[0] = curr;
    for (let s = 1; s <= segs; s++) {
      // The last segment takes the full bend.
      const t = (s - 1) / (segs - 1);
      const uv = worldToScalpUv(curr, surface);
      const here = evalScalpSurface(uv.x, uv.y, surface);
      const n = here.normal;
      // The sweep carried along: the root direction laid into the local tangent plane.
      let rl = sub3(r, scale3(n, dot3(r, n)));
      if (sl.sweep?.useScalpFlow) {
        const field = sampleScalpFields(preset.scalpFields, uv.x, uv.y);
        const flow = add3(scale3(here.tangentU, field.flowX), scale3(here.tangentV, field.flowY));
        if (len3(flow) > 1e-6) {
          rl = add3(scale3(flow, Math.cos(yaw)), scale3(cross3(n, flow), Math.sin(yaw)));
        }
      }
      const laid = len3(rl) > 1e-6;
      rl = laid ? normalize3(rl) : r;
      let pitch = pitch0 * (1 - lift.bend * t);
      if (shellH > 0) {
        // Height above the scalp along its normal: full pitch below half the shell height, zero at it, and back down
        // (at most half the pitch) above it.
        const h = dot3(sub3(curr, here.position), n);
        pitch *= Math.max(-0.5, Math.min(1, (shellH - h) / (0.5 * shellH)));
      }
      let dir = add3(scale3(rl, Math.cos(pitch)), scale3(n, Math.sin(pitch)));
      // The sweep runs along the local normal here (rl is not in the tangent plane): keep the step at ds.
      if (!laid) dir = normalize3(dir);
      curr = add3(curr, scale3(dir, ds));
      points[s] = curr;
    }
    if (isRow) {
      emit({ ...g, rootScalpNormal: n0, isSweptRow: true, points });
      continue;
    }
    emit({
      rootUv: { x: g.rootUv.x, y: g.rootUv.y },
      rootScalpNormal: n0,
      seed,
      targetLength: g.targetLength,
      clumpDensity: g.clumpDensity,
      rootRadius: g.rootRadius * radiusScale,
      parentIndex: -1,
      isShortLock: true,
      areaShare,
      // The ledge is the undercut's edge: a fringe lock runs on over the hairline (its allowance grows as 1 / (1 - wFringe)).
      points: typeof sl.ledge === "number" && sl.ledge >= 0 && wFringe < 1
        ? endLockAtLedge(preset, surface, points, sl.ledge / (1 - wFringe), ds) : points,
    });
  }
  return out;
}

/**
 * A lock that leaves the main-lock zone ends ledge past the last point still inside it (arc length along the lock),
 * resampled to its own point count. Never shorter than one step (minStep), so a lock rooted on the zone edge keeps a
 * card to mesh. A lock that stays in the zone, or ends within ledge of leaving it, is returned unchanged.
 */
function endLockAtLedge(preset: HairPresetV2, surface: ScalpSurfaceConfig, points: Vec3[], ledge: number, minStep: number): Vec3[] {
  let arc = 0;
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist3(points[i - 1], points[i]);
  for (let i = 1; i < points.length; i++) {
    if (!pointInMainLockZone(preset, surface, points[i])) {
      const cut = Math.max(arc + ledge, minStep);
      return cut < total ? resamplePolyline(arcPrefix(points, cut), points.length) : points;
    }
    arc += dist3(points[i - 1], points[i]);
  }
  return points;
}

function sub3(a: Vec3, b: Vec3): Vec3 { return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }; }
function add3(a: Vec3, b: Vec3): Vec3 { return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }; }
function scale3(a: Vec3, k: number): Vec3 { return { x: a.x * k, y: a.y * k, z: a.z * k }; }
function dot3(a: Vec3, b: Vec3): number { return a.x * b.x + a.y * b.y + a.z * b.z; }
function len3(a: Vec3): number { return Math.sqrt(dot3(a, a)); }
function cross3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

/** Child strands of a lock lie under it: every point past the root sinks by sink along the head SDF gradient (ramped in over the first fifth). */
function sinkUnderLock(points: readonly Vec3[], headSdf: HeadSdfConfig, sink: number): Vec3[] {
  const n = points.length;
  return points.map((p, i) => {
    if (i === 0) return { ...p };
    const w = Math.min(1, i / Math.max(1, 0.2 * (n - 1)));
    const gr = evalHeadSdf(p, headSdf, LAYER_STACK_GRADIENT_EPS).gradient;
    return { x: p.x - gr.x * sink * w, y: p.y - gr.y * sink * w, z: p.z - gr.z * sink * w };
  });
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
    const lPts = leaderSnapshots.get(nearestLeader)!;
    const falloff = (1.0 - nearestDist / radius) * clumpDirectionFactor(g.points, lPts, mod.directionPower ?? 0);
    if (falloff <= 0) continue;
    if (mod.arcPairing === true && g.points.length !== lPts.length) {
      // AET-64: unequal point counts pair by normalized arc fraction, so a lock with more points than its leader
      // is pulled toward the matching place on the leader's path (not the leader's same-index point) along its whole
      // length. The arc is taken before the loop moves any point. Equal counts keep the index path below, bit for bit.
      const arc = guideArc(g.points), total = Math.max(arc[arc.length - 1], 1e-12);
      for (let pIdx = 1; pIdx < g.points.length; pIdx++) {
        const t = arc[pIdx] / total;
        const l = pointOnGuide(lPts, t);
        const w = clamp01(mod.strength * falloff * g.clumpDensity * Math.pow(t, tightness));
        g.points[pIdx] = {
          x: g.points[pIdx].x + (l.x - g.points[pIdx].x) * w,
          y: g.points[pIdx].y + (l.y - g.points[pIdx].y) * w,
          z: g.points[pIdx].z + (l.z - g.points[pIdx].z) * w,
        };
      }
      continue;
    }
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

/** Clump direction factor: 1 when power is 0, else max(0, cos)^power between the two root-to-tip chords. */
export function clumpDirectionFactor(a: readonly Vec3[], b: readonly Vec3[], power: number): number {
  if (!(power > 0) || a.length < 2 || b.length < 2) return 1;
  const ax = a[a.length - 1].x - a[0].x, ay = a[a.length - 1].y - a[0].y, az = a[a.length - 1].z - a[0].z;
  const bx = b[b.length - 1].x - b[0].x, by = b[b.length - 1].y - b[0].y, bz = b[b.length - 1].z - b[0].z;
  const la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz);
  if (la < 1e-12 || lb < 1e-12) return 1;
  return Math.pow(Math.max(0, (ax * bx + ay * by + az * bz) / (la * lb)), power);
}

function applyCutModifier(
  guides: CompiledGuideCurve[],
  mod: CutModifierConfig,
  rng: DeterministicRng
): void {
  const minS = clamp01(mod.minLengthScale);
  const maxS = Math.max(minS, clamp01(mod.maxLengthScale));
  const hasPlane = typeof mod.tipTrimPlaneY === "number" && Number.isFinite(mod.tipTrimPlaneY) && mod.planeAfterCollision !== true;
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

/** Removes `k` of the part of `d` along unit normal `n` (flattenToScalp). k = 0 returns d unchanged. */
function flattenAlong(d: Vec3, n: Vec3, k: number): Vec3 {
  if (!(k > 0)) return d;
  const s = (d.x * n.x + d.y * n.y + d.z * n.z) * Math.min(k, 1);
  return { x: d.x - n.x * s, y: d.y - n.y * s, z: d.z - n.z * s };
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
      const d = flattenAlong(
        {
          x: f.normal.x * cn + f.binormal.x * sn,
          y: f.normal.y * cn + f.binormal.y * sn,
          z: f.normal.z * cn + f.binormal.z * sn,
        },
        g.rootScalpNormal,
        mod.flattenToScalp ?? 0
      );
      g.points[i] = { x: g.points[i].x + d.x, y: g.points[i].y + d.y, z: g.points[i].z + d.z };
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
      const d = flattenAlong(
        {
          x: (f.normal.x * jn + f.binormal.x * jb) * mod.amplitude * env,
          y: (f.normal.y * jn + f.binormal.y * jb) * mod.amplitude * env,
          z: (f.normal.z * jn + f.binormal.z * jb) * mod.amplitude * env,
        },
        g.rootScalpNormal,
        mod.flattenToScalp ?? 0
      );
      g.points[i] = { x: g.points[i].x + d.x, y: g.points[i].y + d.y, z: g.points[i].z + d.z };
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
      const d = flattenAlong({ x: dx * amp, y: dy * amp, z: dz * amp }, g.rootScalpNormal, mod.flattenToScalp ?? 0);
      g.points[i] = { x: p.x + d.x, y: p.y + d.y, z: p.z + d.z };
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
  const firstRow = guides.findIndex(guide => guide.isHairlineRow === true);
  if (firstRow >= 0) {
    // Clump leader selection depends on the whole input, and other modifiers consume RNG in guide order.
    applyGuideModifiers(guides.slice(0, firstRow), modifiers, baseSeed);
    applyGuideModifiers(guides.slice(firstRow), modifiers, baseSeed);
  } else {
    applyGuideModifiers(guides, modifiers, baseSeed);
  }
}

function applyGuideModifiers(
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
function arcLength(pts: readonly Vec3[]): number {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist3(pts[i - 1], pts[i]);
  return total;
}

/**
 * Shorten about the root. Every segment retains its tangent and receives the same
 * fraction of its length, including across tight bends and at the no-trim limit.
 */
function trimToArcLength(pts: readonly Vec3[], target: number): Vec3[] {
  const total = arcLength(pts);
  if (!total || target >= total) return pts.map(p => ({ ...p }));
  const k = Math.max(0, target) / total;
  const root = pts[0];
  return pts.map(p => ({
    x: root.x + (p.x - root.x) * k,
    y: root.y + (p.y - root.y) * k,
    z: root.z + (p.z - root.z) * k,
  }));
}

/**
 * Step 3b: child cards per guide (AET-27 coverage). Mirrors GenerateChildCards in
 * AetherStrandUniversalCompiler.cs. Runs after the modifier stack (children inherit the final
 * guide shape) and before the shell clamp and SDF push-out (same robustness). Own RNG stream, so
 * guides are identical with or without children. Every child draws 4 numbers whether or not its
 * root is accepted, so one rejection never shifts the others.
 */
/**
 * Rigid copy of a guide's shape at a new root, turned by the minimal rotation from the guide's scalp
 * normal to the new root's (guide interpolation in the local scalp frame). Also returns the largest
 * distance between a copied point and the guide point it came from.
 */
function rigidCopyAtRoot(
  g: CompiledGuideCurve,
  root: Vec3,
  nc: Vec3
): { copy: Vec3[]; maxOffset: number } {
  const n = g.points.length;
  const ng = g.rootScalpNormal;
  const axis: Vec3 = {
    x: ng.y * nc.z - ng.z * nc.y,
    y: ng.z * nc.x - ng.x * nc.z,
    z: ng.x * nc.y - ng.y * nc.x,
  };
  const sinT = Math.hypot(axis.x, axis.y, axis.z);
  const cosT = Math.max(-1, Math.min(1, ng.x * nc.x + ng.y * nc.y + ng.z * nc.z));
  const kx = sinT > 1e-6 ? axis.x / sinT : 0;
  const ky = sinT > 1e-6 ? axis.y / sinT : 0;
  const kz = sinT > 1e-6 ? axis.z / sinT : 0;
  const copy: Vec3[] = new Array(n);
  let maxOffset = 0;
  for (let i = 0; i < n; i++) {
    let rx = g.points[i].x - g.points[0].x;
    let ry = g.points[i].y - g.points[0].y;
    let rz = g.points[i].z - g.points[0].z;
    if (sinT > 1e-6) {
      const kd = kx * rx + ky * ry + kz * rz;
      const cx = ky * rz - kz * ry;
      const cy = kz * rx - kx * rz;
      const cz = kx * ry - ky * rx;
      const nx = rx * cosT + cx * sinT + kx * kd * (1 - cosT);
      const ny = ry * cosT + cy * sinT + ky * kd * (1 - cosT);
      const nz = rz * cosT + cz * sinT + kz * kd * (1 - cosT);
      rx = nx; ry = ny; rz = nz;
    }
    copy[i] = { x: root.x + rx, y: root.y + ry, z: root.z + rz };
    maxOffset = Math.max(maxOffset, dist3(copy[i], g.points[i]));
  }
  return { copy, maxOffset };
}

export function generateChildCards(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig,
  guides: readonly CompiledGuideCurve[],
  preparePoints?: (points: Vec3[], parent: CompiledGuideCurve) => Vec3[]
): CompiledGuideCurve[] {
  const cfg = preset.childCards;
  const children: CompiledGuideCurve[] = [];
  if (!cfg || (cfg.mainCount <= 0 && cfg.fadeCount <= 0)) return children;

  const rng = new DeterministicRng((preset.seed ^ 0xc417d5ed) >>> 0);
  const threshold = preset.ribbonStyle.lengthLayerThreshold;
  const tipClump = clamp01(cfg.tipClump);
  const jitter = clamp01(cfg.lengthJitter);
  const rootOffset = preset.guideGeneration.rootOffset;
  const row = resolveHairlineRow(preset.guideGeneration);
  const clean = lockCleanShare(preset);

  for (let gi = 0; gi < guides.length; gi++) {
    const g = guides[gi];
    const n = g.points.length;
    // Slots of main-lock guides the short-lock stage dropped before this one (4 draws each, as below).
    for (let k = 0; k < (g.childRngSkip ?? 0) * Math.max(0, cfg.mainCount) * 4; k++) rng.nextFloat();
    // Clean locks: a main-lock guide keeps only the unmerged share of its children (its card widens instead).
    // Every slot still draws its 4 numbers, so merging never shifts the roots of later children (fade ones included).
    const slots = g.targetLength < threshold ? cfg.fadeCount : g.authoredGuide ? Math.round(cfg.mainCount * g.authoredGuide.strands) : cfg.mainCount;
    const count = g.targetLength < threshold ? cfg.fadeCount : Math.round(slots * (1 - clean));
    if (slots <= 0 || n < 2) continue;

    const gsp = evalScalpSurface(g.rootUv.x, g.rootUv.y, surface);
    const phase = g.seed * 2 * Math.PI;
    const parentFade = g.targetLength < threshold;
    const parentArc = arcLength(g.points);

    for (let k = 0; k < slots; k++) {
      const rAngle = rng.nextFloat();
      const rDist = rng.nextFloat();
      const rLen = rng.nextFloat();
      const childSeed = rng.nextFloat();
      if (k >= count) continue; // merged into the guide's card

      // Evenly spread around the guide (jitter within +/-40% of a slot); distance area-uniform over
      // an annulus from 0.5 to 1 x spread x radius, so children do not stack on the guide.
      const ang = phase + (2 * Math.PI * (k + 0.5 + (rAngle - 0.5) * 0.8)) / count;
      const dist = cfg.spread * g.rootRadius * Math.sqrt(0.25 + 0.75 * rDist);
      const ca = Math.cos(ang) * dist;
      const sa = Math.sin(ang) * dist;
      const cand: Vec3 = {
        x: gsp.position.x + gsp.tangentU.x * ca + gsp.tangentV.x * sa,
        y: gsp.position.y + gsp.tangentU.y * ca + gsp.tangentV.y * sa,
        z: gsp.position.z + gsp.tangentU.z * ca + gsp.tangentV.z * sa,
      };
      const uv = worldToScalpUv(cand, surface);
      const childMask = rootIsValid(preset, uv.x, uv.y);
      if (childMask < 0) continue;
      // A child takes its parent's layer and width, so it must not root across the main-lock / fade
      // boundary: that would start a full-width lock inside the authored fade (or a fade cap among the locks).
      const childFieldLength = sampleScalpFields(preset.scalpFields, uv.x, uv.y).length;
      if (g.isHairlineRow && row && (childMask < row.mask
        || !hairlineAllowsRoot(uv.x, childFieldLength, preset.ribbonStyle, row))) continue;
      if ((childFieldLength < threshold) !== parentFade) continue;

      const csp = evalScalpSurface(uv.x, uv.y, surface);
      const childRoot: Vec3 = {
        x: csp.position.x + csp.normal.x * rootOffset,
        y: csp.position.y + csp.normal.y * rootOffset,
        z: csp.position.z + csp.normal.z * rootOffset,
      };

      // Rigid copy of the guide shape at the child root, turned by the minimal rotation from the
      // guide's scalp normal to the child's (guide interpolation in the local scalp frame), then
      // blended toward the guide toward the tip (smoothstep: no kink at either end). A rigid copy
      // keeps the guide's own bends, so it cannot fold (carrying the offset along Bishop frames did).
      const { copy, maxOffset } = rigidCopyAtRoot(g, childRoot, csp.normal);

      // Convergence must not turn the child back on itself. Along the strand the child moves at about
      // g' - w' * d (g' = guide arc per unit t, d = child-to-guide offset, w' <= 1.5 x clump for
      // smoothstep), so a root offset large against a short guide reverses it. Cap the clump per child
      // so w' * |d| stays at or below half the guide's arc rate.
      const clump = maxOffset > 1e-8 ? Math.min(tipClump, parentArc / (3 * maxOffset)) : tipClump;
      const pts: Vec3[] = new Array(n);
      for (let i = 0; i < n; i++) {
        const w = clump * smoothstep(0, 1, i / (n - 1));
        const c = copy[i];
        pts[i] = {
          x: c.x + (g.points[i].x - c.x) * w,
          y: c.y + (g.points[i].y - c.y) * w,
          z: c.z + (g.points[i].z - c.z) * w,
        };
      }

      children.push({
        rootUv: { x: uv.x, y: uv.y },
        rootScalpNormal: csp.normal,
        seed: childSeed,
        targetLength: g.targetLength, // keeps the parent's layer
        clumpDensity: g.clumpDensity,
        rootRadius: g.rootRadius,
        parentIndex: gi,
        ...(g.usesGuidePath?{usesGuidePath:true}:{}),
        // Length jitter is a share of the parent's arc length; the blended child can be longer than
        // its parent, so trim to an absolute target.
        points: trimToArcLength(preparePoints ? preparePoints(pts, g) : pts, parentArc * (1 - jitter * rLen)),
      });
    }
  }
  return children;
}

/**
 * The first `target` of a polyline's arc length (all of it when shorter): its points up to that arc
 * position plus the interpolated end point, so the cut follows the curve itself. Point count varies;
 * callers resample. (trimToArcLength scales about the root, which suits a lifted child but sinks a
 * curve that hugs the head: the scaled chord dips under it.)
 */
function arcPrefix(pts: readonly Vec3[], target: number): Vec3[] {
  const out: Vec3[] = [{ ...pts[0] }];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const sl = dist3(pts[i - 1], pts[i]);
    if (acc + sl >= target) {
      const a = sl > 1e-12 ? clamp01((target - acc) / sl) : 0;
      out.push({
        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * a,
        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * a,
        z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * a,
      });
      return out;
    }
    out.push({ ...pts[i] });
    acc += sl;
  }
  return out;
}

/** Iterations that lay an InnerMass point onto the head SDF (one linear step falls short where the
 * SDF is not a true distance: smooth unions, ellipsoids). */
const INNER_MASS_LAY_ITERATIONS = 4;
/** Laid InnerMass points sit this far (preset units, 1e-4 = 0.034 mm on Tobin) outside the push-out
 * margin, 1000x float32 SDF rounding, so both compilers agree that push-out leaves them alone (a point laid
 * exactly on the margin is inside it in one compiler and outside in the other). */
const INNER_MASS_LAY_CLEARANCE = 1e-4;
/** Central-difference step for the laying gradient. Laying moves a point up to the full lift height along
 * the gradient, so gradient noise is multiplied by that height; the default 1e-4 step leaves float32
 * gradients about 5e-4 rad off, 1e-3 cuts that tenfold on a head whose curvature radius is ~0.3. */
const INNER_MASS_LAY_GRADIENT_EPS = 1e-3;
/** Bisection steps that find where an InnerMass card leaves the main-lock zone. */
const INNER_MASS_EDGE_STEPS = 12;
/** An InnerMass card cut shorter than this share of its intended length is dropped: a stub that
 * short has near-zero segments and no stable frame. */
const INNER_MASS_MIN_SHARE = 0.1;
/** Golden angle (radians): successive sunflower-spiral roots over a short lock's disc. */
const INNER_MASS_GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** Cap on one short lock's InnerMass cards (keeps the C# int count from overflowing). */
const INNER_MASS_MAX_PER_LOCK = 65536;
/** Bisection steps that find how far an InnerMass ribbon edge may reach sideways before it leaves the
 * main-lock zone. 20 steps put the edge within half width / 2^20 (about 3e-8 web), below float32
 * position noise, so TS and C# agree where a midpoint test flips on rounding at the zone edge. */
const INNER_MASS_SIDE_STEPS = 20;
/** Outward probe spacing (preset units) when searching sideways for the first zone exit. 1e-3 is 0.34 mm on
 * Tobin, under one pixel of the coverage gate's camera (about 0.45 mm), so a fade strip the march can step
 * over is too narrow to show. Testing only the full-width endpoint skipped strips the edge re-enters past.
 * Probes sit at fixed distances from the centre line (not a share of the width), so a small width change
 * only adds or drops the last probe and the cap moves continuously. */
const INNER_MASS_SIDE_MARCH = 1e-3;
/** Fine probes per side: 256 x 1e-3 = 0.256 web (87 mm on Tobin), 7x the shipped InnerMass half width
 * (0.036). Past that, probes grow geometrically so work stays logarithmic in width for oversized presets. */
const INNER_MASS_SIDE_FINE = 256;
/** Each coarse probe is 5 % further out: reaching 1.1 web takes 30 more probes. A plain multiply, so TS and
 * C# hit the same distances bit for bit. */
const INNER_MASS_SIDE_GROWTH = 1.05;

/** True where main locks grow: a valid root and a length field at or above the layer threshold. */
function pointInMainLockZone(preset: HairPresetV2, surface: ScalpSurfaceConfig, p: Vec3): boolean {
  const uv = worldToScalpUv(p, surface);
  return (
    rootIsValid(preset, uv.x, uv.y) >= 0 &&
    sampleScalpFields(preset.scalpFields, uv.x, uv.y).length >= preset.ribbonStyle.lengthLayerThreshold
  );
}

/**
 * Largest full width an InnerMass ribbon may have at each point so both edges (point +- binormal *
 * width / 2) stay in the main-lock zone. The binormals are the meshed frames', so the cap holds for
 * the emitted vertices. Each side probes outward at fixed distances, then the full half width, to the first
 * sample outside the zone, then bisects between it and the last sample inside.
 */
function innerMassWidthCaps(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig,
  points: readonly Vec3[],
  binormals: readonly Vec3[],
  maxWidth: number
): number[] {
  const half = 0.5 * maxWidth;
  // A preset missing innerMass.widthScale gives NaN here; pass it through (invalid geometry, reported
  // downstream as before) instead of marching probes that never reach it. C# JSON reads a missing value as 0.
  if (!Number.isFinite(half)) return points.map(() => half);
  const caps: number[] = new Array(points.length);
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    let reach = half;
    for (const sign of [1, -1]) {
      const b = binormals[i];
      const at = (t: number): Vec3 => ({ x: p.x + b.x * sign * t, y: p.y + b.y * sign * t, z: p.z + b.z * sign * t });
      let lo = 0;
      let hi = -1;
      let t = 0;
      for (let k = 1; ; k++) {
        t = k <= INNER_MASS_SIDE_FINE ? k * INNER_MASS_SIDE_MARCH : t * INNER_MASS_SIDE_GROWTH;
        if (t >= half) break;
        if (!pointInMainLockZone(preset, surface, at(t))) {
          hi = t;
          break;
        }
        lo = t;
      }
      if (hi < 0) {
        if (pointInMainLockZone(preset, surface, at(half))) continue;
        hi = half;
      }
      for (let it = 0; it < INNER_MASS_SIDE_STEPS; it++) {
        const t = 0.5 * (lo + hi);
        if (pointInMainLockZone(preset, surface, at(t))) lo = t;
        else hi = t;
      }
      reach = Math.min(reach, lo);
    }
    caps[i] = 2 * reach;
  }
  return caps;
}

export function generateInnerMassCards(
  preset: HairPresetV2,
  surface: ScalpSurfaceConfig,
  headSdf: HeadSdfConfig,
  guides: readonly CompiledGuideCurve[]
): CompiledGuideCurve[] {
  const cfg = preset.innerMass;
  const out: CompiledGuideCurve[] = [];
  if (!cfg || cfg.perGuide <= 0) return out;

  const threshold = preset.ribbonStyle.lengthLayerThreshold;
  const rootOffset = preset.guideGeneration.rootOffset;
  const height = preset.guideGeneration.sdfMargin + INNER_MASS_LAY_CLEARANCE;
  const lengthScale = Math.max(cfg.lengthScale, 0);
  const inMainZone = (u: number, v: number): boolean =>
    rootIsValid(preset, u, v) >= 0 && sampleScalpFields(preset.scalpFields, u, v).length >= threshold;
  const pointInMainZone = (p: Vec3): boolean => pointInMainLockZone(preset, surface, p);

  for (let gi = 0; gi < guides.length; gi++) {
    const g = guides[gi];
    const n = g.points.length;
    // Only the regular clumps own the InnerMass layer. Boundary guides add contour coverage.
    if (g.isHairlineRow || g.targetLength < threshold || n < 2) continue;

    const gsp = evalScalpSurface(g.rootUv.x, g.rootUv.y, surface);
    // Length budget from the guide as it is meshed (after its shell clamp); the unclamped curve stays
    // the flow reference.
    const parentArc = arcLength(g.isShortLock ? g.points : clampSplineToGuideShell(g.points, surface, preset.guideShell, true).points);
    const want = lengthScale * parentArc;
    if (want <= 1e-9) continue;

    // A short lock lays the under-layer of every guide it replaced: perGuide x its area share, over its root disc.
    const share = g.isShortLock && (g.areaShare ?? 1) > 1 ? (g.areaShare as number) : 1;
    // Whole cards per guide on this path, as the C# int field holds it.
    const perWhole = Math.floor(cfg.perGuide);
    const count = share > 1 ? Math.max(perWhole, Math.min(Math.floor(perWhole * share + 0.5), INNER_MASS_MAX_PER_LOCK)) : cfg.perGuide;
    for (let k = 0; k < count; k++) {
      // Roots spread evenly around the guide, starting opposite its phase so they fall between children. Over a
      // lock's disc: a sunflower spiral (even area per root, centre included).
      const ang = share > 1
        ? g.seed * 2 * Math.PI + Math.PI + k * INNER_MASS_GOLDEN_ANGLE
        : g.seed * 2 * Math.PI + Math.PI + (2 * Math.PI * k) / cfg.perGuide;
      const dist = share > 1 ? cfg.spread * g.rootRadius * Math.sqrt((k + 0.5) / count) : cfg.spread * g.rootRadius;
      const ca = Math.cos(ang) * dist;
      const sa = Math.sin(ang) * dist;
      const cand: Vec3 = {
        x: gsp.position.x + gsp.tangentU.x * ca + gsp.tangentV.x * sa,
        y: gsp.position.y + gsp.tangentU.y * ca + gsp.tangentV.y * sa,
        z: gsp.position.z + gsp.tangentU.z * ca + gsp.tangentV.z * sa,
      };
      const uv = worldToScalpUv(cand, surface);
      if (!inMainZone(uv.x, uv.y)) continue;

      const csp = evalScalpSurface(uv.x, uv.y, surface);
      const root: Vec3 = {
        x: csp.position.x + csp.normal.x * rootOffset,
        y: csp.position.y + csp.normal.y * rootOffset,
        z: csp.position.z + csp.normal.z * rootOffset,
      };
      const { copy } = rigidCopyAtRoot(g, root, csp.normal);

      // Lay the copy onto the head at the push-out margin: same flow, no lift.
      const laid: Vec3[] = copy.map((q) => {
        let p = { x: q.x, y: q.y, z: q.z };
        for (let it = 0; it < INNER_MASS_LAY_ITERATIONS; it++) {
          const s = evalHeadSdf(p, headSdf, INNER_MASS_LAY_GRADIENT_EPS);
          const d = s.distance - height;
          p = { x: p.x - s.gradient.x * d, y: p.y - s.gradient.y * d, z: p.z - s.gradient.z * d };
        }
        return p;
      });

      // Stop at the main-lock zone edge (hairline, fade boundary): bisect the first segment that leaves it.
      let limit = arcLength(laid);
      let acc = 0;
      for (let i = 1; i < n; i++) {
        const a = laid[i - 1];
        const b = laid[i];
        const segLen = dist3(a, b);
        if (!pointInMainZone(b)) {
          let lo = 0;
          let hi = 1;
          for (let it = 0; it < INNER_MASS_EDGE_STEPS; it++) {
            const t = 0.5 * (lo + hi);
            const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
            if (pointInMainZone(q)) lo = t;
            else hi = t;
          }
          limit = acc + segLen * lo;
          break;
        }
        acc += segLen;
      }

      const target = Math.min(want, limit);
      if (target < INNER_MASS_MIN_SHARE * want) continue;

      // Laying collapses the lifted part of the copy, so points bunch: cut to the target, then
      // space the points evenly so every segment has a stable frame.
      const points = resamplePolyline(arcPrefix(laid, target), n);
      out.push({
        rootUv: { x: uv.x, y: uv.y },
        // Frames follow the surface the card lies on (the head SDF), not the scalp ellipsoid.
        rootScalpNormal: evalHeadSdf(points[0], headSdf, INNER_MASS_LAY_GRADIENT_EPS).gradient,
        seed: g.seed,
        targetLength: g.targetLength,
        clumpDensity: g.clumpDensity,
        rootRadius: g.rootRadius,
        parentIndex: gi,
        points,
      });
    }
  }
  return out;
}

function prepareHairPresetV2(
  preset: HairPresetV2,
  onCardFrames?: (curve: CompiledGuideCurve, frames: readonly RibbonFrame[]) => void
) {
  const surface = resolveCustomBlock(preset.useCustomScalpSurface, preset.scalpSurface, defaultWebBustScalpSurface);
  let headSdf = resolveCustomBlock(preset.useCustomHeadSdf, preset.headSdf, defaultWebBustHeadSdf);
  // Runtime-only query state is supplied by the outer custom block, never by headSdf JSON.
  if(headSdf.realHead||headSdf.exactRealHead||headSdf.solidRealHead)
    headSdf={...headSdf,realHead:undefined,exactRealHead:undefined,solidRealHead:undefined};
  if (preset.useCustomRealHead !== false && preset.realHead) headSdf = { ...headSdf, realHead: preset.realHead };
  const domeNormals = resolveCustomBlock(preset.useCustomDomeNormals, preset.domeNormals, defaultDomeNormalConfig);
  const gen = preset.guideGeneration;
  const style = preset.ribbonStyle;

  // Steps 1 & 2: Root spawn + Flow/Length/Lift spline synthesis
  const baseGuides = generateBaseGuides(preset, surface);

  // Step 3: Composable Modifier Stack
  applyModifierStack(baseGuides, preset.modifiers, preset.seed);
  // Step 3a: short-lock stage (off = the same array). Locks are grown after the modifiers: a lock is a clump itself.
  const guideConfig = preset.useLockGuides !== false ? preset.lockGuides : undefined;
  if(preset.useLockGuides===true&&!guideConfig)throw Error('useLockGuides requires lockGuides');
  const shortLocks = guideConfig ? null : resolveShortLockStage(preset);
  const guides = guideConfig
    ? baseGuides.filter(g=>g.isHairlineRow || g.targetLength<style.lengthLayerThreshold).concat(createLockGuides(preset,guideConfig,surface,headSdf))
    : shortLocks ? generateShortLocks(preset, surface, baseGuides) : baseGuides;
  if(guideConfig)interpolateHairlineRows(guides,guideConfig,surface);

  // Step 3b: child cards per guide (coverage)
  // Clamp the full child before shortening so the shell cannot change the trim length.
  let shellClampedPoints = 0;
  const children = generateChildCards(preset, surface, guides, (points, parent) => {
    // The lift sets a lock's height, not the guide shell, so its children skip the shell as the lock does.
    if (isStageShaped(parent)) return points;
    const result = clampSplineToGuideShell(points, surface, preset.guideShell, true);
    shellClampedPoints += result.clampedCount;
    return result.points;
  });
  if(guideConfig){
    interpolateGuideChildren(children,guides,guideConfig,preset.childCards?.tipClump??0);
    applyModifierStack(children.filter(g=>g.authoredGuide),preset.modifiers,preset.seed);
  }
  // Step 3c: InnerMass under-layer. It lies on the head: body capsules are collision only, never a lay surface.
  const layHeadSdf = headSdf.body && headSdf.body.length ? { ...headSdf, body: undefined } : headSdf;
  const innerMass = generateInnerMassCards(preset, surface, layHeadSdf, guides);
  const hemCut = preset.modifiers.find((m): m is CutModifierConfig => m.type === "cut" && m.enabled
    && m.planeAfterCollision === true && typeof m.tipTrimPlaneY === "number" && Number.isFinite(m.tipTrimPlaneY));
  const allCurves = guides.concat(children, innerMass);
  const innerStart = guides.length + children.length;
  const im = preset.innerMass;
  const childWidth = preset.childCards && preset.childCards.widthScale > 0 ? preset.childCards.widthScale : 1;
  const lockClean = lockCleanShare(preset);
  const lockBody = resolveLockBody(preset);
  const lockShade = resolveLockShade(preset);
  const sf = preset.scalpFields;
  const tipGrid = style.tipTaperGrid && style.tipTaperGrid.length === sf.width * sf.height ? style.tipTaperGrid : undefined;

  // Step 4 & 5: Guide-Shell silhouette clamp + Analytical Head SDF push-out
  let sdfPushedPoints = 0;
  let minControlPointSdf = Infinity;
  let maxBishopNormalStepDeg = 0.0;

  const cards: (RibbonCardInput & { frames: readonly RibbonFrame[] })[] = [];

  const shellExcess = preset.guideShell.clampStrength > 0
    ? (p: Vec3) => clampPointToGuideShell(p, surface, preset.guideShell).excess : undefined;
  for (let ci = 0; ci < allCurves.length; ci++) {
    const g = allCurves[ci];
    const curveMargin=gen.sdfMargin+(g.authoredGuide?.layer??0)*(guideConfig?.layerThickness??0);
    const isInner = ci >= innerStart;
    // Fade-cap thinning where the scalp paint carries the fade: dropped before the clamp and push-out.
    if (!curveMeshesCard(style, g, isInner)) continue;
    // InnerMass lies flat on the scalp: flat section, frames fully aligned to the scalp normal. Fade caps do
    // the same when ribbonStyle.fadeLayFlat is set.
    const layFlat = isInner || (style.fadeLayFlat === true && g.targetLength < style.lengthLayerThreshold);
    const alignBias = layFlat ? 1 : style.scalpAlignBias;
    // Guides are clamped here; children were clamped before their trim, and InnerMass lies on the
    // head, under the shell by construction.
    let shellPoints = g.points;
    const isLock = g.isShortLock === true;
    const isLockChild = !isInner && g.parentIndex >= 0 && guides[g.parentIndex].isShortLock === true;
    // Shaped by the short-lock stage (a lock, a swept row guide, or a child of either): the lift sets its height.
    const stageShaped = !isInner && (isStageShaped(g) || (g.parentIndex >= 0 && isStageShaped(guides[g.parentIndex])));
    if (g.parentIndex < 0 && !stageShaped) {
      const result = clampSplineToGuideShell(g.points, surface, preset.guideShell, true);
      shellPoints = result.points;
      shellClampedPoints += result.clampedCount;
    }

    // Count points inside SDF margin before push-out
    for (const pt of shellPoints) {
      if (evalHeadSdfDistance(pt, headSdf) < curveMargin) {
        sdfPushedPoints++;
      }
    }

    // Analytical Head SDF push-out (lockRoot = false guarantees zero root penetration near ears/jaw).
    // InnerMass lies under the shell by construction, so the outer silhouette constraint must not
    // reroute it: the push only guards the margin.
    // InnerMass is the bottom layer: it lies on the head at its own clearance and does not stack.
    if (isLockChild && shortLocks && shortLocks.childSink > 0) shellPoints = sinkUnderLock(shellPoints, headSdf, shortLocks.childSink);
    if (!isInner && !g.authoredGuide && !g.usesGuidePath) shellPoints = applyLayerStack(preset, surface, headSdf, shellPoints);
    g.points = pushSplineOutsideHeadSdf(
      shellPoints,
      headSdf,
      curveMargin,
      gen.sdfIterations,
      true,
      false,
      isInner || stageShaped ? undefined : shellExcess,
      preset.guideShell.clampStrength,
      gen.bodySpreadTaper ?? 0
    );
    if (hemCut && !isInner && !g.authoredGuide) g.points = trimAtPlane(g.points, hemCut.tipTrimPlaneY as number);
    if (headSdf.realHead) g.points = g.points.map(p => projectOutsideRealHead(p, headSdf, curveMargin));

    // Measure post-push SDF clearance + per-point scalp normals for Bishop alignment
    const pointScalpNormals: Vec3[] = new Array(g.points.length);
    for (let i = 0; i < g.points.length; i++) {
      const d = evalHeadSdfDistance(g.points[i], headSdf);
      if (d < minControlPointSdf) minControlPointSdf = d;
      if (layFlat) {
        // Flat-laid frames (InnerMass, flat fade caps) follow the head SDF they are laid on, so a wide card does not tilt into the head
        // where the SDF and the scalp ellipsoid differ.
        pointScalpNormals[i] = evalHeadSdf(g.points[i], layHeadSdf, INNER_MASS_LAY_GRADIENT_EPS).gradient;
      } else {
        const uv = worldToScalpUv(g.points[i], surface);
        pointScalpNormals[i] = evalScalpSurface(uv.x, uv.y, surface).normal;
      }
    }

    // Flat fade caps seed their frames from the head SDF at the root, like their other points (InnerMass already
    // carries an SDF root normal from generation); the ellipsoid normal would roll the first segment.
    const rootNormal = layFlat && !isInner ? pointScalpNormals[0] : g.rootScalpNormal;

    // Track Bishop frame continuity (max adjacent normal step angle)
    const frames = computeBishopFrames(
      g.points,
      rootNormal,
      alignBias,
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
    let cardWidth = isFade ? style.baseWidth * style.shortWidthScale : style.baseWidth;
    if (isInner && im) cardWidth = style.baseWidth * im.widthScale;
    else if (isLock && shortLocks) cardWidth = shortLocks.rootWidth;
    else if (isLockChild && shortLocks) cardWidth = shortLocks.rootWidth * childWidth;
    else if (g.parentIndex >= 0) cardWidth *= childWidth;
    // Clean locks: a main-lock guide's card takes the width of the clump whose children were merged into it.
    else if (!isFade && lockClean > 0 && preset.childCards) cardWidth += lockClean * 2 * preset.childCards.spread * g.rootRadius;
    // Lock bodies: a main lock is at least overlap x its root spacing wide, so neighbouring locks overlap. Hairline-row
    // guides keep their own fine cards: they draw the soft hairline edge, not lock bodies.
    const isMainLock = !isInner && !isFade && g.parentIndex < 0 && g.isHairlineRow !== true;
    if (isMainLock && lockBody) cardWidth = Math.max(cardWidth, lockBody.overlap * g.rootRadius);
    if(g.authoredGuide)cardWidth=Math.max(...g.authoredGuide.width)*(g.parentIndex>=0?childWidth:1);
    const authoredArc=g.authoredGuide?guideArc(g.points):undefined;
    // Only children of lock-body guides draw from the strand tiles.
    const strandChild = !isInner && !isFade && g.parentIndex >= 0 && lockBody?.strandChildren === true
      && guides[g.parentIndex].isHairlineRow !== true;
    // InnerMass edges stay in the main-lock zone: the ribbon narrows where the zone edge is closer than
    // half its width (the centre line was already cut at the edge).
    const pointMaxWidth = isInner
      ? innerMassWidthCaps(preset, surface, g.points, frames.map((f) => f.binormal), cardWidth)
      : undefined;

    cards.push({
      points: g.points,
      rootScalpNormal: rootNormal,
      pointScalpNormals,
      width: cardWidth,
      archRatio: layFlat ? 0 : g.authoredGuide?.thickness ?? style.archRatio,
      rootTaper: g.authoredGuide || isLock ? 1 : style.rootTaper,
      tipTaper: g.authoredGuide ? 1 : isLock && shortLocks ? Math.max(0, 1 - clamp01(shortLocks.tipPoint))
        : isInner && im && im.tipTaper > 0
        ? im.tipTaper
        : isFade && !isInner ? style.fadeTipTaper ?? style.tipTaper
        : !isInner && tipGrid ? lockTipTaper(tipGrid, sf, g.parentIndex >= 0 ? guides[g.parentIndex].rootUv : g.rootUv)
        : style.tipTaper,
      tipTaperPower: isFade && !isInner ? style.fadeTipTaperPower ?? style.tipTaperPower : style.tipTaperPower,
      bluntTip: g.authoredGuide ? g.authoredGuide.tip.shape==='blunt' : style.bluntTip,
      scalpAlignBias: alignBias,
      crossSection: layFlat ? CrossSectionType.Flat2 : style.crossSection,
      layerId: isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : strandChild ? CardLayerId.StrandCards : CardLayerId.MainLocks,
      rootUv: g.rootUv,
      seed: g.seed,
      pointMaxWidth,
      ...(g.authoredGuide?{pointWidthScale:authoredArc!.map(a=>guideWidth(g.authoredGuide!,a/Math.max(authoredArc!.at(-1)!,1e-12))/Math.max(...g.authoredGuide!.width))}:{}),
      // Lock shading: each main lock shades as one rounded body with its own highlight.
      ...(isMainLock && lockShade ? {
        shadeRoundDeg: lockShade.roundDeg,
        shadeDomeBlend: lockShade.domeBlend ?? 0,
        lockHighlight: clamp01(lockShade.highlight ?? 0),
      } : {}),
      ...(isMainLock && lockBody && (lockBody.core ?? 0) > 0 ? { lockCore: lockBody.core } : {}),
      frames,
    });
    onCardFrames?.(g, frames);
  }

  return {
    cards, guides, children, innerMass, surface, headSdf, domeNormals, margin: gen.sdfMargin,
    shellClampedPoints, sdfPushedPoints, minControlPointSdf, maxBishopNormalStepDeg,
  };
}

function finishHairCompile(prepared: ReturnType<typeof prepareHairPresetV2>): HairCompileResult {
  const {
    cards, guides, children, innerMass, headSdf, domeNormals,
    shellClampedPoints, sdfPushedPoints, minControlPointSdf, maxBishopNormalStepDeg,
  } = prepared;

  // Step 6: Bishop ribbon meshing (AET-25)
  const mesh = buildRibbonMesh(cards);
  conformMeshToRealHead(mesh, headSdf, prepared.margin);
  if(headSdf.realHead)orientMeshTriangles(mesh);

  // Step 7: Smooth-Dome dual normal transfer into UV2 (AET-26)
  applySmoothDomeDualNormals(mesh, domeNormals);
  delete mesh.shadeSource;
  delete mesh.shadeBlend;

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
    children,
    innerMass,
    stats: {
      guideCount: guides.length,
      childCount: children.length,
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

// The optional observer receives each card's Bishop frames in mesh order.
export function compileHairPresetV2(
  preset: HairPresetV2,
  onCardFrames?: (curve: CompiledGuideCurve, frames: readonly RibbonFrame[]) => void,
): HairCompileResult {
  return finishHairCompile(prepareHairPresetV2(preset, onCardFrames));
}

/** Compile LOD0 once, then build four nested meshes from the same ribbon inputs. */
export function compileHairPresetV2Lods(preset: HairPresetV2) {
  const prepared = prepareHairPresetV2(preset);
  const result = finishHairCompile(prepared);
  // The ribbon builder skips splines shorter than two points.
  const cards = prepared.cards.filter(card => card.points.length >= 2);
  const { ranks, levels } = planCardLods(cards);
  const lods = levels.map(({ keepFraction, cardIndices, widthScales }, level) => {
    if (level === 0) return { keepFraction, cardIndices, mesh: result.mesh };

    const survivors = cardIndices.map(index => {
      const card = cards[index];
      const scale = widthScales.get(card.layerId) ?? 1;
      if (scale === 1) return card;
      const width = card.width * scale;
      // Keep InnerMass inside the main-lock zone and keep the original arch depth.
      const pointMaxWidth = card.pointMaxWidth
        ? innerMassWidthCaps(preset, prepared.surface, card.points, card.frames.map(f => f.binormal), width)
        : undefined;
      return { ...card, width, archRatio: card.archRatio / scale, pointMaxWidth };
    });
    const mesh = buildRibbonMesh(survivors);
    conformMeshToRealHead(mesh, prepared.headSdf, prepared.margin);
    if(prepared.headSdf.realHead)orientMeshTriangles(mesh);
    applySmoothDomeDualNormals(mesh, prepared.domeNormals);
    delete mesh.shadeSource;
    delete mesh.shadeBlend;
    return { keepFraction, cardIndices, mesh };
  });
  return { ...result, lods, ranks };
}
