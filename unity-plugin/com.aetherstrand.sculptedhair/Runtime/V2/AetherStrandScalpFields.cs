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
        public Vector3d Center;
        public Vector3d Radii;
        public double PhiMin;
        public double PhiMax;

        public static ScalpSurfaceConfig DefaultWebBust()
        {
            return new ScalpSurfaceConfig
            {
                Center = new Vector3d(0.0, 0.445, -0.015),
                Radii = new Vector3d(0.265, 0.295, 0.300),
                PhiMin = -0.18 * Math.PI,
                PhiMax = 0.485 * Math.PI
            };
        }
    }

    public struct ScalpSurfacePoint
    {
        public Vector3d Position;
        public Vector3d Normal;
        public Vector3d TangentU;
        public Vector3d TangentV;
        public double CosElevation;
    }

    [Serializable]
    public sealed class ScalpFieldGrid2D
    {
        public int Width;
        public int Height;
        public double[] FlowX;
        public double[] FlowY;
        public double[] Length;
        public double[] Lift;
        public double[] ClumpDensity;
        public double[] FollicleMask;
    }

    public struct ScalpFieldSample
    {
        public double FlowX;
        public double FlowY;
        public double Length;
        public double Lift;
        public double ClumpDensity;
        public double FollicleMask;
    }

    [Serializable]
    public sealed class GuideShellGrid
    {
        public int Width;
        public int Height;
        public double[] MaxOffset;
        [Range(0.0f, 1.0f)] public double ClampStrength = 1.0;
        /// <summary>The shell covers only the scalp: points below the scalp's lowest ring (elevation &lt; PhiMin) are not
        /// clamped, so long hair hangs free below the head. Mirrors GuideShellGrid.scalpOnly.</summary>
        public bool ScalpOnly;
    }

    public struct GuideShellClampResult
    {
        public Vector3d Point;
        public bool Clamped;
        public double Excess;
    }

    public static class AetherStrandScalpFields
    {
        private static double Wrap01(double v)
        {
            double m = v - Math.Floor(v);
            return m < 0.0 ? m + 1.0 : m;
        }

        /// <summary>
        /// Evaluates 3D scalp position, outward unit normal, and right-handed orthonormal tangent frame
        /// (TangentU, TangentV, Normal) at canonical scalp coordinates (u, v) in [0, 1]^2.
        /// </summary>
        public static ScalpSurfacePoint EvalScalpSurface(double u, double v, in ScalpSurfaceConfig cfg)
        {
            double uWrap = Wrap01(u);
            double vClamp = Mathd.Clamp01(v);

            double azimuth = (uWrap - 0.5) * 2.0 * Math.PI;
            double elevation = cfg.PhiMin + vClamp * (cfg.PhiMax - cfg.PhiMin);

            double cosEl = Math.Cos(elevation);
            double sinEl = Math.Sin(elevation);
            double sinAz = Math.Sin(azimuth);
            double cosAz = Math.Cos(azimuth);

            double dx = cosEl * sinAz;
            double dy = sinEl;
            double dz = cosEl * cosAz;

            double rx = Math.Max(cfg.Radii.x, 1e-5);
            double ry = Math.Max(cfg.Radii.y, 1e-5);
            double rz = Math.Max(cfg.Radii.z, 1e-5);

            var position = new Vector3d(
                cfg.Center.x + rx * dx,
                cfg.Center.y + ry * dy,
                cfg.Center.z + rz * dz
            );

            Vector3d normal = new Vector3d(dx / rx, dy / ry, dz / rz).Normalized;

            var rawTu = new Vector3d(rx * cosAz, 0.0, -rz * sinAz);
            Vector3d tangentU = (rawTu - normal * Vector3d.Dot(rawTu, normal)).Normalized;
            Vector3d tangentV = Vector3d.Cross(normal, tangentU).Normalized;

            return new ScalpSurfacePoint
            {
                Position = position,
                Normal = normal,
                TangentU = tangentU,
                TangentV = tangentV,
                CosElevation = Math.Max(cosEl, 1e-4)
            };
        }

        /// <summary>
        /// Projects any 3D point onto canonical scalp coordinates (u, v) in [0, 1]^2.
        /// </summary>
        /// <summary>Elevation band (radians) above PhiMin over which a ScalpOnly shell fades from off to full.</summary>
        public const double ScalpOnlyFadeBand = 0.2;

        private static double Smoothstep01(double x)
        {
            double t = Math.Max(0.0, Math.Min(1.0, x));
            return t * t * (3.0 - 2.0 * t);
        }

        /// <summary>Elevation (radians, unclamped) of a point on the scalp ellipsoid's normalised sphere, as
        /// WorldToScalpUv measures it. Mirrors scalpElevation.</summary>
        public static double ScalpElevation(Vector3d p, in ScalpSurfaceConfig cfg)
        {
            var q = new Vector3d(
                (p.x - cfg.Center.x) / Math.Max(cfg.Radii.x, 1e-5),
                (p.y - cfg.Center.y) / Math.Max(cfg.Radii.y, 1e-5),
                (p.z - cfg.Center.z) / Math.Max(cfg.Radii.z, 1e-5));
            double r = q.Length;
            return r < 1e-8 ? Math.PI / 2 : Math.Asin(Math.Clamp(q.y / r, -1.0, 1.0));
        }

        public static Vector2d WorldToScalpUv(Vector3d p, in ScalpSurfaceConfig cfg)
        {
            double rx = Math.Max(cfg.Radii.x, 1e-5);
            double ry = Math.Max(cfg.Radii.y, 1e-5);
            double rz = Math.Max(cfg.Radii.z, 1e-5);

            var q = new Vector3d(
                (p.x - cfg.Center.x) / rx,
                (p.y - cfg.Center.y) / ry,
                (p.z - cfg.Center.z) / rz
            );
            double r = q.Length;
            if (r < 1e-8) return new Vector2d(0.5, 1.0);

            double dx = q.x / r;
            double dy = Math.Clamp(q.y / r, -1.0, 1.0);
            double dz = q.z / r;

            double elevation = Math.Asin(dy);
            double azimuth = Math.Atan2(dx, dz);

            double u = Wrap01(azimuth / (2.0 * Math.PI) + 0.5);
            double phiSpan = Math.Max(cfg.PhiMax - cfg.PhiMin, 1e-5);
            double v = Mathd.Clamp01((elevation - cfg.PhiMin) / phiSpan);

            return new Vector2d(u, v);
        }

        /// <summary>
        /// Periodic-U, clamped-V bilinear interpolation on a flat row-major grid.
        /// </summary>
        public static double SampleGridBilinear(double[] data, int width, int height, double u, double v)
        {
            if (data == null || width <= 0 || height <= 0 || data.Length < width * height)
                return 0.0;

            double uWrap = Wrap01(u);
            double vClamp = Mathd.Clamp01(v);

            double fx = uWrap * width;
            int x0 = ((int)Math.Floor(fx)) % width;
            int x1 = (x0 + 1) % width;
            double tx = fx - Math.Floor(fx);

            double fy = vClamp * (height - 1);
            int y0 = Math.Min(height - 1, (int)Math.Floor(fy));
            int y1 = Math.Min(height - 1, y0 + 1);
            double ty = fy - y0;

            double v00 = data[y0 * width + x0];
            double v10 = data[y0 * width + x1];
            double v01 = data[y1 * width + x0];
            double v11 = data[y1 * width + x1];

            double a = v00 + (v10 - v00) * tx;
            double b = v01 + (v11 - v01) * tx;
            return a + (b - a) * ty;
        }

        /// <summary>
        /// Samples all 6 continuous scalp fields at canonical (u, v).
        /// </summary>
        public static ScalpFieldSample SampleScalpFields(ScalpFieldGrid2D grid, double u, double v)
        {
            int w = grid.Width;
            int h = grid.Height;
            return new ScalpFieldSample
            {
                FlowX = SampleGridBilinear(grid.FlowX, w, h, u, v),
                FlowY = SampleGridBilinear(grid.FlowY, w, h, u, v),
                Length = Math.Max(0.0, SampleGridBilinear(grid.Length, w, h, u, v)),
                Lift = Mathd.Clamp01(SampleGridBilinear(grid.Lift, w, h, u, v)),
                ClumpDensity = Mathd.Clamp01(SampleGridBilinear(grid.ClumpDensity, w, h, u, v)),
                FollicleMask = Mathd.Clamp01(SampleGridBilinear(grid.FollicleMask, w, h, u, v))
            };
        }

        public static double SampleGuideShell(GuideShellGrid shell, double u, double v)
        {
            return Math.Max(0.0, SampleGridBilinear(shell.MaxOffset, shell.Width, shell.Height, u, v));
        }

        public static GuideShellGrid SmoothGuideShell(GuideShellGrid shell, int passes = 2)
        {
            int w = shell.Width;
            int h = shell.Height;
            var curr = new double[w * h];
            Array.Copy(shell.MaxOffset, curr, w * h);
            var next = new double[w * h];

            for (int pass = 0; pass < passes; pass++)
            {
                for (int y = 0; y < h; y++)
                {
                    int ym = Math.Max(0, y - 1);
                    int yp = Math.Min(h - 1, y + 1);
                    for (int x = 0; x < w; x++)
                    {
                        int xm = (x - 1 + w) % w;
                        int xp = (x + 1) % w;
                        double sum =
                            curr[y * w + x] * 4.0 +
                            curr[y * w + xm] * 2.0 +
                            curr[y * w + xp] * 2.0 +
                            curr[ym * w + x] * 2.0 +
                            curr[yp * w + x] * 2.0 +
                            curr[ym * w + xm] +
                            curr[ym * w + xp] +
                            curr[yp * w + xm] +
                            curr[yp * w + xp];
                        next[y * w + x] = sum / 16.0;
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
                ClampStrength = shell.ClampStrength,
                ScalpOnly = shell.ScalpOnly
            };
        }

        public static GuideShellClampResult ClampPointToGuideShell(
            Vector3d point,
            in ScalpSurfaceConfig surface,
            GuideShellGrid shell,
            double? strengthOverride = null)
        {
            // ScalpOnly: the shell fades out over ScalpOnlyFadeBand radians above the lowest ring (mirrors clampPointToGuideShell).
            double fade = shell.ScalpOnly ? Smoothstep01((ScalpElevation(point, surface) - surface.PhiMin) / ScalpOnlyFadeBand) : 1.0;
            if (fade <= 0.0)
                return new GuideShellClampResult { Point = point, Clamped = false, Excess = 0.0 };
            Vector2d uv = WorldToScalpUv(point, surface);
            ScalpSurfacePoint sp = EvalScalpSurface(uv.x, uv.y, surface);

            double radialHeight = Vector3d.Dot(point - sp.Position, sp.Normal);
            double maxH = SampleGuideShell(shell, uv.x, uv.y);

            if (radialHeight <= maxH)
            {
                return new GuideShellClampResult
                {
                    Point = point,
                    Clamped = false,
                    Excess = 0.0
                };
            }

            double strength = Mathd.Clamp01(strengthOverride ?? shell.ClampStrength);
            double excess = (radialHeight - maxH) * fade;
            double pull = excess * strength;

            return new GuideShellClampResult
            {
                Point = point - sp.Normal * pull,
                Clamped = strength > 0.0,
                Excess = excess
            };
        }

        public static Vector3d[] ClampSplineToGuideShell(
            Vector3d[] points,
            in ScalpSurfaceConfig surface,
            GuideShellGrid shell,
            out int clampedCount,
            bool lockRoot = true)
        {
            int n = points.Length;
            var result = new Vector3d[n];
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
