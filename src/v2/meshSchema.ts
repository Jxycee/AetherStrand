/**
 * AetherStrand 2.0 — Canonical Vertex & UV Schema (AET-24)
 *
 * Shared attribute layout for compiled hair meshes across Web (Three.js), Unity 6 URP
 * (C#/HLSL) and the Blender bridge. Mirrored by AetherStrandMeshSchema.cs (same layout;
 * values agree within float32 tolerance, not bit for bit):
 *
 * - Position / Normal / Tangent : Real geometric normal (specular/transmission) + root-to-tip flow tangent (w = handedness)
 * - UV0 (float4)                : [cardU, coordU (0=root .. 1=tip), bakedAO, lockStyle (0 unless lockStage; ribbonGeometry encodeLockStyle)]
 * - UV1 (float4)                : [rootU, rootV, shL0, perStrandSeed]
 * - UV2 (float4)                : [octSmoothNx, octSmoothNy, ringU, ringV] (uncompressed oct-encoded smoothed normal + front-ortho highlight UV)
 * - UV3 (float4)                : [shL1x, shL1y, shL1z, layerId] (offline L1 SH self-shadow or bent normal + CardLayerId)
 * - Vertex Color (RGBA)         : [windOrOutlineR, windOrOutlineG, windOrOutlineB, stiffnessOrWidthA]
 *
 * Occlusion is applied once per lighting term: bakedAO (UV0.z) scales ambient only;
 * shL0 + dot(shL1, L) (UV1.z + UV3.xyz, 4 floats of L1 SH) scales direct light only.
 * Unbaked meshes carry shL0 = 1, shL1 = 0. FBX UV sets are 2D, so float4 UVs need the
 * Blender sidecar (red-team fix 3) or a glTF/raw export to survive a round trip.
 *
 * Clean-room, IP-free, deterministic.
 */

export const MESH_SCHEMA_VERSION = 2;

export enum CardLayerId {
  InnerMass = 0,
  MainLocks = 1,
  EdgeCards = 2,
  StrandCards = 3,
  FadeCaps = 4,
}

export enum CrossSectionType {
  Flat2 = 0,
  VShape3 = 1,
  Curved4 = 2,
  TaperedPrism3 = 3,
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Vec4 {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface CompiledHairMesh {
  schemaVersion: number;
  vertexCount: number;
  /** Length = vertexCount * 3 */
  positions: Float32Array;
  /** Real geometric card normals; length = vertexCount * 3 */
  normals: Float32Array;
  /** Root-to-tip flow tangents (xyz + handedness w); length = vertexCount * 4 */
  tangents: Float32Array;
  /** UV0: [cardU, coordU, bakedAO (ambient only), lockStyle (encodeLockStyle; 0 unless lockStage)]; length = vertexCount * 4 */
  uv0: Float32Array;
  /** UV1: [rootU, rootV, shL0 (direct only, 1 when unbaked), seed]; length = vertexCount * 4 */
  uv1: Float32Array;
  /** UV2: [octSmoothNx, octSmoothNy, ringU, ringV]; length = vertexCount * 4 */
  uv2: Float32Array;
  /** UV3: [shL1x, shL1y, shL1z, layerId]; length = vertexCount * 4 */
  uv3: Float32Array;
  /** Vertex Color RGBA: [wind/outline RGB, stiffness/width A]; length = vertexCount * 4 */
  colors: Float32Array;
  /** Triangle indices */
  indices: Uint32Array;
  /**
   * Build-time only (not exported): per-vertex source normal for the smooth normal (lock shading), length =
   * vertexCount * 3; a zero vector = the real card normal. Absent = every vertex uses the real card normal.
   */
  shadeSource?: Float32Array;
  /** Build-time only: per-vertex dome blend for the smooth normal; below 0 = the dome config's. Absent = all default. */
  shadeBlend?: Float32Array;
}

export function allocateCompiledHairMesh(
  vertexCount: number,
  indexCount: number
): CompiledHairMesh {
  return {
    schemaVersion: MESH_SCHEMA_VERSION,
    vertexCount,
    positions: new Float32Array(vertexCount * 3),
    normals: new Float32Array(vertexCount * 3),
    tangents: new Float32Array(vertexCount * 4),
    uv0: new Float32Array(vertexCount * 4),
    uv1: new Float32Array(vertexCount * 4),
    uv2: new Float32Array(vertexCount * 4),
    uv3: new Float32Array(vertexCount * 4),
    colors: new Float32Array(vertexCount * 4),
    indices: new Uint32Array(indexCount),
  };
}

/**
 * Sign function returning +1 for >= 0 and -1 for < 0 (matches HLSL/GLSL signNotZero).
 */
export function signNotZero(v: number): number {
  return v >= 0 ? 1.0 : -1.0;
}

/**
 * Encodes a unit 3D normal into 2D octahedral coordinates in [-1, 1]^2.
 * Matches AetherStrandMeshSchema.EncodeOctNormal in C# and HLSL/GLSL verbatim.
 *
 * HLSL/GLSL decode snippet:
 *   float3 DecodeOctNormal(float2 e) {
 *     float3 n = float3(e.x, e.y, 1.0 - abs(e.x) - abs(e.y));
 *     if (n.z < 0.0) {
 *       float2 s = float2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
 *       n.xy = (1.0 - abs(n.yx)) * s;
 *     }
 *     return normalize(n);
 *   }
 */
export function encodeOctNormal(nx: number, ny: number, nz: number): Vec2 {
  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-8) {
    return { x: 0, y: 0 };
  }
  const x = nx / len;
  const y = ny / len;
  const z = nz / len;

  const invL1 = 1.0 / (Math.abs(x) + Math.abs(y) + Math.abs(z));
  let ox = x * invL1;
  let oy = y * invL1;

  if (z < 0.0) {
    const wrappedX = (1.0 - Math.abs(oy)) * signNotZero(ox);
    const wrappedY = (1.0 - Math.abs(ox)) * signNotZero(oy);
    ox = wrappedX;
    oy = wrappedY;
  }

  return { x: ox, y: oy };
}

/**
 * Decodes 2D octahedral coordinates in [-1, 1]^2 back to a unit 3D normal.
 */
export function decodeOctNormal(ox: number, oy: number): Vec3 {
  let x = ox;
  let y = oy;
  const z = 1.0 - Math.abs(x) - Math.abs(y);

  if (z < 0.0) {
    const oldX = x;
    x = (1.0 - Math.abs(y)) * signNotZero(oldX);
    y = (1.0 - Math.abs(oldX)) * signNotZero(y);
  }

  const len = Math.hypot(x, y, z);
  if (len < 1e-8) {
    return { x: 0, y: 1, z: 0 };
  }
  return { x: x / len, y: y / len, z: z / len };
}

export interface MeshValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validates structural integrity, finiteness (zero NaNs/Infs), index bounds, and unit-length normals/tangents.
 */
export function validateCompiledMesh(mesh: CompiledHairMesh): MeshValidationResult {
  const errors: string[] = [];
  const vc = mesh.vertexCount;

  if (mesh.schemaVersion !== MESH_SCHEMA_VERSION) {
    errors.push(`Expected schemaVersion ${MESH_SCHEMA_VERSION}, got ${mesh.schemaVersion}`);
  }
  if (mesh.positions.length !== vc * 3) errors.push("positions length mismatch");
  if (mesh.normals.length !== vc * 3) errors.push("normals length mismatch");
  if (mesh.tangents.length !== vc * 4) errors.push("tangents length mismatch");
  if (mesh.uv0.length !== vc * 4) errors.push("uv0 length mismatch");
  if (mesh.uv1.length !== vc * 4) errors.push("uv1 length mismatch");
  if (mesh.uv2.length !== vc * 4) errors.push("uv2 length mismatch");
  if (mesh.uv3.length !== vc * 4) errors.push("uv3 length mismatch");
  if (mesh.colors.length !== vc * 4) errors.push("colors length mismatch");
  if (mesh.indices.length % 3 !== 0) errors.push("indices length not divisible by 3");

  const checkFinite = (arr: Float32Array, name: string) => {
    for (let i = 0; i < arr.length; i++) {
      if (!Number.isFinite(arr[i])) {
        errors.push(`${name}[${i}] is non-finite (${arr[i]})`);
        return;
      }
    }
  };

  checkFinite(mesh.positions, "positions");
  checkFinite(mesh.normals, "normals");
  checkFinite(mesh.tangents, "tangents");
  checkFinite(mesh.uv0, "uv0");
  checkFinite(mesh.uv1, "uv1");
  checkFinite(mesh.uv2, "uv2");
  checkFinite(mesh.uv3, "uv3");
  checkFinite(mesh.colors, "colors");

  for (let i = 0; i < mesh.indices.length; i++) {
    if (mesh.indices[i] >= vc) {
      errors.push(`indices[${i}]=${mesh.indices[i]} out of bounds (vertexCount=${vc})`);
      break;
    }
  }

  for (let i = 0; i < vc; i++) {
    const nLen = Math.hypot(
      mesh.normals[i * 3],
      mesh.normals[i * 3 + 1],
      mesh.normals[i * 3 + 2]
    );
    if (Math.abs(nLen - 1.0) > 1e-2) {
      errors.push(`normal[${i}] not unit length (${nLen.toFixed(4)})`);
      break;
    }
    const tLen = Math.hypot(
      mesh.tangents[i * 4],
      mesh.tangents[i * 4 + 1],
      mesh.tangents[i * 4 + 2]
    );
    if (Math.abs(tLen - 1.0) > 1e-2) {
      errors.push(`tangent[${i}] not unit length (${tLen.toFixed(4)})`);
      break;
    }
  }

  return { valid: errors.length === 0, errors };
}
