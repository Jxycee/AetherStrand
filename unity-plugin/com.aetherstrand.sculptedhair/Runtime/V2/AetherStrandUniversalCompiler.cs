using System;
using System.Collections.Generic;
using UnityEngine;

namespace AetherStrand.V2
{
    // <summary>
    // AetherStrand 2.0 — Universal Hair Mesh Compiler &amp; Modifier Stack (AET-27 + AET-18).
    // Mirrors `universalCompiler.ts` within float32 tolerance. Compiles a portable `HairPresetV2` JSON into
    // canonical AET-24 `CompiledHairMeshData` via:
    //   Scalp-UV root spawn -> Flow/Length/Lift synthesis -> Modifier Stack ->
    //   Guide-Shell clamp -> Analytical Head SDF push-out -> Bishop ribbon mesh ->
    //   Smooth-Dome dual normal transfer.
    // Clean-room, IP-free, deterministic (seeded Mulberry32 PRNG).
    // </summary>
    /// <summary>
    /// Unified serializable modifier descriptor supporting "clump", "cut", "coil", "frizz", and "noise".
    /// Deserializes cleanly from camelCase `HairPresetV2` JSON (e.g., via Newtonsoft.Json).
    /// </summary>
    [Serializable]
    public sealed class HairModifierConfig
    {
        public string Type;
        public bool Enabled = true;
        public int SeedOffset = -1;

        // Clump
        public int ClumpCount = 24;
        public float Strength = 0.4f;
        public float TipTightness = 1.4f;
        public float Radius = 0.14f;

        // Cut
        public float MinLengthScale = 0.85f;
        public float MaxLengthScale = 1.0f;
        public bool HasTipTrimPlaneY;
        public float TipTrimPlaneY;

        // Coil / Frizz / Noise
        public float Amplitude = 0.005f;
        public float Frequency = 2.0f;
        public float SpatialFrequency = 8.0f;
        public float RootFade = 0.25f;
        public float TipFade = 0.15f;
    }

    [Serializable]
    public struct GuideGenerationConfig
    {
        public int GuideCount;
        public int SegmentsPerGuide;
        public float RootOffset;
        public float Gravity;
        public float Stiffness;
        public float MinFollicleMask;
        public float SdfMargin;
        public int SdfIterations;
        /// <summary>Exponent of the root-lift falloff along the strand: liftWeight = lift * (1 - t)^LiftFalloff.
        /// 0 means 2 (the slice 1 curve). Lower keeps the lift further up the strand (crown volume); higher
        /// lays it down sooner.</summary>
        public float LiftFalloff;
    }

    /// <summary>
    /// Child cards per guide (coverage, AET-27). Each child copies its guide's final shape (after the
    /// modifier stack), starts from its own root on the scalp near the guide root, and converges onto
    /// the guide toward the tip so children and guide read as one clumped lock. All zero = no children,
    /// so presets without this block compile exactly as before.
    /// </summary>
    [Serializable]
    public struct ChildCardConfig
    {
        /// <summary>Children per main-lock guide (guide length at or above LengthLayerThreshold).</summary>
        public int MainCount;
        /// <summary>Children per fade-zone guide (shorter than LengthLayerThreshold).</summary>
        public int FadeCount;
        /// <summary>Root offset from the guide root, as a fraction of the guide's blue-noise radius.</summary>
        public float Spread;
        /// <summary>0..1: share of the root offset removed at the tip (1 = tips meet the guide). Capped per
        /// child so a root offset large against a short guide cannot fold the child back on itself.</summary>
        public float TipClump;
        /// <summary>0..1: child length = guide length * (1 - LengthJitter * random).</summary>
        public float LengthJitter;
        /// <summary>Child card width relative to its guide's card. 0 means 1.</summary>
        public float WidthScale;
    }

    /// <summary>
    /// InnerMass cards (CardLayerId.InnerMass): the flat under-layer of game hair cards. Per main-lock
    /// guide, wide cards root on the scalp, follow the guide's flow laid onto the head at the push-out
    /// margin, and stop at the edge of the main-lock zone. They hide the scalp under lifted outer locks,
    /// so the outer layer keeps its lift. PerGuide 0 = none, so presets without this block compile
    /// exactly as before.
    /// </summary>
    [Serializable]
    public struct InnerMassConfig
    {
        /// <summary>InnerMass cards per main-lock guide. 0 = off.</summary>
        public int PerGuide;
        /// <summary>Card length as a share of its guide's arc length (cut shorter at the main-lock zone edge).</summary>
        public float LengthScale;
        /// <summary>Card width relative to RibbonStyle.BaseWidth.</summary>
        public float WidthScale;
        /// <summary>Root offset from the guide root, as a fraction of the guide's blue-noise radius.</summary>
        public float Spread;
        /// <summary>Width at the tip relative to full width. 0 means RibbonStyle.TipTaper.</summary>
        public float TipTaper;
    }

    [Serializable]
    public struct RibbonStyleConfig
    {
        public float BaseWidth;
        public float ShortWidthScale;
        public float ArchRatio;
        public float RootTaper;
        public float TipTaper;
        public bool BluntTip;
        public float ScalpAlignBias;
        public CrossSectionType CrossSection;
        public float LengthLayerThreshold;
    }

    [Serializable]
    public sealed class HairPresetV2
    {
        public int SchemaVersion = 2;
        public string PresetId;
        public string DisplayName;
        public string Description;
        public uint Seed = 20261127u;
        public bool UseCustomScalpSurface;
        public ScalpSurfaceConfig ScalpSurface;
        public bool UseCustomHeadSdf;
        public HeadSdfConfig HeadSdf;
        public bool UseCustomDomeNormals;
        public DomeNormalConfig DomeNormals;
        public ScalpFieldGrid2D ScalpFields;
        public GuideShellGrid GuideShell;
        public GuideGenerationConfig GuideGeneration;
        public List<HairModifierConfig> Modifiers = new List<HairModifierConfig>();
        public RibbonStyleConfig RibbonStyle;
        public ChildCardConfig ChildCards;
        public InnerMassConfig InnerMass;
    }

    public sealed class CompiledGuideCurve
    {
        public Vector2 RootUv;
        public Vector3 RootScalpNormal;
        public float Seed;
        public float TargetLength;
        public float ClumpDensity;
        /// <summary>Blue-noise radius of the guide root (m, preset space); sizes child offsets.</summary>
        public float RootRadius;
        /// <summary>Index of the parent guide for a child card, -1 for a guide.</summary>
        public int ParentIndex = -1;
        public Vector3[] Points;
    }

    public struct CompilerStats
    {
        public int GuideCount;
        public int ChildCount;
        public int VertexCount;
        public int TriangleCount;
        public int ShellClampedPoints;
        public int SdfPushedPoints;
        public float MinControlPointSdf;
        public float MinVertexSdf;
        public float MaxBishopNormalStepDeg;
        public List<string> ValidationErrors;
    }

    public sealed class HairCompileResult
    {
        public CompiledHairMeshData Mesh;
        public List<CompiledGuideCurve> Guides;
        /// <summary>Child cards (empty when ChildCards is off). Meshed after the guides, in this order.</summary>
        public List<CompiledGuideCurve> Children;
        /// <summary>InnerMass cards (empty when InnerMass is off). Meshed after the children, in this order.</summary>
        public List<CompiledGuideCurve> InnerMass;
        public CompilerStats Stats;
    }

    public static class AetherStrandUniversalCompiler
    {
        private static float Smoothstep(float edge0, float edge1, float x)
        {
            float span = Mathf.Max(edge1 - edge0, 1e-6f);
            float t = Mathf.Clamp01((x - edge0) / span);
            return t * t * (3f - 2f * t);
        }

        private static Vector3 SafeNormalize(Vector3 v)
        {
            float len = v.magnitude;
            return len > 1e-8f ? v / len : Vector3.up;
        }

        private static Vector3[] ResamplePolyline(IReadOnlyList<Vector3> points, int targetCount)
        {
            int n = points.Count;
            if (n == 0 || targetCount <= 0) return Array.Empty<Vector3>();
            if (n == 1 || targetCount == 1) return new[] { points[0] };

            var cum = new double[n];
            double total = 0.0;
            for (int i = 1; i < n; i++)
            {
                total += Vector3.Distance(points[i - 1], points[i]);
                cum[i] = total;
            }

            var output = new Vector3[targetCount];
            if (total < 1e-8)
            {
                for (int k = 0; k < targetCount; k++) output[k] = points[0];
                return output;
            }

            int seg = 0;
            for (int k = 0; k < targetCount; k++)
            {
                double targetDist = ((double)k / (targetCount - 1)) * total;
                while (seg < n - 2 && cum[seg + 1] < targetDist) seg++;
                double segLen = Math.Max(cum[seg + 1] - cum[seg], 1e-8);
                float alpha = Mathf.Clamp01((float)((targetDist - cum[seg]) / segLen));
                output[k] = Vector3.Lerp(points[seg], points[seg + 1], alpha);
            }
            return output;
        }

        /// <summary>
        /// Steps 1 &amp; 2: Deterministic Scalp-UV root spawn + Flow/Length/Lift spline synthesis.
        /// </summary>
        // -----------------------------------------------------------------------------------
        // Blue-noise guide roots (Bridson variable-radius Poisson disk on the scalp surface).
        // Mirrors sampleGuideRootsBridson in src/v2/universalCompiler.ts. Distances are measured
        // in 3D on the scalp, so no cos(elevation) correction is needed. Local radius grows as
        // 1/sqrt(follicleMask). The exact guide count comes from tuning the base radius, then
        // thinning the closest roots. Parity with TS is statistical (count, spacing): float32 vs
        // float64 can flip one accept/reject and the sequences then diverge.
        // -----------------------------------------------------------------------------------

        public struct GuideRootSample
        {
            public float U;
            public float V;
            public Vector3 Position;
            public float Radius;
        }

        private const int k_BridsonAttempts = 24;
        private const int k_BridsonSeedGrid = 16;
        private const int k_BridsonAreaGrid = 64;
        private const int k_BridsonMaxTuningRuns = 8;
        private const float k_BridsonMinMaskForRadius = 0.05f;
        // Random close packing of Poisson disks: N ≈ 0.891 · A / r² (disk radius r/2, ~70% fill).
        private const float k_BridsonPacking = 0.891f;

        private static float RootMask(HairPresetV2 preset, float u, float v)
        {
            if (v < 0f || v > 1f) return -1f;
            ScalpFieldSample field = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, u, v);
            if (field.FollicleMask < preset.GuideGeneration.MinFollicleMask || field.Length < 0.008f) return -1f;
            return field.FollicleMask;
        }

        /// <summary>Follicle-mask-weighted scalp area (m²) over the canonical UV square.</summary>
        public static float EstimateWeightedScalpArea(HairPresetV2 preset, in ScalpSurfaceConfig surface)
        {
            const int n = k_BridsonAreaGrid;
            float du = 1f / n;
            float area = 0f;
            for (int j = 0; j < n; j++)
            {
                for (int i = 0; i < n; i++)
                {
                    float u = (i + 0.5f) * du;
                    float v = (j + 0.5f) * du;
                    float mask = RootMask(preset, u, v);
                    if (mask < 0f) continue;
                    Vector3 p = AetherStrandScalpFields.EvalScalpSurface(u, v, surface).Position;
                    Vector3 pu = AetherStrandScalpFields.EvalScalpSurface(u + du * 0.5f, v, surface).Position;
                    Vector3 pv = AetherStrandScalpFields.EvalScalpSurface(u, Mathf.Min(1f, v + du * 0.5f), surface).Position;
                    Vector3 cross = Vector3.Cross((pu - p) * 2f, (pv - p) * 2f);
                    area += cross.magnitude * Mathf.Max(mask, k_BridsonMinMaskForRadius);
                }
            }
            return area;
        }

        private sealed class RootHash
        {
            private readonly float _cell;
            private readonly Dictionary<Vector3Int, List<int>> _cells = new Dictionary<Vector3Int, List<int>>();

            public RootHash(float cell) { _cell = cell; }

            private Vector3Int Key(Vector3 p) => new Vector3Int(
                Mathf.FloorToInt(p.x / _cell), Mathf.FloorToInt(p.y / _cell), Mathf.FloorToInt(p.z / _cell));

            public void Insert(int idx, Vector3 p)
            {
                Vector3Int k = Key(p);
                if (!_cells.TryGetValue(k, out List<int> list))
                {
                    list = new List<int>(4);
                    _cells[k] = list;
                }
                list.Add(idx);
            }

            public bool AnyConflict(Vector3 p, float radius, List<GuideRootSample> roots)
            {
                Vector3Int c = Key(p);
                for (int dz = -1; dz <= 1; dz++)
                for (int dy = -1; dy <= 1; dy++)
                for (int dx = -1; dx <= 1; dx++)
                {
                    if (!_cells.TryGetValue(new Vector3Int(c.x + dx, c.y + dy, c.z + dz), out List<int> list)) continue;
                    foreach (int i in list)
                    {
                        GuideRootSample q = roots[i];
                        if (Vector3.Distance(p, q.Position) < 0.5f * (radius + q.Radius)) return true;
                    }
                }
                return false;
            }
        }

        private static List<GuideRootSample> RunBridson(HairPresetV2 preset, in ScalpSurfaceConfig surfaceIn, float baseRadius)
        {
            ScalpSurfaceConfig surface = surfaceIn; // local copy: no 'in' captures in helpers (CS1628)
            var rng = new DeterministicRng(preset.Seed ^ 0x5BD1E995u);
            var roots = new List<GuideRootSample>();
            var active = new List<int>();
            var hash = new RootHash(baseRadius / Mathf.Sqrt(k_BridsonMinMaskForRadius));
            int maxRoots = Mathf.Max(64, preset.GuideGeneration.GuideCount * 4);

            bool TryAccept(float uIn, float v)
            {
                if (roots.Count >= maxRoots) return false;
                float u = uIn - Mathf.Floor(uIn);
                float mask = RootMask(preset, u, v);
                if (mask < 0f) return false;
                Vector3 position = AetherStrandScalpFields.EvalScalpSurface(u, v, surface).Position;
                float radius = baseRadius / Mathf.Sqrt(Mathf.Max(mask, k_BridsonMinMaskForRadius));
                if (hash.AnyConflict(position, radius, roots)) return false;
                roots.Add(new GuideRootSample { U = u, V = v, Position = position, Radius = radius });
                hash.Insert(roots.Count - 1, position);
                active.Add(roots.Count - 1);
                return true;
            }

            void Expand()
            {
                while (active.Count > 0 && roots.Count < maxRoots)
                {
                    int ai = rng.NextInt(active.Count);
                    GuideRootSample b = roots[active[ai]];
                    ScalpSurfacePoint sp = AetherStrandScalpFields.EvalScalpSurface(b.U, b.V, surface);
                    bool spawned = false;
                    for (int k = 0; k < k_BridsonAttempts; k++)
                    {
                        float d = rng.NextRange(b.Radius, 2f * b.Radius);
                        float ang = rng.NextRange(0f, 2f * Mathf.PI);
                        Vector3 cand = sp.Position + sp.TangentU * (Mathf.Cos(ang) * d) + sp.TangentV * (Mathf.Sin(ang) * d);
                        Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(cand, surface);
                        if (TryAccept(uv.x, uv.y))
                        {
                            spawned = true;
                            break;
                        }
                    }
                    if (!spawned)
                    {
                        active[ai] = active[active.Count - 1];
                        active.RemoveAt(active.Count - 1);
                    }
                }
            }

            // Jittered seed grid so disconnected islands (sideburns, nape) each get a seed.
            const int g = k_BridsonSeedGrid;
            for (int j = g - 1; j >= 0; j--)
            {
                for (int i = 0; i < g; i++)
                {
                    float u = (i + rng.NextFloat()) / g;
                    float v = (j + rng.NextFloat()) / g;
                    if (TryAccept(u, v)) Expand();
                }
            }
            return roots;
        }

        /// <summary>Removes the root with the smallest normalised nearest-neighbour gap until target remain.</summary>
        private static List<GuideRootSample> ThinToCount(List<GuideRootSample> roots, int target)
        {
            var alive = new bool[roots.Count];
            for (int i = 0; i < alive.Length; i++) alive[i] = true;
            int count = roots.Count;
            while (count > target)
            {
                int worst = -1;
                float worstGap = float.PositiveInfinity;
                for (int i = 0; i < roots.Count; i++)
                {
                    if (!alive[i]) continue;
                    float gap = float.PositiveInfinity;
                    for (int j = 0; j < roots.Count; j++)
                    {
                        if (i == j || !alive[j]) continue;
                        float d = Vector3.Distance(roots[i].Position, roots[j].Position) /
                                  (0.5f * (roots[i].Radius + roots[j].Radius));
                        if (d < gap) gap = d;
                    }
                    if (gap < worstGap)
                    {
                        worstGap = gap;
                        worst = i;
                    }
                }
                if (worst < 0) break;
                alive[worst] = false;
                count--;
            }
            var result = new List<GuideRootSample>(count);
            for (int i = 0; i < roots.Count; i++)
                if (alive[i]) result.Add(roots[i]);
            return result;
        }

        public static List<GuideRootSample> SampleGuideRootsBridson(HairPresetV2 preset, in ScalpSurfaceConfig surface)
        {
            int target = Mathf.Max(1, preset.GuideGeneration.GuideCount);
            float area = EstimateWeightedScalpArea(preset, surface);
            if (area <= 0f) return new List<GuideRootSample>();

            float radius = Mathf.Sqrt(k_BridsonPacking * area / target);
            List<GuideRootSample> best = null;
            List<GuideRootSample> largest = new List<GuideRootSample>();

            for (int run = 0; run < k_BridsonMaxTuningRuns; run++)
            {
                List<GuideRootSample> roots = RunBridson(preset, surface, radius);
                if (roots.Count > largest.Count) largest = roots;
                if (roots.Count >= target && (best == null || roots.Count < best.Count)) best = roots;
                if (roots.Count >= target && roots.Count <= Mathf.CeilToInt(target * 1.05f)) break;
                float ratio = roots.Count > 0 ? roots.Count / (target * 1.02f) : 0.25f;
                radius *= Mathf.Sqrt(Mathf.Max(ratio, 0.25f));
            }

            // If tuning never reached the target the mask has too little valid area; return what fits.
            return best != null ? ThinToCount(best, target) : largest;
        }

        public static List<CompiledGuideCurve> GenerateBaseGuides(
            HairPresetV2 preset,
            in ScalpSurfaceConfig surface)
        {
            GuideGenerationConfig gen = preset.GuideGeneration;
            int targetCount = Mathf.Max(1, gen.GuideCount);
            int segs = Mathf.Max(2, gen.SegmentsPerGuide);
            var rng = new DeterministicRng(preset.Seed);

            var guides = new List<CompiledGuideCurve>(targetCount);
            // Blue-noise roots replace the old uniform rejection sampler
            // (random clumps and gaps between neighbouring roots).
            List<GuideRootSample> roots = SampleGuideRootsBridson(preset, surface);

            foreach (GuideRootSample root in roots)
            {
                float u = root.U;
                float v = root.V;
                ScalpFieldSample field = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, u, v);
                ScalpSurfacePoint sp = AetherStrandScalpFields.EvalScalpSurface(u, v, surface);

                float strandSeed = rng.NextFloat();
                var points = new Vector3[segs + 1];
                Vector3 curr = sp.Position + sp.Normal * gen.RootOffset;
                points[0] = curr;

                float ds = field.Length / segs;
                float gravityFactor = gen.Gravity * (1f - Mathf.Clamp01(gen.Stiffness));

                for (int s = 1; s <= segs; s++)
                {
                    float t = (float)(s - 1) / segs;
                    Vector2 curUv = AetherStrandScalpFields.WorldToScalpUv(curr, surface);
                    ScalpSurfacePoint curSp = AetherStrandScalpFields.EvalScalpSurface(curUv.x, curUv.y, surface);
                    ScalpFieldSample curField = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, curUv.x, curUv.y);

                    float fx = curField.FlowX;
                    float fy = curField.FlowY;
                    float fLen = Mathf.Sqrt(fx * fx + fy * fy);
                    if (fLen > 1e-6f)
                    {
                        fx /= fLen;
                        fy /= fLen;
                    }
                    else
                    {
                        fx = 0f;
                        fy = -1f;
                    }

                    Vector3 tanDir = curSp.TangentU * fx + curSp.TangentV * fy;
                    float oneMinusT = 1f - t;
                    float liftWeight = gen.LiftFalloff > 0f
                        ? field.Lift * Mathf.Pow(oneMinusT, gen.LiftFalloff)
                        : field.Lift * oneMinusT * oneMinusT;
                    float gravPull = gravityFactor * t;

                    Vector3 stepDir = SafeNormalize(
                        tanDir * (1f - liftWeight * 0.5f) +
                        curSp.Normal * liftWeight +
                        new Vector3(0f, -gravPull, 0f)
                    );

                    curr += stepDir * ds;
                    points[s] = curr;
                }

                guides.Add(new CompiledGuideCurve
                {
                    RootUv = new Vector2(u, v),
                    RootScalpNormal = sp.Normal,
                    Seed = strandSeed,
                    TargetLength = field.Length,
                    ClumpDensity = field.ClumpDensity,
                    RootRadius = root.Radius,
                    Points = points
                });
            }

            return guides;
        }

        private static void ApplyClumpModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            int nGuides = guides.Count;
            if (nGuides < 2 || mod.ClumpCount <= 0 || mod.Strength <= 0f) return;

            int k = Mathf.Min(nGuides, Mathf.Max(1, mod.ClumpCount));
            var leaders = new List<int>(k) { (int)(rng.NextU32() % (uint)nGuides) };
            var minDistSq = new double[nGuides];
            for (int i = 0; i < nGuides; i++) minDistSq[i] = double.PositiveInfinity;

            for (int c = 1; c < k; c++)
            {
                Vector3 lastRoot = guides[leaders[leaders.Count - 1]].Points[0];
                int bestIdx = 0;
                double bestD = -1.0;
                for (int i = 0; i < nGuides; i++)
                {
                    Vector3 d = guides[i].Points[0] - lastRoot;
                    double dSq = (double)d.x * d.x + (double)d.y * d.y + (double)d.z * d.z;
                    if (dSq < minDistSq[i]) minDistSq[i] = dSq;
                    if (minDistSq[i] > bestD)
                    {
                        bestD = minDistSq[i];
                        bestIdx = i;
                    }
                }
                leaders.Add(bestIdx);
            }

            var leaderSet = new HashSet<int>(leaders);
            var leaderSnapshots = new Dictionary<int, Vector3[]>(k);
            foreach (int li in leaders)
            {
                var snap = new Vector3[guides[li].Points.Length];
                Array.Copy(guides[li].Points, snap, snap.Length);
                leaderSnapshots[li] = snap;
            }

            float radius = Mathf.Max(mod.Radius, 1e-5f);
            float tightness = Mathf.Max(mod.TipTightness, 0.1f);

            for (int i = 0; i < nGuides; i++)
            {
                if (leaderSet.Contains(i)) continue;
                CompiledGuideCurve g = guides[i];
                Vector3 gRoot = g.Points[0];

                int nearestLeader = leaders[0];
                float nearestDist = float.PositiveInfinity;
                foreach (int li in leaders)
                {
                    float d = Vector3.Distance(gRoot, guides[li].Points[0]);
                    if (d < nearestDist)
                    {
                        nearestDist = d;
                        nearestLeader = li;
                    }
                }

                if (nearestDist >= radius) continue;
                float falloff = 1f - nearestDist / radius;
                Vector3[] lPts = leaderSnapshots[nearestLeader];
                int nPts = Mathf.Min(g.Points.Length, lPts.Length);

                for (int pIdx = 1; pIdx < nPts; pIdx++)
                {
                    float t = (float)pIdx / (nPts - 1);
                    float w = Mathf.Clamp01(mod.Strength * falloff * g.ClumpDensity * Mathf.Pow(t, tightness));
                    g.Points[pIdx] = Vector3.Lerp(g.Points[pIdx], lPts[pIdx], w);
                }
            }
        }

        private static void ApplyCutModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            float minS = Mathf.Clamp01(mod.MinLengthScale);
            float maxS = Mathf.Max(minS, Mathf.Clamp01(mod.MaxLengthScale));

            foreach (CompiledGuideCurve g in guides)
            {
                Vector3[] pts = g.Points;
                int n = pts.Length;
                if (n < 2) continue;

                float scale = rng.NextRange(minS, maxS);
                float totalArc = 0f;
                var segLens = new float[n - 1];
                for (int i = 0; i < n - 1; i++)
                {
                    segLens[i] = Vector3.Distance(pts[i], pts[i + 1]);
                    totalArc += segLens[i];
                }
                float targetArc = Mathf.Max(totalArc * scale, totalArc * 0.2f);

                var trimmed = new List<Vector3>(n) { pts[0] };
                float acc = 0f;
                for (int i = 0; i < n - 1; i++)
                {
                    Vector3 p0 = pts[i];
                    Vector3 p1 = pts[i + 1];
                    float sl = segLens[i];

                    float frac = 1f;
                    if (acc + sl > targetArc && sl > 1e-8f)
                        frac = Mathf.Clamp01((targetArc - acc) / sl);

                    if (mod.HasTipTrimPlaneY && p0.y >= mod.TipTrimPlaneY && p1.y < mod.TipTrimPlaneY && acc > totalArc * 0.2f)
                    {
                        float planeFrac = Mathf.Clamp01((p0.y - mod.TipTrimPlaneY) / Mathf.Max(p0.y - p1.y, 1e-8f));
                        frac = Mathf.Min(frac, planeFrac);
                    }

                    trimmed.Add(Vector3.Lerp(p0, p1, frac));
                    acc += sl * frac;
                    if (frac < 1f) break;
                }

                g.Points = ResamplePolyline(trimmed, n);
            }
        }

        private static void ApplyCoilModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            if (Mathf.Abs(mod.Amplitude) < 1e-7f) return;
            foreach (CompiledGuideCurve g in guides)
            {
                int n = g.Points.Length;
                if (n < 2) continue;
                float phase = rng.NextFloat() * 2f * Mathf.PI;
                RibbonFrame[] frames = AetherStrandRibbonGeometry.ComputeBishopFrames(g.Points, g.RootScalpNormal, 0f);
                for (int i = 1; i < n; i++)
                {
                    float t = (float)i / (n - 1);
                    float lenScale = Mathf.Min(1f, g.TargetLength / 0.12f);
                    float env = Smoothstep(0f, Mathf.Max(mod.RootFade, 1e-4f), t) * (1f - Mathf.Clamp01(mod.TipFade) * t) * lenScale;
                    float ang = 2f * Mathf.PI * mod.Frequency * t + phase;
                    float cn = Mathf.Cos(ang) * mod.Amplitude * env;
                    float sn = Mathf.Sin(ang) * mod.Amplitude * env;
                    g.Points[i] += frames[i].Normal * cn + frames[i].Binormal * sn;
                }
            }
        }

        private static void ApplyFrizzModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            if (Mathf.Abs(mod.Amplitude) < 1e-7f) return;
            foreach (CompiledGuideCurve g in guides)
            {
                int n = g.Points.Length;
                if (n < 2) continue;
                float phase = rng.NextFloat() * 2f * Mathf.PI;
                RibbonFrame[] frames = AetherStrandRibbonGeometry.ComputeBishopFrames(g.Points, g.RootScalpNormal, 0f);
                for (int i = 1; i < n; i++)
                {
                    float t = (float)i / (n - 1);
                    float lenScale = Mathf.Min(1f, g.TargetLength / 0.12f);
                    float env = Smoothstep(0f, Mathf.Max(mod.RootFade, 1e-4f), t) * lenScale;
                    float jn = (rng.NextFloat() * 2f - 1f) * Mathf.Sin(t * mod.Frequency * Mathf.PI + phase);
                    float jb = (rng.NextFloat() * 2f - 1f) * Mathf.Cos(t * mod.Frequency * Mathf.PI + phase);
                    g.Points[i] += (frames[i].Normal * jn + frames[i].Binormal * jb) * (mod.Amplitude * env);
                }
            }
        }

        private static void ApplyNoiseModifier(
            List<CompiledGuideCurve> guides,
            HairModifierConfig mod,
            DeterministicRng rng)
        {
            if (Mathf.Abs(mod.Amplitude) < 1e-7f) return;
            float phaseOffset = rng.NextFloat() * 2f * Mathf.PI;
            float freq = mod.SpatialFrequency;

            foreach (CompiledGuideCurve g in guides)
            {
                int n = g.Points.Length;
                for (int i = 1; i < n; i++)
                {
                    float t = (float)i / (n - 1);
                    float lenScale = Mathf.Min(1f, g.TargetLength / 0.12f);
                    float env = Smoothstep(0f, Mathf.Max(mod.RootFade, 1e-4f), t) * lenScale;
                    Vector3 p = g.Points[i];
                    float dx = Mathf.Sin(p.y * freq + p.z * freq * 0.73f + phaseOffset) * Mathf.Cos(p.x * freq * 0.61f + 1.1f);
                    float dy = Mathf.Sin(p.z * freq * 0.89f + p.x * freq * 0.67f + phaseOffset + 2.3f) * Mathf.Cos(p.y * freq * 0.53f + 0.7f);
                    float dz = Mathf.Sin(p.x * freq * 0.97f + p.y * freq * 0.59f + phaseOffset + 4.1f) * Mathf.Cos(p.z * freq * 0.71f + 1.9f);
                    g.Points[i] = p + new Vector3(dx, dy, dz) * (mod.Amplitude * env);
                }
            }
        }

        /// <summary>
        /// Step 3: Executes the ordered composable Modifier Stack deterministically.
        /// </summary>
        public static void ApplyModifierStack(
            List<CompiledGuideCurve> guides,
            IReadOnlyList<HairModifierConfig> modifiers,
            uint baseSeed)
        {
            if (modifiers == null) return;
            for (int idx = 0; idx < modifiers.Count; idx++)
            {
                HairModifierConfig mod = modifiers[idx];
                if (mod == null || !mod.Enabled) continue;

                uint offset = mod.SeedOffset >= 0 ? (uint)mod.SeedOffset : (uint)((idx + 1) * 1013);
                uint modSeed;
                unchecked { modSeed = baseSeed + offset; }
                var rng = new DeterministicRng(modSeed);

                switch (mod.Type)
                {
                    case "clump": ApplyClumpModifier(guides, mod, rng); break;
                    case "cut": ApplyCutModifier(guides, mod, rng); break;
                    case "coil": ApplyCoilModifier(guides, mod, rng); break;
                    case "frizz": ApplyFrizzModifier(guides, mod, rng); break;
                    case "noise": ApplyNoiseModifier(guides, mod, rng); break;
                }
            }
        }

        private static float ArcLength(Vector3[] pts)
        {
            float total = 0f;
            for (int i = 1; i < pts.Length; i++) total += Vector3.Distance(pts[i - 1], pts[i]);
            return total;
        }

        /// <summary>Shorten about the root, preserving every segment tangent and length ratio.</summary>
        private static Vector3[] TrimToArcLength(Vector3[] pts, float target)
        {
            float total = ArcLength(pts);
            if (total == 0f || target >= total) return (Vector3[])pts.Clone();
            float k = Mathf.Max(0f, target) / total;
            var result = new Vector3[pts.Length];
            for (int i = 0; i < pts.Length; i++) result[i] = Vector3.Lerp(pts[0], pts[i], k);
            return result;
        }

        /// <summary>Rigid copy of a guide's shape at a new root, turned by the minimal rotation from the guide's
        /// scalp normal to the new root's (guide interpolation in the local scalp frame). maxOffset is the
        /// largest distance between a copied point and the guide point it came from.</summary>
        private static Vector3[] RigidCopyAtRoot(CompiledGuideCurve g, Vector3 root, Vector3 nc, out float maxOffset)
        {
            int n = g.Points.Length;
            Vector3 ng = g.RootScalpNormal;
            Vector3 axis = Vector3.Cross(ng, nc);
            float sinT = axis.magnitude;
            float cosT = Mathf.Clamp(Vector3.Dot(ng, nc), -1f, 1f);
            Vector3 kAxis = sinT > 1e-6f ? axis / sinT : axis; // only read when sinT > 1e-6
            var copy = new Vector3[n];
            maxOffset = 0f;
            for (int i = 0; i < n; i++)
            {
                Vector3 rel = g.Points[i] - g.Points[0];
                if (sinT > 1e-6f)
                    rel = rel * cosT + Vector3.Cross(kAxis, rel) * sinT + kAxis * (Vector3.Dot(kAxis, rel) * (1f - cosT));
                copy[i] = root + rel;
                maxOffset = Mathf.Max(maxOffset, Vector3.Distance(copy[i], g.Points[i]));
            }
            return copy;
        }

        /// <summary>
        /// Step 3b: child cards per guide (AET-27 coverage). Runs after the modifier stack, so children
        /// inherit the final guide shape, and before the shell clamp and SDF push-out, so they get the
        /// same robustness. Uses its own RNG stream, so guides are identical with or without children.
        /// Every child draws 4 numbers whether or not its root is accepted, so one rejection never
        /// shifts the others.
        /// </summary>
        public static List<CompiledGuideCurve> GenerateChildCards(
            HairPresetV2 preset,
            in ScalpSurfaceConfig surfaceIn,
            List<CompiledGuideCurve> guides,
            Func<Vector3[], Vector3[]> preparePoints = null)
        {
            ScalpSurfaceConfig surface = surfaceIn;
            ChildCardConfig cfg = preset.ChildCards;
            var children = new List<CompiledGuideCurve>();
            if (cfg.MainCount <= 0 && cfg.FadeCount <= 0) return children;

            var rng = new DeterministicRng(preset.Seed ^ 0xC417D5EDu);
            float threshold = preset.RibbonStyle.LengthLayerThreshold;
            float tipClump = Mathf.Clamp01(cfg.TipClump);
            float jitter = Mathf.Clamp01(cfg.LengthJitter);
            float rootOffset = preset.GuideGeneration.RootOffset;

            for (int gi = 0; gi < guides.Count; gi++)
            {
                CompiledGuideCurve g = guides[gi];
                int n = g.Points.Length;
                int count = g.TargetLength < threshold ? cfg.FadeCount : cfg.MainCount;
                if (count <= 0 || n < 2) continue;

                ScalpSurfacePoint gsp = AetherStrandScalpFields.EvalScalpSurface(g.RootUv.x, g.RootUv.y, surface);
                float phase = g.Seed * 2f * Mathf.PI;
                bool parentFade = g.TargetLength < threshold;
                float parentArc = ArcLength(g.Points);

                for (int k = 0; k < count; k++)
                {
                    float rAngle = rng.NextFloat();
                    float rDist = rng.NextFloat();
                    float rLen = rng.NextFloat();
                    float childSeed = rng.NextFloat();

                    // Evenly spread around the guide (jitter within +/-40% of a slot); distance area-uniform
                    // over an annulus from 0.5 to 1 x Spread x radius, so children do not stack on the guide.
                    float ang = phase + 2f * Mathf.PI * (k + 0.5f + (rAngle - 0.5f) * 0.8f) / count;
                    float dist = cfg.Spread * g.RootRadius * Mathf.Sqrt(0.25f + 0.75f * rDist);
                    Vector3 cand = gsp.Position + gsp.TangentU * (Mathf.Cos(ang) * dist) + gsp.TangentV * (Mathf.Sin(ang) * dist);
                    Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(cand, surface);
                    if (RootMask(preset, uv.x, uv.y) < 0f) continue;
                    // A child takes its parent's layer and width, so it must not root across the main-lock / fade
                    // boundary: that would start a full-width lock inside the authored fade (or a fade cap among
                    // the locks).
                    float childFieldLength = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, uv.x, uv.y).Length;
                    if ((childFieldLength < threshold) != parentFade) continue;

                    ScalpSurfacePoint csp = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface);
                    Vector3 childRoot = csp.Position + csp.Normal * rootOffset;

                    // Rigid copy of the guide shape at the child root, turned by the minimal rotation from the
                    // guide's scalp normal to the child's (guide interpolation in the local scalp frame), then
                    // blended toward the guide itself toward the tip (smoothstep: no kink at either end).
                    // A rigid copy keeps the guide's own bends, so it cannot fold; carrying the offset along the
                    // guide's Bishop frames did fold (133 deg) where a short kinked guide turned faster than
                    // its segment length allows for a root offset of several segments.
                    Vector3[] copy = RigidCopyAtRoot(g, childRoot, csp.Normal, out float maxOffset);

                    // Convergence must not turn the child back on itself. Along the strand the child moves at
                    // about g' - w' * d (g' = guide arc per unit t, d = child-to-guide offset, w' <= 1.5 x clump
                    // for smoothstep), so a root offset large against a short guide reverses it. Cap the clump
                    // per child so w' * |d| stays at or below half the guide's arc rate.
                    float clump = maxOffset > 1e-8f ? Mathf.Min(tipClump, parentArc / (3f * maxOffset)) : tipClump;
                    var pts = new Vector3[n];
                    for (int i = 0; i < n; i++)
                    {
                        float t = (float)i / (n - 1);
                        pts[i] = Vector3.Lerp(copy[i], g.Points[i], clump * Smoothstep(0f, 1f, t));
                    }

                    children.Add(new CompiledGuideCurve
                    {
                        RootUv = uv,
                        RootScalpNormal = csp.Normal,
                        Seed = childSeed,
                        TargetLength = g.TargetLength, // keeps the parent's layer
                        ClumpDensity = g.ClumpDensity,
                        RootRadius = g.RootRadius,
                        ParentIndex = gi,
                        // Length jitter is a share of the parent's arc length; the blended child can be
                        // longer than its parent, so trim to an absolute target.
                        Points = TrimToArcLength(preparePoints != null ? preparePoints(pts) : pts, parentArc * (1f - jitter * rLen))
                    });
                }
            }
            return children;
        }

        /// <summary>The first `target` of a polyline's arc length (all of it when shorter): its points up to that
        /// arc position plus the interpolated end point, so the cut follows the curve itself. Point count varies;
        /// callers resample. (TrimToArcLength scales about the root, which suits a lifted child but sinks a curve
        /// that hugs the head: the scaled chord dips under it.)</summary>
        private static List<Vector3> ArcPrefix(Vector3[] pts, float target)
        {
            var outPts = new List<Vector3>(pts.Length) { pts[0] };
            float acc = 0f;
            for (int i = 1; i < pts.Length; i++)
            {
                float sl = Vector3.Distance(pts[i - 1], pts[i]);
                if (acc + sl >= target)
                {
                    float a = sl > 1e-12f ? Mathf.Clamp01((target - acc) / sl) : 0f;
                    outPts.Add(Vector3.Lerp(pts[i - 1], pts[i], a));
                    return outPts;
                }
                outPts.Add(pts[i]);
                acc += sl;
            }
            return outPts;
        }

        /// <summary>Iterations that lay an InnerMass point onto the head SDF (one linear step falls short where
        /// the SDF is not a true distance: smooth unions, ellipsoids).</summary>
        private const int InnerMassLayIterations = 4;
        /// <summary>Laid InnerMass points sit this far (preset units, 1e-4 = 0.034 mm on Tobin) outside the
        /// push-out margin, 1000x float32 SDF rounding, so both compilers agree that push-out leaves them alone
        /// (a point laid exactly on the margin is inside it in one compiler and outside in the other).</summary>
        private const float InnerMassLayClearance = 1e-4f;
        /// <summary>Central-difference step for the laying gradient. Laying moves a point up to the full lift
        /// height along the gradient, so gradient noise is multiplied by that height; the default 1e-4 step
        /// leaves float32 gradients about 5e-4 rad off, 1e-3 cuts that tenfold on a head whose curvature
        /// radius is ~0.3.</summary>
        public const float InnerMassLayGradientEps = 1e-3f;
        /// <summary>Bisection steps that find where an InnerMass card leaves the main-lock zone.</summary>
        private const int InnerMassEdgeSteps = 12;
        /// <summary>An InnerMass card cut shorter than this share of its intended length is dropped: a stub that
        /// short has near-zero segments and no stable frame.</summary>
        private const float InnerMassMinShare = 0.1f;

        private static bool InMainZone(HairPresetV2 preset, float u, float v, float threshold)
        {
            return RootMask(preset, u, v) >= 0f
                && AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, u, v).Length >= threshold;
        }

        private static bool PointInMainZone(HairPresetV2 preset, Vector3 p, in ScalpSurfaceConfig surface, float threshold)
        {
            Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(p, surface);
            return InMainZone(preset, uv.x, uv.y, threshold);
        }

        /// <summary>Bisection steps that find how far an InnerMass ribbon edge may reach sideways before it
        /// leaves the main-lock zone. 20 steps put the edge within half width / 2^20 (about 3e-8 web), below
        /// float32 position noise, so TS and C# agree where a midpoint test flips on rounding at the zone edge.</summary>
        private const int InnerMassSideSteps = 20;

        /// <summary>
        /// Largest full width an InnerMass ribbon may have at each point so both edges (point +- binormal *
        /// width / 2) stay in the main-lock zone. The binormals are the meshed frames', so the cap holds for
        /// the emitted vertices. Each side is bisected from the point outward up to maxWidth / 2.
        /// </summary>
        private static float[] InnerMassWidthCaps(
            HairPresetV2 preset, in ScalpSurfaceConfig surface, Vector3[] points, RibbonFrame[] frames, float maxWidth)
        {
            float threshold = preset.RibbonStyle.LengthLayerThreshold;
            float half = 0.5f * maxWidth;
            var caps = new float[points.Length];
            for (int i = 0; i < points.Length; i++)
            {
                Vector3 p = points[i];
                float reach = half;
                for (int side = 0; side < 2; side++)
                {
                    Vector3 b = frames[i].Binormal * (side == 0 ? 1f : -1f);
                    if (PointInMainZone(preset, p + b * half, surface, threshold)) continue;
                    float lo = 0f, hi = half;
                    for (int it = 0; it < InnerMassSideSteps; it++)
                    {
                        float t = 0.5f * (lo + hi);
                        if (PointInMainZone(preset, p + b * t, surface, threshold)) lo = t;
                        else hi = t;
                    }
                    reach = Mathf.Min(reach, lo);
                }
                caps[i] = 2f * reach;
            }
            return caps;
        }

        /// <summary>
        /// Step 3c: InnerMass under-layer (see InnerMassConfig). Deterministic without an RNG: roots sit
        /// evenly around each main-lock guide, starting opposite its phase so they fall between children.
        /// </summary>
        public static List<CompiledGuideCurve> GenerateInnerMassCards(
            HairPresetV2 preset,
            in ScalpSurfaceConfig surfaceIn,
            in HeadSdfConfig headSdfIn,
            List<CompiledGuideCurve> guides)
        {
            ScalpSurfaceConfig surface = surfaceIn;
            HeadSdfConfig headSdf = headSdfIn;
            InnerMassConfig cfg = preset.InnerMass;
            var outCards = new List<CompiledGuideCurve>();
            if (cfg.PerGuide <= 0) return outCards;

            float threshold = preset.RibbonStyle.LengthLayerThreshold;
            float rootOffset = preset.GuideGeneration.RootOffset;
            float height = preset.GuideGeneration.SdfMargin + InnerMassLayClearance;
            float lengthScale = Mathf.Max(cfg.LengthScale, 0f);

            for (int gi = 0; gi < guides.Count; gi++)
            {
                CompiledGuideCurve g = guides[gi];
                int n = g.Points.Length;
                if (g.TargetLength < threshold || n < 2) continue;

                ScalpSurfacePoint gsp = AetherStrandScalpFields.EvalScalpSurface(g.RootUv.x, g.RootUv.y, surface);
                // Length budget from the guide as it is meshed (after its shell clamp); the unclamped curve
                // stays the flow reference.
                float parentArc = ArcLength(AetherStrandScalpFields.ClampSplineToGuideShell(
                    g.Points, surface, preset.GuideShell, out int _, true));
                float want = lengthScale * parentArc;
                if (want <= 1e-9f) continue;

                for (int k = 0; k < cfg.PerGuide; k++)
                {
                    float ang = g.Seed * 2f * Mathf.PI + Mathf.PI + 2f * Mathf.PI * k / cfg.PerGuide;
                    float dist = cfg.Spread * g.RootRadius;
                    Vector3 cand = gsp.Position + gsp.TangentU * (Mathf.Cos(ang) * dist) + gsp.TangentV * (Mathf.Sin(ang) * dist);
                    Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(cand, surface);
                    if (!InMainZone(preset, uv.x, uv.y, threshold)) continue;

                    ScalpSurfacePoint csp = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface);
                    Vector3 root = csp.Position + csp.Normal * rootOffset;
                    Vector3[] laid = RigidCopyAtRoot(g, root, csp.Normal, out _);

                    // Lay the copy onto the head at the push-out margin: same flow, no lift.
                    for (int i = 0; i < n; i++)
                    {
                        Vector3 p = laid[i];
                        for (int it = 0; it < InnerMassLayIterations; it++)
                        {
                            SdfSample sm = AetherStrandHeadSdf.Eval(p, headSdf, InnerMassLayGradientEps);
                            p -= sm.Gradient * (sm.Distance - height);
                        }
                        laid[i] = p;
                    }

                    // Stop at the main-lock zone edge (hairline, fade boundary): bisect the first segment that
                    // leaves it.
                    float limit = ArcLength(laid);
                    float acc = 0f;
                    for (int i = 1; i < n; i++)
                    {
                        Vector3 a = laid[i - 1], b = laid[i];
                        float segLen = Vector3.Distance(a, b);
                        if (!PointInMainZone(preset, b, surface, threshold))
                        {
                            float lo = 0f, hi = 1f;
                            for (int it = 0; it < InnerMassEdgeSteps; it++)
                            {
                                float t = 0.5f * (lo + hi);
                                if (PointInMainZone(preset, a + (b - a) * t, surface, threshold)) lo = t;
                                else hi = t;
                            }
                            limit = acc + segLen * lo;
                            break;
                        }
                        acc += segLen;
                    }

                    float target = Mathf.Min(want, limit);
                    if (target < InnerMassMinShare * want) continue;

                    // Laying collapses the lifted part of the copy, so points bunch: cut to the target, then
                    // space the points evenly so every segment has a stable frame.
                    Vector3[] points = ResamplePolyline(ArcPrefix(laid, target), n);
                    outCards.Add(new CompiledGuideCurve
                    {
                        RootUv = uv,
                        // Frames follow the surface the card lies on (the head SDF), not the scalp ellipsoid.
                        RootScalpNormal = AetherStrandHeadSdf.Eval(points[0], headSdf, InnerMassLayGradientEps).Gradient,
                        Seed = g.Seed,
                        TargetLength = g.TargetLength,
                        ClumpDensity = g.ClumpDensity,
                        RootRadius = g.RootRadius,
                        ParentIndex = gi,
                        Points = points
                    });
                }
            }
            return outCards;
        }

        /// <summary>
        /// End-to-end Universal Hair Compiler (AET-27 + AET-18).
        /// </summary>
        public static HairCompileResult Compile(HairPresetV2 preset)
        {
            ScalpSurfaceConfig surface = preset.UseCustomScalpSurface
                ? preset.ScalpSurface
                : ScalpSurfaceConfig.DefaultWebBust();
            HeadSdfConfig headSdf = preset.UseCustomHeadSdf
                ? preset.HeadSdf
                : HeadSdfConfig.DefaultWebBust();
            DomeNormalConfig domeNormals = preset.UseCustomDomeNormals
                ? preset.DomeNormals
                : DomeNormalConfig.Default();

            GuideGenerationConfig gen = preset.GuideGeneration;
            RibbonStyleConfig style = preset.RibbonStyle;

            // Steps 1 & 2: Root spawn + Flow/Length/Lift synthesis
            List<CompiledGuideCurve> guides = GenerateBaseGuides(preset, surface);

            // Step 3: Composable Modifier Stack
            ApplyModifierStack(guides, preset.Modifiers, preset.Seed);

            // Step 3b: child cards per guide (coverage)
            // Clamp the full child before shortening so the shell cannot change the trim length.
            int shellClampedPoints = 0;
            List<CompiledGuideCurve> children = GenerateChildCards(preset, surface, guides, points =>
            {
                Vector3[] clamped = AetherStrandScalpFields.ClampSplineToGuideShell(
                    points, surface, preset.GuideShell, out int count, true);
                shellClampedPoints += count;
                return clamped;
            });
            // Step 3c: InnerMass under-layer
            List<CompiledGuideCurve> innerMass = GenerateInnerMassCards(preset, surface, headSdf, guides);
            var allCurves = new List<CompiledGuideCurve>(guides.Count + children.Count + innerMass.Count);
            allCurves.AddRange(guides);
            allCurves.AddRange(children);
            allCurves.AddRange(innerMass);
            int innerStart = guides.Count + children.Count;
            InnerMassConfig im = preset.InnerMass;
            float childWidth = preset.ChildCards.WidthScale > 0f ? preset.ChildCards.WidthScale : 1f;

            // Steps 4 & 5: Guide-Shell clamp + Analytical Head SDF push-out
            int sdfPushedPoints = 0;
            float minControlPointSdf = float.PositiveInfinity;
            float maxBishopNormalStepDeg = 0f;

            var cards = new List<RibbonCardInput>(allCurves.Count);

            Func<Vector3, float> shellExcess = null;
            if (preset.GuideShell.ClampStrength > 0f)
                shellExcess = p => AetherStrandScalpFields.ClampPointToGuideShell(p, surface, preset.GuideShell).Excess;
            for (int ci = 0; ci < allCurves.Count; ci++)
            {
                CompiledGuideCurve g = allCurves[ci];
                bool isInner = ci >= innerStart;
                // InnerMass lies flat on the scalp: flat section, frames fully aligned to the scalp normal.
                float alignBias = isInner ? 1f : style.ScalpAlignBias;
                // Guides are clamped here; children were clamped before their trim, and InnerMass lies on the
                // head, under the shell by construction.
                Vector3[] shellPts = g.Points;
                if (g.ParentIndex < 0)
                {
                    shellPts = AetherStrandScalpFields.ClampSplineToGuideShell(
                        g.Points, surface, preset.GuideShell, out int clampedCount, true);
                    shellClampedPoints += clampedCount;
                }

                for (int i = 0; i < shellPts.Length; i++)
                {
                    if (AetherStrandHeadSdf.EvalDistance(shellPts[i], headSdf) < gen.SdfMargin)
                        sdfPushedPoints++;
                }

                // InnerMass lies under the shell by construction, so the outer silhouette constraint must not
                // reroute it: the push only guards the margin.
                g.Points = AetherStrandHeadSdf.PushSplineOutside(
                    shellPts, headSdf, gen.SdfMargin, gen.SdfIterations, true, false,
                    isInner ? null : shellExcess, preset.GuideShell.ClampStrength);

                var pointScalpNormals = new Vector3[g.Points.Length];
                for (int i = 0; i < g.Points.Length; i++)
                {
                    float d = AetherStrandHeadSdf.EvalDistance(g.Points[i], headSdf);
                    if (d < minControlPointSdf) minControlPointSdf = d;
                    if (isInner)
                    {
                        // InnerMass frames follow the head SDF it is laid on, so a wide card does not tilt into
                        // the head where the SDF and the scalp ellipsoid differ.
                        pointScalpNormals[i] = AetherStrandHeadSdf.Eval(g.Points[i], headSdf, InnerMassLayGradientEps).Gradient;
                    }
                    else
                    {
                        Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(g.Points[i], surface);
                        pointScalpNormals[i] = AetherStrandScalpFields.EvalScalpSurface(uv.x, uv.y, surface).Normal;
                    }
                }

                RibbonFrame[] frames = AetherStrandRibbonGeometry.ComputeBishopFrames(
                    g.Points, g.RootScalpNormal, alignBias, pointScalpNormals);
                for (int i = 1; i < frames.Length; i++)
                {
                    float cosA = Mathf.Clamp(Vector3.Dot(frames[i - 1].Normal, frames[i].Normal), -1f, 1f);
                    float deg = Mathf.Acos(cosA) * Mathf.Rad2Deg;
                    if (deg > maxBishopNormalStepDeg) maxBishopNormalStepDeg = deg;
                }

                bool isFade = g.TargetLength < style.LengthLayerThreshold;
                float cardWidth = isFade ? style.BaseWidth * style.ShortWidthScale : style.BaseWidth;
                if (isInner) cardWidth = style.BaseWidth * im.WidthScale;
                else if (g.ParentIndex >= 0) cardWidth *= childWidth;
                // InnerMass edges stay in the main-lock zone: the ribbon narrows where the zone edge is closer
                // than half its width (the centre line was already cut at the edge).
                float[] pointMaxWidth = isInner ? InnerMassWidthCaps(preset, surface, g.Points, frames, cardWidth) : null;

                cards.Add(new RibbonCardInput
                {
                    Points = g.Points,
                    RootScalpNormal = g.RootScalpNormal,
                    PointScalpNormals = pointScalpNormals,
                    Width = cardWidth,
                    ArchRatio = isInner ? 0f : style.ArchRatio,
                    RootTaper = style.RootTaper,
                    TipTaper = isInner && im.TipTaper > 0f ? im.TipTaper : style.TipTaper,
                    BluntTip = style.BluntTip,
                    ScalpAlignBias = alignBias,
                    CrossSection = isInner ? CrossSectionType.Flat2 : style.CrossSection,
                    LayerId = isInner ? CardLayerId.InnerMass : isFade ? CardLayerId.FadeCaps : CardLayerId.MainLocks,
                    RootUv = g.RootUv,
                    Seed = g.Seed,
                    AtlasURange = new Vector2(0f, 1f),
                    PointMaxWidth = pointMaxWidth
                });
            }

            // Step 6: Bishop ribbon meshing (AET-25)
            CompiledHairMeshData mesh = AetherStrandRibbonGeometry.BuildRibbonMesh(cards);

            // Step 7: Smooth-Dome dual normal transfer into UV2 (AET-26)
            AetherStrandDomeNormals.ApplySmoothDomeDualNormals(mesh, domeNormals);

            // Step 8: Validation & metrics
            float minVertexSdf = float.PositiveInfinity;
            for (int i = 0; i < mesh.VertexCount; i++)
            {
                float d = AetherStrandHeadSdf.EvalDistance(mesh.Positions[i], headSdf);
                if (d < minVertexSdf) minVertexSdf = d;
            }

            AetherStrandMeshSchema.Validate(mesh, out List<string> errors);

            return new HairCompileResult
            {
                Mesh = mesh,
                Guides = guides,
                Children = children,
                InnerMass = innerMass,
                Stats = new CompilerStats
                {
                    GuideCount = guides.Count,
                    ChildCount = children.Count,
                    VertexCount = mesh.VertexCount,
                    TriangleCount = mesh.Indices.Length / 3,
                    ShellClampedPoints = shellClampedPoints,
                    SdfPushedPoints = sdfPushedPoints,
                    MinControlPointSdf = minControlPointSdf,
                    MinVertexSdf = minVertexSdf,
                    MaxBishopNormalStepDeg = maxBishopNormalStepDeg,
                    ValidationErrors = errors
                }
            };
        }
    }
}
