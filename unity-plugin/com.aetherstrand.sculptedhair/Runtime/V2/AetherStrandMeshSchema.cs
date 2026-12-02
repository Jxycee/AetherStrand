using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace AetherStrand.V2
{
    /// <summary>
    /// AetherStrand 2.0 — Canonical Vertex &amp; UV Schema (AET-24). Mirrors TypeScript `meshSchema.ts`
    /// (same layout; values agree within float32 tolerance, not bit for bit).
    /// - Position / Normal / Tangent : Real geometric normal + root-to-tip flow tangent (w = handedness)
    /// - UV0 (Vector4)               : [cardU, coordU (0=root .. 1=tip), bakedAO, lockStyle (0 unless LockStage; EncodeLockStyle)]
    /// - UV1 (Vector4)               : [rootU, rootV, shL0, perStrandSeed]
    /// - UV2 (Vector4)               : [octSmoothNx, octSmoothNy, ringU, ringV]
    /// - UV3 (Vector4)               : [shL1x, shL1y, shL1z, layerId]
    /// - Vertex Color (Color)        : [windOrOutlineRGB, stiffnessOrWidthA]
    ///
    /// Occlusion is applied exactly once per lighting term:
    /// - bakedAO (UV0.z) scales ambient / indirect light only.
    /// - shL0 + dot(shL1, L) (UV1.z, UV3.xyz: 4 floats of L1 SH) scales direct light only.
    /// Unbaked meshes carry shL0 = 1 and shL1 = 0 (fully visible), so direct light is never darkened
    /// by the ambient heuristic. Float4 UVs need Float32 vertex streams: keep Mesh Compression off and
    /// don't round-trip through FBX (its UV sets are 2D) without the sidecar from red-team fix 3.
    /// </summary>
    public enum CardLayerId
    {
        InnerMass = 0,
        MainLocks = 1,
        EdgeCards = 2,
        StrandCards = 3,
        FadeCaps = 4
    }

    public enum CrossSectionType
    {
        Flat2 = 0,
        VShape3 = 1,
        Curved4 = 2,
        TaperedPrism3 = 3
    }

    public sealed class CompiledHairMeshData
    {
        public const int SchemaVersion = 2;

        public Vector3[] Positions;
        public Vector3[] Normals;
        public Vector4[] Tangents;
        public Vector4[] Uv0;
        public Vector4[] Uv1;
        public Vector4[] Uv2;
        public Vector4[] Uv3;
        public Color[] Colors;
        public int[] Indices;
        /// <summary>Build-time only (not uploaded): per-vertex source normal for the smooth normal (lock shading); a zero
        /// vector = the real card normal. Null = every vertex uses the real card normal.</summary>
        public Vector3[] ShadeSource;
        /// <summary>Build-time only: per-vertex dome blend for the smooth normal; below 0 = the dome config's.</summary>
        public float[] ShadeBlend;

        public int VertexCount => Positions != null ? Positions.Length : 0;

        public CompiledHairMeshData(int vertexCount, int indexCount)
        {
            Positions = new Vector3[vertexCount];
            Normals = new Vector3[vertexCount];
            Tangents = new Vector4[vertexCount];
            Uv0 = new Vector4[vertexCount];
            Uv1 = new Vector4[vertexCount];
            Uv2 = new Vector4[vertexCount];
            Uv3 = new Vector4[vertexCount];
            Colors = new Color[vertexCount];
            Indices = new int[indexCount];
        }

        /// <summary>
        /// Uploads canonical attributes to a Unity Mesh using 32-bit indices when needed.
        /// </summary>
        public Mesh ToUnityMesh(string meshName = "AetherStrand_V2_Hair")
        {
            var mesh = new Mesh
            {
                name = meshName,
                indexFormat = VertexCount > 65535 ? IndexFormat.UInt32 : IndexFormat.UInt16
            };

            mesh.SetVertices(Positions);
            mesh.SetNormals(Normals);
            mesh.SetTangents(Tangents);
            mesh.SetUVs(0, Uv0);
            mesh.SetUVs(1, Uv1);
            mesh.SetUVs(2, Uv2);
            mesh.SetUVs(3, Uv3);
            mesh.SetColors(Colors);
            mesh.SetTriangles(Indices, 0, true);
            mesh.RecalculateBounds();
            return mesh;
        }
    }

    public static class AetherStrandMeshSchema
    {
        public static float SignNotZero(float v) => v >= 0f ? 1f : -1f;

        /// <summary>
        /// Encodes a unit 3D normal into 2D octahedral coordinates in [-1, 1]^2.
        /// Matches `encodeOctNormal` in `meshSchema.ts` and HLSL `DecodeOctNormal`.
        /// </summary>
        public static Vector2 EncodeOctNormal(Vector3 n)
        {
            Vector2d oct = EncodeOctNormal64(n);
            return new Vector2((float)oct.x, (float)oct.y);
        }

        internal static Vector2d EncodeOctNormal64(Vector3d n)
        {
            double len = n.Length;
            if (len < 1e-8) return default;
            n /= len;

            double invL1 = 1.0 / (Math.Abs(n.x) + Math.Abs(n.y) + Math.Abs(n.z));
            double ox = n.x * invL1;
            double oy = n.y * invL1;

            if (n.z < 0.0)
            {
                double wx = (1.0 - Math.Abs(oy)) * (ox >= 0.0 ? 1.0 : -1.0);
                double wy = (1.0 - Math.Abs(ox)) * (oy >= 0.0 ? 1.0 : -1.0);
                ox = wx;
                oy = wy;
            }

            return new Vector2d(ox, oy);
        }

        /// <summary>
        /// Decodes 2D octahedral coordinates in [-1, 1]^2 back to a unit 3D normal.
        /// </summary>
        public static Vector3 DecodeOctNormal(Vector2 oct)
        {
            float x = oct.x;
            float y = oct.y;
            float z = 1f - Mathf.Abs(x) - Mathf.Abs(y);

            if (z < 0f)
            {
                float oldX = x;
                x = (1f - Mathf.Abs(y)) * SignNotZero(oldX);
                y = (1f - Mathf.Abs(oldX)) * SignNotZero(y);
            }

            var v = new Vector3(x, y, z);
            float len = v.magnitude;
            return len > 1e-8f ? v / len : Vector3.up;
        }

        public static bool Validate(CompiledHairMeshData data, out List<string> errors)
        {
            errors = new List<string>();
            if (data == null)
            {
                errors.Add("Mesh data is null.");
                return false;
            }

            int vc = data.VertexCount;
            if (data.Normals.Length != vc) errors.Add("Normals length mismatch.");
            if (data.Tangents.Length != vc) errors.Add("Tangents length mismatch.");
            if (data.Uv0.Length != vc) errors.Add("UV0 length mismatch.");
            if (data.Uv1.Length != vc) errors.Add("UV1 length mismatch.");
            if (data.Uv2.Length != vc) errors.Add("UV2 length mismatch.");
            if (data.Uv3.Length != vc) errors.Add("UV3 length mismatch.");
            if (data.Colors.Length != vc) errors.Add("Colors length mismatch.");
            if (data.Indices.Length % 3 != 0) errors.Add("Indices length not divisible by 3.");

            for (int i = 0; i < data.Indices.Length; i++)
            {
                if (data.Indices[i] < 0 || data.Indices[i] >= vc)
                {
                    errors.Add($"Index {i} out of bounds ({data.Indices[i]} / {vc}).");
                    break;
                }
            }

            for (int i = 0; i < vc; i++)
            {
                Vector3 p = data.Positions[i];
                if (float.IsNaN(p.x) || float.IsNaN(p.y) || float.IsNaN(p.z) ||
                    float.IsInfinity(p.x) || float.IsInfinity(p.y) || float.IsInfinity(p.z))
                {
                    errors.Add($"Position[{i}] is non-finite.");
                    break;
                }
                if (Mathf.Abs(data.Normals[i].magnitude - 1f) > 1e-2f)
                {
                    errors.Add($"Normal[{i}] is not unit length.");
                    break;
                }
            }

            return errors.Count == 0;
        }
    }
}
