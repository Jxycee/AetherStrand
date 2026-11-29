/**
 * AetherStrand 2.0 — M3 L1 SH Self-Shadow Baker & 3-Layer RGBA8 Deep Opacity Map Helper (AET-33)
 *
 * Offline / build-time per-vertex L1 Spherical Harmonics self-shadow visibility baker
 * over CompiledHairMesh (AET-24) with optional analytical Head SDF occlusion (AET-23),
 * plus Mid-tier dynamic 3-layer RGBA8 Deep Opacity Map math helpers (`exp(-5.5 * density)`).
 *
 * Canonical V2 Vertex Schema Contract (AET-24):
 *   - UV1.z  : shL0, L0 DC spherical visibility [0, 1] (direct light only)
 *   - UV0.z  : bakedAO (ambient light only); see AmbientAoMode
 *   - UV3.xyz: L1 SH directional self-shadow coefficients (shL1x, shL1y, shL1z)
 *   - UV3.w  : CardLayerId — ALWAYS preserved untouched!
 *
 * Matching HLSL evaluation snippet for `AetherStrand_HairV2_URP.shader`:
 *   float EvaluateHairL1SHVisibility(float shL0, float3 shL1, float3 lightDirWS)
 *   {
 *       return saturate(shL0 + dot(shL1, normalize(lightDirWS)));
 *   }
 *   // In ShadeHairForwardPlus:
 *   //   float shVis = EvaluateHairL1SHVisibility(IN.uv1.z, IN.uv3.xyz, mainLight.direction);
 *   //   float shOcclusion = lerp(1.0, shVis, _SHShadowStrength);
 *
 * Clean-room, IP-free, deterministic. Mirrors `AetherStrandL1ShBaker.cs` within float32 tolerance.
 */

import { CompiledHairMesh, Vec3 } from "./meshSchema";
import { HeadSdfConfig, evalHeadSdfDistance } from "./headSdf";

/** Orthonormal L0 SH basis constant: 1 / (2 * sqrt(pi)) */
export const SH_Y0 = 0.28209479177387814;

/** Orthonormal L1 SH basis constant: sqrt(3 / (4 * pi)) */
export const SH_Y1 = 0.4886025119029199;

/** Golden angle in radians: pi * (3 - sqrt(5)) */
export const FIBONACCI_GOLDEN_ANGLE = 2.3999632297286533;

/** Default Beer-Lambert extinction coefficient for Mid-tier 3-layer RGBA8 Deep Opacity Map */
export const DEFAULT_DOM_EXTINCTION = 5.5;

export enum RaySamplingMode {
  /** Full 4*pi steradian sphere (antipodal-paired for exact zero directional bias when even) */
  FullSphere = 0,
  /** Upper 2*pi steradian hemisphere oriented around the vertex normal */
  Hemisphere = 1,
}

export enum L1ShPackingMode {
  /**
   * Canonical V2 lossless L1 SH packing:
   * - UV1.z   = L0 DC mean visibility in [0, 1]
   * - UV3.xyz = windowed L1 directional coefficients (dx, dy, dz)
   * - UV3.w   = CardLayerId (preserved untouched)
   * Evaluation: saturate(UV1.z + dot(UV3.xyz, normalize(L)))
   */
  CanonicalL0Uv1_L1Uv3 = 0,
  /**
   * Legacy single-channel compatibility packing for unmodified
   * `saturate(0.5 + 0.5 * dot(UV3.xyz, normalize(L)))`:
   * - UV3.xyz = clamped directional visibility vector in [-1, 1]^3
   * - UV3.w   = CardLayerId (preserved untouched)
   */
  BentDirectionUv3Only = 1,
}

/**
 * How the baked L0 also updates the ambient AO in UV0.z. UV1.z always receives L0 (direct
 * light); this only picks what ambient light uses. Replace: ambient AO = L0. Multiply: ambient
 * AO = existing heuristic * L0. Preserve: keep the existing UV0.z. Each choice still applies
 * occlusion once per lighting term. Mirrors C# AmbientAoMode.
 */
export enum AmbientAoMode {
  Replace = 0,
  Multiply = 1,
  Preserve = 2,
}

export interface L1ShBakeConfig {
  /** Number of deterministic Fibonacci-sphere rays per vertex (default 64; 128 for hero quality) */
  sampleCount: number;
  /** Full-sphere or normal-oriented hemisphere sampling */
  samplingMode: RaySamplingMode;
  /** Packing convention for UV3.xyz / UV1.z */
  packingMode: L1ShPackingMode;
  /** How baked L0 also updates the ambient AO in UV0.z (when packingMode is CanonicalL0Uv1_L1Uv3) */
  ambientAoMode: AmbientAoMode;
  /** Per-hit hair card optical extinction in V(dir) = exp(-extinction * hitCount) */
  extinction: number;
  /** Residual transmittance when a ray hits the analytical Head SDF (0 = opaque, 0.18 = multi-scatter bounce) */
  headTransmittance: number;
  /** L1 Hanning/cosine windowing factor (2/3 eliminates negative L1 ringing; 1.0 = unwindowed exact L1) */
  l1Window: number;
  /** Small ray origin offset to prevent self-intersection with the source card */
  rayBias: number;
  /** Maximum ray traversal distance in mesh space */
  maxRayDistance: number;
  /** Maximum voxel grid resolution along the longest mesh AABB axis */
  gridMaxResolution: number;
  /** Maximum sphere-tracing steps for analytical Head SDF occlusion */
  sdfMaxSteps: number;
  /** Surface hit epsilon for Head SDF raymarching */
  sdfHitEpsilon: number;
  /** Initial ray step before evaluating Head SDF */
  sdfStartOffset: number;
  /** Treat hair card triangles as double-sided (matches Cull Off in HairV2_URP) */
  doubleSidedTriangles: boolean;
}

export interface L1ShBakeResult {
  vertexCount: number;
  triangleCount: number;
  sampleCount: number;
  gridDims: [number, number, number];
  /** Per-vertex L0 DC visibility in [0, 1]; length = vertexCount */
  shL0: Float32Array;
  /** Per-vertex packed L1 coefficients written to UV3.xyz; length = vertexCount * 3 */
  shL1: Float32Array;
  minL0: number;
  maxL0: number;
  meanL0: number;
  totalRaysCast: number;
  preservedLayerIdCount: number;
}

export function defaultL1ShBakeConfig(): L1ShBakeConfig {
  return {
    sampleCount: 64,
    samplingMode: RaySamplingMode.FullSphere,
    packingMode: L1ShPackingMode.CanonicalL0Uv1_L1Uv3,
    ambientAoMode: AmbientAoMode.Replace,
    extinction: 0.45,
    headTransmittance: 0.18,
    l1Window: 2.0 / 3.0,
    rayBias: 0.0015,
    maxRayDistance: 1.5,
    gridMaxResolution: 24,
    sdfMaxSteps: 24,
    sdfHitEpsilon: 0.001,
    sdfStartOffset: 0.004,
    doubleSidedTriangles: true,
  };
}

/**
 * Generates deterministic unit ray directions on the unit sphere or +Y hemisphere
 * using a Fibonacci spiral. For FullSphere with an even sampleCount, uses antipodal
 * pairing so the vector sum of all directions is identically (0, 0, 0).
 *
 * Returns a packed Float32Array of length `count * 3`.
 */
export function generateFibonacciDirections(
  sampleCount: number,
  mode: RaySamplingMode = RaySamplingMode.FullSphere
): Float32Array {
  const n = Math.max(4, Math.floor(sampleCount));
  const dirs = new Float32Array(n * 3);

  if (mode === RaySamplingMode.FullSphere && n % 2 === 0) {
    const half = n >> 1;
    for (let i = 0; i < half; i++) {
      const y = 1.0 - (i + 0.5) / half;
      const r = Math.sqrt(Math.max(0.0, 1.0 - y * y));
      const theta = FIBONACCI_GOLDEN_ANGLE * i;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      const idxPos = i * 6;
      dirs[idxPos] = x;
      dirs[idxPos + 1] = y;
      dirs[idxPos + 2] = z;

      dirs[idxPos + 3] = -x;
      dirs[idxPos + 4] = -y;
      dirs[idxPos + 5] = -z;
    }
    return dirs;
  }

  for (let i = 0; i < n; i++) {
    const y =
      mode === RaySamplingMode.Hemisphere
        ? 1.0 - (i + 0.5) / n
        : 1.0 - (2.0 * (i + 0.5)) / n;
    const r = Math.sqrt(Math.max(0.0, 1.0 - y * y));
    const theta = FIBONACCI_GOLDEN_ANGLE * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    const base = i * 3;
    dirs[base] = x;
    dirs[base + 1] = y;
    dirs[base + 2] = z;
  }

  return dirs;
}

/**
 * Builds an orthonormal tangent basis (T, N, B) around unit normal N (Y-up local hemisphere).
 */
function buildOrthonormalBasis(
  nx: number,
  ny: number,
  nz: number
): [number, number, number, number, number, number] {
  const upX = Math.abs(ny) < 0.999 ? 0.0 : 1.0;
  const upY = Math.abs(ny) < 0.999 ? 1.0 : 0.0;
  const upZ = 0.0;

  let tx = upY * nz - upZ * ny;
  let ty = upZ * nx - upX * nz;
  let tz = upX * ny - upY * nx;
  const tLen = Math.hypot(tx, ty, tz);
  if (tLen > 1e-8) {
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;
  } else {
    tx = 1.0;
    ty = 0.0;
    tz = 0.0;
  }

  const bx = ny * tz - nz * ty;
  const by = nz * tx - nx * tz;
  const bz = nx * ty - ny * tx;
  return [tx, ty, tz, bx, by, bz];
}

/**
 * Flat CSR Uniform 3D Voxel Grid over compiled hair triangles with 3D Amanatides-Woo DDA
 * traversal and double-sided Moller-Trumbore ray-triangle intersection.
 */
export class UniformTriangleGrid {
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly cellSizeX: number;
  readonly cellSizeY: number;
  readonly cellSizeZ: number;
  readonly invCellX: number;
  readonly invCellY: number;
  readonly invCellZ: number;
  readonly triangleCount: number;

  private readonly positions: Float32Array;
  private readonly indices: Uint32Array;
  private readonly cellOffsets: Int32Array;
  private readonly cellTriangles: Int32Array;
  private readonly triStamps: Int32Array;
  private currentStamp = 0;

  constructor(
    positions: Float32Array,
    indices: Uint32Array,
    maxResolution = 24
  ) {
    this.positions = positions;
    this.indices = indices;
    this.triangleCount = Math.floor(indices.length / 3);
    this.triStamps = new Int32Array(this.triangleCount);

    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;

    const vertCount = Math.floor(positions.length / 3);
    for (let i = 0; i < vertCount; i++) {
      const x = positions[i * 3];
      const y = positions[i * 3 + 1];
      const z = positions[i * 3 + 2];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }

    if (!Number.isFinite(minX) || this.triangleCount === 0) {
      minX = minY = minZ = -1.0;
      maxX = maxY = maxZ = 1.0;
    }

    const pad = 1e-3;
    this.minX = minX - pad;
    this.minY = minY - pad;
    this.minZ = minZ - pad;
    this.maxX = maxX + pad;
    this.maxY = maxY + pad;
    this.maxZ = maxZ + pad;

    const extX = Math.max(this.maxX - this.minX, 1e-4);
    const extY = Math.max(this.maxY - this.minY, 1e-4);
    const extZ = Math.max(this.maxZ - this.minZ, 1e-4);
    const maxExt = Math.max(extX, extY, extZ);
    const maxRes = Math.max(1, Math.min(64, Math.floor(maxResolution)));

    this.nx = Math.max(1, Math.min(maxRes, Math.round((extX / maxExt) * maxRes)));
    this.ny = Math.max(1, Math.min(maxRes, Math.round((extY / maxExt) * maxRes)));
    this.nz = Math.max(1, Math.min(maxRes, Math.round((extZ / maxExt) * maxRes)));

    this.cellSizeX = extX / this.nx;
    this.cellSizeY = extY / this.ny;
    this.cellSizeZ = extZ / this.nz;
    this.invCellX = 1.0 / this.cellSizeX;
    this.invCellY = 1.0 / this.cellSizeY;
    this.invCellZ = 1.0 / this.cellSizeZ;

    const totalCells = this.nx * this.ny * this.nz;
    const cellCounts = new Int32Array(totalCells);

    // Pass 1: count triangle references per voxel cell
    for (let t = 0; t < this.triangleCount; t++) {
      const i0 = indices[t * 3] * 3;
      const i1 = indices[t * 3 + 1] * 3;
      const i2 = indices[t * 3 + 2] * 3;

      const tMinX = Math.min(positions[i0], positions[i1], positions[i2]);
      const tMinY = Math.min(positions[i0 + 1], positions[i1 + 1], positions[i2 + 1]);
      const tMinZ = Math.min(positions[i0 + 2], positions[i1 + 2], positions[i2 + 2]);
      const tMaxX = Math.max(positions[i0], positions[i1], positions[i2]);
      const tMaxY = Math.max(positions[i0 + 1], positions[i1 + 1], positions[i2 + 1]);
      const tMaxZ = Math.max(positions[i0 + 2], positions[i1 + 2], positions[i2 + 2]);

      const cx0 = this.clampCellX(Math.floor((tMinX - this.minX) * this.invCellX));
      const cy0 = this.clampCellY(Math.floor((tMinY - this.minY) * this.invCellY));
      const cz0 = this.clampCellZ(Math.floor((tMinZ - this.minZ) * this.invCellZ));
      const cx1 = this.clampCellX(Math.floor((tMaxX - this.minX) * this.invCellX));
      const cy1 = this.clampCellY(Math.floor((tMaxY - this.minY) * this.invCellY));
      const cz1 = this.clampCellZ(Math.floor((tMaxZ - this.minZ) * this.invCellZ));

      for (let z = cz0; z <= cz1; z++) {
        const zOff = z * this.ny * this.nx;
        for (let y = cy0; y <= cy1; y++) {
          const yOff = zOff + y * this.nx;
          for (let x = cx0; x <= cx1; x++) {
            cellCounts[yOff + x]++;
          }
        }
      }
    }

    this.cellOffsets = new Int32Array(totalCells + 1);
    let running = 0;
    for (let c = 0; c < totalCells; c++) {
      this.cellOffsets[c] = running;
      running += cellCounts[c];
    }
    this.cellOffsets[totalCells] = running;

    this.cellTriangles = new Int32Array(running);
    const writeCursor = new Int32Array(this.cellOffsets.subarray(0, totalCells));

    // Pass 2: scatter triangle indices into CSR array
    for (let t = 0; t < this.triangleCount; t++) {
      const i0 = indices[t * 3] * 3;
      const i1 = indices[t * 3 + 1] * 3;
      const i2 = indices[t * 3 + 2] * 3;

      const tMinX = Math.min(positions[i0], positions[i1], positions[i2]);
      const tMinY = Math.min(positions[i0 + 1], positions[i1 + 1], positions[i2 + 1]);
      const tMinZ = Math.min(positions[i0 + 2], positions[i1 + 2], positions[i2 + 2]);
      const tMaxX = Math.max(positions[i0], positions[i1], positions[i2]);
      const tMaxY = Math.max(positions[i0 + 1], positions[i1 + 1], positions[i2 + 1]);
      const tMaxZ = Math.max(positions[i0 + 2], positions[i1 + 2], positions[i2 + 2]);

      const cx0 = this.clampCellX(Math.floor((tMinX - this.minX) * this.invCellX));
      const cy0 = this.clampCellY(Math.floor((tMinY - this.minY) * this.invCellY));
      const cz0 = this.clampCellZ(Math.floor((tMinZ - this.minZ) * this.invCellZ));
      const cx1 = this.clampCellX(Math.floor((tMaxX - this.minX) * this.invCellX));
      const cy1 = this.clampCellY(Math.floor((tMaxY - this.minY) * this.invCellY));
      const cz1 = this.clampCellZ(Math.floor((tMaxZ - this.minZ) * this.invCellZ));

      for (let z = cz0; z <= cz1; z++) {
        const zOff = z * this.ny * this.nx;
        for (let y = cy0; y <= cy1; y++) {
          const yOff = zOff + y * this.nx;
          for (let x = cx0; x <= cx1; x++) {
            const cellIdx = yOff + x;
            this.cellTriangles[writeCursor[cellIdx]++] = t;
          }
        }
      }
    }
  }

  private clampCellX(v: number): number {
    return v < 0 ? 0 : v >= this.nx ? this.nx - 1 : v;
  }

  private clampCellY(v: number): number {
    return v < 0 ? 0 : v >= this.ny ? this.ny - 1 : v;
  }

  private clampCellZ(v: number): number {
    return v < 0 ? 0 : v >= this.nz ? this.nz - 1 : v;
  }

  /**
   * Counts unique hair triangle intersections along the ray segment [tMin, tMax],
   * skipping triangles incident to `ignoreVertexIndex`.
   */
  countRayHits(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    tMin: number,
    tMax: number,
    ignoreVertexIndex: number,
    doubleSided = true
  ): number {
    if (this.triangleCount === 0) return 0;

    // Slab ray-AABB intersection to clip traversal range to [tEntry, tExit]
    let tEntry = tMin;
    let tExit = tMax;

    if (Math.abs(dx) < 1e-8) {
      if (ox < this.minX || ox > this.maxX) return 0;
    } else {
      const invD = 1.0 / dx;
      let t0 = (this.minX - ox) * invD;
      let t1 = (this.maxX - ox) * invD;
      if (t0 > t1) {
        const tmp = t0;
        t0 = t1;
        t1 = tmp;
      }
      if (t0 > tEntry) tEntry = t0;
      if (t1 < tExit) tExit = t1;
      if (tEntry > tExit) return 0;
    }

    if (Math.abs(dy) < 1e-8) {
      if (oy < this.minY || oy > this.maxY) return 0;
    } else {
      const invD = 1.0 / dy;
      let t0 = (this.minY - oy) * invD;
      let t1 = (this.maxY - oy) * invD;
      if (t0 > t1) {
        const tmp = t0;
        t0 = t1;
        t1 = tmp;
      }
      if (t0 > tEntry) tEntry = t0;
      if (t1 < tExit) tExit = t1;
      if (tEntry > tExit) return 0;
    }

    if (Math.abs(dz) < 1e-8) {
      if (oz < this.minZ || oz > this.maxZ) return 0;
    } else {
      const invD = 1.0 / dz;
      let t0 = (this.minZ - oz) * invD;
      let t1 = (this.maxZ - oz) * invD;
      if (t0 > t1) {
        const tmp = t0;
        t0 = t1;
        t1 = tmp;
      }
      if (t0 > tEntry) tEntry = t0;
      if (t1 < tExit) tExit = t1;
      if (tEntry > tExit) return 0;
    }

    // Increment stamp (reset on overflow)
    this.currentStamp++;
    if (this.currentStamp >= 0x7ffffff0) {
      this.triStamps.fill(0);
      this.currentStamp = 1;
    }
    const stamp = this.currentStamp;

    const startX = ox + dx * tEntry;
    const startY = oy + dy * tEntry;
    const startZ = oz + dz * tEntry;

    let ix = this.clampCellX(Math.floor((startX - this.minX) * this.invCellX));
    let iy = this.clampCellY(Math.floor((startY - this.minY) * this.invCellY));
    let iz = this.clampCellZ(Math.floor((startZ - this.minZ) * this.invCellZ));

    const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

    let tMaxX =
      stepX !== 0
        ? (this.minX + (ix + (stepX > 0 ? 1 : 0)) * this.cellSizeX - ox) / dx
        : Infinity;
    let tMaxY =
      stepY !== 0
        ? (this.minY + (iy + (stepY > 0 ? 1 : 0)) * this.cellSizeY - oy) / dy
        : Infinity;
    let tMaxZ =
      stepZ !== 0
        ? (this.minZ + (iz + (stepZ > 0 ? 1 : 0)) * this.cellSizeZ - oz) / dz
        : Infinity;

    const tDeltaX = stepX !== 0 ? Math.abs(this.cellSizeX / dx) : Infinity;
    const tDeltaY = stepY !== 0 ? Math.abs(this.cellSizeY / dy) : Infinity;
    const tDeltaZ = stepZ !== 0 ? Math.abs(this.cellSizeZ / dz) : Infinity;

    let hits = 0;
    const maxSteps = this.nx + this.ny + this.nz + 4;

    for (let s = 0; s < maxSteps; s++) {
      const cellIdx = (iz * this.ny + iy) * this.nx + ix;
      const begin = this.cellOffsets[cellIdx];
      const end = this.cellOffsets[cellIdx + 1];

      for (let k = begin; k < end; k++) {
        const tri = this.cellTriangles[k];
        if (this.triStamps[tri] === stamp) continue;
        this.triStamps[tri] = stamp;

        const v0Idx = this.indices[tri * 3];
        const v1Idx = this.indices[tri * 3 + 1];
        const v2Idx = this.indices[tri * 3 + 2];
        if (
          v0Idx === ignoreVertexIndex ||
          v1Idx === ignoreVertexIndex ||
          v2Idx === ignoreVertexIndex
        ) {
          continue;
        }

        if (
          rayTriangleMollerTrumbore(
            ox,
            oy,
            oz,
            dx,
            dy,
            dz,
            this.positions,
            v0Idx * 3,
            v1Idx * 3,
            v2Idx * 3,
            tMin,
            tMax,
            doubleSided
          )
        ) {
          hits++;
        }
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          if (tMaxX > tExit) break;
          ix += stepX;
          if (ix < 0 || ix >= this.nx) break;
          tMaxX += tDeltaX;
        } else {
          if (tMaxZ > tExit) break;
          iz += stepZ;
          if (iz < 0 || iz >= this.nz) break;
          tMaxZ += tDeltaZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          if (tMaxY > tExit) break;
          iy += stepY;
          if (iy < 0 || iy >= this.ny) break;
          tMaxY += tDeltaY;
        } else {
          if (tMaxZ > tExit) break;
          iz += stepZ;
          if (iz < 0 || iz >= this.nz) break;
          tMaxZ += tDeltaZ;
        }
      }
    }

    return hits;
  }
}

/**
 * Moller-Trumbore ray-triangle intersection returning true if hit within [tMin, tMax].
 */
export function rayTriangleMollerTrumbore(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  positions: Float32Array,
  i0: number,
  i1: number,
  i2: number,
  tMin: number,
  tMax: number,
  doubleSided = true
): boolean {
  const v0x = positions[i0];
  const v0y = positions[i0 + 1];
  const v0z = positions[i0 + 2];

  const e1x = positions[i1] - v0x;
  const e1y = positions[i1 + 1] - v0y;
  const e1z = positions[i1 + 2] - v0z;

  const e2x = positions[i2] - v0x;
  const e2y = positions[i2 + 1] - v0y;
  const e2z = positions[i2 + 2] - v0z;

  // pvec = cross(dir, e2)
  const px = dy * e2z - dz * e2y;
  const py = dz * e2x - dx * e2z;
  const pz = dx * e2y - dy * e2x;

  const det = e1x * px + e1y * py + e1z * pz;
  if (doubleSided) {
    if (Math.abs(det) < 1e-7) return false;
  } else {
    if (det < 1e-7) return false;
  }

  const invDet = 1.0 / det;

  const tx = ox - v0x;
  const ty = oy - v0y;
  const tz = oz - v0z;

  const u = (tx * px + ty * py + tz * pz) * invDet;
  if (u < 0.0 || u > 1.0) return false;

  // qvec = cross(tvec, e1)
  const qx = ty * e1z - tz * e1y;
  const qy = tz * e1x - tx * e1z;
  const qz = tx * e1y - ty * e1x;

  const v = (dx * qx + dy * qy + dz * qz) * invDet;
  if (v < 0.0 || u + v > 1.0) return false;

  const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
  return t >= tMin && t <= tMax;
}

/**
 * Sphere-traces the analytical Head SDF along ray (origin + t * dir) to test
 * whether the head/jaw/neck/ear volume occludes the ray.
 */
export function raymarchHeadSdfOccluded(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  headSdf: HeadSdfConfig,
  maxDistance = 1.5,
  maxSteps = 24,
  hitEpsilon = 0.001,
  startOffset = 0.004
): boolean {
  const d0 = evalHeadSdfDistance({ x: ox, y: oy, z: oz }, headSdf);
  let t = startOffset;

  // If the vertex is slightly embedded inside the head SDF, check if the ray moves deeper inward
  if (d0 < hitEpsilon) {
    const dStep = evalHeadSdfDistance(
      { x: ox + dx * startOffset, y: oy + dy * startOffset, z: oz + dz * startOffset },
      headSdf
    );
    return dStep <= d0;
  }

  for (let step = 0; step < maxSteps; step++) {
    if (t > maxDistance) return false;
    const px = ox + dx * t;
    const py = oy + dy * t;
    const pz = oz + dz * t;
    const d = evalHeadSdfDistance({ x: px, y: py, z: pz }, headSdf);
    if (d <= hitEpsilon) {
      return true;
    }
    t += Math.max(d, hitEpsilon * 2.0);
  }

  return false;
}

/**
 * Evaluates baked L1 SH self-shadow visibility for a given light direction.
 * Exact CPU mirror of the HLSL evaluation snippet in `AetherStrand_HairV2_URP.shader`.
 */
export function evaluateL1ShVisibility(
  shL0: number,
  shL1x: number,
  shL1y: number,
  shL1z: number,
  lightDir: Vec3
): number {
  const len = Math.hypot(lightDir.x, lightDir.y, lightDir.z);
  if (len < 1e-8) return Math.max(0.0, Math.min(1.0, shL0));
  const lx = lightDir.x / len;
  const ly = lightDir.y / len;
  const lz = lightDir.z / len;
  const v = shL0 + shL1x * lx + shL1y * ly + shL1z * lz;
  return v < 0.0 ? 0.0 : v > 1.0 ? 1.0 : v;
}

/**
 * Evaluates the final shader occlusion term with `_SHShadowStrength`.
 */
export function evaluateL1ShShaderOcclusion(
  shL0: number,
  shL1x: number,
  shL1y: number,
  shL1z: number,
  lightDir: Vec3,
  shShadowStrength = 0.65
): number {
  const vis = evaluateL1ShVisibility(shL0, shL1x, shL1y, shL1z, lightDir);
  return 1.0 + (vis - 1.0) * shShadowStrength;
}

/**
 * Bakes per-vertex L1 SH self-shadow visibility across `mesh` using a uniform 3D voxel grid
 * and optional analytical Head SDF occlusion.
 *
 * Explicitly preserves `mesh.uv3[i * 4 + 3]` (`CardLayerId`) untouched for every vertex.
 */
export function bakeL1ShSelfShadow(
  mesh: CompiledHairMesh,
  config: Partial<L1ShBakeConfig> = {},
  headSdf: HeadSdfConfig | null = null
): L1ShBakeResult {
  const cfg: L1ShBakeConfig = { ...defaultL1ShBakeConfig(), ...config };
  const vc = mesh.vertexCount;
  const shL0 = new Float32Array(vc);
  const shL1 = new Float32Array(vc * 3);

  const grid = new UniformTriangleGrid(
    mesh.positions,
    mesh.indices,
    cfg.gridMaxResolution
  );
  const baseDirs = generateFibonacciDirections(cfg.sampleCount, cfg.samplingMode);
  const sampleCount = Math.floor(baseDirs.length / 3);
  const invSampleCount = 1.0 / sampleCount;

  // Orthonormal SH projection weight:
  //   c0 * Y0 = (1/N) * sum(V_i)
  //   c1 * Y1 = (3/N) * sum(V_i * dir_i) * l1Window
  const l1Scale = 3.0 * invSampleCount * cfg.l1Window;

  let minL0 = Infinity;
  let maxL0 = -Infinity;
  let sumL0 = 0.0;
  let preservedLayerIdCount = 0;

  for (let i = 0; i < vc; i++) {
    const ox = mesh.positions[i * 3];
    const oy = mesh.positions[i * 3 + 1];
    const oz = mesh.positions[i * 3 + 2];

    const nx = mesh.normals[i * 3];
    const ny = mesh.normals[i * 3 + 1];
    const nz = mesh.normals[i * 3 + 2];

    let tx = 1.0,
      ty = 0.0,
      tz = 0.0;
    let bx = 0.0,
      by = 0.0,
      bz = 1.0;
    if (cfg.samplingMode === RaySamplingMode.Hemisphere) {
      [tx, ty, tz, bx, by, bz] = buildOrthonormalBasis(nx, ny, nz);
    }

    let accV = 0.0;
    let accX = 0.0;
    let accY = 0.0;
    let accZ = 0.0;

    for (let s = 0; s < sampleCount; s++) {
      let dx = baseDirs[s * 3];
      let dy = baseDirs[s * 3 + 1];
      let dz = baseDirs[s * 3 + 2];

      if (cfg.samplingMode === RaySamplingMode.Hemisphere) {
        const wx = tx * dx + nx * dy + bx * dz;
        const wy = ty * dx + ny * dy + by * dz;
        const wz = tz * dx + nz * dy + bz * dz;
        dx = wx;
        dy = wy;
        dz = wz;
      }

      const hairHits = grid.countRayHits(
        ox,
        oy,
        oz,
        dx,
        dy,
        dz,
        cfg.rayBias,
        cfg.maxRayDistance,
        i,
        cfg.doubleSidedTriangles
      );

      let transmittance = Math.exp(-cfg.extinction * hairHits);

      if (headSdf !== null) {
        const hitHead = raymarchHeadSdfOccluded(
          ox,
          oy,
          oz,
          dx,
          dy,
          dz,
          headSdf,
          cfg.maxRayDistance,
          cfg.sdfMaxSteps,
          cfg.sdfHitEpsilon,
          cfg.sdfStartOffset
        );
        if (hitHead) {
          transmittance *= cfg.headTransmittance;
        }
      }

      accV += transmittance;
      accX += transmittance * dx;
      accY += transmittance * dy;
      accZ += transmittance * dz;
    }

    const l0 = Math.max(0.0, Math.min(1.0, accV * invSampleCount));
    let l1x = accX * l1Scale;
    let l1y = accY * l1Scale;
    let l1z = accZ * l1Scale;

    if (cfg.packingMode === L1ShPackingMode.BentDirectionUv3Only) {
      l1x = Math.max(-1.0, Math.min(1.0, l1x));
      l1y = Math.max(-1.0, Math.min(1.0, l1y));
      l1z = Math.max(-1.0, Math.min(1.0, l1z));
    }

    shL0[i] = l0;
    shL1[i * 3] = l1x;
    shL1[i * 3 + 1] = l1y;
    shL1[i * 3 + 2] = l1z;

    // Preserve UV3.w (CardLayerId) untouched
    const uv3Base = i * 4;
    const originalLayerId = mesh.uv3[uv3Base + 3];
    mesh.uv3[uv3Base] = l1x;
    mesh.uv3[uv3Base + 1] = l1y;
    mesh.uv3[uv3Base + 2] = l1z;
    mesh.uv3[uv3Base + 3] = originalLayerId;
    preservedLayerIdCount++;

    if (cfg.packingMode === L1ShPackingMode.CanonicalL0Uv1_L1Uv3) {
      // Direct light: L0 always goes to UV1.z.
      mesh.uv1[i * 4 + 2] = l0;
      // Ambient light: UV0.z per AmbientAoMode.
      const aoIdx = i * 4 + 2;
      if (cfg.ambientAoMode === AmbientAoMode.Replace) {
        mesh.uv0[aoIdx] = l0;
      } else if (cfg.ambientAoMode === AmbientAoMode.Multiply) {
        mesh.uv0[aoIdx] = Math.max(0.0, Math.min(1.0, mesh.uv0[aoIdx] * l0));
      }
    }

    if (l0 < minL0) minL0 = l0;
    if (l0 > maxL0) maxL0 = l0;
    sumL0 += l0;
  }

  return {
    vertexCount: vc,
    triangleCount: grid.triangleCount,
    sampleCount,
    gridDims: [grid.nx, grid.ny, grid.nz],
    shL0,
    shL1,
    minL0: vc > 0 ? minL0 : 1.0,
    maxL0: vc > 0 ? maxL0 : 1.0,
    meanL0: vc > 0 ? sumL0 / vc : 1.0,
    totalRaysCast: vc * sampleCount,
    preservedLayerIdCount,
  };
}

// ============================================================================
// Mid-Tier Dynamic Option: 3-Layer RGBA8 Deep Opacity Map (DOM) Math Helpers
// ============================================================================

export interface DeepOpacityMapConfig {
  /** Cumulative light-space depth boundaries [d0, d1, d2] behind the front-most hair depth z0 */
  layerDepths: [number, number, number];
  /** Beer-Lambert optical extinction coefficient (default 5.5 -> exp(-5.5 * density)) */
  extinctionCoeff: number;
  /** Maximum accumulated density mapped to 1.0 (255) in each RGBA8 layer channel */
  maxDensityPerLayer: number;
  /** Light-space receiver depth bias to prevent self-shadow acne */
  depthBias: number;
  /** Target square shadow map resolution (e.g. 512 or 1024) */
  resolution: number;
}

export interface DeepOpacityLayerSample {
  layer0: number;
  layer1: number;
  layer2: number;
  totalAlpha: number;
}

export function defaultDeepOpacityMapConfig(): DeepOpacityMapConfig {
  return {
    layerDepths: [0.04, 0.12, 0.28],
    extinctionCoeff: DEFAULT_DOM_EXTINCTION,
    maxDensityPerLayer: 1.0,
    depthBias: 0.002,
    resolution: 1024,
  };
}

/**
 * Accumulates a hair fragment's alpha into the appropriate 3-layer Deep Opacity Map bin
 * based on its light-space depth offset `deltaDepth = z - z0`.
 */
export function accumulateDeepOpacityLayer(
  deltaDepth: number,
  fragmentAlpha: number,
  cfg: DeepOpacityMapConfig,
  accum: DeepOpacityLayerSample
): DeepOpacityLayerSample {
  if (deltaDepth < 0.0 || fragmentAlpha <= 0.0) return accum;
  const a = Math.max(0.0, Math.min(1.0, fragmentAlpha));
  const [d0, d1, d2] = cfg.layerDepths;

  if (deltaDepth <= d0) {
    accum.layer0 += a;
  } else if (deltaDepth <= d1) {
    accum.layer1 += a;
  } else if (deltaDepth <= d2) {
    accum.layer2 += a;
  }
  accum.totalAlpha = Math.min(1.0, accum.totalAlpha + a);
  return accum;
}

/**
 * Packs floating-point 3-layer densities into an RGBA8 texel `[r, g, b, a]` in `0..255`.
 */
export function packDeepOpacityRgba8(
  sample: DeepOpacityLayerSample,
  cfg: DeepOpacityMapConfig
): [number, number, number, number] {
  const invMax = 1.0 / Math.max(cfg.maxDensityPerLayer, 1e-5);
  const toByte = (v: number): number =>
    Math.round(Math.max(0.0, Math.min(1.0, v)) * 255.0);
  return [
    toByte(sample.layer0 * invMax),
    toByte(sample.layer1 * invMax),
    toByte(sample.layer2 * invMax),
    toByte(sample.totalAlpha),
  ];
}

/**
 * Unpacks an RGBA8 texel `[r, g, b, a]` (0..255) back to floating-point layer densities.
 */
export function unpackDeepOpacityRgba8(
  r: number,
  g: number,
  b: number,
  a: number,
  cfg: DeepOpacityMapConfig
): DeepOpacityLayerSample {
  const scale = cfg.maxDensityPerLayer / 255.0;
  return {
    layer0: r * scale,
    layer1: g * scale,
    layer2: b * scale,
    totalAlpha: a / 255.0,
  };
}

/**
 * Evaluates Beer-Lambert transmittance `exp(-extinctionCoeff * density)` (default `exp(-5.5 * density)`)
 * at light-space depth offset `deltaDepth = z - z0` across the 3 RGBA8 opacity layers.
 */
export function evaluateDeepOpacityTransmittance(
  deltaDepth: number,
  sample: DeepOpacityLayerSample,
  cfg: DeepOpacityMapConfig = defaultDeepOpacityMapConfig()
): number {
  const dz = deltaDepth - cfg.depthBias;
  if (dz <= 0.0) return 1.0;

  const [d0, d1, d2] = cfg.layerDepths;
  const span0 = Math.max(d0, 1e-5);
  const span1 = Math.max(d1 - d0, 1e-5);
  const span2 = Math.max(d2 - d1, 1e-5);

  let density: number;
  if (dz <= d0) {
    density = sample.layer0 * (dz / span0);
  } else if (dz <= d1) {
    density = sample.layer0 + sample.layer1 * ((dz - d0) / span1);
  } else if (dz <= d2) {
    density = sample.layer0 + sample.layer1 + sample.layer2 * ((dz - d1) / span2);
  } else {
    density = sample.layer0 + sample.layer1 + sample.layer2;
  }

  return Math.exp(-cfg.extinctionCoeff * Math.max(0.0, density));
}

/**
 * Exact HLSL evaluation snippet matching `AetherStrand_HairV2_URP.shader` for both
 * offline L1 SH self-shadowing (UV1.z + UV3.xyz) and Mid-tier 3-layer RGBA8 Deep Opacity Map.
 */
export const AETHERSTRAND_SELF_SHADOW_HLSL_SNIPPET = `
// --- AetherStrand 2.0 L1 SH Self-Shadow Evaluation (UV1.z = L0, UV3.xyz = L1, UV3.w = CardLayerId) ---
float EvaluateHairL1SHVisibility(float shL0, float3 shL1, float3 lightDirWS)
{
    return saturate(shL0 + dot(shL1, normalize(lightDirWS)));
}

// --- AetherStrand 2.0 Mid-Tier 3-Layer RGBA8 Deep Opacity Map Evaluation (exp(-5.5 * density)) ---
float EvaluateHairDeepOpacityMap(float deltaDepth, float3 domLayersRGB, float3 layerDepths, float maxDensityPerLayer, float extinctionCoeff)
{
    if (deltaDepth <= 0.0) return 1.0;
    float3 d = domLayersRGB * maxDensityPerLayer;
    float span0 = max(layerDepths.x, 1e-5);
    float span1 = max(layerDepths.y - layerDepths.x, 1e-5);
    float span2 = max(layerDepths.z - layerDepths.y, 1e-5);

    float density;
    if (deltaDepth <= layerDepths.x)
        density = d.x * (deltaDepth / span0);
    else if (deltaDepth <= layerDepths.y)
        density = d.x + d.y * ((deltaDepth - layerDepths.x) / span1);
    else if (deltaDepth <= layerDepths.z)
        density = d.x + d.y + d.z * ((deltaDepth - layerDepths.y) / span2);
    else
        density = d.x + d.y + d.z;

    return exp(-extinctionCoeff * max(0.0, density));
}
`.trim();
