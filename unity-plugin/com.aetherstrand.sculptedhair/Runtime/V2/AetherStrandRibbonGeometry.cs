using System.Collections.Generic;
using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// AetherStrand 2.0 — Parallel Transport (Bishop) Ribbon Framing & Cross-Sections (AET-25).
    /// Mirrors `ribbonGeometry.ts` within float32 tolerance. Eliminates flips on vertical quiffs and supports
    /// Flat2, VShape3, Curved4, and TaperedPrism3 cross-sections in the canonical AET-24 schema.
    /// </summary>
    public struct RibbonFrame
    {
        public Vector3 Tangent;
        public Vector3 Normal;
        public Vector3 Binormal;
    }

    public struct RibbonCardInput
    {
        public Vector3[] Points;
        public Vector3 RootScalpNormal;
        public Vector3[] PointScalpNormals;
        public float Width;
        public float ArchRatio;
        public float RootTaper;
        public float TipTaper;
        public bool BluntTip;
        public float ScalpAlignBias;
        public CrossSectionType CrossSection;
        public CardLayerId LayerId;
        public Vector2 RootUv;
        public float Seed;
        public Vector2 AtlasURange;
        /// <summary>Optional per-point cap on the full ribbon width (after taper). Null = no cap.</summary>
        public float[] PointMaxWidth;
    }

    public static class AetherStrandRibbonGeometry
    {
        private struct ProfileSample
        {
            public float Bx, Ny, Nbx, Nny, U;
            public ProfileSample(float bx, float ny, float nbx, float nny, float u)
            {
                Bx = bx; Ny = ny; Nbx = nbx; Nny = nny; U = u;
            }
        }

        private static Vector3 RotateAroundAxis(Vector3 v, Vector3 k, float cosT, float sinT)
        {
            return v * cosT + Vector3.Cross(k, v) * sinT + k * (Vector3.Dot(k, v) * (1f - cosT));
        }

        public static RibbonFrame[] ComputeBishopFrames(
            Vector3[] points,
            Vector3 rootScalpNormal,
            float scalpAlignBias = 0.18f,
            Vector3[] pointScalpNormals = null)
        {
            int n = points.Length;
            if (n < 2) return new RibbonFrame[0];

            var tangents = new Vector3[n];
            for (int i = 0; i < n; i++)
            {
                Vector3 raw = i == 0 ? (points[1] - points[0])
                    : (i == n - 1 ? (points[n - 1] - points[n - 2]) : (points[i + 1] - points[i - 1]));
                tangents[i] = raw.sqrMagnitude > 1e-12f ? raw.normalized : Vector3.up;
            }

            Vector3 t0 = tangents[0];
            Vector3 refN = rootScalpNormal.sqrMagnitude > 1e-12f ? rootScalpNormal.normalized : Vector3.forward;
            Vector3 n0 = refN - t0 * Vector3.Dot(refN, t0);
            if (n0.magnitude < 1e-4f)
            {
                Vector3 fallback = Mathf.Abs(t0.y) < 0.9f ? Vector3.up : Vector3.right;
                n0 = Vector3.Cross(fallback, t0).normalized;
            }
            else
            {
                n0.Normalize();
            }

            var frames = new RibbonFrame[n];
            frames[0] = new RibbonFrame { Tangent = t0, Normal = n0, Binormal = Vector3.Cross(t0, n0).normalized };

            for (int i = 1; i < n; i++)
            {
                Vector3 prevT = frames[i - 1].Tangent;
                Vector3 currT = tangents[i];
                Vector3 currN = frames[i - 1].Normal;

                Vector3 axisRaw = Vector3.Cross(prevT, currT);
                float sinT = axisRaw.magnitude;
                float cosT = Mathf.Clamp(Vector3.Dot(prevT, currT), -1f, 1f);
                if (sinT > 1e-6f)
                    currN = RotateAroundAxis(currN, axisRaw / sinT, cosT, sinT);

                if (scalpAlignBias > 0f)
                {
                    Vector3 targetScalp = (pointScalpNormals != null && i < pointScalpNormals.Length)
                        ? pointScalpNormals[i]
                        : rootScalpNormal;
                    Vector3 perp = targetScalp - currT * Vector3.Dot(targetScalp, currT);
                    if (perp.magnitude > 1e-4f)
                    {
                        perp.Normalize();
                        if (Vector3.Dot(currN, perp) > 0f)
                            currN = (currN * (1f - scalpAlignBias) + perp * scalpAlignBias).normalized;
                    }
                }

                currN = (currN - currT * Vector3.Dot(currN, currT)).normalized;
                frames[i] = new RibbonFrame { Tangent = currT, Normal = currN, Binormal = Vector3.Cross(currT, currN).normalized };
            }

            return frames;
        }

        private static ProfileSample[] GetProfile(CrossSectionType type, float a)
        {
            switch (type)
            {
                case CrossSectionType.Flat2:
                    return new[] { new ProfileSample(-0.5f, 0f, 0f, 1f, 0f), new ProfileSample(0.5f, 0f, 0f, 1f, 1f) };
                case CrossSectionType.VShape3:
                    return new[]
                    {
                        new ProfileSample(-0.5f, -a * 0.5f, -0.45f, 0.89f, 0f),
                        new ProfileSample(0f, a * 0.5f, 0f, 1f, 0.5f),
                        new ProfileSample(0.5f, -a * 0.5f, 0.45f, 0.89f, 1f)
                    };
                case CrossSectionType.Curved4:
                    return new[]
                    {
                        new ProfileSample(-0.5f, -a * 0.5f, -0.60f, 0.80f, 0f),
                        new ProfileSample(-0.17f, a * 0.45f, -0.20f, 0.98f, 0.3333f),
                        new ProfileSample(0.17f, a * 0.45f, 0.20f, 0.98f, 0.6667f),
                        new ProfileSample(0.5f, -a * 0.5f, 0.60f, 0.80f, 1f)
                    };
                default: // TaperedPrism3
                    return new[]
                    {
                        new ProfileSample(-0.5f, -a * 0.35f, -0.866f, -0.5f, 0f),
                        new ProfileSample(0f, a * 0.65f, 0f, 1f, 0.3333f),
                        new ProfileSample(0.5f, -a * 0.35f, 0.866f, -0.5f, 0.6667f),
                        new ProfileSample(-0.5f, -a * 0.35f, -0.866f, -0.5f, 1f)
                    };
            }
        }

        public static CompiledHairMeshData BuildRibbonMesh(IReadOnlyList<RibbonCardInput> cards)
        {
            int totalVerts = 0, totalIndices = 0;
            for (int k = 0; k < cards.Count; k++)
            {
                int n = cards[k].Points != null ? cards[k].Points.Length : 0;
                if (n < 2) continue;
                int cols = GetProfile(cards[k].CrossSection, cards[k].ArchRatio).Length;
                totalVerts += n * cols;
                totalIndices += (n - 1) * (cols - 1) * 6;
            }

            var data = new CompiledHairMeshData(totalVerts, totalIndices);
            int vCursor = 0, iCursor = 0;

            for (int k = 0; k < cards.Count; k++)
            {
                RibbonCardInput card = cards[k];
                int n = card.Points != null ? card.Points.Length : 0;
                if (n < 2) continue;

                ProfileSample[] profile = GetProfile(card.CrossSection, card.ArchRatio);
                int cols = profile.Length;
                RibbonFrame[] frames = ComputeBishopFrames(card.Points, card.RootScalpNormal, card.ScalpAlignBias, card.PointScalpNormals);

                float rootTaper = card.RootTaper > 0f ? card.RootTaper : 0.85f;
                float tipTaper = card.TipTaper > 0f ? card.TipTaper : (card.BluntTip ? 0.55f : 0.05f);
                float uMin = card.AtlasURange.y > card.AtlasURange.x ? card.AtlasURange.x : 0f;
                float uMax = card.AtlasURange.y > card.AtlasURange.x ? card.AtlasURange.y : 1f;

                var arc = new float[n];
                float totalArc = 0f;
                for (int r = 1; r < n; r++)
                {
                    totalArc += Vector3.Distance(card.Points[r - 1], card.Points[r]);
                    arc[r] = totalArc;
                }
                float invArc = totalArc > 1e-8f ? 1f / totalArc : 1f;

                int baseVertex = vCursor;
                for (int r = 0; r < n; r++)
                {
                    float coordU = arc[r] * invArc;
                    float widthScale = coordU < 0.15f
                        ? rootTaper + (1f - rootTaper) * (coordU / 0.15f)
                        : 1f + (tipTaper - 1f) * Mathf.Pow((coordU - 0.15f) / 0.85f, 1.35f);
                    float w = card.PointMaxWidth != null ? Mathf.Min(card.Width * widthScale, card.PointMaxWidth[r]) : card.Width * widthScale;

                    Vector3 p = card.Points[r];
                    RibbonFrame f = frames[r];
                    // Ambient-only occlusion heuristic (root sits deeper in the mass). Goes to UV0.z, never into direct light.
                    float bakedAo = 0.35f + 0.65f * Mathf.Sqrt(coordU);

                    for (int c = 0; c < cols; c++)
                    {
                        ProfileSample s = profile[c];
                        data.Positions[vCursor] = p + f.Binormal * (s.Bx * w) + f.Normal * (s.Ny * w);
                        data.Normals[vCursor] = (f.Binormal * s.Nbx + f.Normal * s.Nny).normalized;
                        data.Tangents[vCursor] = new Vector4(f.Tangent.x, f.Tangent.y, f.Tangent.z, 1f);
                        data.Uv0[vCursor] = new Vector4(uMin + (uMax - uMin) * s.U, coordU, bakedAo, 0f);
                        // Unbaked L1 SH is neutral: shL0 = 1, shL1 = 0 (red-team fix 2b). The baker overwrites both.
                        data.Uv1[vCursor] = new Vector4(card.RootUv.x, card.RootUv.y, 1f, card.Seed);
                        data.Uv3[vCursor] = new Vector4(0f, 0f, 0f, (float)card.LayerId);
                        data.Colors[vCursor] = new Color(0.5f, 0.5f, 0.5f, coordU);
                        vCursor++;
                    }
                }

                for (int r = 0; r < n - 1; r++)
                {
                    for (int c = 0; c < cols - 1; c++)
                    {
                        int i00 = baseVertex + r * cols + c;
                        int i01 = i00 + 1;
                        int i10 = baseVertex + (r + 1) * cols + c;
                        int i11 = i10 + 1;

                        data.Indices[iCursor++] = i00;
                        data.Indices[iCursor++] = i10;
                        data.Indices[iCursor++] = i01;

                        data.Indices[iCursor++] = i01;
                        data.Indices[iCursor++] = i10;
                        data.Indices[iCursor++] = i11;
                    }
                }
            }

            return data;
        }
    }
}
