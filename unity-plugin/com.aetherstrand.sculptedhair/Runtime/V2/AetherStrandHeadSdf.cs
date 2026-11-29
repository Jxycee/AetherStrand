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
            bool lockRoot = true)
        {
            int n = points.Length;
            var result = new Vector3[n];
            Array.Copy(points, result, n);
            if (n == 0) return result;

            var restLengths = new float[Mathf.Max(0, n - 1)];
            for (int i = 0; i < n - 1; i++)
                restLengths[i] = Vector3.Distance(result[i], result[i + 1]);

            int startIdx = lockRoot ? 1 : 0;

            for (int iter = 0; iter < iterations; iter++)
            {
                for (int i = startIdx; i < n; i++)
                {
                    SdfSample s = Eval(result[i], cfg);
                    if (s.Distance < margin)
                        result[i] += s.Gradient * (margin - s.Distance);
                }

                if (preserveSegmentLengths && n > 1)
                {
                    for (int i = 0; i < n - 1; i++)
                    {
                        Vector3 delta = result[i + 1] - result[i];
                        float dist = delta.magnitude;
                        if (dist > 1e-8f)
                            result[i + 1] = result[i] + delta * (restLengths[i] / dist);
                    }
                }
            }

            // Final safety push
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
