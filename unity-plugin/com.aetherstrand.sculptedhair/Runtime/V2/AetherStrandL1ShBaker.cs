using System;
using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// AetherStrand 2.0 — M3 L1 SH Self-Shadow Baker & 3-Layer RGBA8 Deep Opacity Map Helper (AET-33).
    /// Mirrors `l1ShShadowBaker.ts` within float32 tolerance.
    ///
    /// Canonical V2 Vertex Schema Contract (AET-24):
    ///   - UV1.z  : shL0, L0 DC spherical visibility [0, 1] (direct light only)
    ///   - UV0.z  : bakedAO (ambient only); see AmbientAoMode
    ///   - UV3.xyz: L1 SH directional self-shadow coefficients (shL1x, shL1y, shL1z)
    ///   - UV3.w  : CardLayerId — ALWAYS preserved untouched!
    ///
    /// Matching HLSL evaluation snippet for `AetherStrand_HairV2_URP.shader`:
    ///   float EvaluateHairL1SHVisibility(float shL0, float3 shL1, float3 lightDirWS)
    ///   {
    ///       return saturate(shL0 + dot(shL1, normalize(lightDirWS)));
    ///   }
    ///   // In ShadeHairForwardPlus:
    ///   //   float shVis = EvaluateHairL1SHVisibility(saturate(IN.uv1.z), IN.uv3.xyz, mainLight.direction);
    ///   //   float shOcclusion = lerp(1.0, shVis, _SHShadowStrength);
    ///
    /// 100% clean-room, IP-free, deterministic.
    /// </summary>
    public enum RaySamplingMode
    {
        FullSphere = 0,
        Hemisphere = 1
    }

    public enum L1ShPackingMode
    {
        /// <summary>
        /// Canonical V2 lossless L1 SH packing: UV1.z = L0 DC, UV3.xyz = windowed L1, UV3.w = CardLayerId.
        /// Evaluation: saturate(UV1.z + dot(UV3.xyz, normalize(L)))
        /// </summary>
        CanonicalL0Uv1_L1Uv3 = 0,

        /// <summary>
        /// Legacy compatibility packing for `saturate(0.5 + 0.5 * dot(UV3.xyz, normalize(L)))`.
        /// </summary>
        BentDirectionUv3Only = 1
    }

    /// <summary>
    /// What the bake writes into UV0.z (ambient-only AO). UV1.z always receives L0.
    /// Replace: ambient AO = L0 (the visibility average is a true AO estimate).
    /// Multiply: ambient AO = existing heuristic * L0. Preserve: keep the existing UV0.z.
    /// Each choice still applies occlusion once per lighting term, because the shader never
    /// multiplies direct light by UV0.z or ambient light by UV1.z.
    /// </summary>
    public enum AmbientAoMode
    {
        Replace = 0,
        Multiply = 1,
        Preserve = 2
    }

    [Serializable]
    public struct L1ShBakeConfig
    {
        public int SampleCount;
        public RaySamplingMode SamplingMode;
        public L1ShPackingMode PackingMode;
        public AmbientAoMode AmbientAoMode;
        public float Extinction;
        public float HeadTransmittance;
        public float L1Window;
        public float RayBias;
        public float MaxRayDistance;
        public int GridMaxResolution;
        public int SdfMaxSteps;
        public float SdfHitEpsilon;
        public float SdfStartOffset;
        public bool DoubleSidedTriangles;

        public static L1ShBakeConfig Default()
        {
            return new L1ShBakeConfig
            {
                SampleCount = 64,
                SamplingMode = RaySamplingMode.FullSphere,
                PackingMode = L1ShPackingMode.CanonicalL0Uv1_L1Uv3,
                AmbientAoMode = AmbientAoMode.Replace,
                Extinction = 0.45f,
                HeadTransmittance = 0.18f,
                L1Window = 2.0f / 3.0f,
                RayBias = 0.0015f,
                MaxRayDistance = 1.5f,
                GridMaxResolution = 24,
                SdfMaxSteps = 24,
                SdfHitEpsilon = 0.001f,
                SdfStartOffset = 0.004f,
                DoubleSidedTriangles = true
            };
        }
    }

    public sealed class L1ShBakeResult
    {
        public int VertexCount;
        public int TriangleCount;
        public int SampleCount;
        public Vector3Int GridDims;
        public float[] ShL0;
        public Vector3[] ShL1;
        public float MinL0;
        public float MaxL0;
        public float MeanL0;
        public int TotalRaysCast;
        public int PreservedLayerIdCount;
    }

    /// <summary>
    /// Flat CSR Uniform 3D Voxel Grid over compiled hair triangles with 3D Amanatides-Woo DDA
    /// traversal and double-sided Moller-Trumbore ray-triangle intersection.
    /// </summary>
    public sealed class AetherStrandVoxelGrid
    {
        public readonly Vector3 BoundsMin;
        public readonly Vector3 BoundsMax;
        public readonly int Nx;
        public readonly int Ny;
        public readonly int Nz;
        public readonly float CellSizeX;
        public readonly float CellSizeY;
        public readonly float CellSizeZ;
        public readonly float InvCellX;
        public readonly float InvCellY;
        public readonly float InvCellZ;
        public readonly int TriangleCount;

        private readonly Vector3[] _positions;
        private readonly int[] _indices;
        private readonly int[] _cellOffsets;
        private readonly int[] _cellTriangles;
        private readonly int[] _triStamps;
        private int _currentStamp;

        public AetherStrandVoxelGrid(Vector3[] positions, int[] indices, int maxResolution = 24)
        {
            _positions = positions;
            _indices = indices;
            TriangleCount = indices != null ? indices.Length / 3 : 0;
            _triStamps = new int[TriangleCount];

            float minX = float.PositiveInfinity;
            float minY = float.PositiveInfinity;
            float minZ = float.PositiveInfinity;
            float maxX = float.NegativeInfinity;
            float maxY = float.NegativeInfinity;
            float maxZ = float.NegativeInfinity;

            int vc = positions != null ? positions.Length : 0;
            for (int i = 0; i < vc; i++)
            {
                Vector3 p = positions[i];
                if (p.x < minX) minX = p.x;
                if (p.y < minY) minY = p.y;
                if (p.z < minZ) minZ = p.z;
                if (p.x > maxX) maxX = p.x;
                if (p.y > maxY) maxY = p.y;
                if (p.z > maxZ) maxZ = p.z;
            }

            if (float.IsInfinity(minX) || TriangleCount == 0)
            {
                minX = minY = minZ = -1f;
                maxX = maxY = maxZ = 1f;
            }

            const float pad = 1e-3f;
            BoundsMin = new Vector3(minX - pad, minY - pad, minZ - pad);
            BoundsMax = new Vector3(maxX + pad, maxY + pad, maxZ + pad);

            float extX = Mathf.Max(BoundsMax.x - BoundsMin.x, 1e-4f);
            float extY = Mathf.Max(BoundsMax.y - BoundsMin.y, 1e-4f);
            float extZ = Mathf.Max(BoundsMax.z - BoundsMin.z, 1e-4f);
            float maxExt = Mathf.Max(extX, Mathf.Max(extY, extZ));
            int maxRes = Mathf.Clamp(maxResolution, 1, 64);

            Nx = Mathf.Clamp(Mathf.RoundToInt((extX / maxExt) * maxRes), 1, maxRes);
            Ny = Mathf.Clamp(Mathf.RoundToInt((extY / maxExt) * maxRes), 1, maxRes);
            Nz = Mathf.Clamp(Mathf.RoundToInt((extZ / maxExt) * maxRes), 1, maxRes);

            CellSizeX = extX / Nx;
            CellSizeY = extY / Ny;
            CellSizeZ = extZ / Nz;
            InvCellX = 1f / CellSizeX;
            InvCellY = 1f / CellSizeY;
            InvCellZ = 1f / CellSizeZ;

            int totalCells = Nx * Ny * Nz;
            var cellCounts = new int[totalCells];

            // Pass 1: count triangle references per cell
            for (int t = 0; t < TriangleCount; t++)
            {
                Vector3 a = positions[indices[t * 3]];
                Vector3 b = positions[indices[t * 3 + 1]];
                Vector3 c = positions[indices[t * 3 + 2]];

                float tMinX = Mathf.Min(a.x, Mathf.Min(b.x, c.x));
                float tMinY = Mathf.Min(a.y, Mathf.Min(b.y, c.y));
                float tMinZ = Mathf.Min(a.z, Mathf.Min(b.z, c.z));
                float tMaxX = Mathf.Max(a.x, Mathf.Max(b.x, c.x));
                float tMaxY = Mathf.Max(a.y, Mathf.Max(b.y, c.y));
                float tMaxZ = Mathf.Max(a.z, Mathf.Max(b.z, c.z));

                int cx0 = ClampCellX(Mathf.FloorToInt((tMinX - BoundsMin.x) * InvCellX));
                int cy0 = ClampCellY(Mathf.FloorToInt((tMinY - BoundsMin.y) * InvCellY));
                int cz0 = ClampCellZ(Mathf.FloorToInt((tMinZ - BoundsMin.z) * InvCellZ));
                int cx1 = ClampCellX(Mathf.FloorToInt((tMaxX - BoundsMin.x) * InvCellX));
                int cy1 = ClampCellY(Mathf.FloorToInt((tMaxY - BoundsMin.y) * InvCellY));
                int cz1 = ClampCellZ(Mathf.FloorToInt((tMaxZ - BoundsMin.z) * InvCellZ));

                for (int z = cz0; z <= cz1; z++)
                {
                    int zOff = z * Ny * Nx;
                    for (int y = cy0; y <= cy1; y++)
                    {
                        int yOff = zOff + y * Nx;
                        for (int x = cx0; x <= cx1; x++)
                            cellCounts[yOff + x]++;
                    }
                }
            }

            _cellOffsets = new int[totalCells + 1];
            int running = 0;
            for (int c = 0; c < totalCells; c++)
            {
                _cellOffsets[c] = running;
                running += cellCounts[c];
            }
            _cellOffsets[totalCells] = running;

            _cellTriangles = new int[running];
            var writeCursor = new int[totalCells];
            Array.Copy(_cellOffsets, writeCursor, totalCells);

            // Pass 2: scatter triangle indices into CSR array
            for (int t = 0; t < TriangleCount; t++)
            {
                Vector3 a = positions[indices[t * 3]];
                Vector3 b = positions[indices[t * 3 + 1]];
                Vector3 c = positions[indices[t * 3 + 2]];

                float tMinX = Mathf.Min(a.x, Mathf.Min(b.x, c.x));
                float tMinY = Mathf.Min(a.y, Mathf.Min(b.y, c.y));
                float tMinZ = Mathf.Min(a.z, Mathf.Min(b.z, c.z));
                float tMaxX = Mathf.Max(a.x, Mathf.Max(b.x, c.x));
                float tMaxY = Mathf.Max(a.y, Mathf.Max(b.y, c.y));
                float tMaxZ = Mathf.Max(a.z, Mathf.Max(b.z, c.z));

                int cx0 = ClampCellX(Mathf.FloorToInt((tMinX - BoundsMin.x) * InvCellX));
                int cy0 = ClampCellY(Mathf.FloorToInt((tMinY - BoundsMin.y) * InvCellY));
                int cz0 = ClampCellZ(Mathf.FloorToInt((tMinZ - BoundsMin.z) * InvCellZ));
                int cx1 = ClampCellX(Mathf.FloorToInt((tMaxX - BoundsMin.x) * InvCellX));
                int cy1 = ClampCellY(Mathf.FloorToInt((tMaxY - BoundsMin.y) * InvCellY));
                int cz1 = ClampCellZ(Mathf.FloorToInt((tMaxZ - BoundsMin.z) * InvCellZ));

                for (int z = cz0; z <= cz1; z++)
                {
                    int zOff = z * Ny * Nx;
                    for (int y = cy0; y <= cy1; y++)
                    {
                        int yOff = zOff + y * Nx;
                        for (int x = cx0; x <= cx1; x++)
                        {
                            int cellIdx = yOff + x;
                            _cellTriangles[writeCursor[cellIdx]++] = t;
                        }
                    }
                }
            }
        }

        private int ClampCellX(int v) => v < 0 ? 0 : (v >= Nx ? Nx - 1 : v);
        private int ClampCellY(int v) => v < 0 ? 0 : (v >= Ny ? Ny - 1 : v);
        private int ClampCellZ(int v) => v < 0 ? 0 : (v >= Nz ? Nz - 1 : v);

        public int CountRayHits(
            Vector3 origin,
            Vector3 dir,
            float tMin,
            float tMax,
            int ignoreVertexIndex,
            bool doubleSided = true)
        {
            if (TriangleCount == 0) return 0;

            float tEntry = tMin;
            float tExit = tMax;

            if (Mathf.Abs(dir.x) < 1e-8f)
            {
                if (origin.x < BoundsMin.x || origin.x > BoundsMax.x) return 0;
            }
            else
            {
                float invD = 1f / dir.x;
                float t0 = (BoundsMin.x - origin.x) * invD;
                float t1 = (BoundsMax.x - origin.x) * invD;
                if (t0 > t1) { float tmp = t0; t0 = t1; t1 = tmp; }
                if (t0 > tEntry) tEntry = t0;
                if (t1 < tExit) tExit = t1;
                if (tEntry > tExit) return 0;
            }

            if (Mathf.Abs(dir.y) < 1e-8f)
            {
                if (origin.y < BoundsMin.y || origin.y > BoundsMax.y) return 0;
            }
            else
            {
                float invD = 1f / dir.y;
                float t0 = (BoundsMin.y - origin.y) * invD;
                float t1 = (BoundsMax.y - origin.y) * invD;
                if (t0 > t1) { float tmp = t0; t0 = t1; t1 = tmp; }
                if (t0 > tEntry) tEntry = t0;
                if (t1 < tExit) tExit = t1;
                if (tEntry > tExit) return 0;
            }

            if (Mathf.Abs(dir.z) < 1e-8f)
            {
                if (origin.z < BoundsMin.z || origin.z > BoundsMax.z) return 0;
            }
            else
            {
                float invD = 1f / dir.z;
                float t0 = (BoundsMin.z - origin.z) * invD;
                float t1 = (BoundsMax.z - origin.z) * invD;
                if (t0 > t1) { float tmp = t0; t0 = t1; t1 = tmp; }
                if (t0 > tEntry) tEntry = t0;
                if (t1 < tExit) tExit = t1;
                if (tEntry > tExit) return 0;
            }

            _currentStamp++;
            if (_currentStamp >= 0x7ffffff0)
            {
                Array.Clear(_triStamps, 0, _triStamps.Length);
                _currentStamp = 1;
            }
            int stamp = _currentStamp;

            Vector3 start = origin + dir * tEntry;
            int ix = ClampCellX(Mathf.FloorToInt((start.x - BoundsMin.x) * InvCellX));
            int iy = ClampCellY(Mathf.FloorToInt((start.y - BoundsMin.y) * InvCellY));
            int iz = ClampCellZ(Mathf.FloorToInt((start.z - BoundsMin.z) * InvCellZ));

            int stepX = dir.x > 0f ? 1 : (dir.x < 0f ? -1 : 0);
            int stepY = dir.y > 0f ? 1 : (dir.y < 0f ? -1 : 0);
            int stepZ = dir.z > 0f ? 1 : (dir.z < 0f ? -1 : 0);

            float tMaxX = stepX != 0
                ? (BoundsMin.x + (ix + (stepX > 0 ? 1 : 0)) * CellSizeX - origin.x) / dir.x
                : float.PositiveInfinity;
            float tMaxY = stepY != 0
                ? (BoundsMin.y + (iy + (stepY > 0 ? 1 : 0)) * CellSizeY - origin.y) / dir.y
                : float.PositiveInfinity;
            float tMaxZ = stepZ != 0
                ? (BoundsMin.z + (iz + (stepZ > 0 ? 1 : 0)) * CellSizeZ - origin.z) / dir.z
                : float.PositiveInfinity;

            float tDeltaX = stepX != 0 ? Mathf.Abs(CellSizeX / dir.x) : float.PositiveInfinity;
            float tDeltaY = stepY != 0 ? Mathf.Abs(CellSizeY / dir.y) : float.PositiveInfinity;
            float tDeltaZ = stepZ != 0 ? Mathf.Abs(CellSizeZ / dir.z) : float.PositiveInfinity;

            int hits = 0;
            int maxSteps = Nx + Ny + Nz + 4;

            for (int s = 0; s < maxSteps; s++)
            {
                int cellIdx = (iz * Ny + iy) * Nx + ix;
                int begin = _cellOffsets[cellIdx];
                int end = _cellOffsets[cellIdx + 1];

                for (int k = begin; k < end; k++)
                {
                    int tri = _cellTriangles[k];
                    if (_triStamps[tri] == stamp) continue;
                    _triStamps[tri] = stamp;

                    int v0Idx = _indices[tri * 3];
                    int v1Idx = _indices[tri * 3 + 1];
                    int v2Idx = _indices[tri * 3 + 2];
                    if (v0Idx == ignoreVertexIndex || v1Idx == ignoreVertexIndex || v2Idx == ignoreVertexIndex)
                        continue;

                    if (AetherStrandL1ShBaker.RayTriangleMollerTrumbore(
                            origin, dir,
                            _positions[v0Idx], _positions[v1Idx], _positions[v2Idx],
                            tMin, tMax, doubleSided))
                    {
                        hits++;
                    }
                }

                if (tMaxX < tMaxY)
                {
                    if (tMaxX < tMaxZ)
                    {
                        if (tMaxX > tExit) break;
                        ix += stepX;
                        if (ix < 0 || ix >= Nx) break;
                        tMaxX += tDeltaX;
                    }
                    else
                    {
                        if (tMaxZ > tExit) break;
                        iz += stepZ;
                        if (iz < 0 || iz >= Nz) break;
                        tMaxZ += tDeltaZ;
                    }
                }
                else
                {
                    if (tMaxY < tMaxZ)
                    {
                        if (tMaxY > tExit) break;
                        iy += stepY;
                        if (iy < 0 || iy >= Ny) break;
                        tMaxY += tDeltaY;
                    }
                    else
                    {
                        if (tMaxZ > tExit) break;
                        iz += stepZ;
                        if (iz < 0 || iz >= Nz) break;
                        tMaxZ += tDeltaZ;
                    }
                }
            }

            return hits;
        }
    }

    public static class AetherStrandL1ShBaker
    {
        public const float ShY0 = 0.28209479177387814f;
        public const float ShY1 = 0.4886025119029199f;
        public const float FibonacciGoldenAngle = 2.3999632297286533f;
        public const float DefaultDomExtinction = 5.5f;

        /// <summary>
        /// Generates deterministic Fibonacci-sphere unit directions.
        /// Uses antipodal pairing for even FullSphere counts so the directional sum is identically zero.
        /// </summary>
        public static Vector3[] GenerateFibonacciDirections(int sampleCount, RaySamplingMode mode = RaySamplingMode.FullSphere)
        {
            int n = Mathf.Max(4, sampleCount);
            var dirs = new Vector3[n];

            if (mode == RaySamplingMode.FullSphere && (n % 2 == 0))
            {
                int half = n >> 1;
                for (int i = 0; i < half; i++)
                {
                    float y = 1f - (i + 0.5f) / half;
                    float r = Mathf.Sqrt(Mathf.Max(0f, 1f - y * y));
                    float theta = FibonacciGoldenAngle * i;
                    var d = new Vector3(Mathf.Cos(theta) * r, y, Mathf.Sin(theta) * r);
                    dirs[i * 2] = d;
                    dirs[i * 2 + 1] = -d;
                }
                return dirs;
            }

            for (int i = 0; i < n; i++)
            {
                float y = mode == RaySamplingMode.Hemisphere
                    ? 1f - (i + 0.5f) / n
                    : 1f - (2f * (i + 0.5f)) / n;
                float r = Mathf.Sqrt(Mathf.Max(0f, 1f - y * y));
                float theta = FibonacciGoldenAngle * i;
                dirs[i] = new Vector3(Mathf.Cos(theta) * r, y, Mathf.Sin(theta) * r);
            }

            return dirs;
        }

        private static void BuildOrthonormalBasis(Vector3 n, out Vector3 t, out Vector3 b)
        {
            Vector3 up = Mathf.Abs(n.y) < 0.999f ? Vector3.up : Vector3.right;
            t = Vector3.Cross(up, n);
            float len = t.magnitude;
            t = len > 1e-8f ? t / len : Vector3.right;
            b = Vector3.Cross(n, t);
        }

        /// <summary>
        /// Moller-Trumbore ray-triangle intersection within [tMin, tMax].
        /// </summary>
        public static bool RayTriangleMollerTrumbore(
            Vector3 origin,
            Vector3 dir,
            Vector3 v0,
            Vector3 v1,
            Vector3 v2,
            float tMin,
            float tMax,
            bool doubleSided = true)
        {
            Vector3 e1 = v1 - v0;
            Vector3 e2 = v2 - v0;
            Vector3 pvec = Vector3.Cross(dir, e2);
            float det = Vector3.Dot(e1, pvec);

            if (doubleSided)
            {
                if (Mathf.Abs(det) < 1e-7f) return false;
            }
            else
            {
                if (det < 1e-7f) return false;
            }

            float invDet = 1f / det;
            Vector3 tvec = origin - v0;
            float u = Vector3.Dot(tvec, pvec) * invDet;
            if (u < 0f || u > 1f) return false;

            Vector3 qvec = Vector3.Cross(tvec, e1);
            float v = Vector3.Dot(dir, qvec) * invDet;
            if (v < 0f || u + v > 1f) return false;

            float t = Vector3.Dot(e2, qvec) * invDet;
            return t >= tMin && t <= tMax;
        }

        /// <summary>
        /// Sphere-traces the analytical Head SDF along (origin + t * dir).
        /// </summary>
        public static bool RaymarchHeadSdfOccluded(
            Vector3 origin,
            Vector3 dir,
            in HeadSdfConfig headSdf,
            float maxDistance = 1.5f,
            int maxSteps = 24,
            float hitEpsilon = 0.001f,
            float startOffset = 0.004f)
        {
            float d0 = AetherStrandHeadSdf.EvalDistance(origin, headSdf);
            float t = startOffset;

            if (d0 < hitEpsilon)
            {
                float dStep = AetherStrandHeadSdf.EvalDistance(origin + dir * startOffset, headSdf);
                return dStep <= d0;
            }

            for (int step = 0; step < maxSteps; step++)
            {
                if (t > maxDistance) return false;
                float d = AetherStrandHeadSdf.EvalDistance(origin + dir * t, headSdf);
                if (d <= hitEpsilon) return true;
                t += Mathf.Max(d, hitEpsilon * 2f);
            }

            return false;
        }

        /// <summary>
        /// Evaluates baked L1 SH self-shadow visibility for a given light direction.
        /// Exact CPU mirror of the HLSL evaluation snippet in `AetherStrand_HairV2_URP.shader`.
        /// </summary>
        public static float EvaluateL1ShVisibility(float shL0, Vector3 shL1, Vector3 lightDir)
        {
            float len = lightDir.magnitude;
            if (len < 1e-8f) return Mathf.Clamp01(shL0);
            Vector3 l = lightDir / len;
            return Mathf.Clamp01(shL0 + Vector3.Dot(shL1, l));
        }

        /// <summary>
        /// Evaluates the final shader occlusion term with `_SHShadowStrength`.
        /// </summary>
        public static float EvaluateL1ShShaderOcclusion(float shL0, Vector3 shL1, Vector3 lightDir, float shShadowStrength = 0.65f)
        {
            float vis = EvaluateL1ShVisibility(shL0, shL1, lightDir);
            return Mathf.Lerp(1f, vis, shShadowStrength);
        }

        /// <summary>
        /// Bakes per-vertex L1 SH self-shadow visibility across `mesh` while strictly preserving `mesh.Uv3[i].w` (CardLayerId).
        /// </summary>
        public static L1ShBakeResult Bake(
            CompiledHairMeshData mesh,
            in L1ShBakeConfig config,
            HeadSdfConfig? headSdf = null)
        {
            if (mesh == null) throw new ArgumentNullException(nameof(mesh));

            int vc = mesh.VertexCount;
            var shL0 = new float[vc];
            var shL1 = new Vector3[vc];

            var grid = new AetherStrandVoxelGrid(mesh.Positions, mesh.Indices, config.GridMaxResolution);
            Vector3[] baseDirs = GenerateFibonacciDirections(config.SampleCount, config.SamplingMode);
            int sampleCount = baseDirs.Length;
            float invSampleCount = 1f / sampleCount;
            float l1Scale = 3f * invSampleCount * config.L1Window;

            bool useHeadSdf = headSdf.HasValue;
            HeadSdfConfig sdfCfg = useHeadSdf ? headSdf.Value : default;

            float minL0 = float.PositiveInfinity;
            float maxL0 = float.NegativeInfinity;
            float sumL0 = 0f;
            int preservedCount = 0;

            for (int i = 0; i < vc; i++)
            {
                Vector3 origin = mesh.Positions[i];
                Vector3 normal = mesh.Normals[i];

                Vector3 tBasis = Vector3.right;
                Vector3 bBasis = Vector3.forward;
                if (config.SamplingMode == RaySamplingMode.Hemisphere)
                    BuildOrthonormalBasis(normal, out tBasis, out bBasis);

                float accV = 0f;
                float accX = 0f;
                float accY = 0f;
                float accZ = 0f;

                for (int s = 0; s < sampleCount; s++)
                {
                    Vector3 d = baseDirs[s];
                    if (config.SamplingMode == RaySamplingMode.Hemisphere)
                        d = tBasis * d.x + normal * d.y + bBasis * d.z;

                    int hairHits = grid.CountRayHits(
                        origin, d,
                        config.RayBias, config.MaxRayDistance,
                        i, config.DoubleSidedTriangles);

                    float transmittance = Mathf.Exp(-config.Extinction * hairHits);

                    if (useHeadSdf && RaymarchHeadSdfOccluded(
                            origin, d, sdfCfg,
                            config.MaxRayDistance, config.SdfMaxSteps,
                            config.SdfHitEpsilon, config.SdfStartOffset))
                    {
                        transmittance *= config.HeadTransmittance;
                    }

                    accV += transmittance;
                    accX += transmittance * d.x;
                    accY += transmittance * d.y;
                    accZ += transmittance * d.z;
                }

                float l0 = Mathf.Clamp01(accV * invSampleCount);
                var l1 = new Vector3(accX * l1Scale, accY * l1Scale, accZ * l1Scale);

                if (config.PackingMode == L1ShPackingMode.BentDirectionUv3Only)
                {
                    l1.x = Mathf.Clamp(l1.x, -1f, 1f);
                    l1.y = Mathf.Clamp(l1.y, -1f, 1f);
                    l1.z = Mathf.Clamp(l1.z, -1f, 1f);
                }

                shL0[i] = l0;
                shL1[i] = l1;

                // Explicitly preserve UV3.w (CardLayerId) untouched
                float preservedLayerId = mesh.Uv3[i].w;
                mesh.Uv3[i] = new Vector4(l1.x, l1.y, l1.z, preservedLayerId);
                preservedCount++;

                if (config.PackingMode == L1ShPackingMode.CanonicalL0Uv1_L1Uv3)
                {
                    Vector4 uv1 = mesh.Uv1[i];
                    uv1.z = l0;
                    mesh.Uv1[i] = uv1;

                    Vector4 uv0 = mesh.Uv0[i];
                    if (config.AmbientAoMode == AmbientAoMode.Replace)
                        uv0.z = l0;
                    else if (config.AmbientAoMode == AmbientAoMode.Multiply)
                        uv0.z = Mathf.Clamp01(uv0.z * l0);
                    mesh.Uv0[i] = uv0;
                }

                if (l0 < minL0) minL0 = l0;
                if (l0 > maxL0) maxL0 = l0;
                sumL0 += l0;
            }

            return new L1ShBakeResult
            {
                VertexCount = vc,
                TriangleCount = grid.TriangleCount,
                SampleCount = sampleCount,
                GridDims = new Vector3Int(grid.Nx, grid.Ny, grid.Nz),
                ShL0 = shL0,
                ShL1 = shL1,
                MinL0 = vc > 0 ? minL0 : 1f,
                MaxL0 = vc > 0 ? maxL0 : 1f,
                MeanL0 = vc > 0 ? sumL0 / vc : 1f,
                TotalRaysCast = vc * sampleCount,
                PreservedLayerIdCount = preservedCount
            };
        }
    }

    // =========================================================================
    // Mid-Tier Dynamic Option: 3-Layer RGBA8 Deep Opacity Map (DOM) Helpers
    // =========================================================================

    [Serializable]
    public struct DeepOpacityMapConfig
    {
        public Vector3 LayerDepths;
        public float ExtinctionCoeff;
        public float MaxDensityPerLayer;
        public float DepthBias;
        public int Resolution;

        public static DeepOpacityMapConfig Default()
        {
            return new DeepOpacityMapConfig
            {
                LayerDepths = new Vector3(0.04f, 0.12f, 0.28f),
                ExtinctionCoeff = AetherStrandL1ShBaker.DefaultDomExtinction,
                MaxDensityPerLayer = 1.0f,
                DepthBias = 0.002f,
                Resolution = 1024
            };
        }
    }

    public struct DeepOpacityLayerSample
    {
        public float Layer0;
        public float Layer1;
        public float Layer2;
        public float TotalAlpha;
    }

    public static class AetherStrandDeepOpacityMap
    {
        public static void AccumulateLayer(
            float deltaDepth,
            float fragmentAlpha,
            in DeepOpacityMapConfig cfg,
            ref DeepOpacityLayerSample accum)
        {
            if (deltaDepth < 0f || fragmentAlpha <= 0f) return;
            float a = Mathf.Clamp01(fragmentAlpha);

            if (deltaDepth <= cfg.LayerDepths.x)
                accum.Layer0 += a;
            else if (deltaDepth <= cfg.LayerDepths.y)
                accum.Layer1 += a;
            else if (deltaDepth <= cfg.LayerDepths.z)
                accum.Layer2 += a;

            accum.TotalAlpha = Mathf.Min(1f, accum.TotalAlpha + a);
        }

        public static Color32 PackRgba8(in DeepOpacityLayerSample sample, in DeepOpacityMapConfig cfg)
        {
            float invMax = 1f / Mathf.Max(cfg.MaxDensityPerLayer, 1e-5f);
            byte r = (byte)Mathf.RoundToInt(Mathf.Clamp01(sample.Layer0 * invMax) * 255f);
            byte g = (byte)Mathf.RoundToInt(Mathf.Clamp01(sample.Layer1 * invMax) * 255f);
            byte b = (byte)Mathf.RoundToInt(Mathf.Clamp01(sample.Layer2 * invMax) * 255f);
            byte a = (byte)Mathf.RoundToInt(Mathf.Clamp01(sample.TotalAlpha) * 255f);
            return new Color32(r, g, b, a);
        }

        public static DeepOpacityLayerSample UnpackRgba8(Color32 texel, in DeepOpacityMapConfig cfg)
        {
            float scale = cfg.MaxDensityPerLayer / 255f;
            return new DeepOpacityLayerSample
            {
                Layer0 = texel.r * scale,
                Layer1 = texel.g * scale,
                Layer2 = texel.b * scale,
                TotalAlpha = texel.a / 255f
            };
        }

        /// <summary>
        /// Evaluates Beer-Lambert transmittance `exp(-ExtinctionCoeff * density)` (default `exp(-5.5 * density)`).
        /// </summary>
        public static float EvaluateTransmittance(
            float deltaDepth,
            in DeepOpacityLayerSample sample,
            in DeepOpacityMapConfig cfg)
        {
            float dz = deltaDepth - cfg.DepthBias;
            if (dz <= 0f) return 1f;

            float d0 = cfg.LayerDepths.x;
            float d1 = cfg.LayerDepths.y;
            float d2 = cfg.LayerDepths.z;

            float span0 = Mathf.Max(d0, 1e-5f);
            float span1 = Mathf.Max(d1 - d0, 1e-5f);
            float span2 = Mathf.Max(d2 - d1, 1e-5f);

            float density;
            if (dz <= d0)
                density = sample.Layer0 * (dz / span0);
            else if (dz <= d1)
                density = sample.Layer0 + sample.Layer1 * ((dz - d0) / span1);
            else if (dz <= d2)
                density = sample.Layer0 + sample.Layer1 + sample.Layer2 * ((dz - d1) / span2);
            else
                density = sample.Layer0 + sample.Layer1 + sample.Layer2;

            return Mathf.Exp(-cfg.ExtinctionCoeff * Mathf.Max(0f, density));
        }
    }
}
