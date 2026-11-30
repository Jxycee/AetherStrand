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
                        SdfSample s0 = Eval(result[0], cfg);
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
                    float limit = 1e-6f + (shellExcess != null && shellStrength < 1f ? shellExcess(points[i]) : 0f);
                    int Rank(Vector3 d)
                    {
                        Vector3 p = End(d);
                        if (EvalDistance(p, head) < margin) return 0;
                        bool forward = Vector3.Dot(d, previous) >= 0f;
                        bool inside = shellExcess == null || shellExcess(p) <= limit;
                        return 1 + (forward ? 2 : 0) + (inside ? 1 : 0);
                    }
                    Vector3 best = dir;
                    int initialRank = Rank(dir);
                    int priority = initialRank;
                    if (priority < 4)
                    {
                        void Consider(Vector3 d)
                        {
                            int r = Rank(d);
                            if (r > priority || (r == priority && Vector3.Dot(d, dir) > Vector3.Dot(best, dir)))
                            {
                                best = d;
                                priority = r;
                            }
                        }
                        Vector3 grad = Eval(End(dir), head, 0.001f).Gradient;
                        Consider(initialRank == 0 ? grad : grad * -1f);
                        if (priority < 4 && previous.sqrMagnitude > 0f) Consider(previous);
                        if (priority < 4)
                        {
                            Vector3 normal = Eval(pivot, head, 0.001f).Gradient;
                            Consider(normal);
                            Consider(normal * -1f);
                        }
                        if (priority < 4)
                        {
                            for (int j = 0; j < 128; j++)
                            {
                                float y = (2 * j + 1) / 128f - 1f;
                                float radius = Mathf.Sqrt(1f - y * y);
                                float angle = j * 2.39996323f;
                                Consider(new Vector3(radius * Mathf.Cos(angle), y, radius * Mathf.Sin(angle)));
                            }
                        }
                        if (priority > initialRank)
                        {
                            Vector3 bad = dir;
                            for (int k = 0; k < 32 && (best - bad).magnitude * rest > 1e-7f; k++)
                            {
                                Vector3 sum = best + bad;
                                float sumLength = sum.magnitude;
                                if (sumLength < 1e-6f) break;
                                Vector3 mid = sum / sumLength;
                                if (Rank(mid) >= priority) best = mid; else bad = mid;
                            }
                        }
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
