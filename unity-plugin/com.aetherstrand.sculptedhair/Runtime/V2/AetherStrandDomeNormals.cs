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
        public Vector3 DomeCenter;
        public Vector3 DomeRadii;
        [Range(0f, 1f)] public float DomeBlend;
        [Range(0f, 0.25f)] public float UpwardLift;

        public static DomeNormalConfig Default()
        {
            return new DomeNormalConfig
            {
                DomeCenter = new Vector3(0f, 0.445f, -0.015f),
                DomeRadii = new Vector3(0.30f, 0.34f, 0.34f),
                DomeBlend = 0.75f,
                UpwardLift = 0.08f
            };
        }
    }

    public static class AetherStrandDomeNormals
    {
        public static Vector3 SampleDomeNormal(Vector3 p, in DomeNormalConfig cfg)
        {
            float rx = Mathf.Max(cfg.DomeRadii.x, 1e-5f);
            float ry = Mathf.Max(cfg.DomeRadii.y, 1e-5f);
            float rz = Mathf.Max(cfg.DomeRadii.z, 1e-5f);

            var g = new Vector3(
                (p.x - cfg.DomeCenter.x) / (rx * rx),
                (p.y - cfg.DomeCenter.y) / (ry * ry) + cfg.UpwardLift / ry,
                (p.z - cfg.DomeCenter.z) / (rz * rz)
            );
            return g.sqrMagnitude > 1e-12f ? g.normalized : Vector3.up;
        }

        public static void ApplySmoothDomeDualNormals(CompiledHairMeshData data, in DomeNormalConfig cfg)
        {
            float blend = Mathf.Clamp01(cfg.DomeBlend);
            float invBlend = 1f - blend;
            float invW = 1f / Mathf.Max(cfg.DomeRadii.x * 2f, 1e-5f);
            float invH = 1f / Mathf.Max(cfg.DomeRadii.y * 2f, 1e-5f);

            int vc = data.VertexCount;
            for (int i = 0; i < vc; i++)
            {
                Vector3 pos = data.Positions[i];
                Vector3 dn = SampleDomeNormal(pos, cfg);
                Vector3 blended = data.Normals[i] * invBlend + dn * blend;
                Vector2 oct = AetherStrandMeshSchema.EncodeOctNormal(blended);

                float ringU = Mathf.Clamp01((pos.x - cfg.DomeCenter.x) * invW + 0.5f);
                float ringV = Mathf.Clamp01((pos.y - cfg.DomeCenter.y) * invH + 0.5f);

                data.Uv2[i] = new Vector4(oct.x, oct.y, ringU, ringV);
            }
        }
    }
}
