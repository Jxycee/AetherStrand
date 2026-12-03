using System;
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
        public Vector3d Tangent;
        public Vector3d Normal;
        public Vector3d Binormal;
    }

    public struct RibbonCardInput
    {
        public Vector3d[] Points;
        public Vector3d RootScalpNormal;
        public Vector3d[] PointScalpNormals;
        public double Width;
        public double ArchRatio;
        public double? RootTaper;
        public double? TipTaper;
        /// <summary>
        /// Shape of the narrowing from full width (15 % of the length) to the tip: width follows
        /// 1 + (TipTaper - 1) * x^TipTaperPower. Above 1 the card pinches late (leaf); 1 is straight; below 1
        /// narrows early to a long point. Null = DefaultTipTaperPower.
        /// </summary>
        public double? TipTaperPower;
        public bool BluntTip;
        public double? ScalpAlignBias;
        public CrossSectionType CrossSection;
        public CardLayerId LayerId;
        public Vector2d RootUv;
        public double Seed;
        public Vector2d? AtlasURange;
        /// <summary>Optional per-point cap on the full ribbon width (after taper). Null = no cap.</summary>
        public double[] PointMaxWidth;
        public double[] PointWidthScale;
        /// <summary>Lock shading (LockStage.Shade): the smooth shading normal turns across the card's width by
        /// +-ShadeRoundDeg about the frame normal (CompiledHairMeshData.ShadeSource). 0 = the real card normal.</summary>
        public double ShadeRoundDeg;
        /// <summary>Dome blend for this card's smooth normal; 0 or below = the dome config's.</summary>
        public double ShadeDomeBlend;
        /// <summary>Lock highlight weight 0..1 in UV0.w (see EncodeLockStyle).</summary>
        public double LockHighlight;
        /// <summary>Solid lock core width, fraction of the card width, in UV0.w (see EncodeLockStyle). 0 = none.</summary>
        public double LockCore;
        internal RibbonFrame[] Frames;
    }

    public static class AetherStrandRibbonGeometry
    {
        /// <summary>Mesher defaults for omitted card fields (same values as TS buildRibbonMesh).</summary>
        public const double DefaultScalpAlignBias = 0.18;
        public const double DefaultRootTaper = 0.85;
        public const double DefaultTipTaper = 0.05;
        public const double DefaultBluntTipTaper = 0.55;
        public const double DefaultTipTaperPower = 1.35;

        private struct ProfileSample
        {
            public double Bx, Ny, Nbx, Nny, U;
            public ProfileSample(double bx, double ny, double nbx, double nny, double u)
            {
                Bx = bx; Ny = ny; Nbx = nbx; Nny = nny; U = u;
            }
        }

        internal static Vector3d RotateAroundAxis(Vector3d v, Vector3d k, double cosT, double sinT)
        {
            return v * cosT + Vector3d.Cross(k, v) * sinT + (k * Vector3d.Dot(k, v)) * (1.0 - cosT);
        }

        public static RibbonFrame[] ComputeBishopFrames(
            Vector3d[] points,
            Vector3d rootScalpNormal,
            double scalpAlignBias = DefaultScalpAlignBias,
            Vector3d[] pointScalpNormals = null)
        {
            int n = points.Length;
            if (n < 2) return Array.Empty<RibbonFrame>();

            var tangents = new Vector3d[n];
            for (int i = 0; i < n; i++)
            {
                Vector3d raw = i == 0 ? (points[1] - points[0])
                    : (i == n - 1 ? (points[n - 1] - points[n - 2]) : (points[i + 1] - points[i - 1]));
                tangents[i] = raw.Normalized;
            }

            Vector3d t0 = tangents[0];
            Vector3d refN = rootScalpNormal.Normalized;
            Vector3d n0 = refN - t0 * Vector3d.Dot(refN, t0);
            if (n0.Length < 1e-4)
            {
                Vector3d fallback = Math.Abs(t0.y) < 0.9 ? Vector3d.Up : Vector3d.Right;
                n0 = Vector3d.Cross(fallback, t0).Normalized;
            }
            else
            {
                n0 = n0.Normalized;
            }

            var frames = new RibbonFrame[n];
            frames[0] = new RibbonFrame { Tangent = t0, Normal = n0, Binormal = Vector3d.Cross(t0, n0).Normalized };

            for (int i = 1; i < n; i++)
            {
                Vector3d prevT = frames[i - 1].Tangent;
                Vector3d currT = tangents[i];
                Vector3d currN = frames[i - 1].Normal;

                Vector3d axisRaw = Vector3d.Cross(prevT, currT);
                double sinT = axisRaw.Length;
                double cosT = Math.Clamp(Vector3d.Dot(prevT, currT), -1.0, 1.0);
                if (sinT > 1e-6)
                    currN = RotateAroundAxis(currN, axisRaw / sinT, cosT, sinT);

                if (scalpAlignBias > 0.0)
                {
                    Vector3d targetScalp = (pointScalpNormals != null && i < pointScalpNormals.Length)
                        ? pointScalpNormals[i]
                        : rootScalpNormal;
                    Vector3d perp = targetScalp - currT * Vector3d.Dot(targetScalp, currT);
                    double perpLength = perp.Length;
                    if (perpLength > 1e-4)
                    {
                        perp /= perpLength;
                        if (Vector3d.Dot(currN, perp) > 0.0)
                            currN = (currN * (1.0 - scalpAlignBias) + perp * scalpAlignBias).Normalized;
                    }
                }

                currN = (currN - currT * Vector3d.Dot(currN, currT)).Normalized;
                frames[i] = new RibbonFrame { Tangent = currT, Normal = currN, Binormal = Vector3d.Cross(currT, currN).Normalized };
            }

            return frames;
        }

        private static ProfileSample[] GetProfile(CrossSectionType type, double a)
        {
            switch (type)
            {
                case CrossSectionType.Flat2:
                    return new[] { new ProfileSample(-0.5, 0.0, 0.0, 1.0, 0.0), new ProfileSample(0.5, 0.0, 0.0, 1.0, 1.0) };
                case CrossSectionType.VShape3:
                    return new[]
                    {
                        new ProfileSample(-0.5, -a * 0.5, -0.45, 0.89, 0.0),
                        new ProfileSample(0.0, a * 0.5, 0.0, 1.0, 0.5),
                        new ProfileSample(0.5, -a * 0.5, 0.45, 0.89, 1.0)
                    };
                case CrossSectionType.Curved4:
                    return new[]
                    {
                        new ProfileSample(-0.5, -a * 0.5, -0.60, 0.80, 0.0),
                        new ProfileSample(-0.17, a * 0.45, -0.20, 0.98, 0.3333),
                        new ProfileSample(0.17, a * 0.45, 0.20, 0.98, 0.6667),
                        new ProfileSample(0.5, -a * 0.5, 0.60, 0.80, 1.0)
                    };
                default: // TaperedPrism3
                    return new[]
                    {
                        new ProfileSample(-0.5, -a * 0.35, -0.866, -0.5, 0.0),
                        new ProfileSample(0.0, a * 0.65, 0.0, 1.0, 0.3333),
                        new ProfileSample(0.5, -a * 0.35, 0.866, -0.5, 0.6667),
                        new ProfileSample(-0.5, -a * 0.35, -0.866, -0.5, 1.0)
                    };
            }
        }

        /// <summary>
        /// UV0.w lock style: 2 * K + h, where K = round(core * 20) is the solid core width in steps of 0.05 (0 = no core)
        /// and h is the lock highlight weight 0..1. The hair shader decodes K = floor(w / 2), h = w - 2K. Mirrors
        /// encodeLockStyle in ribbonGeometry.ts.
        /// </summary>
        public static double EncodeLockStyle(double core, double highlight)
        {
            double k = Math.Max(0.0, Math.Min(19.0, Math.Round(Math.Max(0.0, core) * 20.0, MidpointRounding.AwayFromZero)));
            return 2.0 * k + Math.Max(0.0, Math.Min(1.0, highlight));
        }

        public static CompiledHairMeshData BuildRibbonMesh(IReadOnlyList<RibbonCardInput> cards)
        {
            return BuildRibbonMesh(cards, null);
        }

        internal static CompiledHairMeshData BuildRibbonMesh(IReadOnlyList<RibbonCardInput> cards,
            Action<int, int, int> onCardVertices)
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
            // Lock shading inputs for the dome transfer, only when a card asks for them (meshes without it are unchanged).
            bool anyShade = false;
            for (int k = 0; k < cards.Count; k++) if (cards[k].ShadeRoundDeg > 0.0) { anyShade = true; break; }
            if (anyShade)
            {
                data.ShadeSource = new Vector3[totalVerts];
                data.ShadeBlend = new float[totalVerts];
                for (int i = 0; i < totalVerts; i++) data.ShadeBlend[i] = -1f;
            }
            int vCursor = 0, iCursor = 0;

            for (int k = 0; k < cards.Count; k++)
            {
                RibbonCardInput card = cards[k];
                int n = card.Points != null ? card.Points.Length : 0;
                if (n < 2) continue;

                ProfileSample[] profile = GetProfile(card.CrossSection, card.ArchRatio);
                int cols = profile.Length;
                RibbonFrame[] frames = card.Frames ??
                    ComputeBishopFrames(card.Points, card.RootScalpNormal, card.ScalpAlignBias ?? DefaultScalpAlignBias, card.PointScalpNormals);

                double rootTaper = card.RootTaper ?? DefaultRootTaper;
                double tipTaper = card.TipTaper ?? (card.BluntTip ? DefaultBluntTipTaper : DefaultTipTaper);
                double tipTaperPower = card.TipTaperPower ?? DefaultTipTaperPower;
                double uMin = card.AtlasURange?.x ?? 0.0;
                double uMax = card.AtlasURange?.y ?? 1.0;
                double roundRad = data.ShadeSource != null && card.ShadeRoundDeg > 0.0 ? card.ShadeRoundDeg * Math.PI / 180.0 : 0.0;
                float lockStyle = (float)EncodeLockStyle(card.LockCore, card.LockHighlight);

                // TS stores the cumulative samples in a Float32Array but keeps the total in binary64.
                var arc = new float[n];
                double totalArc = 0.0;
                for (int r = 1; r < n; r++)
                {
                    totalArc += Vector3d.Distance(card.Points[r - 1], card.Points[r]);
                    arc[r] = (float)totalArc;
                }
                double invArc = totalArc > 1e-8 ? 1.0 / totalArc : 1.0;

                int baseVertex = vCursor;
                onCardVertices?.Invoke(k, baseVertex, n * cols);
                for (int r = 0; r < n; r++)
                {
                    double coordU = arc[r] * invArc;
                    double widthScale = coordU < 0.15
                        ? rootTaper + (1.0 - rootTaper) * (coordU / 0.15)
                        : 1.0 + (tipTaper - 1.0) * Math.Pow((coordU - 0.15) / 0.85, tipTaperPower);
                    double authoredWidth = card.Width * widthScale * (card.PointWidthScale != null ? card.PointWidthScale[r] : 1);
                    double w = card.PointMaxWidth != null ? Math.Min(authoredWidth, card.PointMaxWidth[r]) : authoredWidth;

                    Vector3d p = card.Points[r];
                    RibbonFrame f = frames[r];
                    // Ambient-only occlusion heuristic (root sits deeper in the mass). Goes to UV0.z, never into direct light.
                    double bakedAo = 0.35 + 0.65 * Math.Sqrt(coordU);

                    for (int c = 0; c < cols; c++)
                    {
                        ProfileSample s = profile[c];
                        data.Positions[vCursor] = (p + f.Binormal * (s.Bx * w) + f.Normal * (s.Ny * w)).ToUnityVector();
                        data.Normals[vCursor] = (f.Binormal * s.Nbx + f.Normal * s.Nny).Normalized.ToUnityVector();
                        data.Tangents[vCursor] = new Vector4((float)f.Tangent.x, (float)f.Tangent.y, (float)f.Tangent.z, 1f);
                        data.Uv0[vCursor] = new Vector4((float)(uMin + (uMax - uMin) * s.U), (float)coordU, (float)bakedAo, lockStyle);
                        if (roundRad > 0.0)
                        {
                            // Rounded lock: the shading normal turns with the position across the card (u 0 .. 1 = -round .. +round).
                            double a = (2.0 * s.U - 1.0) * roundRad;
                            data.ShadeSource[vCursor] = (f.Normal * Math.Cos(a) + f.Binormal * Math.Sin(a)).ToUnityVector();
                            data.ShadeBlend[vCursor] = card.ShadeDomeBlend > 0.0 ? (float)card.ShadeDomeBlend : -1f;
                        }
                        // Unbaked L1 SH is neutral: shL0 = 1, shL1 = 0 (red-team fix 2b). The baker overwrites both.
                        data.Uv1[vCursor] = new Vector4((float)card.RootUv.x, (float)card.RootUv.y, 1f, (float)card.Seed);
                        data.Uv3[vCursor] = new Vector4(0f, 0f, 0f, (float)card.LayerId);
                        data.Colors[vCursor] = new Color(0.5f, 0.5f, 0.5f, (float)coordU);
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

                        WriteFacingTriangle(data, iCursor, i00, i01, i10);
                        WriteFacingTriangle(data, iCursor + 3, i01, i11, i10);
                        iCursor += 6;
                    }
                }
            }

            return data;
        }

        internal static void OrientTriangles(CompiledHairMeshData data)
        {
            for(int i=0;i<data.Indices.Length;i+=3)WriteFacingTriangle(data,i,data.Indices[i],data.Indices[i+1],data.Indices[i+2]);
        }

        private static void WriteFacingTriangle(CompiledHairMeshData data, int offset, int a, int b, int c)
        {
            Vector3d origin = data.Positions[a];
            Vector3d edge1 = (Vector3d)data.Positions[b] - origin;
            Vector3d edge2 = (Vector3d)data.Positions[c] - origin;
            Vector3d normals = (Vector3d)data.Normals[a] + data.Normals[b] + data.Normals[c];
            // Columns follow B, so B × T faces N. Tight bends can fold an individual triangle.
            bool reverse = Vector3d.Dot(Vector3d.Cross(edge1, edge2), normals) < 0.0;
            data.Indices[offset] = a;
            data.Indices[offset + 1] = reverse ? c : b;
            data.Indices[offset + 2] = reverse ? b : c;
        }
    }
}
