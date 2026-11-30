using System;
using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// AetherStrand 2.0 — Analytical Head / Jaw / Neck / Ear SDF (AET-23).
    /// Mirrors `headSdf.ts` within float32 tolerance. Pushes spline control points smoothly outside
    /// the head, steep forehead (AET-22), jaw, neck, and ears before meshing.
    /// </summary>
    [Serializable]
    public struct EllipsoidPrimitive
    {
        public Vector3 Center;
        public Vector3 Radii;
    }

    [Serializable]
    public struct CapsulePrimitive
    {
        public Vector3 A;
        public Vector3 B;
        public float Radius;
    }

    [Serializable]
    public struct HeadSdfConfig
    {
        public EllipsoidPrimitive Cranium;
        public EllipsoidPrimitive Jaw;
        public CapsulePrimitive Neck;
        public CapsulePrimitive EarLeft;
        public CapsulePrimitive EarRight;
        public float SmoothK;

        public static HeadSdfConfig DefaultWebBust()
        {
            return new HeadSdfConfig
            {
                Cranium = new EllipsoidPrimitive { Center = new Vector3(0f, 0.445f, -0.015f), Radii = new Vector3(0.265f, 0.295f, 0.300f) },
                Jaw = new EllipsoidPrimitive { Center = new Vector3(0f, 0.205f, 0.055f), Radii = new Vector3(0.175f, 0.205f, 0.200f) },
                Neck = new CapsulePrimitive { A = new Vector3(0f, 0.240f, -0.045f), B = new Vector3(0f, -0.080f, -0.065f), Radius = 0.135f },
                EarLeft = new CapsulePrimitive { A = new Vector3(-0.265f, 0.395f, -0.025f), B = new Vector3(-0.260f, 0.305f, -0.035f), Radius = 0.042f },
                EarRight = new CapsulePrimitive { A = new Vector3(0.265f, 0.395f, -0.025f), B = new Vector3(0.260f, 0.305f, -0.035f), Radius = 0.042f },
                SmoothK = 0.045f
            };
        }
    }

    public struct SdfSample
    {
        public float Distance;
        public Vector3 Gradient;
    }

    public static class AetherStrandHeadSdf
    {
        public static float SdfEllipsoid(Vector3 p, EllipsoidPrimitive e)
        {
            Vector3 q = p - e.Center;
            float rx = Mathf.Max(e.Radii.x, 1e-5f);
            float ry = Mathf.Max(e.Radii.y, 1e-5f);
            float rz = Mathf.Max(e.Radii.z, 1e-5f);

            float k0 = new Vector3(q.x / rx, q.y / ry, q.z / rz).magnitude;
            if (k0 < 1e-8f) return -Mathf.Min(rx, Mathf.Min(ry, rz));
            float k1 = new Vector3(q.x / (rx * rx), q.y / (ry * ry), q.z / (rz * rz)).magnitude;
            return (k0 * (k0 - 1f)) / Mathf.Max(k1, 1e-8f);
        }

        public static float SdfCapsule(Vector3 p, CapsulePrimitive c)
        {
            Vector3 pa = p - c.A;
            Vector3 ba = c.B - c.A;
            float baDot = Vector3.Dot(ba, ba);
            float h = baDot > 1e-10f ? Mathf.Clamp01(Vector3.Dot(pa, ba) / baDot) : 0f;
            return (pa - ba * h).magnitude - c.Radius;
        }

        public static float SminPoly(float a, float b, float k)
        {
            if (k <= 1e-6f) return Mathf.Min(a, b);
            float h = Mathf.Max(k - Mathf.Abs(a - b), 0f) / k;
            return Mathf.Min(a, b) - h * h * k * 0.25f;
        }

        public static float EvalDistance(Vector3 p, in HeadSdfConfig cfg)
        {
            float d = SminPoly(SdfEllipsoid(p, cfg.Cranium), SdfEllipsoid(p, cfg.Jaw), cfg.SmoothK);
            d = SminPoly(d, SdfCapsule(p, cfg.Neck), cfg.SmoothK);
            d = SminPoly(d, SdfCapsule(p, cfg.EarLeft), cfg.SmoothK * 0.5f);
            d = SminPoly(d, SdfCapsule(p, cfg.EarRight), cfg.SmoothK * 0.5f);
            return d;
        }

        public static SdfSample Eval(Vector3 p, in HeadSdfConfig cfg, float eps = 1e-4f)
        {
            float d = EvalDistance(p, cfg);
            float gx = EvalDistance(new Vector3(p.x + eps, p.y, p.z), cfg) - EvalDistance(new Vector3(p.x - eps, p.y, p.z), cfg);
            float gy = EvalDistance(new Vector3(p.x, p.y + eps, p.z), cfg) - EvalDistance(new Vector3(p.x, p.y - eps, p.z), cfg);
            float gz = EvalDistance(new Vector3(p.x, p.y, p.z + eps), cfg) - EvalDistance(new Vector3(p.x, p.y, p.z - eps), cfg);

            var g = new Vector3(gx, gy, gz);
            float len = g.magnitude;
            return new SdfSample
            {
                Distance = d,
                Gradient = len > 1e-8f ? g / len : Vector3.up
            };
        }

        private static readonly Vector3[] PushDirections = BuildPushDirections();

        private static Vector3[] BuildPushDirections()
        {
            var directions = new Vector3[128];
            for (int j = 0; j < directions.Length; j++)
            {
                double y = (2 * j + 1.0) / directions.Length - 1.0;
                double radius = Math.Sqrt(1.0 - y * y);
                double angle = j * 2.39996323;
                directions[j] = new Vector3((float)(radius * Math.Cos(angle)), (float)y, (float)(radius * Math.Sin(angle)));
            }
            return directions;
        }

        public static Vector3[] PushSplineOutside(
            Vector3[] points,
            in HeadSdfConfig cfg,
            float margin = 0.008f,
            int iterations = 3,
            bool preserveSegmentLengths = true,
            bool lockRoot = true,
            Func<Vector3, float> shellExcess = null,
            float shellStrength = 1f)
        {
            int n = points.Length;
            var result = new Vector3[n];
            Array.Copy(points, result, n);
            if (n == 0) return result;

            int startIdx = lockRoot ? 1 : 0;

            if (preserveSegmentLengths && n > 1)
            {
                int steps = Mathf.Max(8, iterations * 2);
                // The root is pushed until it clears the margin: one linear step can stop short where the
                // SDF is not a true distance (smooth unions, ellipsoids), and a root left inside leaves its
                // first segment no direction that clears the margin, so the final push squashed it
                // (0.5 mm, a 70 deg kink).
                if (!lockRoot)
                {
                    for (int k = 0; k < steps; k++)
                    {
                        SdfSample s0 = Eval(result[0], cfg, 0.0005f);
                        if (s0.Distance >= margin) break;
                        result[0] += s0.Gradient * (margin - s0.Distance);
                    }
                }
                HeadSdfConfig head = cfg;
                Vector3 previous = default;
                for (int i = 1; i < n; i++)
                {
                    Vector3 dir = points[i] - points[i - 1];
                    float rest = dir.magnitude;
                    if (rest <= 1e-8f) { result[i] = result[i - 1]; continue; }
                    dir /= rest;
                    dir -= previous * (2f * Mathf.Min(0f, Vector3.Dot(dir, previous)));
                    Vector3 pivot = result[i - 1];
                    Vector3 End(Vector3 d) => pivot + d * rest;
                    // Refine verified brackets to an endpoint tolerance in preset units.
                    Vector3 Refine(Vector3 bad, Vector3 good, Func<Vector3, bool> passes)
                    {
                        for (int k = 0; k < 32 && (good - bad).magnitude * rest > 1e-8f; k++)
                        {
                            Vector3 sum = bad + good;
                            float len = sum.magnitude;
                            if (len < 1e-6f) break;
                            Vector3 mid = sum / len;
                            if (passes(End(mid))) good = mid; else bad = mid;
                        }
                        return good;
                    }
                    Vector3 Forward(Vector3 d) =>
                        (d + previous * Mathf.Max(0f, 1e-4f - Vector3.Dot(d, previous))).normalized;
                    bool Clears(Vector3 p) => EvalDistance(p, head) >= margin;
                    Vector3 ClearHead(Vector3 preferred)
                    {
                        if (Clears(End(preferred))) return preferred;
                        Vector3 normal = Forward(Eval(End(preferred), head, 0.001f).Gradient);
                        if (Clears(End(normal)) && (normal + preferred).magnitude > 1e-6f)
                            return Refine(preferred, normal, Clears);

                        // Concavity or locked, embedded root: compare refined forward arcs.
                        Vector3 closest = normal;
                        float bestTurn = float.PositiveInfinity;
                        float distance = EvalDistance(End(normal), head);
                        foreach (Vector3 d in PushDirections)
                        {
                            if (Vector3.Dot(d, previous) < 0f) continue;
                            float sdf = EvalDistance(End(d), head);
                            if (sdf >= margin)
                            {
                                Vector3 edge = Refine(preferred, d, Clears);
                                float turn = (edge - preferred).magnitude;
                                if (turn < bestTurn) { bestTurn = turn; closest = edge; }
                            }
                            else if (float.IsPositiveInfinity(bestTurn) && sdf > distance)
                            {
                                distance = sdf;
                                closest = d;
                            }
                        }
                        return closest;
                    }
                    Vector3 best = ClearHead(dir);
                    if (shellExcess != null && shellStrength > 0f && shellExcess(End(best)) > 1e-7f)
                    {
                        Vector3 initial = best;
                        float band = 0.02f * rest; // clearance falloff in endpoint units
                        bool hasPrevious = previous.sqrMagnitude > 0f;
                        bool Inside(Vector3 p) => shellExcess(p) <= 1e-7f;
                        for (int pass = 0; pass < 3; pass++)
                        {
                            float excess = shellExcess(End(best)) - 1e-7f;
                            if (excess <= 0f) break;
                            // Average inward bearings with continuous clearance and turn weights.
                            Vector3 sum = best * 1e-6f;
                            foreach (Vector3 d in PushDirections)
                            {
                                Vector3 p = End(d);
                                float remaining = Mathf.Max(0f, shellExcess(p) - 1e-7f);
                                float gain = excess - remaining;
                                if (gain <= 0f) continue;
                                float room = Mathf.Max(0f, EvalDistance(p, head) - margin);
                                float front = hasPrevious ? Mathf.Max(0f, Vector3.Dot(previous, d)) : 1f;
                                float weight = gain / (gain + band) * room / (room + band) * front / (front + 0.1f)
                                    * (float)Math.Exp(-6f * (1f - Vector3.Dot(best, d)) - remaining / band);
                                sum += d * weight;
                            }
                            float magnitude = sum.magnitude;
                            if (magnitude < 1e-12f) break;
                            Vector3 goal = sum / magnitude;
                            if (Inside(End(goal))) goal = Refine(best, goal, Inside);
                            best = ClearHead(goal);
                        }
                        if (shellStrength < 1f) best = ClearHead(Vector3.Lerp(initial, best, shellStrength).normalized);
                    }
                    result[i] = End(best);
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
            }

            return result;
        }
    }
}
