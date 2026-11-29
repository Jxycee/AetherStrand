// AetherStrand 2.0 — M5 Analytical Hat / Helmet Exclusion Volume (TypeScript)
// Issue: AET-34 | Mirrors AetherStrandHatVolume.cs within float32 tolerance | Clean-room, deterministic.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export enum HatVolumeShape {
  Dome = 0,
  Cylinder = 1,
  Capsule = 2,
  EllipsoidCap = 3,
}

export interface HatExclusionVolumeParams {
  /** Brim center in head-local space (meters). */
  center: Vec3;
  /** Tilt orientation in degrees (pitch X, yaw Y, roll Z) matching Unity Euler Z->X->Y order. */
  tiltEulerDeg: Vec3;
  /** Analytical headgear geometry shape. */
  shape: HatVolumeShape;
  /** Lateral half-width (X radius, meters). */
  radiusX: number;
  /** Front-to-back half-depth (Z radius, meters). */
  radiusZ: number;
  /** Crown height above the brim plane (Y, meters). */
  height: number;
  /** Soft transition band height below the brim plane (meters) so hair peeks cleanly out. */
  brimSoftness: number;
  /** Radial signed-distance transition band width (meters). */
  shellSoftness: number;
  /** Safety inset inside the inner headgear shell (meters) to prevent crown clipping. */
  shrinkInset: number;
  /** Shrink-wrap displacement strength in [0, 1]. */
  shrinkStrength: number;
  /** Mask threshold at or below which a vertex/card is flagged as culled. */
  cullThreshold: number;
  /** Master enable flag. */
  enabled: boolean;
}

export interface HatVertexEvaluation {
  /** 0 = fully culled/shrunk inside headgear, 1 = full unobstructed hair. */
  hatMask: number;
  /** Radial shrink-wrap displacement vector in head-local space (meters). */
  shrinkDisplacement: Vec3;
  /** Analytical signed distance to the headgear volume (< 0 inside, > 0 outside). */
  signedDistance: number;
  /** True when hatMask <= cullThreshold. */
  isCulled: boolean;
}

const EPSILON = 1e-6;
const DEG_TO_RAD = Math.PI / 180.0;

export function createDefaultHatVolumeParams(): HatExclusionVolumeParams {
  return {
    center: { x: 0, y: 0.055, z: 0 },
    tiltEulerDeg: { x: -8, y: 0, z: 0 },
    shape: HatVolumeShape.EllipsoidCap,
    radiusX: 0.105,
    radiusZ: 0.120,
    height: 0.135,
    brimSoftness: 0.025,
    shellSoftness: 0.012,
    shrinkInset: 0.008,
    shrinkStrength: 1.0,
    cullThreshold: 0.05,
    enabled: true,
  };
}

function clamp(v: number, minVal: number, maxVal: number): number {
  return v < minVal ? minVal : v > maxVal ? maxVal : v;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const denom = edge1 - edge0;
  if (Math.abs(denom) < EPSILON) {
    return x >= edge1 ? 1.0 : 0.0;
  }
  const t = clamp01((x - edge0) / denom);
  return t * t * (3.0 - 2.0 * t);
}

/**
 * 3x3 rotation matrix R = Ry(yaw) * Rx(pitch) * Rz(roll),
 * Matches Unity Quaternion.Euler(pitch, yaw, roll) within float32 tolerance.
 */
interface Mat3 {
  m00: number; m01: number; m02: number;
  m10: number; m11: number; m12: number;
  m20: number; m21: number; m22: number;
}

function buildRotationMatrixZXY(eulerDeg: Vec3): Mat3 {
  const rx = eulerDeg.x * DEG_TO_RAD;
  const ry = eulerDeg.y * DEG_TO_RAD;
  const rz = eulerDeg.z * DEG_TO_RAD;

  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  return {
    m00: cy * cz + sy * sx * sz,
    m01: -cy * sz + sy * sx * cz,
    m02: sy * cx,
    m10: cx * sz,
    m11: cx * cz,
    m12: -sx,
    m20: -sy * cz + cy * sx * sz,
    m21: sy * sz + cy * sx * cz,
    m22: cy * cx,
  };
}

function mulMat3TransposeVec(m: Mat3, v: Vec3): Vec3 {
  return {
    x: m.m00 * v.x + m.m10 * v.y + m.m20 * v.z,
    y: m.m01 * v.x + m.m11 * v.y + m.m21 * v.z,
    z: m.m02 * v.x + m.m12 * v.y + m.m22 * v.z,
  };
}

function mulMat3Vec(m: Mat3, v: Vec3): Vec3 {
  return {
    x: m.m00 * v.x + m.m01 * v.y + m.m02 * v.z,
    y: m.m10 * v.x + m.m11 * v.y + m.m12 * v.z,
    z: m.m20 * v.x + m.m21 * v.y + m.m22 * v.z,
  };
}

/**
 * Evaluates the lateral/crown shape signed distance (ignoring the bottom brim plane).
 * Negative values are inside the headgear shell; positive values are outside.
 */
function evaluateShapeShellSdf(q: Vec3, params: HatExclusionVolumeParams): number {
  const rx = Math.max(params.radiusX, 1e-4);
  const rz = Math.max(params.radiusZ, 1e-4);
  const h = Math.max(params.height, 1e-4);

  switch (params.shape) {
    case HatVolumeShape.Dome: {
      const sy = q.y * (rx / h);
      return Math.sqrt(q.x * q.x + q.z * q.z + sy * sy) - rx;
    }

    case HatVolumeShape.Cylinder: {
      const rho = Math.sqrt((q.x / rx) * (q.x / rx) + (q.z / rz) * (q.z / rz));
      const rEff = 0.5 * (rx + rz);
      const sdRad = (rho - 1.0) * rEff;
      const sdTop = q.y - h;
      const dx = Math.max(sdRad, 0.0);
      const dy = Math.max(sdTop, 0.0);
      return Math.sqrt(dx * dx + dy * dy) + Math.min(Math.max(sdRad, sdTop), 0.0);
    }

    case HatVolumeShape.Capsule: {
      const r = 0.5 * (rx + rz);
      const segH = Math.max(0.0, h - r);
      const cy = clamp(q.y, 0.0, segH);
      const dy = q.y - cy;
      return Math.sqrt(q.x * q.x + dy * dy + q.z * q.z) - r;
    }

    case HatVolumeShape.EllipsoidCap:
    default: {
      const nx = q.x / rx;
      const ny = q.y / h;
      const nz = q.z / rz;
      const k0 = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (k0 < EPSILON) {
        return -Math.min(rx, Math.min(h, rz));
      }
      const gx = q.x / (rx * rx);
      const gy = q.y / (h * h);
      const gz = q.z / (rz * rz);
      const k1 = Math.sqrt(gx * gx + gy * gy + gz * gz);
      return (k0 * (k0 - 1.0)) / Math.max(k1, EPSILON);
    }
  }
}

/**
 * Evaluates hatMask and radial shrink-wrap displacement for a single head-local vertex.
 * Mirrors AetherStrandHatVolume.EvaluateVertex in C# within float32 tolerance.
 */
export function evaluateHatExclusionVertex(
  headLocalPos: Vec3,
  params: HatExclusionVolumeParams
): HatVertexEvaluation {
  if (!params.enabled) {
    return {
      hatMask: 1.0,
      shrinkDisplacement: { x: 0, y: 0, z: 0 },
      signedDistance: 1.0,
      isCulled: false,
    };
  }

  const rot = buildRotationMatrixZXY(params.tiltEulerDeg);
  return evaluateHatExclusionVertexWithMatrix(headLocalPos, params, rot);
}

function evaluateHatExclusionVertexWithMatrix(
  headLocalPos: Vec3,
  params: HatExclusionVolumeParams,
  rot: Mat3
): HatVertexEvaluation {
  const rel: Vec3 = {
    x: headLocalPos.x - params.center.x,
    y: headLocalPos.y - params.center.y,
    z: headLocalPos.z - params.center.z,
  };

  // Transform into hat-local space (q.y >= 0 is above the brim plane).
  const q = mulMat3TransposeVec(rot, rel);

  const sdShell = evaluateShapeShellSdf(q, params);
  const sdBrim = -q.y;
  const sdVolume = Math.max(sdShell, sdBrim);

  const brimSoft = Math.max(params.brimSoftness, 1e-4);
  const shellSoft = Math.max(params.shellSoftness, 1e-4);

  // Smooth brim band: 0 at/below -brimSoftness (hair peeks out cleanly), 1 at/above brim plane (q.y >= 0).
  const brimFactor = smoothstep(-brimSoft, 0.0, q.y);

  // Smooth radial/crown containment: 1 well inside shell, 0 outside shell.
  const insideShell = 1.0 - smoothstep(-shellSoft, shellSoft, sdShell);

  const occlusion = clamp01(insideShell * brimFactor);
  const hatMask = clamp01(1.0 - occlusion);

  // Radial shrink-wrap displacement vector pulling trapped vertices safely inside the headgear cavity.
  let dispHead: Vec3 = { x: 0, y: 0, z: 0 };
  const strength = clamp01(params.shrinkStrength);

  if (occlusion > EPSILON && strength > EPSILON) {
    const h = Math.max(params.height, 1e-4);
    const coreY = clamp(q.y * 0.25, 0.0, h * 0.25);
    const toVertX = q.x;
    const toVertY = q.y - coreY;
    const toVertZ = q.z;
    const dist = Math.sqrt(toVertX * toVertX + toVertY * toVertY + toVertZ * toVertZ);

    let inX = 0.0;
    let inY = -1.0;
    let inZ = 0.0;
    if (dist > EPSILON) {
      const invDist = 1.0 / dist;
      inX = -toVertX * invDist;
      inY = -toVertY * invDist;
      inZ = -toVertZ * invDist;
    }

    const inset = Math.max(params.shrinkInset, 0.0);
    const rawPull = (Math.max(0.0, -sdShell) * 0.25 + inset) * occlusion * strength;
    const maxSafePull = dist > EPSILON ? dist * 0.85 : inset;
    const pullDist = Math.min(rawPull, maxSafePull);

    const dispLocal: Vec3 = {
      x: inX * pullDist,
      y: inY * pullDist,
      z: inZ * pullDist,
    };

    dispHead = mulMat3Vec(rot, dispLocal);
  }

  return {
    hatMask,
    shrinkDisplacement: dispHead,
    signedDistance: sdVolume,
    isCulled: hatMask <= clamp01(params.cullThreshold),
  };
}

/**
 * Batch-evaluates an array of head-local vertices, precomputing the rotation matrix once.
 */
export function evaluateHatExclusionBatch(
  headLocalPositions: readonly Vec3[],
  params: HatExclusionVolumeParams
): HatVertexEvaluation[] {
  const count = headLocalPositions.length;
  const results = new Array<HatVertexEvaluation>(count);

  if (!params.enabled) {
    for (let i = 0; i < count; i++) {
      results[i] = {
        hatMask: 1.0,
        shrinkDisplacement: { x: 0, y: 0, z: 0 },
        signedDistance: 1.0,
        isCulled: false,
      };
    }
    return results;
  }

  const rot = buildRotationMatrixZXY(params.tiltEulerDeg);
  for (let i = 0; i < count; i++) {
    results[i] = evaluateHatExclusionVertexWithMatrix(headLocalPositions[i], params, rot);
  }
  return results;
}
