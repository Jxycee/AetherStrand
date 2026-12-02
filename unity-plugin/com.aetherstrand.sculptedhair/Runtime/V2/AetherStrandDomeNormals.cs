using System;
using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// AetherStrand 2.0 — Smooth-Dome Dual Normal Transfer (AET-26).
    /// Mirrors `domeNormalTransfer.ts` within float32 tolerance. Keeps real geometric card normals
    /// in `Normals` and root-to-tip flow in `Tangents`, while packing the blended
    /// smooth outer-dome normal into UV2.xy (octahedral) and angel-ring UVs into UV2.zw.
    /// </summary>
    [Serializable]
    public struct DomeNormalConfig
    {
        public Vector3d DomeCenter;
        public Vector3d DomeRadii;
        [Range(0.0f, 1.0f)] public double DomeBlend;
        [Range(0.0f, 0.25f)] public double UpwardLift;

        public static DomeNormalConfig Default()
        {
            return new DomeNormalConfig
            {
                DomeCenter = new Vector3d(0.0, 0.445, -0.015),
                DomeRadii = new Vector3d(0.30, 0.34, 0.34),
                DomeBlend = 0.75,
                UpwardLift = 0.08
            };
        }
    }

    public static class AetherStrandDomeNormals
    {
        public static Vector3 SampleDomeNormal(Vector3 p, in DomeNormalConfig cfg) =>
            SampleDomeNormal((Vector3d)p, cfg).ToUnityVector();

        internal static Vector3d SampleDomeNormal(Vector3d p, in DomeNormalConfig cfg)
        {
            double rx = Math.Max(cfg.DomeRadii.x, 1e-5);
            double ry = Math.Max(cfg.DomeRadii.y, 1e-5);
            double rz = Math.Max(cfg.DomeRadii.z, 1e-5);

            var g = new Vector3d(
                (p.x - cfg.DomeCenter.x) / (rx * rx),
                (p.y - cfg.DomeCenter.y) / (ry * ry) + cfg.UpwardLift / ry,
                (p.z - cfg.DomeCenter.z) / (rz * rz)
            );
            return g.Normalized;
        }

        public static void ApplySmoothDomeDualNormals(CompiledHairMeshData data, in DomeNormalConfig cfg)
        {
            double blend = Mathd.Clamp01(cfg.DomeBlend);
            double invBlend = 1.0 - blend;
            double invW = 1.0 / Math.Max(cfg.DomeRadii.x * 2.0, 1e-5);
            double invH = 1.0 / Math.Max(cfg.DomeRadii.y * 2.0, 1e-5);

            int vc = data.VertexCount;
            for (int i = 0; i < vc; i++)
            {
                Vector3d pos = data.Positions[i];
                Vector3d dn = SampleDomeNormal(pos, cfg);
                // The transfer starts from the packed position and geometric normal.
                Vector3d geometricNormal = data.Normals[i];
                double b = blend, ib = invBlend;
                // Lock shading: a rounded per-lock source normal and its own dome blend, where the mesh carries them.
                if (data.ShadeSource != null && (data.ShadeSource[i].x != 0f || data.ShadeSource[i].y != 0f || data.ShadeSource[i].z != 0f))
                {
                    geometricNormal = data.ShadeSource[i];
                    float own = data.ShadeBlend != null ? data.ShadeBlend[i] : -1f;
                    if (own > 0f) { b = Math.Min(1.0, own); ib = 1.0 - b; }
                }
                Vector3d blended = geometricNormal * ib + dn * b;
                Vector2d oct = AetherStrandMeshSchema.EncodeOctNormal64(blended);

                double ringU = Mathd.Clamp01((pos.x - cfg.DomeCenter.x) * invW + 0.5);
                double ringV = Mathd.Clamp01((pos.y - cfg.DomeCenter.y) * invH + 0.5);

                data.Uv2[i] = new Vector4((float)oct.x, (float)oct.y, (float)ringU, (float)ringV);
            }
        }
    }
}
