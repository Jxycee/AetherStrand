using System;
using System.Collections.Generic;
using UnityEngine;

namespace AetherStrand.V2
{
    [Serializable] public sealed class RealHeadRun { public int Start; public int[] Values; }
    [Serializable] public sealed class RealHeadRange { public int Start; public int Count; }
    [Serializable] public sealed class RealHeadGrid
    {
        public int Version;
        public Vector3d Origin;
        public int Width, Height, Depth;
        public double Cell, Quantum, Band;
        public RealHeadRun[] Runs;
        public RealHeadRange[] Inside;
        public RealHeadSource Source;
        [NonSerialized] private double[] samples;
        private double[] Samples()
        {
            if (samples != null) return samples;
            long count = (long)Width * Height * Depth;
            if (Version != 1 || Width < 2 || Height < 2 || Depth < 2 || count > int.MaxValue ||
                !(Cell > 0 && Quantum > 0 && Band > Cell * 2) ||
                double.IsNaN(Cell + Quantum + Band + Origin.x + Origin.y + Origin.z) ||
                double.IsInfinity(Cell + Quantum + Band + Origin.x + Origin.y + Origin.z))
                throw new ArgumentException("Invalid real-head grid");
            var a = new double[(int)count];
            for (int i = 0; i < a.Length; i++) a[i] = Band;
            foreach (var r in Inside)
            {
                if (r.Start < 0 || r.Count < 1 || (long)r.Start + r.Count > count) throw new ArgumentException("Invalid real-head inside range");
                for (int i = r.Start; i < r.Start + r.Count; i++) a[i] = -Band;
            }
            int end = 0;
            foreach (var r in Runs)
            {
                if (r.Start < end || r.Values == null || r.Values.Length == 0 || (long)r.Start + r.Values.Length > count)
                    throw new ArgumentException("Invalid real-head sample run");
                for (int i = 0; i < r.Values.Length; i++)
                {
                    double v = r.Values[i] * Quantum;
                    if (Math.Abs(v) > Band + Quantum) throw new ArgumentException("Invalid real-head distance");
                    a[r.Start + i] = v;
                }
                end = r.Start + r.Values.Length;
            }
            samples = a;
            return samples;
        }
        public double Distance(Vector3d p)
        {
            var a = Samples();
            double qx = (p.x - Origin.x) / Cell, qy = (p.y - Origin.y) / Cell, qz = (p.z - Origin.z) / Cell;
            double ox = Math.Max(0, Math.Max(-qx, qx - Width + 1));
            double oy = Math.Max(0, Math.Max(-qy, qy - Height + 1));
            double oz = Math.Max(0, Math.Max(-qz, qz - Depth + 1));
            double outside2 = ox * ox + oy * oy + oz * oz;
            if (outside2 > 0) return Math.Sqrt(outside2) * Cell + Band - Cell * Math.Sqrt(3) / 2 - Quantum / 2;
            int ix = Math.Min(Width - 2, (int)Math.Floor(qx)), iy = Math.Min(Height - 2, (int)Math.Floor(qy)), iz = Math.Min(Depth - 2, (int)Math.Floor(qz));
            double tx = qx - ix, ty = qy - iy, tz = qz - iz, d = 0;
            double min=double.PositiveInfinity,max=double.NegativeInfinity,minAbs=double.PositiveInfinity;
            for (int z = 0; z < 2; z++) for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++)
            {
                double w = (x == 1 ? tx : 1 - tx) * (y == 1 ? ty : 1 - ty) * (z == 1 ? tz : 1 - tz);
                double v=a[(iz + z) * Width * Height + (iy + y) * Width + ix + x];
                d += w * v;min=Math.Min(min,v);max=Math.Max(max,v);minAbs=Math.Min(minAbs,Math.Abs(v));
            }
            double error=Cell*Math.Sqrt(3)/2+Quantum/2,result=d-error;
            if(Source!=null&&d<Band-error)return Source.Distance(p,double.PositiveInfinity,true);
            return result;
        }
        public Vector3d ClearEndpoint(Vector3d p, double margin, Func<Vector3d, double> distance)
        {
            var a = Samples();
            double threshold = margin + Cell * Math.Sqrt(3) / 2 + Quantum / 2, best = double.PositiveInfinity;
            Vector3d point = default;
            (int i, double d)[] Order(int n, double o, double v)
            {
                var order = new (int i, double d)[n];
                for (int i = 0; i < n; i++) { double delta = o + i * Cell - v; order[i] = (i, delta * delta); }
                Array.Sort(order, (a, b) => a.d != b.d ? a.d.CompareTo(b.d) : a.i.CompareTo(b.i));
                return order;
            }
            var zs = Order(Depth, Origin.z, p.z); var ys = Order(Height, Origin.y, p.y); var xs = Order(Width, Origin.x, p.x);
            foreach (var zz in zs) { if (zz.d > best) break; foreach (var yy in ys) { if (zz.d + yy.d > best) break; foreach (var xx in xs)
            {
                double dd = xx.d + yy.d + zz.d; if (dd >= best) break;
                int x = xx.i, y = yy.i, z = zz.i;
                if (a[(z * Height + y) * Width + x] < threshold) continue;
                var q = new Vector3d(Origin.x + x * Cell, Origin.y + y * Cell, Origin.z + z * Cell);
                if (dd < best && distance(q) >= margin) { best = dd; point = q; }
            }}}
            if (double.IsPositiveInfinity(best)) throw new ArgumentException("Real-head bake contains no endpoint at the requested clearance; increase its band/padding");
            return point;
        }
    }
    /// <summary>
    /// AetherStrand 2.0 — Analytical Head / Jaw / Neck / Ear SDF (AET-23).
    /// Mirrors `headSdf.ts` within float32 tolerance. Pushes spline control points smoothly outside
    /// the head, steep forehead (AET-22), jaw, neck, and ears before meshing.
    /// </summary>
    [Serializable]
    public struct EllipsoidPrimitive
    {
        public Vector3d Center;
        public Vector3d Radii;
    }

    [Serializable]
    public struct CapsulePrimitive
    {
        public Vector3d A;
        public Vector3d B;
        public double Radius;
    }

    [Serializable]
    public struct HeadSdfConfig
    {
        [NonSerialized] public RealHeadGrid RealHead;
        [NonSerialized] public bool ExactRealHead;
        [NonSerialized] public bool SolidRealHead;
        public EllipsoidPrimitive Cranium;
        public EllipsoidPrimitive Jaw;
        public CapsulePrimitive Neck;
        public CapsulePrimitive EarLeft;
        public CapsulePrimitive EarRight;
        public double SmoothK;
        /// <summary>Optional body capsules (shoulders, back, chest) joined to the neck with SmoothK, so long hair rests
        /// on the shoulders and falls down the back. Null or empty = head and neck only. Mirrors HeadSdfConfig.body.</summary>
        public CapsulePrimitive[] Body;

        public static HeadSdfConfig DefaultWebBust()
        {
            return new HeadSdfConfig
            {
                Cranium = new EllipsoidPrimitive { Center = new Vector3d(0.0, 0.445, -0.015), Radii = new Vector3d(0.265, 0.295, 0.300) },
                Jaw = new EllipsoidPrimitive { Center = new Vector3d(0.0, 0.205, 0.055), Radii = new Vector3d(0.175, 0.205, 0.200) },
                Neck = new CapsulePrimitive { A = new Vector3d(0.0, 0.240, -0.045), B = new Vector3d(0.0, -0.080, -0.065), Radius = 0.135 },
                EarLeft = new CapsulePrimitive { A = new Vector3d(-0.265, 0.395, -0.025), B = new Vector3d(-0.260, 0.305, -0.035), Radius = 0.042 },
                EarRight = new CapsulePrimitive { A = new Vector3d(0.265, 0.395, -0.025), B = new Vector3d(0.260, 0.305, -0.035), Radius = 0.042 },
                SmoothK = 0.045
            };
        }
    }

    public struct SdfSample
    {
        public double Distance;
        public Vector3d Gradient;
    }

    public static class AetherStrandHeadSdf
    {
        public static Vector3d ProjectOutsideRealHead(Vector3d input, in HeadSdfConfig cfgIn, double margin)
        {
            HeadSdfConfig cfg = cfgIn;
            if (cfg.RealHead == null) return input;
            double target = margin + 1e-6;
            // Accept the verified local solution within one query-lattice diagonal.
            // Quantized progress must not send a clear body point back to the head grid.
            double accepted = Math.Max(margin, target - Math.Sqrt(3) / 1073741824);
            Vector3d p = input;
            if (EvalDistance(p, cfg) >= margin - 1e-12) return p;
            for (int i = 0; i < 8; i++)
            {
                SdfSample s = Eval(p, cfg);
                double amount = target - s.Distance;
                if (s.Distance >= accepted) return p;
                Vector3d next = p + s.Gradient * amount;
                if (EvalDistance(next, cfg) <= s.Distance) break;
                p = next;
            }
            if (EvalDistance(p, cfg) >= accepted) return p;
            Vector3d bad = p, good = cfg.RealHead.ClearEndpoint(p, target, q => EvalDistance(q, cfg));
            for (int i = 0; i < 48; i++)
            {
                Vector3d mid = (bad + good) * 0.5;
                if (EvalDistance(mid, cfg) >= target) good = mid; else bad = mid;
            }
            return good;
        }

        public static void ConformMeshToRealHead(CompiledHairMeshData mesh, in HeadSdfConfig inputCfg, double margin)
        {
            HeadSdfConfig cfg=inputCfg;cfg.ExactRealHead=true;
            if (cfg.RealHead == null) return;
            for (int i = 0; i < mesh.VertexCount; i++)
            {
                Vector3d p = mesh.Positions[i];
                if (EvalDistance(p, cfg) >= margin - 1e-12) continue;
                Vector3d q = ProjectOutsideRealHead(p, cfg, margin);
                Vector3d from = Eval(p, cfg).Gradient, to = Eval(q, cfg).Gradient;
                Vector3d axis = Vector3d.Cross(from, to);
                double cos = Math.Max(-1, Math.Min(1, Vector3d.Dot(from, to)));
                Vector3d Rotate(Vector3d v)
                {
                    if (cos < -0.999999)
                    {
                        Vector3d a = Vector3d.Cross(from, Math.Abs(from.x) < 0.9 ? Vector3d.Right : Vector3d.Up).Normalized;
                        return a * (2 * Vector3d.Dot(a, v)) - v;
                    }
                    return v + Vector3d.Cross(axis, v) + Vector3d.Cross(axis, Vector3d.Cross(axis, v)) * (1 / (1 + cos));
                }
                mesh.Positions[i] = q.ToUnityVector();
                mesh.Normals[i] = Rotate(mesh.Normals[i]).ToUnityVector();
                var old = mesh.Tangents[i];
                Vector3d t = Rotate(new Vector3d(old.x, old.y, old.z));
                mesh.Tangents[i] = new Vector4((float)t.x, (float)t.y, (float)t.z, old.w);
                if (mesh.ShadeSource != null) mesh.ShadeSource[i] = Rotate(mesh.ShadeSource[i]).ToUnityVector();
            }
        }
        public static double SdfEllipsoid(Vector3d p, EllipsoidPrimitive e)
        {
            Vector3d q = p - e.Center;
            double rx = Math.Max(e.Radii.x, 1e-5);
            double ry = Math.Max(e.Radii.y, 1e-5);
            double rz = Math.Max(e.Radii.z, 1e-5);

            double k0 = new Vector3d(q.x / rx, q.y / ry, q.z / rz).Length;
            if (k0 < 1e-8) return -Math.Min(rx, Math.Min(ry, rz));
            double k1 = new Vector3d(q.x / (rx * rx), q.y / (ry * ry), q.z / (rz * rz)).Length;
            return (k0 * (k0 - 1.0)) / Math.Max(k1, 1e-8);
        }

        public static double SdfCapsule(Vector3d p, CapsulePrimitive c)
        {
            Vector3d pa = p - c.A;
            Vector3d ba = c.B - c.A;
            double baDot = Vector3d.Dot(ba, ba);
            double h = baDot > 1e-10 ? Mathd.Clamp01(Vector3d.Dot(pa, ba) / baDot) : 0.0;
            return (pa - ba * h).Length - c.Radius;
        }

        public static double SminPoly(double a, double b, double k)
        {
            if (k <= 1e-6) return Math.Min(a, b);
            double h = Math.Max(k - Math.Abs(a - b), 0.0) / k;
            return Math.Min(a, b) - h * h * k * 0.25;
        }

        public static float EvalDistance(Vector3 p, in HeadSdfConfig cfg) =>
            (float)EvalDistance((Vector3d)p, cfg);

        public static double EvalDistance(Vector3d p, in HeadSdfConfig cfg)
        {
            if (cfg.RealHead != null)
            {
                const double queryScale=1073741824;
                p=new Vector3d(Math.Floor(p.x*queryScale+.5)/queryScale,Math.Floor(p.y*queryScale+.5)/queryScale,Math.Floor(p.z*queryScale+.5)/queryScale);
                double real = cfg.ExactRealHead && cfg.RealHead.Source != null
                    ? Math.Min(cfg.RealHead.Source.Distance(p,cfg.RealHead.Band),cfg.RealHead.Source.Distance(p,cfg.RealHead.Band,true))
                    : cfg.SolidRealHead && cfg.RealHead.Source!=null ? cfg.RealHead.Source.Distance(p,double.PositiveInfinity,true) : cfg.RealHead.Distance(p);
                real = SminPoly(real, SdfCapsule(p, cfg.Neck), cfg.SmoothK);
                real = SminPoly(real, SdfCapsule(p, cfg.EarLeft), cfg.SmoothK * 0.5);
                real = SminPoly(real, SdfCapsule(p, cfg.EarRight), cfg.SmoothK * 0.5);
                if (cfg.Body != null) foreach (var capsule in cfg.Body) real = SminPoly(real, SdfCapsule(p, capsule), cfg.SmoothK);
                return real;
            }
            double d = SminPoly(SdfEllipsoid(p, cfg.Cranium), SdfEllipsoid(p, cfg.Jaw), cfg.SmoothK);
            d = SminPoly(d, SdfCapsule(p, cfg.Neck), cfg.SmoothK);
            d = SminPoly(d, SdfCapsule(p, cfg.EarLeft), cfg.SmoothK * 0.5);
            d = SminPoly(d, SdfCapsule(p, cfg.EarRight), cfg.SmoothK * 0.5);
            if (cfg.Body != null)
                for (int i = 0; i < cfg.Body.Length; i++) d = SminPoly(d, SdfCapsule(p, cfg.Body[i]), cfg.SmoothK);
            return d;
        }

        public static SdfSample Eval(Vector3d p, in HeadSdfConfig cfg, double eps = 1e-4)
        {
            double d = EvalDistance(p, cfg);
            HeadSdfConfig gradientCfg=cfg;if(cfg.RealHead?.Source!=null)gradientCfg.SolidRealHead=true;
            double gx = EvalDistance(new Vector3d(p.x + eps, p.y, p.z), gradientCfg) - EvalDistance(new Vector3d(p.x - eps, p.y, p.z), gradientCfg);
            double gy = EvalDistance(new Vector3d(p.x, p.y + eps, p.z), gradientCfg) - EvalDistance(new Vector3d(p.x, p.y - eps, p.z), gradientCfg);
            double gz = EvalDistance(new Vector3d(p.x, p.y, p.z + eps), gradientCfg) - EvalDistance(new Vector3d(p.x, p.y, p.z - eps), gradientCfg);

            var g = new Vector3d(gx, gy, gz);
            double len = g.Length;
            return new SdfSample
            {
                Distance = d,
                Gradient = len > 1e-8 ? g / len : Vector3d.Up
            };
        }

        private static readonly Vector3d[] PushDirections = BuildPushDirections();

        private static Vector3d NormalizePushDirection(Vector3d direction, Vector3d? fallback = null)
        {
            double length = direction.Length;
            return length <= 1e-8 ? fallback ?? new Vector3d(0, -1, 0) : direction * (1.0 / length);
        }

        private static Vector3d[] BuildPushDirections()
        {
            var directions = new Vector3d[128];
            for (int j = 0; j < directions.Length; j++)
            {
                double y = (2 * j + 1.0) / directions.Length - 1.0;
                double radius = Math.Sqrt(1.0 - y * y);
                double angle = j * 2.39996323;
                directions[j] = new Vector3d(radius * Math.Cos(angle), y, radius * Math.Sin(angle));
            }
            return directions;
        }

        public static Vector3d[] PushSplineOutside(
            Vector3d[] points,
            in HeadSdfConfig cfg,
            double margin = 0.008,
            int iterations = 3,
            bool preserveSegmentLengths = true,
            bool lockRoot = true,
            Func<Vector3d, double> shellExcess = null,
            double shellStrength = 1.0,
            double bodySpreadTaper = 0.0)
        {
            int n = points.Length;
            var result = new Vector3d[n];
            Array.Copy(points, result, n);
            if (n == 0) return result;
            // Body spread taper (mirrors pushSplineOutsideHeadSdf): at a body capsule hit, the push normal's x part is
            // scaled by 1 - taper.
            CapsulePrimitive[] bodyCaps = cfg.Body;
            double taper = bodyCaps != null && bodyCaps.Length > 0 ? Math.Max(0.0, Math.Min(1.0, bodySpreadTaper)) : 0.0;
            HeadSdfConfig headOnly = cfg;
            headOnly.Body = null;
            bool BodyHit(Vector3d p)
            {
                if (taper <= 0.0) return false;
                double nearest = double.PositiveInfinity;
                for (int b = 0; b < bodyCaps.Length; b++) nearest = Math.Min(nearest, SdfCapsule(p, bodyCaps[b]));
                return nearest < EvalDistance(p, headOnly);
            }

            int startIdx = lockRoot ? 1 : 0;

            if (preserveSegmentLengths && n > 1)
            {
                int steps = Math.Max(8, iterations * 2);
                // The root is pushed until it clears the margin: one linear step can stop short where the
                // SDF is not a true distance (smooth unions, ellipsoids), and a root left inside leaves its
                // first segment no direction that clears the margin, so the final push squashed it
                // (0.5 mm, a 70 deg kink).
                if (!lockRoot)
                {
                    for (int k = 0; k < steps; k++)
                    {
                        SdfSample s0 = Eval(result[0], cfg, 0.0005);
                        if (s0.Distance >= margin) break;
                        result[0] += s0.Gradient * (margin - s0.Distance);
                    }
                    if(cfg.RealHead!=null)result[0]=ProjectOutsideRealHead(result[0],cfg,margin);
                }
                HeadSdfConfig head = cfg;
                Vector3d previous = default;
                for (int i = 1; i < n; i++)
                {
                    Vector3d dir = points[i] - points[i - 1];
                    // This sweep uses the original segment length for its endpoint sphere.
                    double rest = dir.Length;
                    if (rest <= 1e-8) { result[i] = result[i - 1]; continue; }
                    dir *= 1.0 / rest;
                    bool hasPrevious = previous.LengthSquared > 0.0;
                    dir -= previous * (2.0 * Math.Min(0.0, Vector3d.Dot(dir, previous)));
                    Vector3d pivot = result[i - 1];
                    Vector3d End(Vector3d d) => pivot + d * rest;
                    // Refine verified brackets to an endpoint tolerance in preset units.
                    Vector3d Refine(Vector3d bad, Vector3d good, Func<Vector3d, bool> passes)
                    {
                        for (int k = 0; k < 32 && (good - bad).Length * rest > 1e-8; k++)
                        {
                            Vector3d sum = bad + good;
                            double len = sum.Length;
                            if (len < 1e-6) break;
                            Vector3d mid = sum * (1.0 / len);
                            if (passes(End(mid))) good = mid; else bad = mid;
                        }
                        return good;
                    }
                    Vector3d Forward(Vector3d d) =>
                        NormalizePushDirection(d + previous * Math.Max(0.0, 1e-4 - Vector3d.Dot(d, previous)));
                    bool Clears(Vector3d p) => EvalDistance(p, head) >= margin;
                    double?[] sampledDistances = null;
                    double SampleDistance(int index, Vector3d endpoint) =>
                        (sampledDistances ??= new double?[PushDirections.Length])[index] ??= EvalDistance(endpoint, head);

                    Vector3d ClearHead(Vector3d preferred)
                    {
                        if (Clears(End(preferred))) return preferred;
                        Vector3d normal = Forward(Eval(End(preferred), head, 0.001).Gradient);
                        if (taper > 0.0 && BodyHit(End(preferred)))
                        {
                            Vector3d tapered = Forward(new Vector3d(normal.x * (1.0 - taper), normal.y, normal.z).Normalized);
                            if (Clears(End(tapered)) && (tapered + preferred).Length > 1e-6) return Refine(preferred, tapered, Clears);
                        }
                        if (Clears(End(normal)) && (normal + preferred).Length > 1e-6)
                            return Refine(preferred, normal, Clears);

                        // Concavity or locked, embedded root: compare refined forward arcs.
                        Vector3d closest = normal;
                        double bestTurn = double.PositiveInfinity;
                        double distance = EvalDistance(End(normal), head);
                        for (int index = 0; index < PushDirections.Length; index++)
                        {
                            Vector3d d = PushDirections[index];
                            if (Vector3d.Dot(d, previous) < 0.0) continue;
                            double sdf = SampleDistance(index, End(d));
                            if (sdf >= margin)
                            {
                                Vector3d edge = Refine(preferred, d, Clears);
                                double turn = (edge - preferred).Length;
                                if (turn < bestTurn) { bestTurn = turn; closest = edge; }
                            }
                            else if (double.IsPositiveInfinity(bestTurn) && sdf > distance)
                            {
                                distance = sdf;
                                closest = d;
                            }
                        }
                        if (double.IsPositiveInfinity(bestTurn) && lockRoot && !hasPrevious && !Clears(pivot))
                        {
                            // A narrow cap can lie between all of the sampled directions.
                            Vector3d pivotNormal = Forward(Eval(pivot, head, 0.001).Gradient);
                            double pivotDistance = EvalDistance(End(pivotNormal), head);
                            if (pivotDistance >= margin) return Refine(preferred, pivotNormal, Clears);
                            if (pivotDistance > distance) closest = pivotNormal;
                        }
                        return closest;
                    }
                    Vector3d best = ClearHead(dir);
                    const double shellTolerance = 1e-7;
                    double baseExcess = shellExcess != null && shellStrength > 0.0 ? shellExcess(End(best)) : 0.0;
                    if (baseExcess > shellTolerance)
                    {
                        Vector3d initial = best;
                        double band = 0.02 * rest; // clearance falloff in endpoint units
                        double fallbackBand = band / 20.0;
                        var samples = new List<(Vector3d Direction, double Excess, double ClearanceWeight)>();
                        // The pivot and rest radius are fixed across passes. As excess decreases, a sample
                        // that could not improve the starting endpoint will never contribute.
                        for (int index = 0; index < PushDirections.Length; index++)
                        {
                            Vector3d direction = PushDirections[index];
                            double front = hasPrevious ? Vector3d.Dot(previous, direction) : 1.0;
                            if (front < 0.0) continue;
                            Vector3d endpoint = End(direction);
                            double excess = shellExcess(endpoint);
                            if (excess >= baseExcess) continue;
                            double room = SampleDistance(index, endpoint) - margin;
                            if (room < 0.0) continue;
                            samples.Add((direction, excess, room / (room + band) * front / (front + 0.1)));
                        }
                        double currentExcess = baseExcess;
                        for (int pass = 0; pass < 3 && currentExcess > shellTolerance; pass++)
                        {
                            // Average inward bearings with continuous clearance and turn weights.
                            Vector3d sum = best * 1e-6;
                            bool contributed = false;
                            Vector3d? fallback = null;
                            double fallbackExcess = double.PositiveInfinity;
                            double fallbackScore = double.NegativeInfinity;
                            foreach (var (direction, excess, clearanceWeight) in samples)
                            {
                                double remaining = Math.Max(0.0, excess - shellTolerance);
                                double gain = currentExcess - Math.Max(shellTolerance, excess);
                                if (gain <= 0.0) continue;
                                double weight = gain / (gain + band) * clearanceWeight
                                    * Math.Exp(-6.0 * (1.0 - Vector3d.Dot(best, direction)) - remaining / band);
                                // Prefer near-shell bearings with a smooth falloff beyond the tolerance.
                                if (weight > fallbackScore)
                                {
                                    double score = weight * Math.Exp(-remaining / fallbackBand);
                                    if (score > fallbackScore)
                                    {
                                        fallback = direction;
                                        fallbackExcess = excess;
                                        fallbackScore = score;
                                    }
                                }
                                if (weight == 0.0) continue;
                                contributed = true;
                                sum += direction * weight;
                            }
                            if (!contributed && !fallback.HasValue) break;
                            double magnitude = sum.Length;
                            Vector3d candidate = contributed && magnitude >= 1e-12 ? ClearHead(sum * (1.0 / magnitude)) : best;
                            Vector3d candidateEndpoint = End(candidate);
                            bool candidateClears = Clears(candidateEndpoint);
                            double candidateExcess = shellExcess(candidateEndpoint);
                            bool refineCandidate = candidateClears && candidateExcess <= shellTolerance;
                            if (fallback.HasValue && (!candidateClears || candidateExcess > Math.Max(shellTolerance, fallbackExcess)))
                            {
                                // A sample that barely improves the current endpoint can only steer it locally.
                                double amount = Math.Min(1.0, (currentExcess - Math.Max(shellTolerance, fallbackExcess)) / band);
                                Vector3d step = fallback.Value;
                                double stepExcess = fallbackExcess;
                                bool stepClears = true; // The full sample was already verified.
                                if (amount < 1.0)
                                {
                                    step = NormalizePushDirection(Vector3d.Lerp(best, step, amount), best);
                                    Vector3d stepEndpoint = End(step);
                                    stepClears = Clears(stepEndpoint);
                                    stepExcess = shellExcess(stepEndpoint);
                                }
                                if (stepClears && stepExcess < currentExcess && (!candidateClears || stepExcess < candidateExcess))
                                {
                                    candidate = step;
                                    candidateExcess = stepExcess;
                                    candidateClears = true;
                                    refineCandidate = true;
                                }
                            }
                            if (!candidateClears || candidateExcess >= currentExcess) break;
                            if (refineCandidate)
                            {
                                // Keep the same bracket when its sample crosses the shell tolerance.
                                double target = Math.Max(shellTolerance, candidateExcess);
                                double start = (target - shellTolerance) / fallbackBand;
                                // As the residual grows, shrink the arc searched toward the verified endpoint.
                                if (start < 1.0)
                                {
                                    bool Passes(Vector3d p) => Clears(p) && shellExcess(p) <= target;
                                    Vector3d nearer = start == 0.0 ? best
                                        : NormalizePushDirection(Vector3d.Lerp(best, candidate, start), best);
                                    candidate = start > 0.0 && Passes(End(nearer)) ? nearer : Refine(nearer, candidate, Passes);
                                    candidateExcess = shellExcess(End(candidate));
                                }
                            }
                            best = candidate;
                            currentExcess = candidateExcess;
                        }
                        if (shellStrength < 1.0 && currentExcess < baseExcess)
                        {
                            Vector3d blended = ClearHead(NormalizePushDirection(Vector3d.Lerp(initial, best, shellStrength)));
                            Vector3d endpoint = End(blended);
                            best = Clears(endpoint) && shellExcess(endpoint) < baseExcess ? blended : initial;
                        }
                    }
                    result[i] = End(best);
                    if(cfg.RealHead!=null)result[i]=ProjectOutsideRealHead(result[i],cfg,margin);
                    previous = best;
                }
            }
            else
            {
                for (int iter = 0; iter < iterations; iter++)
                {
                    for (int i = startIdx; i < n; i++)
                    {
                        SdfSample s = Eval(result[i], cfg);
                        if (s.Distance < margin)
                            result[i] += s.Gradient * (margin - s.Distance);
                    }
                }
            }

            // Final safety push for any residual (a few iterations of the sweep can stop just short)
            for (int i = startIdx; i < n; i++)
            {
                SdfSample s = Eval(result[i], cfg);
                if (s.Distance < margin)
                    result[i] += s.Gradient * (margin - s.Distance);
                if (cfg.RealHead != null) result[i] = ProjectOutsideRealHead(result[i], cfg, margin);
            }

            return result;
        }
    }
}
