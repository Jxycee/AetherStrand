using System;
using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// AetherStrand 2.0 — Canonical 2D Scalp-UV Parameterization &amp; Guide-Shell (AET-27).
    /// Mirrors `scalpFields.ts` within float32 tolerance. Replaces hard-coded zone boundaries with continuous
    /// bilinear-sampled 2D fields over (u, v) in [0, 1]^2 and a smooth macro Guide-Shell constraint.
    /// Clean-room, IP-free, deterministic.
    /// </summary>
    [Serializable]
    public struct ScalpSurfaceConfig
    {
        public Vector3 Center;
        public Vector3 Radii;
        public float PhiMin;
        public float PhiMax;

        public static ScalpSurfaceConfig DefaultWebBust()
        {
            return new ScalpSurfaceConfig
            {
                Center = new Vector3(0f, 0.445f, -0.015f),
                Radii = new Vector3(0.265f, 0.295f, 0.300f),
                PhiMin = -0.18f * Mathf.PI,
                PhiMax = 0.485f * Mathf.PI
            };
        }
    }

    public struct ScalpSurfacePoint
    {
        public Vector3 Position;
        public Vector3 Normal;
        public Vector3 TangentU;
        public Vector3 TangentV;
        public float CosElevation;
    }

    [Serializable]
    public sealed class ScalpFieldGrid2D
    {
        public int Width;
        public int Height;
        public float[] FlowX;
        public float[] FlowY;
        public float[] Length;
        public float[] Lift;
        public float[] ClumpDensity;
        public float[] FollicleMask;
    }

    public struct ScalpFieldSample
    {
        public float FlowX;
        public float FlowY;
        public float Length;
        public float Lift;
        public float ClumpDensity;
        public float FollicleMask;
    }

    [Serializable]
    public sealed class GuideShellGrid
    {
        public int Width;
        public int Height;
        public float[] MaxOffset;
        [Range(0f, 1f)] public float ClampStrength = 1f;
    }

    public struct GuideShellClampResult
    {
        public Vector3 Point;
        public bool Clamped;
        public float Excess;
    }

    public static class AetherStrandScalpFields
    {
        private static float Wrap01(float v)
        {
            float m = v - Mathf.Floor(v);
            return m < 0f ? m + 1f : m;
        }

        private static Vector3 SafeNormalize(Vector3 v)
        {
            float len = v.magnitude;
            return len > 1e-8f ? v / len : Vector3.up;
        }

        /// <summary>
        /// Evaluates 3D scalp position, outward unit normal, and right-handed orthonormal tangent frame
        /// (TangentU, TangentV, Normal) at canonical scalp coordinates (u, v) in [0, 1]^2.
        /// </summary>
        public static ScalpSurfacePoint EvalScalpSurface(float u, float v, in ScalpSurfaceConfig cfg)
        {
            float uWrap = Wrap01(u);
            float vClamp = Mathf.Clamp01(v);

            float azimuth = (uWrap - 0.5f) * 2f * Mathf.PI;
            float elevation = cfg.PhiMin + vClamp * (cfg.PhiMax - cfg.PhiMin);

            float cosEl = Mathf.Cos(elevation);
            float sinEl = Mathf.Sin(elevation);
            float sinAz = Mathf.Sin(azimuth);
            float cosAz = Mathf.Cos(azimuth);

            float dx = cosEl * sinAz;
            float dy = sinEl;
            float dz = cosEl * cosAz;

            float rx = Mathf.Max(cfg.Radii.x, 1e-5f);
            float ry = Mathf.Max(cfg.Radii.y, 1e-5f);
            float rz = Mathf.Max(cfg.Radii.z, 1e-5f);

            var position = new Vector3(
                cfg.Center.x + rx * dx,
                cfg.Center.y + ry * dy,
                cfg.Center.z + rz * dz
            );

            Vector3 normal = SafeNormalize(new Vector3(dx / rx, dy / ry, dz / rz));

            var rawTu = new Vector3(rx * cosAz, 0f, -rz * sinAz);
            Vector3 tangentU = SafeNormalize(rawTu - normal * Vector3.Dot(rawTu, normal));
            Vector3 tangentV = SafeNormalize(Vector3.Cross(normal, tangentU));

            return new ScalpSurfacePoint
            {
                Position = position,
                Normal = normal,
                TangentU = tangentU,
                TangentV = tangentV,
                CosElevation = Mathf.Max(cosEl, 1e-4f)
            };
        }

        /// <summary>
        /// Projects any 3D point onto canonical scalp coordinates (u, v) in [0, 1]^2.
        /// </summary>
        public static Vector2 WorldToScalpUv(Vector3 p, in ScalpSurfaceConfig cfg)
        {
            float rx = Mathf.Max(cfg.Radii.x, 1e-5f);
            float ry = Mathf.Max(cfg.Radii.y, 1e-5f);
            float rz = Mathf.Max(cfg.Radii.z, 1e-5f);

            var q = new Vector3(
                (p.x - cfg.Center.x) / rx,
                (p.y - cfg.Center.y) / ry,
                (p.z - cfg.Center.z) / rz
            );
            float r = q.magnitude;
            if (r < 1e-8f) return new Vector2(0.5f, 1f);

            float dx = q.x / r;
            float dy = Mathf.Clamp(q.y / r, -1f, 1f);
            float dz = q.z / r;

            float elevation = Mathf.Asin(dy);
            float azimuth = Mathf.Atan2(dx, dz);

            float u = Wrap01(azimuth / (2f * Mathf.PI) + 0.5f);
            float phiSpan = Mathf.Max(cfg.PhiMax - cfg.PhiMin, 1e-5f);
            float v = Mathf.Clamp01((elevation - cfg.PhiMin) / phiSpan);

            return new Vector2(u, v);
        }

        /// <summary>
        /// Periodic-U, clamped-V bilinear interpolation on a flat row-major grid.
        /// </summary>
        public static float SampleGridBilinear(float[] data, int width, int height, float u, float v)
        {
            if (data == null || width <= 0 || height <= 0 || data.Length < width * height)
                return 0f;

            float uWrap = Wrap01(u);
            float vClamp = Mathf.Clamp01(v);

            float fx = uWrap * width;
            int x0 = ((int)Mathf.Floor(fx)) % width;
            int x1 = (x0 + 1) % width;
            float tx = fx - Mathf.Floor(fx);

            float fy = vClamp * (height - 1);
            int y0 = Mathf.Min(height - 1, (int)Mathf.Floor(fy));
            int y1 = Mathf.Min(height - 1, y0 + 1);
            float ty = fy - y0;

            float v00 = data[y0 * width + x0];
            float v10 = data[y0 * width + x1];
            float v01 = data[y1 * width + x0];
            float v11 = data[y1 * width + x1];

            float a = v00 + (v10 - v00) * tx;
            float b = v01 + (v11 - v01) * tx;
            return a + (b - a) * ty;
        }

        /// <summary>
        /// Samples all 6 continuous scalp fields at canonical (u, v).
        /// </summary>
        public static ScalpFieldSample SampleScalpFields(ScalpFieldGrid2D grid, float u, float v)
        {
            int w = grid.Width;
            int h = grid.Height;
            return new ScalpFieldSample
            {
                FlowX = SampleGridBilinear(grid.FlowX, w, h, u, v),
                FlowY = SampleGridBilinear(grid.FlowY, w, h, u, v),
                Length = Mathf.Max(0f, SampleGridBilinear(grid.Length, w, h, u, v)),
                Lift = Mathf.Clamp01(SampleGridBilinear(grid.Lift, w, h, u, v)),
                ClumpDensity = Mathf.Clamp01(SampleGridBilinear(grid.ClumpDensity, w, h, u, v)),
                FollicleMask = Mathf.Clamp01(SampleGridBilinear(grid.FollicleMask, w, h, u, v))
            };
        }

        public static float SampleGuideShell(GuideShellGrid shell, float u, float v)
        {
            return Mathf.Max(0f, SampleGridBilinear(shell.MaxOffset, shell.Width, shell.Height, u, v));
        }

        public static GuideShellGrid SmoothGuideShell(GuideShellGrid shell, int passes = 2)
        {
            int w = shell.Width;
            int h = shell.Height;
            var curr = new float[w * h];
            Array.Copy(shell.MaxOffset, curr, w * h);
            var next = new float[w * h];

            for (int pass = 0; pass < passes; pass++)
            {
                for (int y = 0; y < h; y++)
                {
                    int ym = Mathf.Max(0, y - 1);
                    int yp = Mathf.Min(h - 1, y + 1);
                    for (int x = 0; x < w; x++)
                    {
                        int xm = (x - 1 + w) % w;
                        int xp = (x + 1) % w;
                        float sum =
                            curr[y * w + x] * 4f +
                            curr[y * w + xm] * 2f +
                            curr[y * w + xp] * 2f +
                            curr[ym * w + x] * 2f +
                            curr[yp * w + x] * 2f +
                            curr[ym * w + xm] +
                            curr[ym * w + xp] +
                            curr[yp * w + xm] +
                            curr[yp * w + xp];
                        next[y * w + x] = sum / 16f;
                    }
                }
                var tmp = curr;
                curr = next;
                next = tmp;
            }

            return new GuideShellGrid
            {
                Width = w,
                Height = h,
                MaxOffset = curr,
                ClampStrength = shell.ClampStrength
            };
        }

        public static GuideShellClampResult ClampPointToGuideShell(
            Vector3 point,
            in ScalpSurfaceConfig surface,
            GuideShellGrid shell,
            float? strengthOverride = null)
        {
            Vector2 uv = WorldToScalpUv(point, surface);
            ScalpSurfacePoint sp = EvalScalpSurface(uv.x, uv.y, surface);

            float radialHeight = Vector3.Dot(point - sp.Position, sp.Normal);
            float maxH = SampleGuideShell(shell, uv.x, uv.y);

            if (radialHeight <= maxH)
            {
                return new GuideShellClampResult
                {
                    Point = point,
                    Clamped = false,
                    Excess = 0f
                };
            }

            float strength = Mathf.Clamp01(strengthOverride ?? shell.ClampStrength);
            float excess = radialHeight - maxH;
            float pull = excess * strength;

            return new GuideShellClampResult
            {
                Point = point - sp.Normal * pull,
                Clamped = strength > 0f,
                Excess = excess
            };
        }

        public static Vector3[] ClampSplineToGuideShell(
            Vector3[] points,
            in ScalpSurfaceConfig surface,
            GuideShellGrid shell,
            out int clampedCount,
            bool lockRoot = true)
        {
            int n = points.Length;
            var result = new Vector3[n];
            clampedCount = 0;

            for (int i = 0; i < n; i++)
            {
                if (lockRoot && i == 0)
                {
                    result[i] = points[i];
                    continue;
                }
                GuideShellClampResult res = ClampPointToGuideShell(points[i], surface, shell);
                result[i] = res.Point;
                if (res.Clamped) clampedCount++;
            }

            return result;
        }
    }
}
