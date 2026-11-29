// AetherStrand 2.0 — Milestone M2 (AET-28 & AET-7)
// Shared Follicle Distance-Field + Length Mask, Deterministic Blue-Noise /
// Variable-Radius Poisson-Disk Scalp Root Sampler, and Ear-Anchored Sideburn
// Root Placement for Unity 6 (URP 17+ / Forward+).
//
// Clean-room, deterministic (Mulberry32 PRNG), bit-exact parity with scalpSampler.ts.

using System;
using System.Collections.Generic;
using UnityEngine;

namespace AetherStrand.ShortHair
{
    public enum ScalpRegion : byte
    {
        Crown = 0,
        FadeZone = 1,
        HairlineTransition = 2,
        SideburnLeft = 3,
        SideburnRight = 4
    }

    [Serializable]
    public struct EarCapsuleLandmark
    {
        public float XAbs;
        public float YMin;
        public float YMax;
        public float ZMin;
        public float ZMax;
        public float Radius;
        public float TragusYMin;
        public float TragusYMax;

        public static EarCapsuleLandmark Default => new EarCapsuleLandmark
        {
            XAbs = 0.265f,
            YMin = 0.305f,
            YMax = 0.395f,
            ZMin = -0.035f,
            ZMax = -0.025f,
            Radius = 0.014f,
            TragusYMin = 0.330f,
            TragusYMax = 0.390f
        };
    }

    [Serializable]
    public struct BustLandmarks
    {
        public Vector3 CraniumCenter;
        public Vector3 CraniumRadii;
        public EarCapsuleLandmark EarCapsule;

        public static BustLandmarks Default => new BustLandmarks
        {
            CraniumCenter = new Vector3(0.0f, 0.445f, -0.015f),
            CraniumRadii = new Vector3(0.265f, 0.295f, 0.300f),
            EarCapsule = EarCapsuleLandmark.Default
        };
    }

    [Serializable]
    public struct FollicleFieldConfig
    {
        public float ForeheadHairlineY;
        public float TempleRecession;
        public float NapeHairlineY;
        public float HairlineFeatherMeters;
        public float FadeStartY;
        public float FadeEndY;
        public float MinLengthMm;
        public float MaxLengthMm;
        public float FadeExponent;
        [Range(0f, 1f)] public float UndercutSharpness;
        [Range(0f, 1f)] public float SideburnReach;
        public float SideburnWidthMeters;
        public float SideburnLengthMm;
        public float EarClearanceMeters;

        public static FollicleFieldConfig Default => new FollicleFieldConfig
        {
            ForeheadHairlineY = 0.565f,
            TempleRecession = 0.022f,
            NapeHairlineY = 0.295f,
            HairlineFeatherMeters = 0.024f,
            FadeStartY = 0.335f,
            FadeEndY = 0.540f,
            MinLengthMm = 0.8f,
            MaxLengthMm = 48.0f,
            FadeExponent = 1.35f,
            UndercutSharpness = 0.25f,
            SideburnReach = 0.78f,
            SideburnWidthMeters = 0.048f,
            SideburnLengthMm = 6.5f,
            EarClearanceMeters = 0.014f
        };
    }

    public struct FollicleFieldSample
    {
        public float SignedDistance;
        public float SignedDistanceEncoded;
        public float LengthMm;
        public float LengthNorm;
        public float Density;
        public float SideburnWeight;
        public float ScalpWeight;
        public float ShellWeight;
        public float CardWeight;
        public float StrandWeight;
    }

    [Serializable]
    public struct ScalpSamplerConfig
    {
        public uint Seed;
        public float MinRadiusMeters;
        public float MaxRadiusMeters;
        public int BridsonAttempts;
        public int MaxRoots;
        [Range(0f, 0.5f)] public float LengthJitterFraction;
        [Range(0f, 0.12f)] public float RootOffsetFraction;
        [Range(0f, 1f)] public float MinDensityThreshold;
        public bool EnableEarAnchoredSideburns;
        public float SideburnRadiusScale;

        public static ScalpSamplerConfig Default => new ScalpSamplerConfig
        {
            Seed = 20261127u,
            MinRadiusMeters = 0.0105f,
            MaxRadiusMeters = 0.0185f,
            BridsonAttempts = 24,
            MaxRoots = 4500,
            LengthJitterFraction = 0.22f,
            RootOffsetFraction = 0.08f,
            MinDensityThreshold = 0.08f,
            EnableEarAnchoredSideburns = true,
            SideburnRadiusScale = 0.72f
        };
    }

    public struct ScalpRootSample
    {
        public Vector2 Uv;
        public Vector3 Position;
        public Vector3 Normal;
        public Vector3 GrowthDir;
        public float SpacingRadius;
        public float LengthMm;
        public float LengthNorm;
        public float Density;
        public float SignedDistance;
        public ScalpRegion Region;
        public sbyte HairlineCardVariant; // -1, 0, or 1
        public float RandomPhase;
    }

    /// <summary>
    /// Deterministic Mulberry32 PRNG matching scalpSampler.ts and verification suite.
    /// </summary>
    public struct DeterministicRng
    {
        private uint _state;

        public DeterministicRng(uint seed)
        {
            _state = seed;
        }

        public float NextFloat()
        {
            unchecked
            {
                _state += 0x6D2B79F5u;
                uint t = (_state ^ (_state >> 15)) * (1u | _state);
                t = (t + ((t ^ (t >> 7)) * (61u | t))) ^ t;
                return (t ^ (t >> 14)) / 4294967296.0f;
            }
        }

        public float Range(float min, float max) => min + (max - min) * NextFloat();

        public int NextInt(int maxExclusive) => Mathf.Min(maxExclusive - 1, (int)(NextFloat() * maxExclusive));
    }

    public struct ScalpSurfacePoint
    {
        public Vector3 Position;
        public Vector3 Normal;
        public Vector3 TangentU;
        public Vector3 TangentV;
    }

    /// <summary>
    /// Shared Follicle Distance-Field, Length Mask, Blue-Noise Poisson-Disk Root Sampler,
    /// and Ear-Anchored Sideburn Generator (AET-28 & AET-7).
    /// </summary>
    public static class AetherStrandScalpSampler
    {
        private const float PhiMin = -0.45f * Mathf.PI;
        private const float PhiMax = 0.50f * Mathf.PI;
        private const float PhiSpan = PhiMax - PhiMin;

        private static float Smoothstep(float edge0, float edge1, float x)
        {
            float denom = edge1 - edge0;
            if (Mathf.Abs(denom) < 1e-8f) return x >= edge1 ? 1f : 0f;
            float t = Mathf.Clamp01((x - edge0) / denom);
            return t * t * (3f - 2f * t);
        }

        private static float Smin(float a, float b, float k)
        {
            float h = Mathf.Clamp01(0.5f + 0.5f * (b - a) / Mathf.Max(k, 1e-6f));
            return Mathf.Lerp(b, a, h) - k * h * (1f - h);
        }

        private static float Smax(float a, float b, float k) => -Smin(-a, -b, k);

        public static float OrganicHairlineNoise(float theta, float y)
        {
            float n1 = Mathf.Sin(theta * 7.0f + 0.85f) * Mathf.Cos(y * 19.0f - 0.4f);
            float n2 = Mathf.Sin(theta * 13.0f - 1.3f) * Mathf.Sin(y * 31.0f + 1.1f);
            float n3 = Mathf.Cos(theta * 23.0f + y * 47.0f);
            return 0.55f * n1 + 0.30f * n2 + 0.15f * n3;
        }

        public static ScalpSurfacePoint UvToScalpSurface(float u, float v, in BustLandmarks landmarks)
        {
            float uu = ((u % 1f) + 1f) % 1f;
            float vv = Mathf.Clamp01(v);
            float theta = (uu - 0.5f) * 2.0f * Mathf.PI;
            float phi = PhiMin + vv * PhiSpan;

            float cosPhi = Mathf.Cos(phi);
            float sinPhi = Mathf.Sin(phi);
            float sinTheta = Mathf.Sin(theta);
            float cosTheta = Mathf.Cos(theta);

            float dx = cosPhi * sinTheta;
            float dy = sinPhi;
            float dz = cosPhi * cosTheta;

            Vector3 c = landmarks.CraniumCenter;
            Vector3 r = landmarks.CraniumRadii;

            Vector3 pos = new Vector3(c.x + dx * r.x, c.y + dy * r.y, c.z + dz * r.z);
            Vector3 nrm = new Vector3(dx / r.x, dy / r.y, dz / r.z).normalized;
            Vector3 tanU = new Vector3(cosTheta * r.x, 0f, -sinTheta * r.z).normalized;
            Vector3 tanV = new Vector3(-sinPhi * sinTheta * r.x, cosPhi * r.y, -sinPhi * cosTheta * r.z).normalized;

            return new ScalpSurfacePoint
            {
                Position = pos,
                Normal = nrm,
                TangentU = tanU,
                TangentV = tanV
            };
        }

        public static Vector2 PositionToScalpUv(Vector3 p, in BustLandmarks landmarks)
        {
            Vector3 c = landmarks.CraniumCenter;
            Vector3 r = landmarks.CraniumRadii;
            Vector3 d = new Vector3((p.x - c.x) / r.x, (p.y - c.y) / r.y, (p.z - c.z) / r.z).normalized;
            float theta = Mathf.Atan2(d.x, d.z);
            float phi = Mathf.Asin(Mathf.Clamp(d.y, -1f, 1f));
            float u = (((theta / (2.0f * Mathf.PI)) + 0.5f) % 1f + 1f) % 1f;
            float v = Mathf.Clamp01((phi - PhiMin) / PhiSpan);
            return new Vector2(u, v);
        }

        public static float EarCapsuleSignedDistance(Vector3 p, in BustLandmarks landmarks)
        {
            EarCapsuleLandmark ear = landmarks.EarCapsule;
            float ax = Mathf.Abs(p.x);
            float cy = Mathf.Clamp(p.y, ear.YMin, ear.YMax);
            float cz = Mathf.Clamp(p.z, ear.ZMin, ear.ZMax);
            float dx = ax - ear.XAbs;
            float dy = p.y - cy;
            float dz = p.z - cz;
            return Mathf.Sqrt(dx * dx + dy * dy + dz * dz) - ear.Radius;
        }

        public static float EvaluateSideburnSdf(
            Vector3 p,
            in BustLandmarks landmarks,
            in FollicleFieldConfig config)
        {
            EarCapsuleLandmark ear = landmarks.EarCapsule;
            float ax = Mathf.Abs(p.x);

            float topY = ear.YMax + 0.055f;
            float bottomY = Mathf.Lerp(ear.TragusYMax - 0.015f, ear.YMin + 0.008f, Mathf.Clamp01(config.SideburnReach));
            float tVert = Mathf.Clamp01((p.y - bottomY) / Mathf.Max(topY - bottomY, 1e-4f));

            float zBack = ear.ZMax + ear.Radius + 0.003f;
            float localWidth = config.SideburnWidthMeters * Mathf.Lerp(0.70f, 1.05f, Mathf.Sqrt(tVert));
            float zFront = zBack + localWidth;
            float zCenter = 0.5f * (zBack + zFront);
            float zHalf = 0.5f * localWidth;

            float yCenter = 0.5f * (bottomY + topY);
            float yHalf = 0.5f * (topY - bottomY);

            float qy = Mathf.Abs(p.y - yCenter) - (yHalf - 0.008f);
            float qz = Mathf.Abs(p.z - zCenter) - (zHalf - 0.008f);
            float outsideDist = Mathf.Sqrt(Mathf.Max(qy, 0f) * Mathf.Max(qy, 0f) + Mathf.Max(qz, 0f) * Mathf.Max(qz, 0f));
            float insideDist = Mathf.Min(Mathf.Max(qy, qz), 0f);
            float boxSdf = -(outsideDist + insideDist - 0.008f);

            float lateralMask = ax - 0.165f;
            float earClearance = EarCapsuleSignedDistance(p, landmarks) - 0.004f;

            return Mathf.Min(boxSdf, Mathf.Min(lateralMask, earClearance));
        }

        public static FollicleFieldSample EvaluateFollicleFieldAtPosition(
            Vector3 p,
            in BustLandmarks landmarks,
            in FollicleFieldConfig config)
        {
            Vector3 c = landmarks.CraniumCenter;
            Vector3 r = landmarks.CraniumRadii;
            EarCapsuleLandmark ear = landmarks.EarCapsule;

            Vector3 d = new Vector3((p.x - c.x) / r.x, (p.y - c.y) / r.y, (p.z - c.z) / r.z).normalized;
            float theta = Mathf.Atan2(d.x, d.z);
            float absTheta = Mathf.Abs(theta);

            float frontWeight = Smoothstep(0.62f * Mathf.PI, 0.0f, absTheta);
            float backWeight = Smoothstep(0.48f * Mathf.PI, Mathf.PI, absTheta);

            float templeAngle = (absTheta - 0.30f * Mathf.PI) / (0.16f * Mathf.PI);
            float templeBay = Mathf.Exp(-templeAngle * templeAngle) * config.TempleRecession;

            float baseHairlineY = Mathf.Lerp(config.NapeHairlineY, config.ForeheadHairlineY, frontWeight);
            baseHairlineY += templeBay;
            baseHairlineY -= backWeight * 0.025f;

            float earDist = EarCapsuleSignedDistance(p, landmarks);
            float earArchProximity = Smoothstep(0.085f, 0.0f, Mathf.Abs(p.z - 0.5f * (ear.ZMin + ear.ZMax)))
                * Smoothstep(0.16f, 0.235f, Mathf.Abs(p.x));
            float earArchY = ear.YMax + config.EarClearanceMeters;
            baseHairlineY = Mathf.Lerp(baseHairlineY, Mathf.Max(baseHairlineY, earArchY), earArchProximity);

            float microBreakup = OrganicHairlineNoise(theta, p.y) * 0.0045f;
            float mainCranialSdf = (p.y - baseHairlineY) + microBreakup;
            mainCranialSdf = Mathf.Min(mainCranialSdf, earDist - 0.004f);

            float sideburnSdf = EvaluateSideburnSdf(p, landmarks, config);
            float signedDistance = Smax(mainCranialSdf, sideburnSdf, 0.014f);
            float sideburnWeight = Smoothstep(-0.008f, 0.012f, sideburnSdf);

            float feather = Mathf.Max(config.HairlineFeatherMeters, 1e-4f);
            float rawCoverage = Smoothstep(0.0f, feather, signedDistance);
            float porosityMod = 0.88f + 0.12f * OrganicHairlineNoise(theta * 2.1f, p.y * 2.3f);
            float density = Mathf.Clamp01(rawCoverage * Mathf.Lerp(porosityMod, 1.0f, rawCoverage));

            float fadeT = Mathf.Clamp01((p.y - config.FadeStartY) / Mathf.Max(config.FadeEndY - config.FadeStartY, 1e-4f));
            float smoothFade = Mathf.Pow(Smoothstep(0f, 1f, fadeT), config.FadeExponent);
            float sharpFade = Smoothstep(0.42f, 0.58f, fadeT);
            float blendedFade = Mathf.Lerp(smoothFade, sharpFade, Mathf.Clamp01(config.UndercutSharpness));

            float lengthMm = Mathf.Lerp(config.MinLengthMm, config.MaxLengthMm, blendedFade);
            lengthMm *= Mathf.Lerp(0.32f, 1.0f, Smoothstep(0.0f, feather * 1.4f, signedDistance));

            if (sideburnWeight > 1e-4f)
            {
                float sbBottomY = Mathf.Lerp(ear.TragusYMax - 0.010f, ear.YMin + 0.012f, Mathf.Clamp01(config.SideburnReach));
                float sbVertT = Mathf.Clamp01((p.y - sbBottomY) / Mathf.Max(ear.YMax + 0.055f - sbBottomY, 1e-4f));
                float targetSbLen = Mathf.Lerp(Mathf.Max(config.MinLengthMm, 1.4f), config.SideburnLengthMm, sbVertT);
                lengthMm = Mathf.Lerp(lengthMm, Mathf.Min(lengthMm, targetSbLen), sideburnWeight);
            }

            lengthMm = Mathf.Clamp(lengthMm, 0.0f, config.MaxLengthMm);
            float lengthNorm = config.MaxLengthMm > 1e-4f ? Mathf.Clamp01(lengthMm / config.MaxLengthMm) : 0f;

            return new FollicleFieldSample
            {
                SignedDistance = signedDistance,
                SignedDistanceEncoded = Mathf.Clamp01(0.5f + signedDistance / 0.16f),
                LengthMm = lengthMm,
                LengthNorm = lengthNorm,
                Density = density,
                SideburnWeight = sideburnWeight,
                ScalpWeight = density,
                ShellWeight = density * Smoothstep(0.6f, 2.2f, lengthMm) * (1.0f - Smoothstep(8.5f, 13.5f, lengthMm)),
                CardWeight = density * Smoothstep(3.5f, 10.0f, lengthMm),
                StrandWeight = density * Smoothstep(10.0f, 22.0f, lengthMm)
            };
        }

        public static FollicleFieldSample EvaluateFollicleFieldAtUv(
            float u,
            float v,
            in BustLandmarks landmarks,
            in FollicleFieldConfig config)
        {
            ScalpSurfacePoint surf = UvToScalpSurface(u, v, landmarks);
            return EvaluateFollicleFieldAtPosition(surf.Position, landmarks, config);
        }

        private sealed class SpatialHashGrid3D
        {
            private readonly float _cellSize;
            private readonly Dictionary<Vector3Int, List<int>> _buckets = new Dictionary<Vector3Int, List<int>>();

            public SpatialHashGrid3D(float cellSize)
            {
                _cellSize = Mathf.Max(cellSize, 1e-4f);
            }

            private Vector3Int CellCoords(Vector3 p) => new Vector3Int(
                Mathf.FloorToInt(p.x / _cellSize),
                Mathf.FloorToInt(p.y / _cellSize),
                Mathf.FloorToInt(p.z / _cellSize)
            );

            public void Insert(int index, Vector3 p)
            {
                Vector3Int key = CellCoords(p);
                if (!_buckets.TryGetValue(key, out List<int> list))
                {
                    list = new List<int>(8);
                    _buckets[key] = list;
                }
                list.Add(index);
            }

            public bool HasConflict(Vector3 p, float radius, List<ScalpRootSample> samples)
            {
                Vector3Int c = CellCoords(p);
                int span = Mathf.Max(1, Mathf.CeilToInt(radius / _cellSize));
                for (int ix = c.x - span; ix <= c.x + span; ix++)
                {
                    for (int iy = c.y - span; iy <= c.y + span; iy++)
                    {
                        for (int iz = c.z - span; iz <= c.z + span; iz++)
                        {
                            if (!_buckets.TryGetValue(new Vector3Int(ix, iy, iz), out List<int> list))
                                continue;

                            for (int i = 0; i < list.Count; i++)
                            {
                                ScalpRootSample other = samples[list[i]];
                                float minAllowed = Mathf.Min(radius, other.SpacingRadius);
                                if ((p - other.Position).sqrMagnitude < minAllowed * minAllowed)
                                    return true;
                            }
                        }
                    }
                }
                return false;
            }
        }

        private static Vector3 ComputeGrowthDirection(in ScalpSurfacePoint surf, float sideburnWeight)
        {
            Vector3 down = -surf.TangentV;
            float backSign = surf.Position.x >= 0f ? -1f : 1f;
            float backFlow = Mathf.Lerp(0.18f, 0.06f, sideburnWeight);
            return (down + surf.TangentU * (backSign * backFlow)).normalized;
        }

        private static ScalpRegion ClassifyRegion(
            Vector3 pos,
            in FollicleFieldSample field,
            in FollicleFieldConfig fieldConfig)
        {
            if (field.SideburnWeight > 0.35f)
                return pos.x < 0f ? ScalpRegion.SideburnLeft : ScalpRegion.SideburnRight;
            if (field.SignedDistance < fieldConfig.HairlineFeatherMeters * 1.15f)
                return ScalpRegion.HairlineTransition;
            if (field.LengthMm <= 10.5f)
                return ScalpRegion.FadeZone;
            return ScalpRegion.Crown;
        }

        /// <summary>
        /// Generates deterministic blue-noise / variable-radius Poisson-disk scalp roots
        /// plus ear-anchored bilateral sideburn roots (AET-7), all driven by the shared
        /// Follicle Distance-Field + Length Mask (AET-28).
        /// </summary>
        public static List<ScalpRootSample> GenerateScalpRoots(
            in BustLandmarks landmarks,
            in FollicleFieldConfig fieldConfig,
            in ScalpSamplerConfig samplerConfig)
        {
            DeterministicRng rng = new DeterministicRng(samplerConfig.Seed);
            List<ScalpRootSample> samples = new List<ScalpRootSample>(Mathf.Min(samplerConfig.MaxRoots, 2048));
            List<int> active = new List<int>(512);
            SpatialHashGrid3D grid = new SpatialHashGrid3D(samplerConfig.MaxRadiusMeters);

            bool TryAcceptPoint(float u, float v, float radiusScale, bool requireSideburn)
            {
                if (samples.Count >= samplerConfig.MaxRoots) return false;

                ScalpSurfacePoint surf = UvToScalpSurface(u, v, landmarks);
                FollicleFieldSample field = EvaluateFollicleFieldAtPosition(surf.Position, landmarks, fieldConfig);

                if (field.SignedDistance <= 0f || field.Density < samplerConfig.MinDensityThreshold)
                    return false;
                if (requireSideburn && field.SideburnWeight < 0.25f)
                    return false;

                float densityFactor = Mathf.Sqrt(Mathf.Clamp01(field.Density));
                float localRadius = Mathf.Lerp(samplerConfig.MaxRadiusMeters, samplerConfig.MinRadiusMeters, densityFactor) * radiusScale;

                float offsetMag = Mathf.Clamp(samplerConfig.RootOffsetFraction, 0f, 0.12f) * localRadius;
                float offsetAngle = rng.Range(0f, 2.0f * Mathf.PI);
                Vector3 jitteredPos = surf.Position
                    + surf.TangentU * (Mathf.Cos(offsetAngle) * offsetMag)
                    + surf.TangentV * (Mathf.Sin(offsetAngle) * offsetMag);

                Vector2 finalUv = PositionToScalpUv(jitteredPos, landmarks);
                ScalpSurfacePoint finalSurf = UvToScalpSurface(finalUv.x, finalUv.y, landmarks);
                FollicleFieldSample finalField = EvaluateFollicleFieldAtPosition(finalSurf.Position, landmarks, fieldConfig);

                if (finalField.SignedDistance <= 0f || finalField.Density < samplerConfig.MinDensityThreshold)
                    return false;

                if (grid.HasConflict(finalSurf.Position, localRadius, samples))
                    return false;

                ScalpRegion region = ClassifyRegion(finalSurf.Position, finalField, fieldConfig);
                float jitterMult = 1.0f + rng.Range(-samplerConfig.LengthJitterFraction, samplerConfig.LengthJitterFraction);
                float jitteredLengthMm = Mathf.Clamp(finalField.LengthMm * jitterMult, 0.3f, fieldConfig.MaxLengthMm);

                bool isTransition = region == ScalpRegion.HairlineTransition
                    || region == ScalpRegion.SideburnLeft
                    || region == ScalpRegion.SideburnRight;
                sbyte cardVariant = isTransition ? (sbyte)rng.NextInt(2) : (sbyte)-1;

                ScalpRootSample sample = new ScalpRootSample
                {
                    Uv = finalUv,
                    Position = finalSurf.Position,
                    Normal = finalSurf.Normal,
                    GrowthDir = ComputeGrowthDirection(finalSurf, finalField.SideburnWeight),
                    SpacingRadius = localRadius,
                    LengthMm = jitteredLengthMm,
                    LengthNorm = fieldConfig.MaxLengthMm > 1e-4f ? Mathf.Clamp01(jitteredLengthMm / fieldConfig.MaxLengthMm) : 0f,
                    Density = finalField.Density,
                    SignedDistance = finalField.SignedDistance,
                    Region = region,
                    HairlineCardVariant = cardVariant,
                    RandomPhase = rng.NextFloat()
                };

                int idx = samples.Count;
                samples.Add(sample);
                grid.Insert(idx, sample.Position);
                active.Add(idx);
                return true;
            }

            // 1. Seed near crown center
            TryAcceptPoint(0.5f, 0.92f, 1.0f, false);

            // 2. Bridson variable-radius Poisson-disk expansion
            float avgR = (landmarks.CraniumRadii.x + landmarks.CraniumRadii.y + landmarks.CraniumRadii.z) / 3.0f;
            while (active.Count > 0 && samples.Count < samplerConfig.MaxRoots)
            {
                int activeIdx = rng.NextInt(active.Count);
                ScalpRootSample baseSample = samples[active[activeIdx]];
                bool spawned = false;

                ScalpSurfacePoint baseSurf = UvToScalpSurface(baseSample.Uv.x, baseSample.Uv.y, landmarks);

                for (int k = 0; k < samplerConfig.BridsonAttempts; k++)
                {
                    float dist = rng.Range(baseSample.SpacingRadius * 1.02f, baseSample.SpacingRadius * 2.02f);
                    float ang = rng.Range(0f, 2.0f * Mathf.PI);

                    Vector3 candPos = baseSurf.Position
                        + baseSurf.TangentU * (Mathf.Cos(ang) * dist)
                        + baseSurf.TangentV * (Mathf.Sin(ang) * dist);
                    Vector2 candUv = PositionToScalpUv(candPos, landmarks);

                    if (TryAcceptPoint(candUv.x, candUv.y, 1.0f, false))
                    {
                        spawned = true;
                        break;
                    }
                }

                if (!spawned)
                {
                    active[activeIdx] = active[active.Count - 1];
                    active.RemoveAt(active.Count - 1);
                }
            }

            // 3. Ear-Anchored Bilateral Sideburn Pass (AET-7)
            if (samplerConfig.EnableEarAnchoredSideburns)
            {
                EarCapsuleLandmark ear = landmarks.EarCapsule;
                float sbTopY = ear.YMax + 0.050f;
                float sbBottomY = Mathf.Lerp(ear.TragusYMax - 0.015f, ear.YMin + 0.008f, Mathf.Clamp01(fieldConfig.SideburnReach));
                float sbZBack = ear.ZMax + ear.Radius + 0.003f;
                float sbZFront = sbZBack + fieldConfig.SideburnWidthMeters;
                int sideburnAttempts = Mathf.CeilToInt((avgR * 450.0f) / Mathf.Max(samplerConfig.MinRadiusMeters, 0.005f));

                for (int side = -1; side <= 1; side += 2)
                {
                    Vector3 seedPos = new Vector3(
                        side * ear.XAbs,
                        0.5f * (ear.TragusYMin + ear.TragusYMax),
                        0.5f * (sbZBack + sbZFront)
                    );
                    Vector2 seedUv = PositionToScalpUv(seedPos, landmarks);
                    TryAcceptPoint(seedUv.x, seedUv.y, samplerConfig.SideburnRadiusScale, true);

                    for (int i = 0; i < sideburnAttempts && samples.Count < samplerConfig.MaxRoots; i++)
                    {
                        Vector3 p = new Vector3(
                            side * ear.XAbs,
                            rng.Range(sbBottomY, sbTopY),
                            rng.Range(sbZBack, sbZFront)
                        );
                        Vector2 uv = PositionToScalpUv(p, landmarks);
                        TryAcceptPoint(uv.x, uv.y, samplerConfig.SideburnRadiusScale, true);
                    }
                }
            }

            return samples;
        }

        /// <summary>
        /// Bakes the shared Follicle Distance-Field + Length Mask into a linear RGBA32 Texture2D
        /// for AetherStrand_ScalpFadeV2_URP.shader (_FollicleMaskTex).
        /// R = SDF encoded (0.5 = hairline), G = LengthNorm, B = Density, A = SideburnWeight.
        /// </summary>
        public static Texture2D BakeFollicleMaskTexture(
            int width,
            int height,
            in BustLandmarks landmarks,
            in FollicleFieldConfig config)
        {
            Texture2D tex = new Texture2D(width, height, TextureFormat.RGBA32, false, true)
            {
                name = "AetherStrand_FollicleMask",
                wrapModeU = TextureWrapMode.Repeat,
                wrapModeV = TextureWrapMode.Clamp,
                filterMode = FilterMode.Bilinear
            };

            Color32[] pixels = new Color32[width * height];
            for (int y = 0; y < height; y++)
            {
                float v = (y + 0.5f) / height;
                for (int x = 0; x < width; x++)
                {
                    float u = (x + 0.5f) / width;
                    FollicleFieldSample s = EvaluateFollicleFieldAtUv(u, v, landmarks, config);
                    pixels[y * width + x] = new Color32(
                        (byte)Mathf.RoundToInt(Mathf.Clamp01(s.SignedDistanceEncoded) * 255f),
                        (byte)Mathf.RoundToInt(Mathf.Clamp01(s.LengthNorm) * 255f),
                        (byte)Mathf.RoundToInt(Mathf.Clamp01(s.Density) * 255f),
                        (byte)Mathf.RoundToInt(Mathf.Clamp01(s.SideburnWeight) * 255f)
                    );
                }
            }

            tex.SetPixels32(pixels);
            tex.Apply(false, false);
            return tex;
        }
    }
}
