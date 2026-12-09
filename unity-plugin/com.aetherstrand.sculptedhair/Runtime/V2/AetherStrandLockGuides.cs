using System;
using System.Collections.Generic;
using System.Linq;

namespace AetherStrand.V2
{
    [Serializable] public struct LockGuideRoot { public double U, V; }
    [Serializable] public sealed class LockGuideTip { public string Shape; }
    [Serializable] public sealed class LockGuideDefinition
    {
        public string Id, Zone;
        public LockGuideRoot Root;
        public Vector3d[] Points;
        public int Layer;
        public double[] Width;
        /// <summary>Optional position (0..1, exclusive) of the second width knot, so a lock can hold its width longer and
        /// taper later. NaN = omitted (the JSON reader sets it when the key is absent): the original midpoint knot, bit
        /// for bit. Mirrors TS LockGuide.taperStart.</summary>
        public double TaperStart = double.NaN;
        public double Thickness, Strands;
        public LockGuideTip Tip;
    }
    [Serializable] public sealed class LockGuidesConfig
    {
        public int Version;
        public string Space;
        public double LayerThickness;
        public int SamplesPerSpan = 4, InterpolationGuides = 3;
        public bool InterpolateHairline;
        /// <summary>Opt-in hairline tuck overlap (preset units); 0 keeps each row's own length. Mirrors TS hairlineTuck.</summary>
        public double HairlineTuck;
        /// <summary>Opt-in: drop hairline rows rooted within this scalp distance of an authored guide root. Mirrors TS hairlineCoverRadius.</summary>
        public double HairlineCoverRadius;
        /// <summary>Opt-in: a lock child blends only guides on its parent's layer; false = all guides. Mirrors TS blendSameLayer.</summary>
        public bool BlendSameLayer;
        public LockGuideDefinition[] Guides;
    }

    /// <summary>Explicit style data in the canonical head frame. No style/avatar selectors.</summary>
    public static class AetherStrandLockGuides
    {
        static bool Finite(double v) => !double.IsNaN(v) && !double.IsInfinity(v);
        static bool Finite(Vector3d p) => Finite(p.x) && Finite(p.y) && Finite(p.z);
        static Vector3d Mix(Vector3d a, Vector3d b, double t) => a * (1 - t) + b * t;
        public static void Validate(LockGuidesConfig config)
        {
            if (config == null || config.Version != 1 || config.Space != "headFrame") throw new ArgumentException("Unsupported lock-guide version or space");
            if (!Finite(config.HairlineCoverRadius) || config.HairlineCoverRadius < 0) throw new ArgumentException("hairlineCoverRadius must be finite and nonnegative");
            if (!Finite(config.HairlineTuck) || config.HairlineTuck < 0) throw new ArgumentException("hairlineTuck must be finite and nonnegative");
            if (!Finite(config.LayerThickness) || config.LayerThickness < 0 || config.SamplesPerSpan < 1 || config.InterpolationGuides < 1)
                throw new ArgumentException("Invalid guide sampling or layer thickness");
            if (config.Guides == null || config.Guides.Length == 0) throw new ArgumentException("At least one explicit guide is required");
            var ids = new HashSet<string>();
            foreach (var g in config.Guides)
            {
                if (g == null || string.IsNullOrEmpty(g.Id) || !ids.Add(g.Id)) throw new ArgumentException("Unique nonempty guide id required");
                if (!Finite(g.Root.U) || !Finite(g.Root.V) || g.Root.U < 0 || g.Root.U > 1 || g.Root.V < 0 || g.Root.V > 1 || g.Layer < 0)
                    throw new ArgumentException(g.Id + ": invalid root UV or layer");
                if (g.Points == null || g.Points.Length < 2 || g.Points.Any(p => !Finite(p))) throw new ArgumentException(g.Id + ": finite control points required");
                for (int i = 1; i < g.Points.Length; i++) if (Vector3d.Distance(g.Points[i], g.Points[i - 1]) < 1e-8)
                    throw new ArgumentException(g.Id + ": consecutive coincident points have no tangent");
                if (g.Width == null || g.Width.Length != 3 || g.Width.Any(w => !Finite(w) || w < 0) || g.Width.Max() <= 0)
                    throw new ArgumentException(g.Id + ": three nonnegative widths required");
                if (!double.IsNaN(g.TaperStart) && !(Finite(g.TaperStart) && g.TaperStart > 0 && g.TaperStart < 1))
                    throw new ArgumentException(g.Id + ": taperStart must lie strictly between 0 and 1");
                if (!Finite(g.Thickness) || g.Thickness < 0 || !Finite(g.Strands) || g.Strands < 0) throw new ArgumentException(g.Id + ": invalid thickness or strands");
                if (g.Tip == null || (g.Tip.Shape != "point" && g.Tip.Shape != "blunt"))
                    throw new ArgumentException(g.Id + ": split tips require separate editable branch guides");
                if (g.Tip.Shape == "point" && g.Width[2] != 0) throw new ArgumentException(g.Id + ": a point tip must end at zero width");
            }
        }
        public static Vector3d[] Sample(LockGuideDefinition g, int samplesPerSpan)
        {
            var controls = g.Points;
            var output = new List<Vector3d>();
            for (int span = 0; span < controls.Length - 1; span++)
            {
                Vector3d b = controls[span], c = controls[span + 1];
                Vector3d a = span > 0 ? controls[span - 1] : b * 2 - c;
                Vector3d d = span + 2 < controls.Length ? controls[span + 2] : c * 2 - b;
                double t0 = 0, t1 = Math.Sqrt(Vector3d.Distance(a, b)), t2 = t1 + Math.Sqrt(Vector3d.Distance(b, c)), t3 = t2 + Math.Sqrt(Vector3d.Distance(c, d));
                for (int j = 0; j < samplesPerSpan; j++)
                {
                    double t = t1 + (t2 - t1) * j / samplesPerSpan;
                    Vector3d a1 = Mix(a, b, (t - t0) / (t1 - t0)), a2 = Mix(b, c, (t - t1) / (t2 - t1)), a3 = Mix(c, d, (t - t2) / (t3 - t2));
                    Vector3d b1 = Mix(a1, a2, (t - t0) / (t2 - t0)), b2 = Mix(a2, a3, (t - t1) / (t3 - t1));
                    output.Add(Mix(b1, b2, (t - t1) / (t2 - t1)));
                }
            }
            output.Add(controls[controls.Length - 1]);return output.ToArray();
        }
        public static double Width(LockGuideDefinition g, double t)
        {
            double c = Math.Clamp(t, 0, 1);
            if (double.IsNaN(g.TaperStart))
            {
                // Original midpoint knot: kept as written so presets without taperStart compile bit for bit as before.
                double x = c * 2;int i0 = x < 1 ? 0 : 1;double f0 = x - i0, s0 = f0 * f0 * (3 - 2 * f0);
                return g.Width[i0] * (1 - s0) + g.Width[i0 + 1] * s0;
            }
            double k = g.TaperStart;int i = c < k ? 0 : 1;double f = i == 0 ? c / k : (c - k) / (1 - k), s = f * f * (3 - 2 * f);
            return g.Width[i] * (1 - s) + g.Width[i + 1] * s;
        }
        public static double[] Arc(Vector3d[] points)
        {
            var arc = new double[points.Length];for (int i = 1; i < points.Length; i++) arc[i] = arc[i - 1] + Vector3d.Distance(points[i - 1], points[i]);return arc;
        }
        internal static Vector3d Point(Vector3d[] points, double t)
        {
            double[] arc = Arc(points);double target = Math.Clamp(t, 0, 1) * arc[arc.Length - 1];
            int i = 0;while (i < points.Length - 2 && arc[i + 1] < target) i++;
            return Mix(points[i], points[i + 1], (target - arc[i]) / Math.Max(arc[i + 1] - arc[i], 1e-12));
        }
        public static List<CompiledGuideCurve> Create(HairPresetV2 preset, LockGuidesConfig config, ScalpSurfaceConfig surface, HeadSdfConfig head)
        {
            Validate(config);var result = new List<CompiledGuideCurve>();
            foreach (var g in config.Guides)
            {
                var sp = AetherStrandScalpFields.EvalScalpSurface(g.Root.U, g.Root.V, surface);
                double margin = preset.GuideGeneration.SdfMargin + g.Layer * config.LayerThickness;
                Vector3d anchor = AetherStrandHeadSdf.ProjectOutsideRealHead(sp.Position + sp.Normal * preset.GuideGeneration.RootOffset, head, margin);
                Vector3d delta = anchor - g.Points[0];var points = Sample(g, config.SamplesPerSpan).Select(p => p + delta).ToArray();
                uint hash = unchecked((uint)preset.Seed);foreach (char c in g.Id) hash = unchecked((hash ^ c) * 16777619);
                double[] arc = Arc(points);
                result.Add(new CompiledGuideCurve { RootUv = new Vector2d(g.Root.U, g.Root.V), RootScalpNormal = sp.Normal, Seed = hash / 4294967296.0,
                    TargetLength = Math.Max(arc[arc.Length - 1], preset.RibbonStyle.LengthLayerThreshold), ClumpDensity = 1, RootRadius = g.Width[0] / 2,
                    ParentIndex = -1, Points = points, AuthoredGuide = g });
            }
            return result;
        }
        public static void InterpolateChildren(List<CompiledGuideCurve> children, List<CompiledGuideCurve> guides, LockGuidesConfig config, double tipClump)
        {
            var authored = guides.Where(g => g.AuthoredGuide != null).ToArray();
            foreach (var child in children)
            {
                var parent = guides[child.ParentIndex];if (parent.AuthoredGuide == null) continue;
                Vector3d root = child.Points[0];double[] arc = Arc(child.Points);double total = arc[arc.Length - 1];
                double parentLength = Arc(parent.Points).Last();
                // Opt-in: a lock child blends only guides on its parent's layer (the parent is always one). Hairline rows keep all.
                var candidates = config.BlendSameLayer && !child.IsHairlineRow ? authored.Where(g => g.AuthoredGuide.Layer == parent.AuthoredGuide.Layer).ToArray() : authored;
                var nearest = candidates.Select((g, i) => new { G = g, I = i, D = (root - g.Points[0]).LengthSquared + Math.Pow(Arc(g.Points).Last()-parentLength,2) }).OrderBy(n => n.D).ThenBy(n => n.I).Take(config.InterpolationGuides).ToArray();
                double sum = nearest.Sum(n => 1 / Math.Max(n.D, 1e-12));
                var points = new Vector3d[child.Points.Length];
                for (int i = 0; i < points.Length; i++)
                {
                    double t = arc[i] / Math.Max(total, 1e-12), fraction = t * Math.Min(1, total / Math.Max(parentLength, 1e-12));
                    Vector3d p = root;foreach (var n in nearest) p += (Point(n.G.Points, fraction) - n.G.Points[0]) * (1 / Math.Max(n.D, 1e-12) / sum);
                    double clump = Math.Clamp(tipClump, 0, 1) * t * t * (3 - 2 * t);
                    points[i] = Mix(p, Point(parent.Points, fraction), clump);
                }
                var integrated = new Vector3d[points.Length];integrated[0]=root;
                for(int i=1;i<points.Length;i++)
                {
                    Vector3d direction=points[i]-points[i-1];double length=direction.Length;
                    if(length<1e-12){direction=parent.Points[parent.Points.Length-1]-parent.Points[parent.Points.Length-2];length=direction.Length;}
                    double rest=Vector3d.Distance(child.Points[i],child.Points[i-1]);
                    if(length<1e-12){direction=child.Points[i]-child.Points[i-1];length=rest;}
                    integrated[i]=integrated[i-1]+direction*(rest/Math.Max(length,1e-12));
                }
                child.Points = integrated;child.AuthoredGuide = parent.AuthoredGuide;
            }
        }
        /// <summary>Resample a row to end where it passes closest to anchor, plus overlap (never longer). Mirrors TS tuckRow.</summary>
        public static Vector3d[] TuckRow(Vector3d[] points, Vector3d anchor, double overlap)
        {
            double[] arc = Arc(points);double total = arc[arc.Length - 1];double bestD = double.PositiveInfinity, bestArc = 0;
            for (int i = 1; i < points.Length; i++)
            {
                Vector3d ab = points[i] - points[i - 1], ap = anchor - points[i - 1];double l2 = ab.LengthSquared;
                double t = l2 > 1e-24 ? Math.Clamp(Vector3d.Dot(ap, ab) / l2, 0, 1) : 0;
                double d = Vector3d.Distance(points[i - 1] + ab * t, anchor);
                if (d < bestD) { bestD = d; bestArc = arc[i - 1] + t * (arc[i] - arc[i - 1]); }
            }
            double length = Math.Min(total, bestArc + overlap);
            if (length >= total - 1e-12) return points;
            var result = new Vector3d[points.Length];
            for (int k = 0; k < points.Length; k++) result[k] = Point(points, length * k / (points.Length - 1) / Math.Max(total, 1e-12));
            return result;
        }
        /// <summary>Remove hairline rows rooted within HairlineCoverRadius of an authored guide root (scalp distance). Mirrors TS.</summary>
        public static void DropCoveredHairlineRows(List<CompiledGuideCurve> guides, LockGuidesConfig config, ScalpSurfaceConfig surface)
        {
            double radius = config.HairlineCoverRadius;
            if (!(radius > 0)) return;
            var roots = guides.Where(g => g.AuthoredGuide != null).Select(g => AetherStrandScalpFields.EvalScalpSurface(g.AuthoredGuide.Root.U, g.AuthoredGuide.Root.V, surface).Position).ToArray();
            guides.RemoveAll(g => g.IsHairlineRow && roots.Any(r => Vector3d.Distance(r, AetherStrandScalpFields.EvalScalpSurface(g.RootUv.x, g.RootUv.y, surface).Position) < radius));
        }
        public static void InterpolateHairlineRows(List<CompiledGuideCurve> guides, LockGuidesConfig config, ScalpSurfaceConfig surface)
        {
            if (!config.InterpolateHairline) return;
            DropCoveredHairlineRows(guides, config, surface);
            var authored = guides.Select((g,i) => new { G=g, I=i }).Where(n => n.G.AuthoredGuide != null).ToArray();
            foreach (var row in guides.Where(g => g.IsHairlineRow))
            {
                double length=Arc(row.Points).Last();
                var nearest = authored.OrderBy(n => (row.Points[0]-n.G.Points[0]).LengthSquared+Math.Pow(Arc(n.G.Points).Last()-length,2)).ThenBy(n => n.I).First();
                int parent = row.ParentIndex;row.ParentIndex = nearest.I;
                InterpolateChildren(new List<CompiledGuideCurve>{row},guides,config,0);
                if (config.HairlineTuck > 0) row.Points = TuckRow(row.Points, nearest.G.Points[0], config.HairlineTuck);
                row.ParentIndex=parent;row.AuthoredGuide=null;row.UsesGuidePath=true;
            }
        }
    }
}
