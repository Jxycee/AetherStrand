/**
 * AetherStrand 2.0 — Canonical 2D Scalp-UV Parameterization & Guide-Shell (AET-27)
 *
 * Replaces hard-coded zone boundaries with continuous 2D Scalp-UV fields over (u, v) in [0, 1]^2:
 *   - u in [0, 1) : azimuth around cranium (u=0.5 front +Z, u=0.75 right +X, u=0/1 back -Z, u=0.25 left -X)
 *   - v in [0, 1] : elevation from lower nape/sideburn hairline (phiMin) to crown apex (phiMax)
 *
 * Provides:
 *   1. Spherical/ellipsoidal Scalp-UV <-> 3D world mapping with orthonormal (tangentU, tangentV, normal) frame.
 *   2. Bilinear-sampled, JSON-serializable 2D fields (Flow/Comb, Length, Lift, Clump/Density, Follicle Mask).
 *   3. Smooth Guide-Shell silhouette constraint (`GuideShellGrid`) that clamps/shrink-wraps spline points
 *      cleanly onto or inside the macro silhouette so back ledges and zone shelves cannot occur.
 *
 * Clean-room, IP-free, deterministic, mirrors AetherStrandScalpFields.cs within float32 tolerance.
 */

import { Vec2, Vec3 } from "./meshSchema";

export interface ScalpSurfaceConfig {
  /** Cranium ellipsoid center (Web Bust default: 0, 0.445, -0.015) */
  center: Vec3;
  /** Cranium ellipsoid radii (Web Bust default: 0.265, 0.295, 0.300) */
  radii: Vec3;
  /** Minimum elevation angle in radians (default -0.18 * PI ≈ -32.4°) */
  phiMin: number;
  /** Maximum elevation angle in radians (default 0.485 * PI ≈ +87.3°, avoids +Y pole singularity) */
  phiMax: number;
}

export interface ScalpSurfacePoint {
  position: Vec3;
  /** Outward unit normal on the cranium ellipsoid */
  normal: Vec3;
  /** Unit azimuthal tangent (+u direction) */
  tangentU: Vec3;
  /** Unit elevation tangent (+v direction, toward crown) */
  tangentV: Vec3;
  /** Cosine of elevation angle (area-weighting factor for uniform sampling) */
  cosElevation: number;
}

export interface ScalpFieldGrid2D {
  /** Grid columns along u (wraps periodically across u=0 / u=1) */
  width: number;
  /** Grid rows along v (clamped to [0, 1]) */
  height: number;
  /** Tangential comb vector u-component; length = width * height */
  flowX: number[];
  /** Tangential comb vector v-component (+ = toward crown, - = toward nape); length = width * height */
  flowY: number[];
  /** Strand length in meters / web units; length = width * height */
  length: number[];
  /** Initial root lift [0..1] (0 = flat along scalp, 1 = normal-aligned); length = width * height */
  lift: number[];
  /** Clump / density weight [0..1]; length = width * height */
  clumpDensity: number[];
  /** Follicle presence mask [0..1] (0 = bare skin, 1 = full coverage); length = width * height */
  follicleMask: number[];
}

export interface ScalpFieldSample {
  flowX: number;
  flowY: number;
  length: number;
  lift: number;
  clumpDensity: number;
  follicleMask: number;
}

export interface GuideShellGrid {
  /** Grid columns along u (periodic wrap) */
  width: number;
  /** Grid rows along v (clamped) */
  height: number;
  /** Smooth macro radial offset height above scalp surface (meters / web units); length = width * height */
  maxOffset: number[];
  /** Default clamp/shrink-wrap strength in [0, 1] (1 = hard clamp inside shell) */
  clampStrength: number;
  /**
   * The shell covers only the scalp: points below the scalp's lowest ring (elevation < phiMin) are not clamped, so
   * long hair hangs free below the head. Absent or false = every point is clamped against its nearest scalp cell.
   */
  scalpOnly?: boolean;
}

export interface GuideShellClampResult {
  point: Vec3;
  clamped: boolean;
  excess: number;
}

export function defaultWebBustScalpSurface(): ScalpSurfaceConfig {
  return {
    center: { x: 0.0, y: 0.445, z: -0.015 },
    radii: { x: 0.265, y: 0.295, z: 0.300 },
    phiMin: -0.18 * Math.PI,
    phiMax: 0.485 * Math.PI,
  };
}

function clamp01(v: number): number {
  return v < 0.0 ? 0.0 : v > 1.0 ? 1.0 : v;
}

function wrap01(v: number): number {
  const m = v - Math.floor(v);
  return m < 0.0 ? m + 1.0 : m;
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return { x: 0.0, y: 1.0, z: 0.0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

/**
 * Evaluates 3D scalp position, outward unit normal, and right-handed orthonormal tangent frame
 * (tangentU, tangentV, normal) at canonical scalp coordinates (u, v) in [0, 1]^2.
 */
export function evalScalpSurface(
  u: number,
  v: number,
  cfg: ScalpSurfaceConfig
): ScalpSurfacePoint {
  const uWrap = wrap01(u);
  const vClamp = clamp01(v);

  const azimuth = (uWrap - 0.5) * 2.0 * Math.PI;
  const elevation = cfg.phiMin + vClamp * (cfg.phiMax - cfg.phiMin);

  const cosEl = Math.cos(elevation);
  const sinEl = Math.sin(elevation);
  const sinAz = Math.sin(azimuth);
  const cosAz = Math.cos(azimuth);

  const dx = cosEl * sinAz;
  const dy = sinEl;
  const dz = cosEl * cosAz;

  const rx = Math.max(cfg.radii.x, 1e-5);
  const ry = Math.max(cfg.radii.y, 1e-5);
  const rz = Math.max(cfg.radii.z, 1e-5);

  const position: Vec3 = {
    x: cfg.center.x + rx * dx,
    y: cfg.center.y + ry * dy,
    z: cfg.center.z + rz * dz,
  };

  // Outward unit normal of the ellipsoid surface
  const normal = normalize3({
    x: dx / rx,
    y: dy / ry,
    z: dz / rz,
  });

  // Azimuthal tangent dP/du projected perpendicular to normal
  const rawTu: Vec3 = {
    x: rx * cosAz,
    y: 0.0,
    z: -rz * sinAz,
  };
  const projU = dot3(rawTu, normal);
  const tangentU = normalize3({
    x: rawTu.x - normal.x * projU,
    y: rawTu.y - normal.y * projU,
    z: rawTu.z - normal.z * projU,
  });

  // Right-handed elevation tangent (+v toward crown): cross(normal, tangentU)
  const tangentV = normalize3(cross3(normal, tangentU));

  return {
    position,
    normal,
    tangentU,
    tangentV,
    cosElevation: Math.max(cosEl, 1e-4),
  };
}

/**
 * Projects any 3D world/local point onto canonical scalp coordinates (u, v) in [0, 1]^2.
 */
/** Elevation band (radians) above phiMin over which a scalpOnly shell fades from off to full. */
export const SCALP_ONLY_FADE_BAND = 0.2;

function smoothstep01(x: number): number {
  const t = Math.max(0.0, Math.min(1.0, x));
  return t * t * (3.0 - 2.0 * t);
}

/** Elevation (radians, unclamped) of a point on the scalp ellipsoid's normalised sphere, as worldToScalpUv measures it. */
export function scalpElevation(p: Vec3, cfg: ScalpSurfaceConfig): number {
  const qx = (p.x - cfg.center.x) / Math.max(cfg.radii.x, 1e-5);
  const qy = (p.y - cfg.center.y) / Math.max(cfg.radii.y, 1e-5);
  const qz = (p.z - cfg.center.z) / Math.max(cfg.radii.z, 1e-5);
  const r = Math.hypot(qx, qy, qz);
  return r < 1e-8 ? Math.PI / 2 : Math.asin(Math.max(-1.0, Math.min(1.0, qy / r)));
}

export function worldToScalpUv(p: Vec3, cfg: ScalpSurfaceConfig): Vec2 {
  const rx = Math.max(cfg.radii.x, 1e-5);
  const ry = Math.max(cfg.radii.y, 1e-5);
  const rz = Math.max(cfg.radii.z, 1e-5);

  const qx = (p.x - cfg.center.x) / rx;
  const qy = (p.y - cfg.center.y) / ry;
  const qz = (p.z - cfg.center.z) / rz;
  const r = Math.hypot(qx, qy, qz);

  if (r < 1e-8) {
    return { x: 0.5, y: 1.0 };
  }

  const dx = qx / r;
  const dy = Math.max(-1.0, Math.min(1.0, qy / r));
  const dz = qz / r;

  const elevation = Math.asin(dy);
  const azimuth = Math.atan2(dx, dz); // [-PI, PI], 0 = +Z front

  const u = wrap01(azimuth / (2.0 * Math.PI) + 0.5);
  const phiSpan = Math.max(cfg.phiMax - cfg.phiMin, 1e-5);
  const v = clamp01((elevation - cfg.phiMin) / phiSpan);

  return { x: u, y: v };
}

/**
 * Periodic-U, clamped-V bilinear interpolation on a flat row-major grid.
 */
export function sampleGridBilinear(
  data: readonly number[],
  width: number,
  height: number,
  u: number,
  v: number
): number {
  if (width <= 0 || height <= 0 || data.length < width * height) {
    return 0.0;
  }

  const uWrap = wrap01(u);
  const vClamp = clamp01(v);

  const fx = uWrap * width;
  const x0 = Math.floor(fx) % width;
  const x1 = (x0 + 1) % width;
  const tx = fx - Math.floor(fx);

  const fy = vClamp * (height - 1);
  const y0 = Math.min(height - 1, Math.floor(fy));
  const y1 = Math.min(height - 1, y0 + 1);
  const ty = fy - y0;

  const v00 = data[y0 * width + x0];
  const v10 = data[y0 * width + x1];
  const v01 = data[y1 * width + x0];
  const v11 = data[y1 * width + x1];

  const a = v00 + (v10 - v00) * tx;
  const b = v01 + (v11 - v01) * tx;
  return a + (b - a) * ty;
}

/**
 * Samples all 6 continuous scalp fields at canonical (u, v) using bilinear interpolation.
 */
export function sampleScalpFields(
  grid: ScalpFieldGrid2D,
  u: number,
  v: number
): ScalpFieldSample {
  const { width, height } = grid;
  return {
    flowX: sampleGridBilinear(grid.flowX, width, height, u, v),
    flowY: sampleGridBilinear(grid.flowY, width, height, u, v),
    length: Math.max(0.0, sampleGridBilinear(grid.length, width, height, u, v)),
    lift: clamp01(sampleGridBilinear(grid.lift, width, height, u, v)),
    clumpDensity: clamp01(sampleGridBilinear(grid.clumpDensity, width, height, u, v)),
    follicleMask: clamp01(sampleGridBilinear(grid.follicleMask, width, height, u, v)),
  };
}

/**
 * Samples the Guide-Shell macro radial offset height at canonical (u, v).
 */
export function sampleGuideShell(shell: GuideShellGrid, u: number, v: number): number {
  return Math.max(0.0, sampleGridBilinear(shell.maxOffset, shell.width, shell.height, u, v));
}

/**
 * Applies periodic-U, clamped-V separable smoothing passes to a GuideShellGrid
 * so macro silhouettes are guaranteed free of hard ledges or zone shelves.
 */
export function smoothGuideShell(shell: GuideShellGrid, passes = 2): GuideShellGrid {
  const { width, height } = shell;
  let curr = shell.maxOffset.slice();
  let next = new Array<number>(width * height);

  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < height; y++) {
      const ym = Math.max(0, y - 1);
      const yp = Math.min(height - 1, y + 1);
      for (let x = 0; x < width; x++) {
        const xm = (x - 1 + width) % width;
        const xp = (x + 1) % width;
        const c = curr[y * width + x];
        const sum =
          c * 4.0 +
          curr[y * width + xm] * 2.0 +
          curr[y * width + xp] * 2.0 +
          curr[ym * width + x] * 2.0 +
          curr[yp * width + x] * 2.0 +
          curr[ym * width + xm] +
          curr[ym * width + xp] +
          curr[yp * width + xm] +
          curr[yp * width + xp];
        next[y * width + x] = sum / 16.0;
      }
    }
    const tmp = curr;
    curr = next;
    next = tmp;
  }

  return {
    width,
    height,
    maxOffset: curr,
    clampStrength: shell.clampStrength,
    ...(shell.scalpOnly === true ? { scalpOnly: true } : {}),
  };
}

/**
 * Clamps or shrink-wraps a single 3D point inside/onto the smooth Guide-Shell silhouette.
 */
export function clampPointToGuideShell(
  point: Vec3,
  surface: ScalpSurfaceConfig,
  shell: GuideShellGrid,
  strengthOverride?: number
): GuideShellClampResult {
  // scalpOnly: the shell fades out over SCALP_ONLY_FADE_BAND radians above the lowest ring, so a strand leaving the
  // scalp is not kinked by a hard on/off (and the clamp and the push-out's shell steering see the same weight).
  const fade = shell.scalpOnly === true
    ? smoothstep01((scalpElevation(point, surface) - surface.phiMin) / SCALP_ONLY_FADE_BAND) : 1.0;
  if (fade <= 0.0) {
    return { point: { x: point.x, y: point.y, z: point.z }, clamped: false, excess: 0.0 };
  }
  const uv = worldToScalpUv(point, surface);
  const sp = evalScalpSurface(uv.x, uv.y, surface);

  const dx = point.x - sp.position.x;
  const dy = point.y - sp.position.y;
  const dz = point.z - sp.position.z;
  const radialHeight = dx * sp.normal.x + dy * sp.normal.y + dz * sp.normal.z;

  const maxH = sampleGuideShell(shell, uv.x, uv.y);
  if (radialHeight <= maxH) {
    return {
      point: { x: point.x, y: point.y, z: point.z },
      clamped: false,
      excess: 0.0,
    };
  }

  const strength = clamp01(strengthOverride ?? shell.clampStrength);
  const excess = (radialHeight - maxH) * fade;
  const pull = excess * strength;

  return {
    point: {
      x: point.x - sp.normal.x * pull,
      y: point.y - sp.normal.y * pull,
      z: point.z - sp.normal.z * pull,
    },
    clamped: strength > 0.0,
    excess,
  };
}

/**
 * Clamps/shrink-wraps an entire spline against the Guide-Shell silhouette.
 * Returns a new array of points plus the number of clamped control points.
 */
export function clampSplineToGuideShell(
  points: readonly Vec3[],
  surface: ScalpSurfaceConfig,
  shell: GuideShellGrid,
  lockRoot = true
): { points: Vec3[]; clampedCount: number } {
  const n = points.length;
  const out: Vec3[] = new Array(n);
  let clampedCount = 0;

  for (let i = 0; i < n; i++) {
    if (lockRoot && i === 0) {
      out[i] = { x: points[i].x, y: points[i].y, z: points[i].z };
      continue;
    }
    const res = clampPointToGuideShell(points[i], surface, shell);
    out[i] = res.point;
    if (res.clamped) clampedCount++;
  }

  return { points: out, clampedCount };
}
