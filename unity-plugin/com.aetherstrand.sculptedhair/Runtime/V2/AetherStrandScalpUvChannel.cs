using System;
using System.Collections.Generic;
using Unity.Collections;
using UnityEngine;
using UnityEngine.Rendering;

namespace AetherStrand.V2
{
    /// <summary>Counts from one scalp-UV bake (log them; they are the seam, pole and split checks).</summary>
    public struct ScalpUvBakeStats
    {
        public int Channel;
        public int SourceVertices;
        public int OutputVertices;
        public int SplitVertices;        // duplicated so seam triangles and their neighbours each get a continuous u
        public int ShiftedVertices;      // moved to u + 1 in place (every triangle they belong to crosses the seam)
        public int SeamTriangles;        // triangles whose raw u spread was over 0.5 (they cross the back meridian)
        public int OnScalpVertices;      // on-scalp weight above 0.5
        public double MaxUSpread;        // largest per-triangle u spread after the unwrap
        public double MaxUSpreadNearPole;// same, for triangles with any corner at v above 0.9 (the crown pole)
        /// <summary>Output vertex SourceVertices + k is a copy of source vertex DuplicateOf[k].</summary>
        public int[] DuplicateOf;
    }

    /// <summary>Thresholds for the on-scalp weight in the channel's z (see <see cref="AetherStrandScalpUvChannel"/>).</summary>
    public struct ScalpUvWeightSettings
    {
        /// <summary>Normalised ellipsoid radius |q| at or below which a vertex counts fully as scalp.</summary>
        public double RadiusFull;
        /// <summary>|q| at or above which it does not count (ears and other parts that stand off the cranium).</summary>
        public double RadiusZero;
        /// <summary>dot(vertex normal, ellipsoid normal) at or above which a vertex counts fully as scalp.</summary>
        public double NormalDotFull;
        /// <summary>dot at or below which it does not count (ear backs, folds, the inside of the ear).</summary>
        public double NormalDotZero;

        public static ScalpUvWeightSettings Default => new ScalpUvWeightSettings
        {
            RadiusFull = 1.10, RadiusZero = 1.22, NormalDotFull = 0.75, NormalDotZero = 0.45
        };
    }

    /// <summary>
    /// CL-6, follicle-mask UV option B (docs/v2-split/decisions/follicle-mask-uv.md): the head mesh carries its scalp UV in a
    /// dedicated UV channel, so one follicle mask serves any avatar and UV0 stays the skin's.
    ///
    /// Channel layout (float3): x = scalp u, unwrapped across the back-meridian seam (a seam triangle runs 0.98 .. 1.02, not
    /// 0.98 .. 0.02; sample with repeat in U), y = scalp v (clamped), z = on-scalp weight (0 = never paint here). The projection is
    /// the V2 compiler's own <see cref="AetherStrandScalpFields.WorldToScalpUv"/>, so a mask baked from the preset's scalp fields
    /// (<see cref="BakeFieldMaskTexture"/>) lines up with the card roots exactly.
    ///
    /// Head-bone-space rest point h to web space: w = (h - fitOffset) / fitScale per axis, then x negated (the V1 X mirror).
    /// </summary>
    /// <summary>What AppendPaintSubmesh gathered (AET-52 A2).</summary>
    public struct PaintSubmeshStats
    {
        public int Submesh;              // index of the appended paint submesh; -1 when no triangle is on the scalp
        public int Triangles;            // triangles in the paint submesh
        public int[] PerSourceSubmesh;   // triangles taken from each existing submesh
        public int SourceSubmeshesUsed;  // existing submeshes that gave at least one triangle (above 1: ask the owner)
    }

    public static class AetherStrandScalpUvChannel
    {
        /// <summary>First UV channel from <paramref name="first"/> to 7 that the mesh leaves empty, or -1.</summary>
        public static int FindFreeUvChannel(Mesh mesh, int first = 1)
        {
            if (mesh == null) return -1;
            for (int c = Math.Max(0, first); c < 8; c++)
                if (!mesh.HasVertexAttribute((VertexAttribute)((int)VertexAttribute.TexCoord0 + c))) return c;
            return -1;
        }

        /// <summary>Web-bust space of a head-bone-space point (inverse of the V2 fit, X un-mirrored).</summary>
        public static Vector3d HeadToWeb(Vector3 h, Vector3 fitOffset, Vector3 fitScale)
        {
            return new Vector3d(
                -(h.x - fitOffset.x) / (double)fitScale.x,
                (h.y - fitOffset.y) / (double)fitScale.y,
                (h.z - fitOffset.z) / (double)fitScale.z);
        }

        /// <summary>Web-space direction of a head-bone-space normal (inverse transpose of the fit, X un-mirrored).</summary>
        public static Vector3d HeadNormalToWeb(Vector3 n, Vector3 fitScale)
        {
            var w = new Vector3d(-n.x * (double)fitScale.x, n.y * (double)fitScale.y, n.z * (double)fitScale.z);
            double len = w.Length;
            return len > 1e-12 ? w / len : new Vector3d(0.0, 1.0, 0.0);
        }

        /// <summary>
        /// Scalp (u, v, onScalpWeight) of one rest vertex. The weight is 1 on the cranium and falls to 0 where the skin stands off the
        /// scalp ellipsoid (|q| past RadiusZero) or faces away from its normal (ears).
        /// </summary>
        public static Vector3d ProjectVertex(Vector3 headPos, Vector3 headNormal, Vector3 fitOffset, Vector3 fitScale,
            in ScalpSurfaceConfig cfg, in ScalpUvWeightSettings ws)
        {
            Vector3d w = HeadToWeb(headPos, fitOffset, fitScale);
            Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(w, cfg);
            double rx = Math.Max(cfg.Radii.x, 1e-5), ry = Math.Max(cfg.Radii.y, 1e-5), rz = Math.Max(cfg.Radii.z, 1e-5);
            var q = new Vector3d((w.x - cfg.Center.x) / rx, (w.y - cfg.Center.y) / ry, (w.z - cfg.Center.z) / rz);
            double r = q.Length;
            double weight = 0.0;
            if (r > 1e-8)
            {
                // Ellipsoid normal: gradient of |q|^2, i.e. q / radii.
                var g = new Vector3d(q.x / rx, q.y / ry, q.z / rz);
                double gl = g.Length;
                double dot = gl > 1e-12 ? Vector3d.Dot(HeadNormalToWeb(headNormal, fitScale), g / gl) : 0.0;
                double wr = 1.0 - SmoothStep(ws.RadiusFull, ws.RadiusZero, r);
                double wn = SmoothStep(ws.NormalDotZero, ws.NormalDotFull, dot);
                weight = wr * wn;
            }
            return new Vector3d(uv.x, uv.y, weight);
        }

        static double SmoothStep(double a, double b, double x)
        {
            double t = Mathd.Clamp01((x - a) / Math.Max(b - a, 1e-12));
            return t * t * (3.0 - 2.0 * t);
        }

        /// <summary>
        /// Which corners of a triangle with scalp u values (u0, u1, u2) in [0, 1) take u + 1 so the triangle does not
        /// span the back seam (bit k = corner k). The triangle covers everything but its largest circular gap; when
        /// that gap is the wrap gap (from the largest u round to the smallest) it does not cross the seam (mask 0),
        /// otherwise the corners at or below the gap's lower end are shifted. Tied u values always shift together.
        /// </summary>
        public static byte SeamShiftMask(double u0, double u1, double u2)
        {
            int[] o = { 0, 1, 2 };
            double[] u = { u0, u1, u2 };
            Array.Sort(new[] { u0, u1, u2 }, o);
            double g1 = u[o[1]] - u[o[0]], g2 = u[o[2]] - u[o[1]], wrap = u[o[0]] + 1.0 - u[o[2]];
            if (wrap >= g1 && wrap >= g2) return 0;
            if (g1 >= g2) return (byte)(1 << o[0]);
            return (byte)((1 << o[0]) | (1 << o[1]));
        }

        /// <summary>
        /// Copy of <paramref name="source"/> with the scalp channel written to UV <paramref name="channel"/>. Vertices whose
        /// triangles need different integer u offsets at the back seam are duplicated and appended after the source vertices
        /// (source indices stay valid); each duplicate carries every attribute, its bone weights and every blendshape frame.
        /// <paramref name="restHead"/> and <paramref name="restNormalHead"/> are the neutral-pose positions and normals of every
        /// source vertex in head-bone space (SkinnedMeshRenderer.BakeMesh in the neutral pose, as the head binding does).
        /// </summary>
        public static Mesh Bake(Mesh source, Vector3[] restHead, Vector3[] restNormalHead, Vector3 fitOffset, Vector3 fitScale,
            in ScalpSurfaceConfig cfg, in ScalpUvWeightSettings ws, int channel, out ScalpUvBakeStats stats)
        {
            if (source == null) throw new ArgumentNullException(nameof(source));
            int n = source.vertexCount;
            if (restHead == null || restHead.Length != n || restNormalHead == null || restNormalHead.Length != n)
                throw new ArgumentException("rest positions and normals must cover every source vertex");
            if (channel < 1 || channel > 7) throw new ArgumentOutOfRangeException(nameof(channel));
            if (source.HasVertexAttribute((VertexAttribute)((int)VertexAttribute.TexCoord0 + channel)))
                throw new ArgumentException("UV channel " + channel + " is already used by " + source.name);

            stats = new ScalpUvBakeStats { Channel = channel, SourceVertices = n };
            var proj = new Vector3d[n];
            for (int i = 0; i < n; i++)
            {
                proj[i] = ProjectVertex(restHead[i], restNormalHead[i], fitOffset, fitScale, cfg, ws);
                if (proj[i].z > 0.5) stats.OnScalpVertices++;
            }

            // ---- seam unwrap, per triangle from its circular gaps: the triangle covers the shortest arc holding its
            // three u values, i.e. everything but the largest gap. When that gap is inside [0, 1) (not the wrap gap),
            // the triangle crosses the back seam and the corners at or below the gap take u + 1. Pole-fan triangles with
            // a wide but non-crossing u spread keep their raw u.
            int subCount = source.subMeshCount;
            var subIdx = new int[subCount][];
            var topo = new MeshTopology[subCount];
            for (int s = 0; s < subCount; s++)
            {
                topo[s] = source.GetTopology(s);
                if (topo[s] != MeshTopology.Triangles) throw new NotSupportedException("submesh " + s + " is " + topo[s]);
                subIdx[s] = source.GetIndices(s);
            }
            // needs[v]: bit 0 = some triangle wants offset 0, bit 1 = some triangle wants offset 1.
            var needs = new byte[n];
            // triShift[s][t]: bit k set = corner k of triangle t takes u + 1.
            var triShift = new List<byte[]>(subCount);
            for (int s = 0; s < subCount; s++)
            {
                int[] ix = subIdx[s];
                var shift = new byte[ix.Length / 3];
                for (int t = 0; t < shift.Length; t++)
                {
                    shift[t] = SeamShiftMask(proj[ix[3 * t]].x, proj[ix[3 * t + 1]].x, proj[ix[3 * t + 2]].x);
                    if (shift[t] != 0) stats.SeamTriangles++;
                    for (int k = 0; k < 3; k++)
                        needs[ix[3 * t + k]] |= (byte)((shift[t] & (1 << k)) != 0 ? 2 : 1);
                }
                triShift.Add(shift);
            }

            // Vertex plan: offset 1 only -> shift in place; both -> keep original at 0 and append a duplicate at +1.
            var dupOf = new List<int>();             // appended vertex k (index n + k) copies source vertex dupOf[k]
            var dupIndex = new int[n];
            for (int i = 0; i < n; i++)
            {
                dupIndex[i] = -1;
                if (needs[i] == 3) { dupIndex[i] = n + dupOf.Count; dupOf.Add(i); stats.SplitVertices++; }
                else if (needs[i] == 2) stats.ShiftedVertices++;
            }
            int total = n + dupOf.Count;
            stats.OutputVertices = total;
            stats.DuplicateOf = dupOf.ToArray();

            var scalp = new List<Vector3>(total);
            for (int i = 0; i < n; i++)
                scalp.Add(new Vector3((float)(proj[i].x + (needs[i] == 2 ? 1.0 : 0.0)), (float)proj[i].y, (float)proj[i].z));
            foreach (int src in dupOf)
                scalp.Add(new Vector3((float)(proj[src].x + 1.0), (float)proj[src].y, (float)proj[src].z));

            // Remap seam triangles to the duplicates.
            for (int s = 0; s < subCount; s++)
            {
                int[] ix = subIdx[s];
                byte[] shift = triShift[s];
                for (int t = 0; t < shift.Length; t++)
                {
                    if (shift[t] == 0) continue;
                    for (int k = 0; k < 3; k++)
                    {
                        int v = ix[3 * t + k];
                        if ((shift[t] & (1 << k)) != 0 && dupIndex[v] >= 0) ix[3 * t + k] = dupIndex[v];
                    }
                }
            }

            // Spread checks after the unwrap.
            for (int s = 0; s < subCount; s++)
            {
                int[] ix = subIdx[s];
                for (int t = 0; t + 2 < ix.Length; t += 3)
                {
                    Vector3 a = scalp[ix[t]], b = scalp[ix[t + 1]], c = scalp[ix[t + 2]];
                    double spread = Math.Max(a.x, Math.Max(b.x, c.x)) - Math.Min(a.x, Math.Min(b.x, c.x));
                    if (spread > stats.MaxUSpread) stats.MaxUSpread = spread;
                    if (Math.Max(a.y, Math.Max(b.y, c.y)) > 0.9f && spread > stats.MaxUSpreadNearPole) stats.MaxUSpreadNearPole = spread;
                }
            }

            Mesh m = BuildWithDuplicates(source, dupOf, subIdx, topo);
            m.SetUVs(channel, scalp);
            m.name = source.name + "_ScalpUv" + channel;
            return m;
        }

        /// <summary>New mesh: every source attribute, plus copies of the listed vertices appended at the end.</summary>
        static Mesh BuildWithDuplicates(Mesh src, List<int> dupOf, int[][] subIdx, MeshTopology[] topo)
        {
            int n = src.vertexCount, total = n + dupOf.Count;
            var m = new Mesh();
            if (total > 65535 || src.indexFormat == IndexFormat.UInt32) m.indexFormat = IndexFormat.UInt32;

            m.SetVertices(Extend(src.vertices, dupOf));
            if (src.HasVertexAttribute(VertexAttribute.Normal)) m.SetNormals(Extend(src.normals, dupOf));
            if (src.HasVertexAttribute(VertexAttribute.Tangent)) m.SetTangents(Extend(src.tangents, dupOf));
            if (src.HasVertexAttribute(VertexAttribute.Color)) m.SetColors(Extend(src.colors, dupOf));
            var uvs = new List<Vector4>();
            for (int c = 0; c < 8; c++)
            {
                var attr = (VertexAttribute)((int)VertexAttribute.TexCoord0 + c);
                if (!src.HasVertexAttribute(attr)) continue;
                int dim = src.GetVertexAttributeDimension(attr);
                uvs.Clear(); src.GetUVs(c, uvs);
                foreach (int d in dupOf) uvs.Add(uvs[d]);
                if (dim <= 2) { var l = new List<Vector2>(uvs.Count); foreach (var u in uvs) l.Add(u); m.SetUVs(c, l); }
                else if (dim == 3) { var l = new List<Vector3>(uvs.Count); foreach (var u in uvs) l.Add(u); m.SetUVs(c, l); }
                else m.SetUVs(c, uvs);
            }

            m.subMeshCount = subIdx.Length;
            for (int s = 0; s < subIdx.Length; s++) m.SetIndices(subIdx[s], topo[s], s, false);

            // Skinning: bindposes and per-vertex weights (variable count per vertex).
            m.bindposes = src.bindposes;
            NativeArray<byte> perVertex = src.GetBonesPerVertex();
            NativeArray<BoneWeight1> weights = src.GetAllBoneWeights();
            if (perVertex.Length == n && n > 0)
            {
                var start = new int[n];
                int acc = 0;
                for (int i = 0; i < n; i++) { start[i] = acc; acc += perVertex[i]; }
                int extra = 0;
                foreach (int d in dupOf) extra += perVertex[d];
                using (var outPer = new NativeArray<byte>(total, Allocator.Temp))
                using (var outW = new NativeArray<BoneWeight1>(weights.Length + extra, Allocator.Temp))
                {
                    var op = outPer; var ow = outW;
                    for (int i = 0; i < n; i++) op[i] = perVertex[i];
                    for (int k = 0; k < weights.Length; k++) ow[k] = weights[k];
                    int wi = weights.Length;
                    for (int k = 0; k < dupOf.Count; k++)
                    {
                        int d = dupOf[k];
                        op[n + k] = perVertex[d];
                        for (int j = 0; j < perVertex[d]; j++) ow[wi++] = weights[start[d] + j];
                    }
                    m.SetBoneWeights(outPer, outW);
                }
            }

            // Blendshapes: every shape, every frame, position / normal / tangent deltas.
            var dv = new Vector3[n]; var dn = new Vector3[n]; var dt = new Vector3[n];
            for (int s = 0; s < src.blendShapeCount; s++)
            {
                string name = src.GetBlendShapeName(s);
                int frames = src.GetBlendShapeFrameCount(s);
                for (int f = 0; f < frames; f++)
                {
                    src.GetBlendShapeFrameVertices(s, f, dv, dn, dt);
                    m.AddBlendShapeFrame(name, src.GetBlendShapeFrameWeight(s, f),
                        Extend(dv, dupOf), Extend(dn, dupOf), Extend(dt, dupOf));
                }
            }

            m.bounds = src.bounds;
            return m;
        }

        static T[] Extend<T>(T[] a, List<int> dupOf)
        {
            var o = new T[a.Length + dupOf.Count];
            Array.Copy(a, o, a.Length);
            for (int k = 0; k < dupOf.Count; k++) o[a.Length + k] = a[dupOf[k]];
            return o;
        }

        /// <summary>
        /// Neutral-pose rest positions and normals of every vertex of <paramref name="smr"/> in head-bone space. Supply the
        /// character in its neutral pose with blendshapes at 0 (the head binding's rule).
        /// </summary>
        public static void BakeRest(SkinnedMeshRenderer smr, Transform headBone, out Vector3[] pos, out Vector3[] nrm)
        {
            var scratch = new Mesh { name = "AetherStrandScalpUvScratch" };
            try
            {
                smr.BakeMesh(scratch, true);
                Vector3[] v = scratch.vertices, nn = scratch.normals;
                Matrix4x4 rendererToWorld = Matrix4x4.TRS(smr.transform.position, smr.transform.rotation, Vector3.one);
                Matrix4x4 worldToHead = headBone.worldToLocalMatrix;
                Matrix4x4 toHead = worldToHead * rendererToWorld;
                pos = new Vector3[v.Length]; nrm = new Vector3[v.Length];
                for (int i = 0; i < v.Length; i++)
                {
                    pos[i] = toHead.MultiplyPoint3x4(v[i]);
                    // Normals: inverse transpose; the head bone may carry scale.
                    nrm[i] = nn.Length == v.Length ? toHead.inverse.transpose.MultiplyVector(nn[i]).normalized : Vector3.up;
                }
            }
            finally
            {
                if (Application.isPlaying) UnityEngine.Object.Destroy(scratch); else UnityEngine.Object.DestroyImmediate(scratch);
            }
        }

        /// <summary>
        /// Linear RGBAHalf follicle mask in scalp-UV space, sampled from the preset's own scalp fields (the grid the compiler roots
        /// cards from), for AetherStrand/ScalpFadeV2_URP. Repeat in U, clamp in V, mipmapped. Half floats, not RGBA8: the fade ramp
        /// spans a few mm of length, and 8-bit length (0.47 mm steps at 120 mm) showed as bands across the fade.
        /// R = follicle mask as stored (the paint edge sits at the preset's minFollicleMask, where the compiler roots cards;
        /// _HairlineSoftness is in mask units),
        /// G = hair length / maxLengthMm, B = density (1), A = sideburn weight (0).
        /// </summary>
        public static Texture2D BakeFieldMaskTexture(ScalpFieldGrid2D grid, int width, int height, double webToMm, double maxLengthMm)
        {
            if (grid == null) throw new ArgumentNullException(nameof(grid));
            var tex = new Texture2D(width, height, TextureFormat.RGBAHalf, true, true)
            {
                name = "AetherStrand_FieldFollicleMask",
                wrapModeU = TextureWrapMode.Repeat,
                wrapModeV = TextureWrapMode.Clamp,
                filterMode = FilterMode.Trilinear
            };
            var px = new Color[width * height];
            for (int y = 0; y < height; y++)
            {
                double v = (y + 0.5) / height;
                for (int x = 0; x < width; x++)
                {
                    double u = (x + 0.5) / width;
                    ScalpFieldSample f = AetherStrandScalpFields.SampleScalpFields(grid, u, v);
                    px[y * width + x] = new Color(
                        (float)Mathd.Clamp01(f.FollicleMask),
                        (float)Mathd.Clamp01(f.Length * webToMm / Math.Max(maxLengthMm, 1e-6)),
                        1f, 0f);
                }
            }
            tex.SetPixels(px);
            tex.Apply(true, false);
            return tex;
        }

        /// <summary>
        /// Length range (mm) for the mask's G channel and the material's _MaxLengthMm: the longest length in the preset's
        /// scalp fields or the resolved fade thresholds, whichever is larger, so neither the field nor full paint clamps.
        /// </summary>
        public static double MaskLengthRangeMm(HairPresetV2 preset, double webToMm)
        {
            double max = 0.0;
            double[] len = preset.ScalpFields != null ? preset.ScalpFields.Length : null;
            if (len != null) foreach (double l in len) if (l > max) max = l;
            HairAppearanceConfig ap = preset.Appearance;
            double full = ap != null && ap.ScalpFadeFull >= 0.0 ? ap.ScalpFadeFull : preset.RibbonStyle.LengthLayerThreshold;
            double start = ap != null && ap.ScalpFadeStart >= 0.0 ? ap.ScalpFadeStart : 0.0;
            max = Math.Max(max, Math.Max(full, start));
            return Math.Max(max * webToMm, 1.0);
        }

        /// <summary>
        /// ScalpFadeV2 material for a head that carries the scalp channel. Skin colour and texture come from the head's own
        /// material (URP Lit _BaseColor / _BaseMap), so the face looks as before; hair colour and the fade ramp come from the
        /// preset's appearance block (scalpColor, scalpFadeStart, scalpFadeFull, scalpFadeCurve; lengths in preset units, turned
        /// into mm with <paramref name="webToMm"/>). Porosity is 0 and coverage 1: no stubble texture ships, and with the grey
        /// default the porosity term only dims the whole paint evenly.
        /// </summary>
        /// <summary>
        /// Copies the hair card material's diffuse style (style dial, toon ramp, auto shadow) onto the scalp paint material, so
        /// the painted hair shades with the same response and tone as the cards (AET-46). Properties the card material lacks
        /// keep the paint shader defaults, which equal the HairV2_URP defaults.
        /// </summary>
        public static void MatchHairShading(Material paint, Material hairCards)
        {
            if (paint == null || hairCards == null) return;
            CopyFloat(hairCards, "_StyleDial", paint, "_HairStyleDial");
            CopyFloat(hairCards, "_ToonThreshold", paint, "_HairToonThreshold");
            CopyFloat(hairCards, "_ToonFeather", paint, "_HairToonFeather");
            CopyFloat(hairCards, "_ShadowHueShift", paint, "_HairShadowHueShift");
            CopyFloat(hairCards, "_ShadowDarkness", paint, "_HairShadowDarkness");
            CopyFloat(hairCards, "_ShadowOverrideWeight", paint, "_HairShadowOverrideWeight");
            if (hairCards.HasProperty("_ShadowOverrideColor") && paint.HasProperty("_HairShadowOverrideColor"))
                paint.SetColor("_HairShadowOverrideColor", hairCards.GetColor("_ShadowOverrideColor"));
            // Highlights: Kajiya-Kay dual lobe and procedural angel ring (approximate mode).
            CopyFloat(hairCards, "_HighlightKKWeight", paint, "_HairKKWeight");
            CopyFloat(hairCards, "_PrimaryShift", paint, "_HairPrimaryShift");
            CopyFloat(hairCards, "_SecondaryShift", paint, "_HairSecondaryShift");
            CopyFloat(hairCards, "_PrimaryExp", paint, "_HairPrimaryExp");
            CopyFloat(hairCards, "_SecondaryExp", paint, "_HairSecondaryExp");
            CopyFloat(hairCards, "_HighlightRingWeight", paint, "_HairRingWeight");
            CopyFloat(hairCards, "_AngelRingPower", paint, "_HairRingPower");
            CopyFloat(hairCards, "_AngelRingOffset", paint, "_HairRingOffset");
            CopyColor(hairCards, "_SpecColor1", paint, "_HairSpecColor1");
            CopyColor(hairCards, "_SpecColor2", paint, "_HairSpecColor2");
            CopyColor(hairCards, "_AngelRingColor", paint, "_HairRingColor");
        }

        static void CopyColor(Material from, string fromName, Material to, string toName)
        {
            if (from.HasProperty(fromName) && to.HasProperty(toName)) to.SetColor(toName, from.GetColor(fromName));
        }

        static void CopyFloat(Material from, string fromName, Material to, string toName)
        {
            if (from.HasProperty(fromName) && to.HasProperty(toName)) to.SetFloat(toName, from.GetFloat(fromName));
        }

        public static Material CreatePaintMaterial(Shader shader, Material skin, Texture2D mask, HairPresetV2 preset, double webToMm,
            double maxLengthMm, int channel, Material hairCards = null)
        {
            var mat = new Material(shader) { name = "AetherStrand_ScalpPaint" };
            if (skin != null && skin.HasProperty("_BaseColor")) mat.SetColor("_SkinTint", skin.GetColor("_BaseColor"));
            Texture baseMap = skin != null && skin.HasProperty("_BaseMap") ? skin.GetTexture("_BaseMap") : null;
            if (baseMap != null)
            {
                mat.SetTexture("_SkinBaseMap", baseMap);
                mat.SetTextureScale("_SkinBaseMap", skin.GetTextureScale("_BaseMap"));
                mat.SetTextureOffset("_SkinBaseMap", skin.GetTextureOffset("_BaseMap"));
            }
            if (mask != null) mat.SetTexture("_FollicleMaskTex", mask);
            // No baked distance fallback is made here, so the shader must not blend toward its default gray.
            mat.SetFloat("_UseBakedFallback", 0f);
            HairAppearanceConfig ap = preset.Appearance ?? new HairAppearanceConfig();
            double full = ap.ScalpFadeFull >= 0.0 ? ap.ScalpFadeFull : preset.RibbonStyle.LengthLayerThreshold;
            double start = ap.ScalpFadeStart >= 0.0 ? ap.ScalpFadeStart : 0.0;
            mat.SetFloat("_MaxLengthMm", (float)maxLengthMm);
            mat.SetFloat("_FadeStartMm", (float)(start * webToMm));
            mat.SetFloat("_FadeFullMm", (float)(full * webToMm));
            mat.SetFloat("_FadeCurve", (float)(ap.ScalpFadeCurve >= 0.0 ? ap.ScalpFadeCurve : 1.0));
            mat.SetFloat("_FadeEdgeSoftness", (float)(ap.ScalpFadeEdgeSoftness >= 0.0 ? ap.ScalpFadeEdgeSoftness : 0.0));
            if (ap.ScalpHairlineSoftness >= 0.0) mat.SetFloat("_HairlineSoftness", (float)ap.ScalpHairlineSoftness);
            // The paint edge sits where the compiler roots cards (minFollicleMask). By default it ramps outward from it, so
            // every card root stands on full paint; a root between the threshold and an inward-ramped edge stood on bare skin.
            mat.SetFloat("_FollicleEdge", (float)Mathd.Clamp01(preset.GuideGeneration.MinFollicleMask));
            mat.SetFloat("_EdgeOutward", (float)(ap.ScalpEdgeOutward >= 0.0 ? Mathd.Clamp01(ap.ScalpEdgeOutward) : 1.0));
            mat.SetFloat("_EdgeBreakup", (float)(ap.ScalpEdgeBreakup > 0.0 ? ap.ScalpEdgeBreakup : 0.0));
            mat.SetFloat("_HairlinePorosity", 0f);
            mat.SetFloat("_MaxHairTintCoverage", 1f);
            string hex = !string.IsNullOrEmpty(ap.ScalpColor) ? ap.ScalpColor : ap.BaseColor;
            if (!string.IsNullOrEmpty(hex) && ColorUtility.TryParseHtmlString(hex, out Color hc))
            {
                mat.SetColor("_HairBaseColor", hc);
                mat.SetColor("_HairTipColor", hc);
            }
            SetMaterialChannel(mat, channel);
            // One hair colour, one response: the paint takes the card material's diffuse and highlight values when given
            // (AET-52 / AET-46). This is a copy at creation; a later edit to the cards needs MatchHairShading again.
            if (hairCards != null) MatchHairShading(mat, hairCards);
            return mat;
        }

        /// <summary>
        /// AET-52 A2: appends one submesh to a scalp-UV-baked head mesh holding every triangle with any corner on the
        /// scalp (channel z above 0). It reuses the mesh's own vertex indices, so the paint draws the very vertices the
        /// skin draws: same skinning, blendshapes, bounds and LOD, and a depth equal to the skin's per sample (ZTest
        /// Equal). The existing submeshes and their order are unchanged. sourceSubmeshes limits the triangles to the slots
        /// the avatar owner confirmed (null = every slot). When more than one slot gives triangles
        /// (stats.SourceSubmeshesUsed above 1), report the counts and have the owner confirm the slots: an eye, lash or
        /// teeth slot near the scalp can pick up a few. Returns the new submesh index, or -1 (mesh unchanged) when no
        /// triangle is on the scalp.
        /// </summary>
        public static int AppendPaintSubmesh(Mesh baked, int channel, IList<int> sourceSubmeshes, out PaintSubmeshStats stats)
        {
            if (baked == null) throw new ArgumentNullException(nameof(baked));
            if (channel < 1 || channel > 7) throw new ArgumentOutOfRangeException(nameof(channel));
            int subs = baked.subMeshCount;
            stats = new PaintSubmeshStats { Submesh = -1, PerSourceSubmesh = new int[subs] };
            var uv = new List<Vector3>();
            baked.GetUVs(channel, uv);
            if (uv.Count != baked.vertexCount) throw new ArgumentException("UV channel " + channel + " is not baked on " + baked.name);
            var indices = new int[subs][];
            var topology = new MeshTopology[subs];
            var paint = new List<int>();
            for (int s = 0; s < subs; s++)
            {
                topology[s] = baked.GetTopology(s);
                indices[s] = baked.GetIndices(s);
                if (topology[s] != MeshTopology.Triangles || (sourceSubmeshes != null && !sourceSubmeshes.Contains(s))) continue;
                int[] idx = indices[s];
                for (int t = 0; t + 2 < idx.Length; t += 3)
                {
                    int a = idx[t], b = idx[t + 1], c = idx[t + 2];
                    if (uv[a].z <= 0f && uv[b].z <= 0f && uv[c].z <= 0f) continue;
                    paint.Add(a); paint.Add(b); paint.Add(c);
                    stats.PerSourceSubmesh[s]++;
                }
                if (stats.PerSourceSubmesh[s] > 0) stats.SourceSubmeshesUsed++;
            }
            if (paint.Count == 0) return -1;
            // Raising subMeshCount and setting every submesh again keeps the existing index lists exactly as they were.
            baked.subMeshCount = subs + 1;
            for (int s = 0; s < subs; s++) baked.SetIndices(indices[s], topology[s], s, false);
            baked.SetIndices(paint, MeshTopology.Triangles, subs, false);
            stats.Submesh = subs;
            stats.Triangles = paint.Count / 3;
            return subs;
        }

        /// <summary>
        /// AET-52 A2: sets a ScalpFadeV2 paint material to draw as a colour-only overlay on its own submesh of the head
        /// (AppendPaintSubmesh). The avatar's skin material keeps drawing the head (colour, depth, normals, shadows,
        /// motion vectors); the paint blends hair over the lit skin, premultiplied, where the fade mask says hair, and
        /// only where the skin won the depth test (ZTest Equal), so hair cards in front keep their samples. Queue
        /// Transparent-1: after the card core writes its depth (AlphaTest queue) and before the transparent tips blend.
        /// The paint's shadow, depth, depth-normal, motion-vector and meta passes are off; the skin owns those.
        /// </summary>
        public static void ConfigurePaintOverlay(Material paint)
        {
            if (paint == null) throw new ArgumentNullException(nameof(paint));
            paint.SetFloat("_PaintOverlay", 1f);
            paint.SetFloat("_SrcBlend", (float)BlendMode.One);
            paint.SetFloat("_DstBlend", (float)BlendMode.OneMinusSrcAlpha);
            paint.SetFloat("_SrcBlendA", (float)BlendMode.Zero);
            paint.SetFloat("_DstBlendA", (float)BlendMode.One);
            paint.SetFloat("_ZWrite", 0f);
            paint.SetFloat("_ZTest", (float)CompareFunction.Equal);
            paint.renderQueue = (int)RenderQueue.Transparent - 1;
            foreach (string pass in new[] { "ShadowCaster", "DepthOnly", "DepthNormals", "MotionVectors", "Meta" })
                paint.SetShaderPassEnabled(pass, false);
        }

        /// <summary>
        /// The head renderer's material list with the paint in the paint submesh's slot (AET-52 A2). The list must hold
        /// exactly one material per existing submesh: a surplus material already redraws the last submesh and would
        /// draw the paint submesh with a skin material, and a short list would put the paint in the wrong slot. Both
        /// throw with the counts so the avatar owner can fix the list first.
        /// </summary>
        public static Material[] WithPaintSlot(Material[] skinMaterials, Material paint, int paintSubmesh)
        {
            if (paint == null) throw new ArgumentNullException(nameof(paint));
            int have = skinMaterials == null ? 0 : skinMaterials.Length;
            if (paintSubmesh < 0 || have != paintSubmesh)
                throw new InvalidOperationException("the head renderer has " + have + " material(s) for " + paintSubmesh +
                    " submesh(es); it needs exactly one per submesh before the paint slot is added");
            var all = new Material[paintSubmesh + 1];
            if (have > 0) Array.Copy(skinMaterials, all, have);
            all[paintSubmesh] = paint;
            return all;
        }

        /// <summary>
        /// Sets the material keyword that tells AetherStrand/ScalpFadeV2_URP which TEXCOORD carries the scalp channel.
        /// </summary>
        public static void SetMaterialChannel(Material mat, int channel)
        {
            if (mat == null) return;
            for (int c = 1; c < 8; c++) mat.DisableKeyword("_SCALPUV_UV" + c);
            mat.EnableKeyword("_SCALPUV_UV" + channel);
            if (mat.HasProperty("_ScalpUv")) mat.SetFloat("_ScalpUv", channel - 1);
        }
    }
}
