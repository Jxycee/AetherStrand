using System;
using System.Collections.Generic;
using UnityEngine;
using HeadFit = global::AetherStrand.Editor.AetherStrandHeadFit;

namespace AetherStrand.V2.Editor
{
    /// <summary>
    /// AET-36 slice 1: puts V2 compiled hair on a real character head (Tobin's MetaPerson head first).
    /// 1. Fit: maps the V2 mesh out of web-bust space through the V1 <c>AetherStrandHeadFit</c>
    ///    (same landmarks, no manual offsets), mirroring X into Unity head-local space as V1 does.
    /// 2. Push-out: moves hair vertices that end up inside the real head mesh back out along the
    ///    surface normal. Root cause of the ~1 cm temple poke-through (AET-8): the V2 compiler pushes
    ///    hair out of the analytical web-bust SDF, which the per-axis fit does not make match a real
    ///    skull at the temples. AET-23 fits the SDF itself; this pass is the measured backstop.
    /// 3. Root projection: binds each guide root to its nearest head triangle with barycentric coords.
    /// 4. Measurements: root-to-scalp distance, landmark residuals, temple overshoot, root drift.
    /// The fit and binding work in head-bone space at the character's supplied neutral pose.
    /// </summary>
    public static class AetherStrandV2HeadBinding
    {
        // ------------------------------------------------------------------ head surface

        public sealed class HeadSurface
        {
            public SkinnedMeshRenderer Renderer;
            public int[] SourceVertex;      // head-surface vertex -> SMR mesh vertex
            public Vector3[] RestVertices;  // head-bone space, baked neutral pose; replace arrays for topology edits
            public int[] Triangles;         // indices into RestVertices
            public Vector3 BoundsMin, BoundsMax;
            /// <summary>+1 or -1: makes Cross(b-a, c-a) point out of the head. Calibrated at the crown.</summary>
            public float WindingSign = 1f;
            internal FeatureNormals Normals;
        }

        /// <summary>
        /// Triangles of the head mesh whose three vertices are mostly (weight &gt; 0.5) skinned to the
        /// head bone, baked in the current pose. Supply the character in its neutral pose.
        /// Prefers renderers named "head", skips hair/lash/teeth/eye,
        /// the same selection rule as <c>AetherStrandHeadFit</c>.
        /// </summary>
        public static HeadSurface BuildHeadSurface(GameObject characterRoot, Transform headBone)
        {
            if (characterRoot == null || headBone == null) return null;
            SkinnedMeshRenderer[] smrs = characterRoot.GetComponentsInChildren<SkinnedMeshRenderer>(true);
            for (int pass = 0; pass < 2; pass++)
            {
                HeadSurface best = null;
                foreach (SkinnedMeshRenderer smr in smrs)
                {
                    if (smr == null || smr.sharedMesh == null) continue;
                    string n = smr.name.ToLowerInvariant();
                    if (n.Contains("hair") || n.Contains("lash") || n.Contains("teeth") || n.Contains("eye")) continue;
                    if (pass == 0 && !n.Contains("head")) continue;
                    HeadSurface s = BuildFromRenderer(smr, headBone);
                    if (s != null && (best == null || s.Triangles.Length > best.Triangles.Length)) best = s;
                }
                if (best != null && best.Triangles.Length >= 300) return best;
            }
            return null;
        }

        private static HeadSurface BuildFromRenderer(SkinnedMeshRenderer smr, Transform headBone)
        {
            Mesh mesh = smr.sharedMesh;
            int hi = Array.IndexOf(smr.bones, headBone);
            if (hi < 0 || hi >= mesh.bindposes.Length) return null;

            var weights = mesh.GetAllBoneWeights();
            var perVertex = mesh.GetBonesPerVertex();
            if (perVertex.Length != mesh.vertexCount) return null;
            var headWeighted = new bool[mesh.vertexCount];
            int wi = 0;
            for (int i = 0; i < headWeighted.Length; i++)
            {
                float w = 0f;
                for (int k = 0; k < perVertex[i]; k++)
                    if (weights[wi + k].boneIndex == hi) w += weights[wi + k].weight;
                wi += perVertex[i];
                headWeighted[i] = w > 0.5f;
            }

            int[] tris = mesh.triangles;
            var remap = new Dictionary<int, int>();
            var src = new List<int>();
            var outTris = new List<int>();
            for (int t = 0; t + 2 < tris.Length; t += 3)
            {
                int a = tris[t], b = tris[t + 1], c = tris[t + 2];
                if (!headWeighted[a] || !headWeighted[b] || !headWeighted[c]) continue;
                foreach (int vi in new[] { a, b, c })
                {
                    if (!remap.TryGetValue(vi, out int ri))
                    {
                        ri = src.Count;
                        remap[vi] = ri;
                        src.Add(vi);
                    }
                    outTris.Add(ri);
                }
            }
            if (outTris.Count == 0) return null;
            var surface = new HeadSurface
            {
                Renderer = smr,
                SourceVertex = src.ToArray(),
                Triangles = outTris.ToArray()
            };
            var scratch = new Mesh { name = "AetherStrandNeutralScratch" };
            try
            {
                surface.RestVertices = BakePosedSurface(surface, headBone, scratch);
            }
            finally
            {
                UnityEngine.Object.DestroyImmediate(scratch);
            }
            Vector3[] rest = surface.RestVertices;
            Vector3 bmin = Vector3.positiveInfinity, bmax = Vector3.negativeInfinity;
            foreach (Vector3 p in rest)
            {
                if (!IsFinite(p.x) || !IsFinite(p.y) || !IsFinite(p.z)) return null;
                bmin = Vector3.Min(bmin, p);
                bmax = Vector3.Max(bmax, p);
            }
            surface.BoundsMin = bmin;
            surface.BoundsMax = bmax;
            if (!TryGetCrownWinding(surface, out surface.WindingSign)) return null;
            return surface;
        }

        // The head-local crown is exposed to +Y. Probe around the horizontal
        // midpoint so a ray through a seam or a small hole need not be the only vote.
        internal static bool TryGetCrownWinding(HeadSurface surface, out float sign)
        {
            sign = 0f;
            Vector3 span = surface.BoundsMax - surface.BoundsMin;
            if (!(span.x > 0f && span.y > 0f && span.z > 0f)) return false;

            Vector3 centre = surface.BoundsMin + span * 0.5f;
            float crownY = surface.BoundsMax.y - 0.25f * span.y;
            var probes = new[]
            {
                new Vector2(centre.x, centre.z),
                new Vector2(centre.x - 0.1f * span.x, centre.z),
                new Vector2(centre.x + 0.1f * span.x, centre.z),
                new Vector2(centre.x, centre.z - 0.1f * span.z),
                new Vector2(centre.x, centre.z + 0.1f * span.z)
            };
            var hits = new (double grazing, double positive, double negative)[probes.Length];
            Array.Fill(hits, (double.NegativeInfinity, double.NegativeInfinity, double.NegativeInfinity));

            int[] triangles = surface.Triangles;
            Vector3[] vertices = surface.RestVertices;
            // 10 um in head space, the same feature scale used for degenerate areas.
            const double heightTie = 1e-5;
            for (int i = 0; i + 2 < triangles.Length; i += 3)
            {
                Vector3 a = vertices[triangles[i]], b = vertices[triangles[i + 1]], c = vertices[triangles[i + 2]];
                Vector3 cross = Vector3.Cross(b - a, c - a);
                float area2 = cross.sqrMagnitude;
                if (!(area2 > MinTriangleArea2) || !IsFinite(area2) || cross.y == 0f) continue;

                double abx = (double)b.x - a.x, abz = (double)b.z - a.z;
                double acx = (double)c.x - a.x, acz = (double)c.z - a.z;
                double denom = abx * acz - abz * acx;
                if (denom == 0.0) continue;
                // Grazing faces can occlude a probe but are too close to vertical to orient it.
                bool grazing = Mathf.Abs(cross.y) < 0.25f * Mathf.Sqrt(area2);
                for (int p = 0; p < probes.Length; p++)
                {
                    double dx = (double)probes[p].x - a.x, dz = (double)probes[p].y - a.z;
                    double u = (dx * acz - dz * acx) / denom;
                    double v = (abx * dz - abz * dx) / denom;
                    if (!(u >= 0 && v >= 0 && u + v <= 1)) continue;
                    double y = a.y + u * ((double)b.y - a.y) + v * ((double)c.y - a.y);
                    if (y < crownY) continue;
                    ref var hit = ref hits[p];
                    if (grazing) hit.grazing = Math.Max(hit.grazing, y);
                    else if (cross.y > 0f) hit.positive = Math.Max(hit.positive, y);
                    else hit.negative = Math.Max(hit.negative, y);
                }
            }
            int combined = 0;
            foreach (var hit in hits)
            {
                double highest = Math.Max(hit.grazing, Math.Max(hit.positive, hit.negative));
                if (double.IsNegativeInfinity(highest)) continue;
                if (hit.positive >= highest - heightTie) combined |= 1;
                if (hit.negative >= highest - heightTie) combined |= 2;
            }
            if (combined != 1 && combined != 2) return false;
            sign = combined == 1 ? 1f : -1f;
            return true;
        }

        // ------------------------------------------------------------------ closest point queries

        public struct SurfaceHit
        {
            public int Triangle;      // index of the triangle's first entry / 3
            public Vector3 Bary;      // weights for (a, b, c); each in [0,1], sum 1
            public Vector3 Point;
            public Vector3 Normal;    // outward normal of the closest face, edge or vertex
            public float SignedDistance; // + outside the head, - inside
        }

        /// <summary>
        /// Nearest point on the head surface. Brute force over triangles: a MetaPerson head is
        /// ~10–30k triangles and slice 1 queries a few hundred roots plus a one-off vertex pass,
        /// so a BVH is not needed yet (measure on the PC before adding one).
        /// </summary>
        /// <summary>Squared cross-product length below which a head triangle counts as degenerate.</summary>
        public const float MinTriangleArea2 = 1e-20f;

        // Bærentzen and Aanæs, IEEE TVCG (2005). An edge uses its incident face
        // normals equally; a vertex uses each incident face's corner angle.
        internal sealed class FeatureNormals
        {
            public readonly Vector3[] Vertices;
            public readonly int[] Triangles;
            private readonly int[] welded;
            private readonly Vector3[] cornerNormals;
            private readonly Dictionary<(int, int), Vector3> edgeNormals = new Dictionary<(int, int), Vector3>();

            public FeatureNormals(Vector3[] vertices, int[] triangles)
            {
                Vertices = vertices;
                Triangles = triangles;
                welded = new int[vertices.Length];
                cornerNormals = new Vector3[vertices.Length];
                var firstByPosition = new Dictionary<Vector3, int>();
                for (int i = 0; i < vertices.Length; i++)
                {
                    // Unity can split instances of the same position at UV/normal seams.
                    if (!firstByPosition.TryGetValue(vertices[i], out int shared))
                    {
                        shared = i;
                        firstByPosition.Add(vertices[i], i);
                    }
                    welded[i] = shared;
                }

                for (int i = 0; i + 2 < triangles.Length; i += 3)
                {
                    int ia = triangles[i], ib = triangles[i + 1], ic = triangles[i + 2];
                    Vector3 a = vertices[ia], b = vertices[ib], c = vertices[ic];
                    Vector3 cross = Vector3.Cross(b - a, c - a);
                    float area2 = cross.sqrMagnitude;
                    if (!(area2 > MinTriangleArea2) || !IsFinite(area2)) continue;
                    Vector3 normal = cross / Mathf.Sqrt(area2);
                    AddCorner(ia, b - a, c - a, normal);
                    AddCorner(ib, c - b, a - b, normal);
                    AddCorner(ic, a - c, b - c, normal);
                    AddEdge(ia, ib, normal);
                    AddEdge(ib, ic, normal);
                    AddEdge(ic, ia, normal);
                }
            }

            private void AddCorner(int index, Vector3 left, Vector3 right, Vector3 normal)
            {
                float angle = Mathf.Atan2(Vector3.Cross(left, right).magnitude, Vector3.Dot(left, right));
                cornerNormals[welded[index]] += normal * angle;
            }

            private (int, int) EdgeKey(int a, int b)
            {
                a = welded[a];
                b = welded[b];
                return a < b ? (a, b) : (b, a);
            }

            private void AddEdge(int a, int b, Vector3 normal)
            {
                var key = EdgeKey(a, b);
                edgeNormals.TryGetValue(key, out Vector3 sum);
                edgeNormals[key] = sum + normal;
            }

            public Vector3 AtClosestFeature(int triangle, Vector3 bary)
            {
                int a = Triangles[triangle * 3], b = Triangles[triangle * 3 + 1], c = Triangles[triangle * 3 + 2];
                if (bary.x == 1f) return cornerNormals[welded[a]];
                if (bary.y == 1f) return cornerNormals[welded[b]];
                if (bary.z == 1f) return cornerNormals[welded[c]];
                if (bary.x == 0f) return edgeNormals[EdgeKey(b, c)];
                if (bary.y == 0f) return edgeNormals[EdgeKey(a, c)];
                return edgeNormals[EdgeKey(a, b)];
            }
        }

        public static SurfaceHit Closest(HeadSurface s, Vector3 p)
        {
            var best = new SurfaceHit { Triangle = -1 };
            float bestD2 = float.PositiveInfinity;
            Vector3[] v = s.RestVertices;
            int[] t = s.Triangles;
            for (int i = 0; i + 2 < t.Length; i += 3)
            {
                Vector3 a = v[t[i]], b = v[t[i + 1]], c = v[t[i + 2]];
                // Skip zero-area and non-finite triangles before querying: they can return a finite
                // closest point with a zero normal (or NaN), win the query and break binding/push-out.
                // 1e-20 m^4 on |cross|^2 only rejects triangles with edges around 10 um.
                Vector3 cross = Vector3.Cross(b - a, c - a);
                float area2 = cross.sqrMagnitude;
                if (!(area2 > MinTriangleArea2) || float.IsInfinity(area2)) continue;
                Vector3 q = ClosestPointOnTriangle(p, a, b, c, out Vector3 bary);
                float d2 = (q - p).sqrMagnitude;
                if (!(d2 < bestD2)) continue; // also rejects NaN
                bestD2 = d2;
                best.Triangle = i / 3;
                best.Bary = bary;
                best.Point = q;
                best.Normal = cross / Mathf.Sqrt(area2) * s.WindingSign;
            }
            if (best.Triangle >= 0)
            {
                if (best.Bary.x == 0f || best.Bary.y == 0f || best.Bary.z == 0f)
                {
                    if (s.Normals == null || s.Normals.Vertices != v || s.Normals.Triangles != t)
                        s.Normals = new FeatureNormals(v, t);
                    best.Normal = s.Normals.AtClosestFeature(best.Triangle, best.Bary).normalized * s.WindingSign;
                    // Opposed incident faces can cancel on inconsistent/open geometry.
                    if (best.Normal.sqrMagnitude == 0f)
                        return new SurfaceHit { Triangle = -1 };
                }
                float d = Mathf.Sqrt(bestD2);
                best.SignedDistance = Vector3.Dot(p - best.Point, best.Normal) >= 0f ? d : -d;
            }
            return best;
        }

        /// <summary>Ericson, Real-Time Collision Detection 5.1.5. Returns barycentric weights for (a, b, c).</summary>
        public static Vector3 ClosestPointOnTriangle(Vector3 p, Vector3 a, Vector3 b, Vector3 c, out Vector3 bary)
        {
            Vector3 ab = b - a, ac = c - a, ap = p - a;
            float d1 = Vector3.Dot(ab, ap), d2 = Vector3.Dot(ac, ap);
            if (d1 <= 0f && d2 <= 0f) { bary = new Vector3(1, 0, 0); return a; }
            Vector3 bp = p - b;
            float d3 = Vector3.Dot(ab, bp), d4 = Vector3.Dot(ac, bp);
            if (d3 >= 0f && d4 <= d3) { bary = new Vector3(0, 1, 0); return b; }
            float vc = d1 * d4 - d3 * d2;
            if (vc <= 0f && d1 >= 0f && d3 <= 0f)
            {
                float w = d1 / (d1 - d3);
                bary = new Vector3(1 - w, w, 0);
                return a + w * ab;
            }
            Vector3 cp = p - c;
            float d5 = Vector3.Dot(ab, cp), d6 = Vector3.Dot(ac, cp);
            if (d6 >= 0f && d5 <= d6) { bary = new Vector3(0, 0, 1); return c; }
            float vb = d5 * d2 - d1 * d6;
            if (vb <= 0f && d2 >= 0f && d6 <= 0f)
            {
                float w = d2 / (d2 - d6);
                bary = new Vector3(1 - w, 0, w);
                return a + w * ac;
            }
            float va = d3 * d6 - d5 * d4;
            if (va <= 0f && (d4 - d3) >= 0f && (d5 - d6) >= 0f)
            {
                float w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
                bary = new Vector3(0, 1 - w, w);
                return b + w * (c - b);
            }
            float denom = 1f / (va + vb + vc);
            float vv = vb * denom, ww = vc * denom;
            bary = new Vector3(1 - vv - ww, vv, ww);
            return a + ab * vv + ac * ww;
        }

        // ------------------------------------------------------------------ fit

        /// <summary>Measures the fit on the same neutral, skinned head surface used for binding.</summary>
        public static bool TryComputeFit(HeadSurface surface, out HeadFit.Fit fit)
        {
            fit = default(HeadFit.Fit);
            if (surface == null || !HeadFit.TryComputeFromHeadPoints(surface.RestVertices, out HeadFit.Fit candidate) ||
                !IsValidFit(candidate)) return false;
            fit = candidate;
            return true;
        }

        private static bool IsValidFit(HeadFit.Fit fit)
        {
            static bool ValidScale(float value) => value > 0f && IsFinite(value) && IsFinite(1f / value);
            return ValidScale(fit.scale.x) && ValidScale(fit.scale.y) && ValidScale(fit.scale.z) &&
                   IsFinite(fit.offset.x) && IsFinite(fit.offset.y) && IsFinite(fit.offset.z);
        }

        private static void ValidateFit(HeadFit.Fit fit)
        {
            if (!IsValidFit(fit))
                throw new ArgumentException("V2 head fit requires finite, positive scales with finite reciprocals and a finite offset.", nameof(fit));
        }

        private static Vector3 ApplyFit(HeadFit.Fit fit, Vector3 web)
        {
            return HeadFit.Apply(fit, new Vector3(-web.x, web.y, web.z));
        }

        /// <summary>Web-bust space to Unity head-bone space: mirror X (V1 convention), then the V1 fit.</summary>
        public static Vector3 WebToHead(HeadFit.Fit fit, Vector3 web)
        {
            ValidateFit(fit);
            return ApplyFit(fit, web);
        }

        /// <summary>
        /// Moves a compiled V2 mesh from web-bust space into head-bone space in place. The X mirror
        /// flips handedness, so triangle winding and tangent w flip with it. Normals use the inverse
        /// scale (inverse transpose of a diagonal matrix), including the oct-packed dome normal in UV2.xy.
        /// </summary>
        public static void FitMeshToHead(CompiledHairMeshData data, HeadFit.Fit fit)
        {
            ValidateFit(fit);
            Vector3 mirror = new Vector3(-1f, 1f, 1f);
            Vector3 invScale = new Vector3(1f / fit.scale.x, 1f / fit.scale.y, 1f / fit.scale.z);
            for (int i = 0; i < data.VertexCount; i++)
            {
                data.Positions[i] = ApplyFit(fit, data.Positions[i]);
                data.Normals[i] = Vector3.Scale(Vector3.Scale(data.Normals[i], mirror), invScale).normalized;
                Vector4 t = data.Tangents[i];
                Vector3 tt = Vector3.Scale(Vector3.Scale(new Vector3(t.x, t.y, t.z), mirror), fit.scale).normalized;
                data.Tangents[i] = new Vector4(tt.x, tt.y, tt.z, -t.w);
                Vector4 uv2 = data.Uv2[i];
                Vector3 dome = AetherStrandMeshSchema.DecodeOctNormal(new Vector2(uv2.x, uv2.y));
                dome = Vector3.Scale(Vector3.Scale(dome, mirror), invScale).normalized;
                Vector2 oct = AetherStrandMeshSchema.EncodeOctNormal(dome);
                data.Uv2[i] = new Vector4(oct.x, oct.y, uv2.z, uv2.w);
            }
            for (int i = 0; i + 2 < data.Indices.Length; i += 3)
            {
                int tmp = data.Indices[i + 1];
                data.Indices[i + 1] = data.Indices[i + 2];
                data.Indices[i + 2] = tmp;
            }
        }

        public struct LandmarkResidual
        {
            public string Name;
            public float FittedMm;
            public float MeasuredMm;
            public float ResidualMm => FittedMm - MeasuredMm;
        }

        /// <summary>
        /// Fit residual per landmark: the web bust's chin-to-crown height, cranium width and cranium
        /// depth after the fit, against the same landmarks measured on the character head. Height and
        /// depth match by construction; width differs when V1's temple clamp (X scale &gt;= 94% of Y/Z) kicks in.
        /// </summary>
        public static List<LandmarkResidual> LandmarkResiduals(HeadFit.Fit fit)
        {
            ValidateFit(fit);
            return new List<LandmarkResidual>
            {
                new LandmarkResidual { Name = "chin-to-crown height", FittedMm = HeadFit.WebHeight * fit.scale.y * 1000f, MeasuredMm = fit.height * 1000f },
                new LandmarkResidual { Name = "cranium width", FittedMm = HeadFit.WebWidth * fit.scale.x * 1000f, MeasuredMm = fit.width * 1000f },
                new LandmarkResidual { Name = "cranium depth", FittedMm = HeadFit.WebDepth * fit.scale.z * 1000f, MeasuredMm = fit.depth * 1000f },
            };
        }

        // ------------------------------------------------------------------ penetration

        public struct PenetrationStats
        {
            public int VerticesInside;
            public float MaxInsideMm;          // deepest vertex inside the head, anywhere
            public float MaxTempleInsideMm;    // deepest inside the temple band
            public int TempleVerticesInside;
        }

        /// <summary>
        /// Temple band: 55–80% of chin-to-crown height, and farther than 30% of head width from the
        /// midline. Chosen to cover the area AET-8 flagged (scalp core past the head at the temples);
        /// adjust once the PC renders show where the overshoot actually sits.
        /// </summary>
        public static bool InTempleBand(HeadSurface s, Vector3 p)
        {
            float h = s.BoundsMax.y - s.BoundsMin.y;
            float w = s.BoundsMax.x - s.BoundsMin.x;
            float cx = (s.BoundsMax.x + s.BoundsMin.x) * 0.5f;
            float y01 = (p.y - s.BoundsMin.y) / Mathf.Max(h, 1e-5f);
            return y01 >= 0.55f && y01 <= 0.80f && Mathf.Abs(p.x - cx) > 0.30f * w;
        }

        public static PenetrationStats MeasurePenetration(HeadSurface s, Vector3[] positions)
        {
            var st = new PenetrationStats();
            foreach (Vector3 p in positions)
            {
                if (!InsideBounds(s, p, 0.02f)) continue;
                SurfaceHit hit = Closest(s, p);
                if (hit.Triangle < 0 || hit.SignedDistance >= 0f) continue;
                float mm = -hit.SignedDistance * 1000f;
                st.VerticesInside++;
                st.MaxInsideMm = Mathf.Max(st.MaxInsideMm, mm);
                if (InTempleBand(s, p))
                {
                    st.TempleVerticesInside++;
                    st.MaxTempleInsideMm = Mathf.Max(st.MaxTempleInsideMm, mm);
                }
            }
            return st;
        }

        /// <summary>
        /// Projects vertices closer than <paramref name="margin"/> (metres) to their nearest surface
        /// point and offsets them by that margin along the feature normal. Only vertices
        /// inside the padded head bounds are tested, so long hair below the head costs nothing.
        /// </summary>
        public static int PushOutOfHead(HeadSurface s, CompiledHairMeshData data, float margin)
        {
            return PushOutOfHead(s, data, margin, out _);
        }

        /// <summary>
        /// As <see cref="PushOutOfHead(HeadSurface, CompiledHairMeshData, float)"/>, also reporting
        /// vertices that needed a push but got no valid triangle or a zero/non-finite normal
        /// (left in place, not counted as moved).
        /// </summary>
        public static int PushOutOfHead(HeadSurface s, CompiledHairMeshData data, float margin, out int skipped)
        {
            int moved = 0;
            skipped = 0;
            for (int i = 0; i < data.VertexCount; i++)
            {
                Vector3 p = data.Positions[i];
                if (!InsideBounds(s, p, margin + 0.02f)) continue;
                SurfaceHit hit = Closest(s, p);
                if (hit.Triangle < 0) { skipped++; continue; }
                if (hit.SignedDistance >= margin) continue;
                Vector3 n = hit.Normal;
                float n2 = n.sqrMagnitude;
                if (!(n2 > 0.5f) || float.IsInfinity(n2) || !IsFinite(hit.SignedDistance)) { skipped++; continue; }
                data.Positions[i] = hit.Point + n * margin;
                moved++;
            }
            return moved;
        }

        private static bool IsFinite(float f) => !float.IsNaN(f) && !float.IsInfinity(f);

        private static bool InsideBounds(HeadSurface s, Vector3 p, float pad)
        {
            return p.x >= s.BoundsMin.x - pad && p.x <= s.BoundsMax.x + pad &&
                   p.y >= s.BoundsMin.y - pad && p.y <= s.BoundsMax.y + pad &&
                   p.z >= s.BoundsMin.z - pad && p.z <= s.BoundsMax.z + pad;
        }

        // ------------------------------------------------------------------ root binding

        [Serializable]
        public struct RootBinding
        {
            public int Triangle;
            public Vector3 Bary;
            /// <summary>Root distance from the surface before projection (m, + outside).</summary>
            public float DistanceBefore;
        }

        public struct RootProjectionStats
        {
            public int Roots;
            public int InvalidBindings;
            public int Samples;
            public float MinDistanceMm;
            public float MaxDistanceMm;
        }

        /// <summary>
        /// Binds each root (head-bone space) to its nearest head triangle. A binding is valid when all
        /// three weights are in [0,1] and sum to 1 within 1e-4.
        /// </summary>
        public static List<RootBinding> ProjectRoots(HeadSurface s, IList<Vector3> roots, out RootProjectionStats stats)
        {
            var list = new List<RootBinding>(roots.Count);
            stats = new RootProjectionStats { Roots = roots.Count };
            foreach (Vector3 r in roots)
            {
                SurfaceHit hit = Closest(s, r);
                var b = new RootBinding { Triangle = hit.Triangle, Bary = hit.Bary, DistanceBefore = hit.SignedDistance };
                list.Add(b);
                if (!IsValid(b)) { stats.InvalidBindings++; continue; }
                float mm = hit.SignedDistance * 1000f;
                stats.MinDistanceMm = stats.Samples == 0 ? mm : Mathf.Min(stats.MinDistanceMm, mm);
                stats.MaxDistanceMm = stats.Samples == 0 ? mm : Mathf.Max(stats.MaxDistanceMm, mm);
                stats.Samples++;
            }
            return list;
        }

        public static bool IsValid(RootBinding b)
        {
            const float eps = 1e-4f;
            Vector3 w = b.Bary;
            return b.Triangle >= 0 &&
                   w.x >= -eps && w.x <= 1f + eps && w.y >= -eps && w.y <= 1f + eps && w.z >= -eps && w.z <= 1f + eps &&
                   Mathf.Abs(w.x + w.y + w.z - 1f) <= eps;
        }

        public static Vector3 Evaluate(HeadSurface s, Vector3[] vertices, RootBinding b)
        {
            int i = b.Triangle * 3;
            return vertices[s.Triangles[i]] * b.Bary.x + vertices[s.Triangles[i + 1]] * b.Bary.y + vertices[s.Triangles[i + 2]] * b.Bary.z;
        }

        // ------------------------------------------------------------------ card skinning

        /// <summary>Attaches a mesh already fitted in neutral head space. Each emitted card uses its
        /// root's binding for the full vertex range. Call before replacing the source head mesh.</summary>
        public static SkinnedMeshRenderer AttachSkinnedHair(GameObject hair, Transform head, HeadSurface surface,
            CompiledHairMeshData data, Mesh mesh,
            IReadOnlyList<(int FirstVertex, int VertexCount, RootBinding Root)> cards, Material[] materials)
        {
            Transform[] bones = surface.Renderer.bones;
            int headIndex = Array.IndexOf(bones, head);
            if (headIndex < 0) throw new ArgumentException("The bound skin renderer has no Head bone.", nameof(head));

            Mesh source = surface.Renderer.sharedMesh;
            var counts = source.GetBonesPerVertex();
            var sourceWeights = source.GetAllBoneWeights();
            var offsets = new int[counts.Length + 1];
            for (int i = 0; i < counts.Length; i++) offsets[i + 1] = offsets[i] + counts[i];
            var influences = new CardBoneInfluence[sourceWeights.Length];
            for (int i = 0; i < influences.Length; i++)
                influences[i] = new CardBoneInfluence(sourceWeights[i].boneIndex, sourceWeights[i].weight);

            var weights = new BoneWeight[mesh.vertexCount];
            Array.Fill(weights, new BoneWeight { boneIndex0 = headIndex, weight0 = 1f });
            foreach (var (first, count, root) in cards)
            {
                if ((CardLayerId)Mathf.RoundToInt(data.Uv3[first].w) != CardLayerId.FadeCaps ||
                    !IsValid(root) || root.Triangle >= surface.Triangles.Length / 3) continue;
                int t = root.Triangle * 3;
                var blend = AetherStrandUniversalCompiler.BlendCardBoneWeights(CardLayerId.FadeCaps, headIndex, (Vector3d)root.Bary,
                    VertexWeights(t), VertexWeights(t + 1), VertexWeights(t + 2));
                var weight = new BoneWeight { boneIndex0 = blend[0].BoneIndex, weight0 = (float)blend[0].Weight };
                if (blend.Length > 1) { weight.boneIndex1 = blend[1].BoneIndex; weight.weight1 = (float)blend[1].Weight; }
                if (blend.Length > 2) { weight.boneIndex2 = blend[2].BoneIndex; weight.weight2 = (float)blend[2].Weight; }
                if (blend.Length > 3) { weight.boneIndex3 = blend[3].BoneIndex; weight.weight3 = (float)blend[3].Weight; }
                Array.Fill(weights, weight, first, count);
            }

            hair.transform.SetParent(head, false);
            // The fitted mesh is already in the captured neutral pose, so bind from that pose
            // instead of applying the source mesh's import bindposes a second time.
            var bindposes = new Matrix4x4[bones.Length];
            for (int i = 0; i < bones.Length; i++)
                bindposes[i] = bones[i] != null ? bones[i].worldToLocalMatrix * hair.transform.localToWorldMatrix : Matrix4x4.identity;
            mesh.bindposes = bindposes;
            mesh.boneWeights = weights;

            var renderer = hair.AddComponent<SkinnedMeshRenderer>();
            renderer.bones = bones;
            renderer.rootBone = head;
            renderer.quality = SkinQuality.Bone4;
            renderer.sharedMesh = mesh;
            renderer.sharedMaterials = materials;
            renderer.localBounds = mesh.bounds;
            renderer.updateWhenOffscreen = true;
            return renderer;

            ReadOnlySpan<CardBoneInfluence> VertexWeights(int corner)
            {
                int vertex = surface.SourceVertex[surface.Triangles[corner]];
                return influences.AsSpan(offsets[vertex], counts[vertex]);
            }
        }

        // ------------------------------------------------------------------ root drift

        public struct DriftSample
        {
            public string Pose;
            public int Samples;
            public float MaxMm;
            public float MeanMm;
        }

        public static IEnumerable<(string Name, Vector3 Euler)> RootDriftBonePoses()
        {
            yield return ("head yaw +45", new Vector3(0f, 45f, 0f));
            yield return ("head yaw -45", new Vector3(0f, -45f, 0f));
            yield return ("head pitch +30", new Vector3(30f, 0f, 0f));
            yield return ("head pitch -30", new Vector3(-30f, 0f, 0f));
        }

        /// <summary>
        /// Bakes the head renderer in its current pose and returns head-surface vertices in head-bone space.
        /// </summary>
        public static Vector3[] BakePosedSurface(HeadSurface s, Transform headBone, Mesh scratch)
        {
            return BakeHeadSpace(s.Renderer, headBone, scratch, s.SourceVertex);
        }

        private static Vector3[] BakeHeadSpace(SkinnedMeshRenderer smr, Transform headBone, Mesh scratch, int[] vertices = null)
        {
            smr.BakeMesh(scratch, true);
            Vector3[] baked = scratch.vertices;
            // BakeMesh(useScale: true) gives vertices in renderer space with its scale applied.
            Matrix4x4 rendererToWorld = Matrix4x4.TRS(smr.transform.position, smr.transform.rotation, Vector3.one);
            Matrix4x4 worldToHead = headBone.worldToLocalMatrix;
            var outV = new Vector3[vertices?.Length ?? baked.Length];
            for (int i = 0; i < outV.Length; i++)
                outV[i] = worldToHead.MultiplyPoint3x4(rendererToWorld.MultiplyPoint3x4(baked[vertices == null ? i : vertices[i]]));
            return outV;
        }

        /// <summary>
        /// Root drift over a fixed pose set: head yaw ±45°, head pitch ±30°, then every blendshape
        /// on the head renderer at full weight, one at a time. Returns one sample per pose plus an
        /// "ALL" summary row (max of maxes, mean of means). The rig is restored afterwards.
        /// Thresholds are not set here: AET-36 says measure first, then set the pass line.
        /// </summary>
        public static List<DriftSample> MeasureRootDrift(HeadSurface s, Transform headBone, IList<RootBinding> bindings)
        {
            return MeasureRootDrift(s, headBone, bindings, out _);
        }

        /// <summary>
        /// Also reports the offset from captured binding positions to the baked neutral pose
        /// before any pose deltas are measured.
        /// </summary>
        public static List<DriftSample> MeasureRootDrift(HeadSurface s, Transform headBone,
            IList<RootBinding> bindings, out DriftSample neutralOffset)
        {
            return MeasureRootDrift(s, headBone, bindings, out neutralOffset, null);
        }

        /// <summary>Optionally reports each bone pose's valid measurements with their original binding indices.</summary>
        public static List<DriftSample> MeasureRootDrift(HeadSurface s, Transform headBone,
            IList<RootBinding> bindings, out DriftSample neutralOffset,
            Action<string, IReadOnlyList<(int Index, float Mm)>> onBonePose)
        {
            return MeasureRootDrift(s, headBone, bindings, out neutralOffset, onBonePose, null, null);
        }

        /// <summary>Measures the movement of the bound skin point relative to the baked hair root row.
        /// A zero-length row denotes a curve that did not emit a ribbon. Neutral surface offsets are
        /// still reported for every projected curve.</summary>
        public static List<DriftSample> MeasureRootDrift(HeadSurface s, Transform headBone,
            IList<RootBinding> bindings, out DriftSample neutralOffset,
            Action<string, IReadOnlyList<(int Index, float Mm)>> onBonePose, SkinnedMeshRenderer hair,
            IReadOnlyList<(int FirstVertex, int VertexCount)> rootRows)
        {
            if ((hair == null) != (rootRows == null) || (rootRows != null && rootRows.Count != bindings.Count))
                throw new ArgumentException("Supply a hair renderer and one root row per binding together.", nameof(rootRows));

            var samples = new List<DriftSample>();
            var scratch = new Mesh { name = "AetherStrandDriftScratch" };
            var hairScratch = hair != null ? new Mesh { name = "AetherStrandHairDriftScratch" } : null;
            Quaternion headRest = headBone.localRotation;
            try
            {
                Vector3[] neutral = BakePosedSurface(s, headBone, scratch);
                Vector3[] hairNeutral = hair != null ? BakeHeadSpace(hair, headBone, hairScratch) : null;
                neutralOffset = MeasurePoseOffset(s, bindings, s.RestVertices, neutral, "neutral offset");

                foreach (var (name, euler) in RootDriftBonePoses())
                {
                    headBone.localRotation = headRest * Quaternion.Euler(euler);
                    var roots = onBonePose == null ? null : new List<(int Index, float Mm)>(bindings.Count);
                    Vector3[] hairPosed = hair != null ? BakeHeadSpace(hair, headBone, hairScratch) : null;
                    samples.Add(MeasurePoseOffset(s, bindings, neutral, BakePosedSurface(s, headBone, scratch), name,
                        roots, rootRows, hairNeutral, hairPosed));
                    onBonePose?.Invoke(name, roots);
                }
                headBone.localRotation = headRest;

                Mesh m = s.Renderer.sharedMesh;
                for (int b = 0; b < m.blendShapeCount; b++)
                {
                    float before = s.Renderer.GetBlendShapeWeight(b);
                    try
                    {
                        s.Renderer.SetBlendShapeWeight(b, 100f);
                        samples.Add(MeasurePoseOffset(s, bindings, neutral, BakePosedSurface(s, headBone, scratch),
                            "blendshape " + m.GetBlendShapeName(b), rootRows: rootRows,
                            hairNeutral: hairNeutral, hairPosed: hairNeutral));
                    }
                    finally
                    {
                        s.Renderer.SetBlendShapeWeight(b, before);
                    }
                }

                var all = new DriftSample { Pose = "ALL" };
                int measuredPoses = 0;
                foreach (DriftSample d in samples)
                {
                    if (d.Samples == 0) continue;
                    all.MaxMm = Mathf.Max(all.MaxMm, d.MaxMm);
                    all.MeanMm += d.MeanMm;
                    all.Samples += d.Samples;
                    measuredPoses++;
                }
                if (measuredPoses > 0) all.MeanMm /= measuredPoses;
                samples.Add(all);
            }
            finally
            {
                headBone.localRotation = headRest;
                if (hairScratch != null) UnityEngine.Object.DestroyImmediate(hairScratch);
                UnityEngine.Object.DestroyImmediate(scratch);
            }
            return samples;
        }

        internal static DriftSample MeasurePoseOffset(HeadSurface surface, IList<RootBinding> bindings,
            Vector3[] reference, Vector3[] posed, string pose, List<(int Index, float Mm)> roots = null,
            IReadOnlyList<(int FirstVertex, int VertexCount)> rootRows = null,
            Vector3[] hairNeutral = null, Vector3[] hairPosed = null)
        {
            float max = 0f, sum = 0f;
            int count = 0;
            for (int i = 0; i < bindings.Count; i++)
            {
                RootBinding binding = bindings[i];
                if (!IsValid(binding) || binding.Triangle >= surface.Triangles.Length / 3) continue;
                Vector3 displacement = Evaluate(surface, posed, binding) - Evaluate(surface, reference, binding);
                if (rootRows != null)
                {
                    var (first, columns) = rootRows[i];
                    if (columns == 0) continue;
                    Vector3 hairDisplacement = Vector3.zero;
                    for (int v = first; v < first + columns; v++) hairDisplacement += hairPosed[v] - hairNeutral[v];
                    displacement -= hairDisplacement / columns;
                }
                float mm = displacement.magnitude * 1000f;
                if (!IsFinite(mm)) continue;
                roots?.Add((i, mm));
                max = Mathf.Max(max, mm);
                sum += mm;
                count++;
            }
            return new DriftSample { Pose = pose, Samples = count, MaxMm = max, MeanMm = count > 0 ? sum / count : 0f };
        }

        /// <summary>Per-bone minimum and mean skin weights across a triangle's three vertices, including zero where absent.</summary>
        public static (int BoneIndex, float Min, float Mean)[] MeasureTriangleBoneWeights(
            ReadOnlySpan<BoneWeight1> a, ReadOnlySpan<BoneWeight1> b, ReadOnlySpan<BoneWeight1> c)
        {
            var byBone = new SortedDictionary<int, Vector3>();
            AddVertex(a, Vector3.right);
            AddVertex(b, Vector3.up);
            AddVertex(c, Vector3.forward);

            var result = new (int BoneIndex, float Min, float Mean)[byBone.Count];
            int i = 0;
            foreach (var (bone, weights) in byBone)
                result[i++] = (bone, Math.Min(weights.x, Math.Min(weights.y, weights.z)),
                    (weights.x + weights.y + weights.z) / 3f);
            return result;

            void AddVertex(ReadOnlySpan<BoneWeight1> influences, Vector3 axis)
            {
                foreach (BoneWeight1 influence in influences)
                {
                    if (!(influence.weight > 0f)) continue;
                    byBone.TryGetValue(influence.boneIndex, out Vector3 weights);
                    byBone[influence.boneIndex] = weights + axis * influence.weight;
                }
            }
        }
    }
}
