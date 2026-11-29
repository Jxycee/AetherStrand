/**
 * AetherStrand 2.0 — Milestone M2 (AET-28 & AET-7)
 * Shared Follicle Distance-Field + Length Mask, Deterministic Blue-Noise /
 * Variable-Radius Poisson-Disk Scalp Root Sampler, and Ear-Anchored Sideburn
 * Root Placement.
 *
 * Clean-room, deterministic (Mulberry32 PRNG), zero external dependencies.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Vec2 {
  u: number;
  v: number;
}

/** Canonical bust landmarks matching the AetherStrand 2.0 Web & Unity bust. */
export interface BustLandmarks {
  /** Cranium ellipsoid center in bust local space (meters). */
  craniumCenter: Vec3;
  /** Cranium ellipsoid radii (rx, ry, rz) in meters. */
  craniumRadii: Vec3;
  /** Bilateral ear capsule bounds (mirrored across +/- x). */
  earCapsule: {
    xAbs: number;
    yMin: number;
    yMax: number;
    zMin: number;
    zMax: number;
    radius: number;
    tragusYMin: number;
    tragusYMax: number;
  };
}

export const DEFAULT_BUST_LANDMARKS: Readonly<BustLandmarks> = {
  craniumCenter: { x: 0.0, y: 0.445, z: -0.015 },
  craniumRadii: { x: 0.265, y: 0.295, z: 0.300 },
  earCapsule: {
    xAbs: 0.265,
    yMin: 0.305,
    yMax: 0.395,
    zMin: -0.035,
    zMax: -0.025,
    radius: 0.014,
    tragusYMin: 0.330,
    tragusYMax: 0.390,
  },
};

/** Shared configuration driving scalp shader, buzz shells, cards, and strands. */
export interface FollicleFieldConfig {
  /** Forehead hairline elevation (meters, local Y at front center). */
  foreheadHairlineY: number;
  /** Temporal recession depth (meters, positive pulls temples back/up). */
  templeRecession: number;
  /** Occipital nape hairline elevation (meters, local Y at back center). */
  napeHairlineY: number;
  /** Soft feather width across the hairline boundary (meters). */
  hairlineFeatherMeters: number;
  /** Y coordinate where the fade begins (shortest stubble). */
  fadeStartY: number;
  /** Y coordinate where the fade reaches full crown length. */
  fadeEndY: number;
  /** Minimum stubble length in millimeters (skin-fade floor). */
  minLengthMm: number;
  /** Maximum hair length in millimeters (crown / top length). */
  maxLengthMm: number;
  /** Curve exponent shaping fade progression (1 = linear, >1 = tighter low fade). */
  fadeExponent: number;
  /** Undercut transition sharpness [0..1]; 0 = smooth taper, 1 = crisp undercut shelf. */
  undercutSharpness: number;
  /** Sideburn reach factor [0..1]: 0 = upper tragus, 0.65 = mid/lower tragus, 1.0 = full lower ear. */
  sideburnReach: number;
  /** Sideburn anterior width in meters (cheekward from ear capsule front). */
  sideburnWidthMeters: number;
  /** Sideburn hair length in millimeters at the tragus mid-point. */
  sideburnLengthMm: number;
  /** Clear margin around the ear capsule helix so hair arches cleanly above the ear. */
  earClearanceMeters: number;
}

export const DEFAULT_FOLLICLE_FIELD_CONFIG: Readonly<FollicleFieldConfig> = {
  foreheadHairlineY: 0.565,
  templeRecession: 0.022,
  napeHairlineY: 0.295,
  hairlineFeatherMeters: 0.024,
  fadeStartY: 0.335,
  fadeEndY: 0.540,
  minLengthMm: 0.8,
  maxLengthMm: 48.0,
  fadeExponent: 1.35,
  undercutSharpness: 0.25,
  sideburnReach: 0.78,
  sideburnWidthMeters: 0.048,
  sideburnLengthMm: 6.5,
  earClearanceMeters: 0.014,
};

export interface FollicleFieldSample {
  /** Signed distance to the hair-bearing boundary (meters; >0 inside, 0 on hairline, <0 bare skin). */
  signedDistance: number;
  /** Normalized signed distance encoded for 0..1 texture channels (0.5 = hairline edge). */
  signedDistanceEncoded: number;
  /** Target hair length in millimeters at this scalp point. */
  lengthMm: number;
  /** Normalized hair length [0..1] relative to [0, maxLengthMm]. */
  lengthNorm: number;
  /** Porous follicle density [0..1] (ramps softly across hairline feather band). */
  density: number;
  /** Sideburn influence weight [0..1] (1 inside ear-anchored sideburn zone). */
  sideburnWeight: number;
  /** Layer blend weights driven by the same mask so all layers align seamlessly. */
  layerWeights: {
    scalp: number;
    shells: number;
    cards: number;
    strands: number;
  };
}

export enum ScalpRegion {
  Crown = 0,
  FadeZone = 1,
  HairlineTransition = 2,
  SideburnLeft = 3,
  SideburnRight = 4,
}

export interface ScalpRootSample {
  /** Canonical scalp UV in [0, 1]^2 (u wraps seamlessly at occiput). */
  uv: Vec2;
  /** 3D position on the bust cranium/cheek surface (meters). */
  position: Vec3;
  /** Outward unit surface normal. */
  normal: Vec3;
  /** Unit growth direction tangent (flows downward/back along scalp & sideburns). */
  growthDir: Vec3;
  /** Effective Poisson-disk spacing radius at this root (meters). */
  spacingRadius: number;
  /** Final jittered hair length in millimeters. */
  lengthMm: number;
  /** Normalized length [0..1]. */
  lengthNorm: number;
  /** Local follicle density [0..1]. */
  density: number;
  /** Signed distance from hairline (meters). */
  signedDistance: number;
  /** Semantic scalp region (Crown, FadeZone, HairlineTransition, SideburnLeft/Right). */
  region: ScalpRegion;
  /** Dedicated hairline transition card texture index (0 or 1, or -1 if non-card root). */
  hairlineCardVariant: -1 | 0 | 1;
  /** Deterministic per-root seed hash in [0, 1). */
  randomPhase: number;
}

export interface ScalpSamplerConfig {
  /** Deterministic PRNG seed. */
  seed: number;
  /** Minimum Poisson spacing radius in densest crown region (meters). */
  minRadiusMeters: number;
  /** Maximum Poisson spacing radius in sparse hairline feather zone (meters). */
  maxRadiusMeters: number;
  /** Bridson candidate attempts per active sample (default 24). */
  bridsonAttempts: number;
  /** Maximum total roots safety cap. */
  maxRoots: number;
  /** Relative length jitter amplitude [0..0.5] (eliminates comb-like uniform length). */
  lengthJitterFraction: number;
  /** Tangential micro-offset fraction of local radius (capped <= 0.12 to preserve spacing). */
  rootOffsetFraction: number;
  /** Minimum follicle density threshold to spawn a root. */
  minDensityThreshold: number;
  /** Enable ear-anchored bilateral sideburn root generation (AET-7). */
  enableEarAnchoredSideburns: boolean;
  /** Sideburn Poisson radius multiplier relative to minRadiusMeters. */
  sideburnRadiusScale: number;
}

export const DEFAULT_SCALP_SAMPLER_CONFIG: Readonly<ScalpSamplerConfig> = {
  seed: 20261127,
  minRadiusMeters: 0.0105,
  maxRadiusMeters: 0.0185,
  bridsonAttempts: 24,
  maxRoots: 4500,
  lengthJitterFraction: 0.22,
  rootOffsetFraction: 0.08,
  minDensityThreshold: 0.08,
  enableEarAnchoredSideburns: true,
  sideburnRadiusScale: 0.72,
};

// ---------------------------------------------------------------------------
// Deterministic PRNG (Mulberry32: same 32-bit integer stream as C#; floats agree after float32 rounding)
// ---------------------------------------------------------------------------

export class DeterministicRng {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** Returns a uniform float in [0, 1). */
  nextFloat(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296.0;
  }

  /** Returns a uniform float in [min, max). */
  range(min: number, max: number): number {
    return min + (max - min) * this.nextFloat();
  }

  /** Returns an integer in [0, maxExclusive - 1]. */
  nextInt(maxExclusive: number): number {
    return Math.floor(this.nextFloat() * maxExclusive);
  }
}

// ---------------------------------------------------------------------------
// Math & Canonical Scalp UV Helpers
// ---------------------------------------------------------------------------

const PHI_MIN = -0.45 * Math.PI;
const PHI_MAX = 0.5 * Math.PI;
const PHI_SPAN = PHI_MAX - PHI_MIN;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const denom = edge1 - edge0;
  if (Math.abs(denom) < 1e-8) return x >= edge1 ? 1.0 : 0.0;
  const t = clamp((x - edge0) / denom, 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

/** Polynomial smooth minimum for organic SDF union/subtraction. */
function smin(a: number, b: number, k: number): number {
  const h = clamp(0.5 + (0.5 * (b - a)) / Math.max(k, 1e-6), 0.0, 1.0);
  return lerp(b, a, h) - k * h * (1.0 - h);
}

/** Polynomial smooth maximum for organic SDF union of positive-inside fields. */
function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return { x: 0, y: 1, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dist3Sq(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

/** Deterministic low-frequency organic hash noise in [-1, 1] for hairline break-up. */
export function organicHairlineNoise(theta: number, y: number): number {
  const n1 = Math.sin(theta * 7.0 + 0.85) * Math.cos(y * 19.0 - 0.4);
  const n2 = Math.sin(theta * 13.0 - 1.3) * Math.sin(y * 31.0 + 1.1);
  const n3 = Math.cos(theta * 23.0 + y * 47.0);
  return 0.55 * n1 + 0.30 * n2 + 0.15 * n3;
}

export interface SurfacePoint {
  position: Vec3;
  normal: Vec3;
  tangentU: Vec3;
  tangentV: Vec3;
}

/** Maps canonical scalp UV (u, v) in [0, 1]^2 onto the bust cranium ellipsoid. */
export function uvToScalpSurface(
  u: number,
  v: number,
  landmarks: BustLandmarks = DEFAULT_BUST_LANDMARKS
): SurfacePoint {
  const uu = ((u % 1.0) + 1.0) % 1.0;
  const vv = clamp(v, 0.0, 1.0);
  const theta = (uu - 0.5) * 2.0 * Math.PI;
  const phi = PHI_MIN + vv * PHI_SPAN;

  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const sinTheta = Math.sin(theta);
  const cosTheta = Math.cos(theta);

  const dx = cosPhi * sinTheta;
  const dy = sinPhi;
  const dz = cosPhi * cosTheta;

  const { craniumCenter: c, craniumRadii: r } = landmarks;
  const position: Vec3 = {
    x: c.x + dx * r.x,
    y: c.y + dy * r.y,
    z: c.z + dz * r.z,
  };

  const normal = normalize3({
    x: dx / r.x,
    y: dy / r.y,
    z: dz / r.z,
  });

  // Azimuthal tangent (increasing u) and meridional tangent (increasing v, upward toward crown)
  const tangentU = normalize3({
    x: cosTheta * r.x,
    y: 0.0,
    z: -sinTheta * r.z,
  });

  const tangentV = normalize3({
    x: -sinPhi * sinTheta * r.x,
    y: cosPhi * r.y,
    z: -sinPhi * cosTheta * r.z,
  });

  return { position, normal, tangentU, tangentV };
}

/** Projects a 3D bust point onto canonical scalp UV (u, v) in [0, 1]^2. */
export function positionToScalpUv(
  p: Vec3,
  landmarks: BustLandmarks = DEFAULT_BUST_LANDMARKS
): Vec2 {
  const { craniumCenter: c, craniumRadii: r } = landmarks;
  const d = normalize3({
    x: (p.x - c.x) / r.x,
    y: (p.y - c.y) / r.y,
    z: (p.z - c.z) / r.z,
  });
  const theta = Math.atan2(d.x, d.z);
  const phi = Math.asin(clamp(d.y, -1.0, 1.0));
  const u = ((theta / (2.0 * Math.PI) + 0.5) % 1.0 + 1.0) % 1.0;
  const v = clamp((phi - PHI_MIN) / PHI_SPAN, 0.0, 1.0);
  return { u, v };
}

// ---------------------------------------------------------------------------
// Shared Follicle Distance-Field + Length Mask (AET-28 & AET-7)
// ---------------------------------------------------------------------------

/**
 * Computes signed distance to the bilateral ear capsule (meters; >0 outside ear, <0 inside ear).
 */
export function earCapsuleSignedDistance(
  p: Vec3,
  landmarks: BustLandmarks = DEFAULT_BUST_LANDMARKS
): number {
  const ear = landmarks.earCapsule;
  const ax = Math.abs(p.x);
  const cy = clamp(p.y, ear.yMin, ear.yMax);
  const cz = clamp(p.z, ear.zMin, ear.zMax);
  const dx = ax - ear.xAbs;
  const dy = p.y - cy;
  const dz = p.z - cz;
  return Math.hypot(dx, dy, dz) - ear.radius;
}

/**
 * Evaluates the Ear-Anchored Sideburn SDF (AET-7) relative to the ear capsule landmarks.
 * Positive (>0) inside the sideburn region, negative (<0) outside.
 */
export function evaluateSideburnSdf(
  p: Vec3,
  landmarks: BustLandmarks = DEFAULT_BUST_LANDMARKS,
  config: FollicleFieldConfig = DEFAULT_FOLLICLE_FIELD_CONFIG
): number {
  const ear = landmarks.earCapsule;
  const ax = Math.abs(p.x);

  // Anchor top directly above ear helix, bottom reaching cleanly across the tragus band (0.33..0.39)
  const topY = ear.yMax + 0.055; // ~0.450 (temple junction)
  const bottomY = lerp(ear.tragusYMax - 0.015, ear.yMin + 0.008, clamp(config.sideburnReach, 0.0, 1.0));
  // With default sideburnReach=0.72: bottomY ≈ 0.335 (covers tragus 0.33..0.39 cleanly)

  const tVert = clamp((p.y - bottomY) / Math.max(topY - bottomY, 1e-4), 0.0, 1.0);

  // Position immediately anterior to the ear capsule front edge (zMax = -0.025)
  const zBack = ear.zMax + ear.radius + 0.003;
  // Slightly wider near temple, tapering cleanly toward the lower tragus tip
  const localWidth = config.sideburnWidthMeters * lerp(0.70, 1.05, Math.sqrt(tVert));
  const zFront = zBack + localWidth;
  const zCenter = 0.5 * (zBack + zFront);
  const zHalf = 0.5 * localWidth;

  const yCenter = 0.5 * (bottomY + topY);
  const yHalf = 0.5 * (topY - bottomY);

  // Rounded box SDF in (y, z) on the lateral cheek/temple surface
  const qy = Math.abs(p.y - yCenter) - (yHalf - 0.008);
  const qz = Math.abs(p.z - zCenter) - (zHalf - 0.008);
  const outsideDist = Math.hypot(Math.max(qy, 0.0), Math.max(qz, 0.0));
  const insideDist = Math.min(Math.max(qy, qz), 0.0);
  const boxSdf = -(outsideDist + insideDist - 0.008); // positive inside

  // Lateral gate: keep sideburns on the lateral cranium/cheek (ax > 0.165)
  const lateralMask = ax - 0.165;

  // Exclude ear capsule interior cleanly
  const earClearance = earCapsuleSignedDistance(p, landmarks) - 0.004;

  return Math.min(boxSdf, Math.min(lateralMask, earClearance));
}

/**
 * Evaluates the unified Follicle Distance-Field + Length Mask at a 3D bust surface point.
 * Identical math is mirrored in C#, Unity HLSL, and Web GLSL.
 */
export function evaluateFollicleFieldAtPosition(
  p: Vec3,
  landmarks: BustLandmarks = DEFAULT_BUST_LANDMARKS,
  config: FollicleFieldConfig = DEFAULT_FOLLICLE_FIELD_CONFIG
): FollicleFieldSample {
  const { craniumCenter: c, craniumRadii: r, earCapsule: ear } = landmarks;
  const d = normalize3({
    x: (p.x - c.x) / r.x,
    y: (p.y - c.y) / r.y,
    z: (p.z - c.z) / r.z,
  });
  const theta = Math.atan2(d.x, d.z); // 0 = front, +/-pi/2 = ears, +/-pi = back
  const absTheta = Math.abs(theta);

  // 1. Cranial hairline contour Y(theta): forehead -> temporal recession -> ear arch -> nape
  const frontWeight = smoothstep(0.62 * Math.PI, 0.0, absTheta);
  const backWeight = smoothstep(0.48 * Math.PI, Math.PI, absTheta);

  // Subtle natural temporal bay around |theta| ≈ 0.30 * PI
  const templeAngle = (absTheta - 0.30 * Math.PI) / (0.16 * Math.PI);
  const templeBay = Math.exp(-templeAngle * templeAngle) * config.templeRecession;

  // Base cranial hairline Y
  let baseHairlineY = lerp(config.napeHairlineY, config.foreheadHairlineY, frontWeight);
  baseHairlineY += templeBay;
  // Slightly lower occipital nape center
  baseHairlineY -= backWeight * 0.025;

  // Ear-arch clearance: lift hairline smoothly over the ear capsule helix
  const earDist = earCapsuleSignedDistance(p, landmarks);
  const earArchProximity = smoothstep(0.085, 0.0, Math.abs(p.z - 0.5 * (ear.zMin + ear.zMax)))
    * smoothstep(0.16, 0.235, Math.abs(p.x));
  const earArchY = ear.yMax + config.earClearanceMeters;
  baseHairlineY = lerp(baseHairlineY, Math.max(baseHairlineY, earArchY), earArchProximity);

  // Organic micro-breakup along hairline (prevents mechanical line)
  const microBreakup = organicHairlineNoise(theta, p.y) * 0.0045;
  let mainCranialSdf = (p.y - baseHairlineY) + microBreakup;

  // Never allow hair inside the ear capsule
  mainCranialSdf = Math.min(mainCranialSdf, earDist - 0.004);

  // 2. Ear-Anchored Sideburn Lobe (AET-7) smooth union with main scalp
  const sideburnSdf = evaluateSideburnSdf(p, landmarks, config);
  const signedDistance = smax(mainCranialSdf, sideburnSdf, 0.014);

  // Soft sideburn weight [0..1]
  const sideburnWeight = smoothstep(-0.008, 0.012, sideburnSdf);

  // 3. Porous Follicle Density Mask [0..1]
  const feather = Math.max(config.hairlineFeatherMeters, 1e-4);
  const rawCoverage = smoothstep(0.0, feather, signedDistance);
  // Subtle organic porosity modulation near the hairline
  const porosityMod = 0.88 + 0.12 * organicHairlineNoise(theta * 2.1, p.y * 2.3);
  const density = clamp(rawCoverage * lerp(porosityMod, 1.0, rawCoverage), 0.0, 1.0);

  // 4. Shared Length Mask (mm & normalized)
  const fadeT = clamp((p.y - config.fadeStartY) / Math.max(config.fadeEndY - config.fadeStartY, 1e-4), 0.0, 1.0);
  const smoothFade = Math.pow(smoothstep(0.0, 1.0, fadeT), config.fadeExponent);
  const sharpFade = smoothstep(0.42, 0.58, fadeT);
  const blendedFade = lerp(smoothFade, sharpFade, clamp(config.undercutSharpness, 0.0, 1.0));

  let lengthMm = lerp(config.minLengthMm, config.maxLengthMm, blendedFade);

  // Taper length down gently inside the hairline feather band
  lengthMm *= lerp(0.32, 1.0, smoothstep(0.0, feather * 1.4, signedDistance));

  // Blend sideburn length smoothly toward sideburnLengthMm (tapering down to the tragus tip)
  if (sideburnWeight > 1e-4) {
    const sbBottomY = lerp(ear.tragusYMax - 0.010, ear.yMin + 0.012, clamp(config.sideburnReach, 0.0, 1.0));
    const sbVertT = clamp((p.y - sbBottomY) / Math.max(ear.yMax + 0.055 - sbBottomY, 1e-4), 0.0, 1.0);
    const targetSbLen = lerp(Math.max(config.minLengthMm, 1.4), config.sideburnLengthMm, sbVertT);
    lengthMm = lerp(lengthMm, Math.min(lengthMm, targetSbLen), sideburnWeight);
  }

  lengthMm = clamp(lengthMm, 0.0, config.maxLengthMm);
  const lengthNorm = config.maxLengthMm > 1e-4 ? clamp(lengthMm / config.maxLengthMm, 0.0, 1.0) : 0.0;

  // 5. Layer Alignment Weights (driven by the exact same length & distance field)
  const scalpWeight = density;
  const shellWeight = density * smoothstep(0.6, 2.2, lengthMm) * (1.0 - smoothstep(8.5, 13.5, lengthMm));
  const cardWeight = density * smoothstep(3.5, 10.0, lengthMm);
  const strandWeight = density * smoothstep(10.0, 22.0, lengthMm);

  // Encoded SDF in [0, 1] where 0.5 = hairline boundary (+/- 0.08m range)
  const signedDistanceEncoded = clamp(0.5 + signedDistance / 0.16, 0.0, 1.0);

  return {
    signedDistance,
    signedDistanceEncoded,
    lengthMm,
    lengthNorm,
    density,
    sideburnWeight,
    layerWeights: {
      scalp: scalpWeight,
      shells: shellWeight,
      cards: cardWeight,
      strands: strandWeight,
    },
  };
}

export function evaluateFollicleFieldAtUv(
  u: number,
  v: number,
  landmarks: BustLandmarks = DEFAULT_BUST_LANDMARKS,
  config: FollicleFieldConfig = DEFAULT_FOLLICLE_FIELD_CONFIG
): FollicleFieldSample {
  const surf = uvToScalpSurface(u, v, landmarks);
  return evaluateFollicleFieldAtPosition(surf.position, landmarks, config);
}

// ---------------------------------------------------------------------------
// 3D Spatial Hash Grid for Variable-Radius Poisson-Disk Enforcement
// ---------------------------------------------------------------------------

class SpatialHashGrid3D {
  private readonly cellSize: number;
  private readonly buckets: Map<string, number[]> = new Map();

  constructor(cellSize: number) {
    this.cellSize = Math.max(cellSize, 1e-4);
  }

  private key(ix: number, iy: number, iz: number): string {
    return `${ix},${iy},${iz}`;
  }

  private cellCoords(p: Vec3): [number, number, number] {
    return [
      Math.floor(p.x / this.cellSize),
      Math.floor(p.y / this.cellSize),
      Math.floor(p.z / this.cellSize),
    ];
  }

  insert(index: number, p: Vec3): void {
    const [ix, iy, iz] = this.cellCoords(p);
    const k = this.key(ix, iy, iz);
    let list = this.buckets.get(k);
    if (!list) {
      list = [];
      this.buckets.set(k, list);
    }
    list.push(index);
  }

  /**
   * Checks strict variable-radius minimum spacing against all neighboring roots:
   * dist3D(p, neighbor.position) >= min(radius, neighbor.spacingRadius)
   */
  hasConflict(p: Vec3, radius: number, samples: ScalpRootSample[]): boolean {
    const [cx, cy, cz] = this.cellCoords(p);
    const span = Math.max(1, Math.ceil(radius / this.cellSize));
    for (let ix = cx - span; ix <= cx + span; ix++) {
      for (let iy = cy - span; iy <= cy + span; iy++) {
        for (let iz = cz - span; iz <= cz + span; iz++) {
          const list = this.buckets.get(this.key(ix, iy, iz));
          if (!list) continue;
          for (let i = 0; i < list.length; i++) {
            const other = samples[list[i]];
            const minAllowed = Math.min(radius, other.spacingRadius);
            if (dist3Sq(p, other.position) < minAllowed * minAllowed) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
// Deterministic Blue-Noise / Poisson-Disk Scalp Root Sampler + Sideburns
// ---------------------------------------------------------------------------

function computeGrowthDirection(surf: SurfacePoint, sideburnWeight: number): Vec3 {
  // Hair generally grows downward (-tangentV) with slight backward flow on sides/sideburns
  const down = { x: -surf.tangentV.x, y: -surf.tangentV.y, z: -surf.tangentV.z };
  const backSign = surf.position.x >= 0 ? -1.0 : 1.0;
  const backFlow = lerp(0.18, 0.06, sideburnWeight); // sideburns comb more vertically down
  return normalize3({
    x: down.x + surf.tangentU.x * backSign * backFlow,
    y: down.y + surf.tangentU.y * backSign * backFlow,
    z: down.z + surf.tangentU.z * backSign * backFlow,
  });
}

function classifyRegion(
  pos: Vec3,
  field: FollicleFieldSample,
  fieldConfig: FollicleFieldConfig
): ScalpRegion {
  if (field.sideburnWeight > 0.35) {
    return pos.x < 0 ? ScalpRegion.SideburnLeft : ScalpRegion.SideburnRight;
  }
  if (field.signedDistance < fieldConfig.hairlineFeatherMeters * 1.15) {
    return ScalpRegion.HairlineTransition;
  }
  if (field.lengthMm <= 10.5) {
    return ScalpRegion.FadeZone;
  }
  return ScalpRegion.Crown;
}

/**
 * Generates deterministic blue-noise / variable-radius Poisson-disk scalp roots
 * plus ear-anchored bilateral sideburn roots (AET-7), all driven by the shared
 * Follicle Distance-Field + Length Mask (AET-28).
 */
export function generateScalpRoots(
  landmarks: BustLandmarks = DEFAULT_BUST_LANDMARKS,
  fieldConfig: FollicleFieldConfig = DEFAULT_FOLLICLE_FIELD_CONFIG,
  samplerConfig: ScalpSamplerConfig = DEFAULT_SCALP_SAMPLER_CONFIG
): ScalpRootSample[] {
  const rng = new DeterministicRng(samplerConfig.seed);
  const samples: ScalpRootSample[] = [];
  const active: number[] = [];
  const grid = new SpatialHashGrid3D(samplerConfig.maxRadiusMeters);

  const tryAcceptPoint = (
    u: number,
    v: number,
    radiusScale: number,
    requireSideburn: boolean
  ): boolean => {
    if (samples.length >= samplerConfig.maxRoots) return false;

    const surf = uvToScalpSurface(u, v, landmarks);
    const field = evaluateFollicleFieldAtPosition(surf.position, landmarks, fieldConfig);

    if (field.signedDistance <= 0.0 || field.density < samplerConfig.minDensityThreshold) {
      return false;
    }
    if (requireSideburn && field.sideburnWeight < 0.25) {
      return false;
    }

    // Variable radius driven by Follicle Density + Length Mask
    const densityFactor = Math.sqrt(clamp(field.density, 0.0, 1.0));
    const localRadius =
      lerp(samplerConfig.maxRadiusMeters, samplerConfig.minRadiusMeters, densityFactor) *
      radiusScale;

    // Apply bounded tangential root micro-offset BEFORE spacing verification
    // so comb-like uniformity is broken while strict Poisson spacing is preserved.
    const offsetMag = clamp(samplerConfig.rootOffsetFraction, 0.0, 0.12) * localRadius;
    const offsetAngle = rng.range(0.0, 2.0 * Math.PI);
    const ox = Math.cos(offsetAngle) * offsetMag;
    const oy = Math.sin(offsetAngle) * offsetMag;
    const jitteredPos: Vec3 = {
      x: surf.position.x + surf.tangentU.x * ox + surf.tangentV.x * oy,
      y: surf.position.y + surf.tangentU.y * ox + surf.tangentV.y * oy,
      z: surf.position.z + surf.tangentU.z * ox + surf.tangentV.z * oy,
    };

    // Re-project onto ellipsoid surface & re-verify field
    const finalUv = positionToScalpUv(jitteredPos, landmarks);
    const finalSurf = uvToScalpSurface(finalUv.u, finalUv.v, landmarks);
    const finalField = evaluateFollicleFieldAtPosition(finalSurf.position, landmarks, fieldConfig);
    if (finalField.signedDistance <= 0.0 || finalField.density < samplerConfig.minDensityThreshold) {
      return false;
    }

    // Strict 3D minimum spacing guarantee
    if (grid.hasConflict(finalSurf.position, localRadius, samples)) {
      return false;
    }

    const region = classifyRegion(finalSurf.position, finalField, fieldConfig);
    const jitterMult = 1.0 + rng.range(-samplerConfig.lengthJitterFraction, samplerConfig.lengthJitterFraction);
    const jitteredLengthMm = clamp(finalField.lengthMm * jitterMult, 0.3, fieldConfig.maxLengthMm);

    // Assign alternating dedicated hairline transition card variants (0 or 1) along hairline
    const isTransitionCard =
      region === ScalpRegion.HairlineTransition ||
      region === ScalpRegion.SideburnLeft ||
      region === ScalpRegion.SideburnRight;
    const hairlineCardVariant: -1 | 0 | 1 = isTransitionCard ? (rng.nextInt(2) as 0 | 1) : -1;

    const sample: ScalpRootSample = {
      uv: finalUv,
      position: finalSurf.position,
      normal: finalSurf.normal,
      growthDir: computeGrowthDirection(finalSurf, finalField.sideburnWeight),
      spacingRadius: localRadius,
      lengthMm: jitteredLengthMm,
      lengthNorm:
        fieldConfig.maxLengthMm > 1e-4 ? clamp(jitteredLengthMm / fieldConfig.maxLengthMm, 0.0, 1.0) : 0.0,
      density: finalField.density,
      signedDistance: finalField.signedDistance,
      region,
      hairlineCardVariant,
      randomPhase: rng.nextFloat(),
    };

    const idx = samples.length;
    samples.push(sample);
    grid.insert(idx, sample.position);
    active.push(idx);
    return true;
  };

  // 1. Seed near crown center (guaranteed valid inside scalp)
  tryAcceptPoint(0.5, 0.92, 1.0, false);

  // 2. Bridson's variable-radius Poisson-disk expansion across canonical scalp surface
  const avgR = (landmarks.craniumRadii.x + landmarks.craniumRadii.y + landmarks.craniumRadii.z) / 3.0;
  while (active.length > 0 && samples.length < samplerConfig.maxRoots) {
    const activeIdx = rng.nextInt(active.length);
    const base = samples[active[activeIdx]];
    let spawned = false;

    const baseSurf = uvToScalpSurface(base.uv.u, base.uv.v, landmarks);

    for (let k = 0; k < samplerConfig.bridsonAttempts; k++) {
      const dist = rng.range(base.spacingRadius * 1.02, base.spacingRadius * 2.02);
      const ang = rng.range(0.0, 2.0 * Math.PI);

      // Step in local tangent plane (metric-exact, eliminates polar bunching at crown)
      const stepU = Math.cos(ang) * dist;
      const stepV = Math.sin(ang) * dist;
      const candPos: Vec3 = {
        x: baseSurf.position.x + baseSurf.tangentU.x * stepU + baseSurf.tangentV.x * stepV,
        y: baseSurf.position.y + baseSurf.tangentU.y * stepU + baseSurf.tangentV.y * stepV,
        z: baseSurf.position.z + baseSurf.tangentU.z * stepU + baseSurf.tangentV.z * stepV,
      };
      const candUv = positionToScalpUv(candPos, landmarks);

      if (tryAcceptPoint(candUv.u, candUv.v, 1.0, false)) {
        spawned = true;
        break;
      }
    }

    if (!spawned) {
      active[activeIdx] = active[active.length - 1];
      active.pop();
    }
  }

  // 3. Dedicated Ear-Anchored Sideburn Root Pass (AET-7)
  // Explicitly seeds & fills both left (-1) and right (+1) sideburns relative to
  // earCapsule landmarks so sideburns never sit too high or miss the ears on any style.
  if (samplerConfig.enableEarAnchoredSideburns) {
    const ear = landmarks.earCapsule;
    const sbTopY = ear.yMax + 0.050;
    const sbBottomY = lerp(ear.tragusYMax - 0.015, ear.yMin + 0.008, clamp(fieldConfig.sideburnReach, 0.0, 1.0));
    const sbZBack = ear.zMax + ear.radius + 0.003;
    const sbZFront = sbZBack + fieldConfig.sideburnWidthMeters;

    for (const side of [-1, 1] as const) {
      // Seed at mid-tragus anchor point so every style gets guaranteed ear-tragus coverage
      const seedY = 0.5 * (ear.tragusYMin + ear.tragusYMax);
      const seedZ = 0.5 * (sbZBack + sbZFront);
      const seedPos: Vec3 = { x: side * ear.xAbs, y: seedY, z: seedZ };
      const seedUv = positionToScalpUv(seedPos, landmarks);
      tryAcceptPoint(seedUv.u, seedUv.v, samplerConfig.sideburnRadiusScale, true);

      // Bridson + stratified dart-throwing inside the ear-anchored sideburn envelope
      const sideburnAttempts = Math.ceil((avgR * 450) / Math.max(samplerConfig.minRadiusMeters, 0.005));
      for (let i = 0; i < sideburnAttempts && samples.length < samplerConfig.maxRoots; i++) {
        const y = rng.range(sbBottomY, sbTopY);
        const z = rng.range(sbZBack, sbZFront);
        const p: Vec3 = { x: side * ear.xAbs, y, z };
        const uv = positionToScalpUv(p, landmarks);
        tryAcceptPoint(uv.u, uv.v, samplerConfig.sideburnRadiusScale, true);
      }
    }
  }

  return samples;
}

/**
 * Generates a baked RGBA8 Follicle Mask texture buffer (width x height) in canonical scalp UV
 * for uploading directly to Unity or WebGL (`_FollicleMaskTex`):
 *   R = Signed Distance Field encoded [0..255] (128 = hairline edge)
 *   G = Normalized Length Mask [0..255]
 *   B = Porous Follicle Density [0..255]
 *   A = Sideburn Weight [0..255]
 */
export function bakeFollicleMaskTextureRGBA8(
  width: number,
  height: number,
  landmarks: BustLandmarks = DEFAULT_BUST_LANDMARKS,
  config: FollicleFieldConfig = DEFAULT_FOLLICLE_FIELD_CONFIG
): Uint8Array {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const sample = evaluateFollicleFieldAtUv(u, v, landmarks, config);
      const offset = (y * width + x) * 4;
      data[offset + 0] = Math.round(clamp(sample.signedDistanceEncoded, 0, 1) * 255);
      data[offset + 1] = Math.round(clamp(sample.lengthNorm, 0, 1) * 255);
      data[offset + 2] = Math.round(clamp(sample.density, 0, 1) * 255);
      data[offset + 3] = Math.round(clamp(sample.sideburnWeight, 0, 1) * 255);
    }
  }
  return data;
}
