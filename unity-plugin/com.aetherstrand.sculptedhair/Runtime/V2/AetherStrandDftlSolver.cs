// AetherStrand 2.0 — Clean-Room 1-Pass Dynamic Follow-The-Leader (DFTL) Guide Solver (AET-20)
// 100% IP-free, deterministic, zero-allocation step loop for Unity 6.

using System;
using UnityEngine;

namespace AetherStrand.V2.Physics
{
    [Serializable]
    public struct HeadSphereSdf
    {
        public Vector3 LocalCenter;
        public float Radius;
    }

    [Serializable]
    public struct BodyCapsuleCollider
    {
        public Vector3 A;
        public Vector3 B;
        public float Radius;
    }

    [Serializable]
    public struct DftlSolverConfig
    {
        [Range(0.0f, 1.0f)] public float DftlDamping;
        [Range(0.5f, 1.0f)] public float VelocityDamping;
        public Vector3 Gravity;
        [Range(0.0f, 1.0f)] public float RestGravityCancel;
        [Range(0.0f, 1.0f)] public float GlobalShapeStiffness;
        [Range(0.0f, 1.0f)] public float LocalShapeStiffness;
        [Range(0.25f, 4.0f)] public float ShapeFadePower;
        /// <summary>Share of the root shape stiffness kept at the tip: fade = floor + (1 - floor) * (1 - t)^ShapeFadePower.
        /// 0 = the tip node has no shape pull at any fade power, so a displaced tip never returns.</summary>
        [Range(0.0f, 1.0f)] public float ShapeTipFloor;
        [Range(0.0f, 1.0f)] public float CollisionFriction;
        [Range(0.0f, 1.0f)] public float RootShockPropagation;
        [Range(0.0f, 1.0f)] public float SimLod;

        public Vector3 WindDirection;
        public float WindStrength;
        public float WindTurbulence;
        public float WindFrequency;

        public static DftlSolverConfig Default => new DftlSolverConfig
        {
            DftlDamping = 0.90f,
            VelocityDamping = 0.96f,
            Gravity = new Vector3(0.0f, -9.81f, 0.0f),
            RestGravityCancel = 1.0f,
            GlobalShapeStiffness = 0.08f,
            LocalShapeStiffness = 0.06f,
            ShapeFadePower = 1.5f,
            CollisionFriction = 0.35f,
            RootShockPropagation = 0.35f,
            SimLod = 1.0f,
            WindDirection = new Vector3(1.0f, 0.0f, 0.25f).normalized,
            WindStrength = 0.0f,
            WindTurbulence = 0.0f,
            WindFrequency = 2.4f
        };
    }

    /// <summary>
    /// Extra collider for the DFTL projection, run after the head sphere on every non-root node. Resolve moves a
    /// world-space point out of the collider (returning true and the outward world normal) or leaves it alone.
    /// </summary>
    public interface IDftlCollider
    {
        bool Resolve(ref Vector3 worldPos, out Vector3 normal);
    }

    /// <summary>
    /// The analytical head SDF (AetherStrandHeadSdf: cranium, jaw, neck, ears) as a DFTL collider: the shape the compiler
    /// drapes hair over, so hair resting on the forehead or temples stays there under gravity, where a sphere cannot reach.
    /// Body capsules are dropped (the torso does not turn with the head; pass them as BodyCapsuleCollider instead).
    /// SetTransform maps world space into SDF space each step (for a fitted avatar: head bone world-to-local, then the
    /// inverse head fit). Points closer than Margin (SDF units) are pushed out along the SDF gradient.
    /// </summary>
    public sealed class HeadSdfDftlCollider : IDftlCollider
    {
        private readonly HeadSdfConfig _cfg;
        private Matrix4x4 _worldToSdf = Matrix4x4.identity;
        private Matrix4x4 _sdfToWorld = Matrix4x4.identity;
        private Matrix4x4 _normalToWorld = Matrix4x4.identity;
        public float Margin;

        public HeadSdfDftlCollider(in HeadSdfConfig cfg, float margin)
        {
            _cfg = cfg;
            _cfg.Body = null;
            Margin = margin;
        }

        public void SetTransform(Matrix4x4 worldToSdf)
        {
            _worldToSdf = worldToSdf;
            _sdfToWorld = worldToSdf.inverse;
            _normalToWorld = worldToSdf.transpose; // inverse transpose of sdfToWorld
        }

        public float Distance(Vector3 worldPos) =>
            (float)AetherStrandHeadSdf.EvalDistance((Vector3d)_worldToSdf.MultiplyPoint3x4(worldPos), _cfg);

        public bool Resolve(ref Vector3 worldPos, out Vector3 normal)
        {
            Vector3 q = _worldToSdf.MultiplyPoint3x4(worldPos);
            double d = AetherStrandHeadSdf.EvalDistance((Vector3d)q, _cfg);
            if (d >= Margin)
            {
                normal = Vector3.zero;
                return false;
            }
            Vector3d g = AetherStrandHeadSdf.Eval((Vector3d)q, _cfg, 1e-3).Gradient;
            var gu = new Vector3((float)g.x, (float)g.y, (float)g.z);
            q += gu * (float)(Margin - d);
            worldPos = _sdfToWorld.MultiplyPoint3x4(q);
            normal = _normalToWorld.MultiplyVector(gu).normalized;
            return true;
        }
    }

    public sealed class AetherStrandDftlSolver
    {
        public int NodeCount { get; }
        public float StrandSeed { get; }

        private readonly Vector3[] _restLocalPositions;
        private readonly Vector3[] _restLocalOffsets;
        private readonly float[] _restSegLengths;
        private readonly float[] _restArcLengths;

        private readonly Vector3[] _positions;
        private readonly Vector3[] _velocities;
        private readonly Vector3[] _restWorld;
        private readonly Vector3[] _prevPos;
        private readonly Vector3[] _predPos;
        private readonly Vector3[] _preProjPos;
        private readonly bool[] _collided;
        private readonly Vector3[] _colNormals;

        private Vector3 _prevHeadPos;
        private Quaternion _prevHeadRot;
        private Quaternion _restHeadRot;
        private bool _initialized;

        public ReadOnlySpan<Vector3> Positions => _positions;
        public ReadOnlySpan<Vector3> Velocities => _velocities;

        public AetherStrandDftlSolver(
            Vector3[] restLocalPositions,
            float strandSeed,
            Vector3 restHeadPos,
            Quaternion restHeadRot)
        {
            if (restLocalPositions == null || restLocalPositions.Length < 2)
                throw new ArgumentException("Guide chain requires at least 2 nodes.", nameof(restLocalPositions));

            NodeCount = restLocalPositions.Length;
            StrandSeed = strandSeed;

            _restLocalPositions = new Vector3[NodeCount];
            _restLocalOffsets = new Vector3[NodeCount];
            _restSegLengths = new float[NodeCount];
            _restArcLengths = new float[NodeCount];

            _positions = new Vector3[NodeCount];
            _velocities = new Vector3[NodeCount];
            _restWorld = new Vector3[NodeCount];
            _prevPos = new Vector3[NodeCount];
            _predPos = new Vector3[NodeCount];
            _preProjPos = new Vector3[NodeCount];
            _collided = new bool[NodeCount];
            _colNormals = new Vector3[NodeCount];

            float cumulativeArc = 0.0f;
            for (int i = 0; i < NodeCount; i++)
            {
                _restLocalPositions[i] = restLocalPositions[i];
                if (i == 0)
                {
                    _restLocalOffsets[0] = Vector3.zero;
                    _restSegLengths[0] = 0.0f;
                    _restArcLengths[0] = 0.0f;
                }
                else
                {
                    Vector3 off = restLocalPositions[i] - restLocalPositions[i - 1];
                    float segLen = off.magnitude;
                    cumulativeArc += segLen;
                    _restLocalOffsets[i] = off;
                    _restSegLengths[i] = segLen;
                    _restArcLengths[i] = cumulativeArc;
                }

                _positions[i] = restHeadPos + (restHeadRot * restLocalPositions[i]);
                _velocities[i] = Vector3.zero;
            }

            _prevHeadPos = restHeadPos;
            _prevHeadRot = restHeadRot;
            _restHeadRot = restHeadRot;
            _initialized = true;
        }

        public static Vector3 EvaluateDeterministicWind(
            float time,
            int nodeIndex,
            float strandSeed,
            in DftlSolverConfig config)
        {
            if (config.WindStrength == 0.0f && config.WindTurbulence == 0.0f)
                return Vector3.zero;

            Vector3 dir = config.WindDirection.sqrMagnitude > 1e-8f
                ? config.WindDirection.normalized
                : Vector3.right;

            float phase = time * config.WindFrequency + nodeIndex * 0.43f + strandSeed * 6.2831853f;
            float gust = 0.65f * Mathf.Sin(phase) + 0.35f * Mathf.Cos(phase * 1.73f + strandSeed * 3.17f);
            float lateral = Mathf.Sin(phase * 0.87f + nodeIndex * 0.91f) * config.WindTurbulence * 0.35f;

            Vector3 refAxis = Mathf.Abs(dir.y) < 0.9f ? Vector3.up : Vector3.right;
            Vector3 side = Vector3.Cross(dir, refAxis).normalized;

            float mag = config.WindStrength + gust * config.WindTurbulence;
            return dir * mag + side * lateral;
        }

        private static bool ResolveCapsule(
            ref Vector3 p,
            in BodyCapsuleCollider cap,
            out Vector3 normal)
        {
            Vector3 ab = cap.B - cap.A;
            float abLenSq = ab.sqrMagnitude;
            float t = abLenSq > 1e-8f ? Mathf.Clamp01(Vector3.Dot(p - cap.A, ab) / abLenSq) : 0.0f;
            Vector3 closest = cap.A + ab * t;
            Vector3 delta = p - closest;
            float dist = delta.magnitude;

            if (dist < cap.Radius)
            {
                normal = dist > 1e-8f ? delta / dist : Vector3.up;
                p = closest + normal * cap.Radius;
                return true;
            }

            normal = Vector3.zero;
            return false;
        }

        private static bool ProjectSegmentOutsideSphere(
            Vector3 parent,
            ref Vector3 candidate,
            float segLen,
            Vector3 sphereCenter,
            float sphereRadius,
            out Vector3 normal)
        {
            Vector3 delta = candidate - parent;
            float len = delta.magnitude;
            Vector3 dir = len > 1e-8f ? delta / len : Vector3.down;
            Vector3 pos = parent + dir * segLen;

            Vector3 toPos = pos - sphereCenter;
            float dist = toPos.magnitude;
            if (dist >= sphereRadius)
            {
                candidate = pos;
                normal = Vector3.zero;
                return false;
            }

            Vector3 cToP = parent - sphereCenter;
            float d = cToP.magnitude;
            float r = sphereRadius + 1e-5f;

            if (d > 1e-6f && d + segLen > r && Mathf.Abs(d - segLen) < r)
            {
                Vector3 uAxis = cToP / d;
                float cosAlpha = Mathf.Clamp((d * d + r * r - segLen * segLen) / (2.0f * d * r), -1.0f, 1.0f);
                float sinAlpha = Mathf.Sqrt(Mathf.Max(0.0f, 1.0f - cosAlpha * cosAlpha));
                Vector3 radialCenter = sphereCenter + uAxis * (r * cosAlpha);

                Vector3 pushedDir = dist > 1e-8f ? toPos / dist : Vector3.up;
                Vector3 ortho = pushedDir - uAxis * Vector3.Dot(pushedDir, uAxis);
                if (ortho.sqrMagnitude <= 1e-10f)
                {
                    Vector3 refAxis = Mathf.Abs(uAxis.y) < 0.9f ? Vector3.up : Vector3.right;
                    ortho = Vector3.Cross(uAxis, refAxis);
                }

                ortho.Normalize();
                candidate = radialCenter + ortho * (r * sinAlpha);
                normal = (candidate - sphereCenter).normalized;
                return true;
            }

            normal = dist > 1e-8f ? toPos / dist : Vector3.up;
            candidate = sphereCenter + normal * r;
            return true;
        }

        public void Step(
            float dt,
            float time,
            Vector3 headPos,
            Quaternion headRot,
            in HeadSphereSdf headSdf,
            ReadOnlySpan<BodyCapsuleCollider> bodyCapsules,
            in DftlSolverConfig config,
            bool teleportReset = false)
            => Step(dt, time, headPos, headRot, in headSdf, bodyCapsules, in config, null, teleportReset);

        /// <summary>Step with an extra collider (null = sphere only). Pass a head sphere radius of 0 to use the collider alone.</summary>
        public void Step(
            float dt,
            float time,
            Vector3 headPos,
            Quaternion headRot,
            in HeadSphereSdf headSdf,
            ReadOnlySpan<BodyCapsuleCollider> bodyCapsules,
            in DftlSolverConfig config,
            IDftlCollider collider,
            bool teleportReset = false)
        {
            if (dt <= 1e-7f) return;

            for (int i = 0; i < NodeCount; i++)
                _restWorld[i] = headPos + (headRot * _restLocalPositions[i]);

            if (teleportReset || !_initialized || config.SimLod <= 1e-5f)
            {
                for (int i = 0; i < NodeCount; i++)
                {
                    _positions[i] = _restWorld[i];
                    _velocities[i] = Vector3.zero;
                }
                _prevHeadPos = headPos;
                _prevHeadRot = headRot;
                _initialized = true;
                return;
            }

            Quaternion deltaRot = headRot * Quaternion.Inverse(_prevHeadRot);
            float shock = Mathf.Clamp01(config.RootShockPropagation);

            // Rest-pose gravity cancellation
            Vector3 restLocalGravity = Quaternion.Inverse(_restHeadRot) * config.Gravity;
            Vector3 cancelAccel = (headRot * restLocalGravity) * (-config.RestGravityCancel);
            Vector3 effectiveGravity = config.Gravity + cancelAccel;

            Vector3 headCenterWS = headPos + (headRot * headSdf.LocalCenter);

            _prevPos[0] = _positions[0];
            _predPos[0] = _restWorld[0];
            _preProjPos[0] = _restWorld[0];
            _collided[0] = false;
            _colNormals[0] = Vector3.zero;

            for (int i = 1; i < NodeCount; i++)
            {
                _prevPos[i] = _positions[i];
                _collided[i] = false;
                _colNormals[i] = Vector3.zero;

                Vector3 x = _positions[i];
                if (shock > 0.0f)
                {
                    Vector3 rigidTarget = headPos + (deltaRot * (x - _prevHeadPos));
                    x += (rigidTarget - x) * shock;
                }

                float t = (float)i / (NodeCount - 1);
                float tipFloor = Mathf.Clamp01(config.ShapeTipFloor);
                float fade = tipFloor + (1.0f - tipFloor) * Mathf.Pow(Mathf.Max(0.0f, 1.0f - t), config.ShapeFadePower);

                Vector3 windAccel = EvaluateDeterministicWind(time, i, StrandSeed, in config);
                Vector3 accel = effectiveGravity + windAccel;

                Vector3 v = _velocities[i] * config.VelocityDamping + accel * dt;
                Vector3 p = x + v * dt;

                float gStiff = Mathf.Clamp01(config.GlobalShapeStiffness * fade);
                if (gStiff > 0.0f)
                    p = Vector3.Lerp(p, _restWorld[i], gStiff);

                float lStiff = Mathf.Clamp01(config.LocalShapeStiffness * fade);
                if (lStiff > 0.0f)
                {
                    Vector3 localTarget = _predPos[i - 1] + (headRot * _restLocalOffsets[i]);
                    p = Vector3.Lerp(p, localTarget, lStiff);
                }

                _predPos[i] = p;
                _preProjPos[i] = p;
            }

            // 1-Pass DFTL root-to-tip projection + unilateral LRA tether + colliders
            Vector3 rootPos = _predPos[0];

            for (int i = 1; i < NodeCount; i++)
            {
                Vector3 p = _predPos[i];

                // Unilateral root tether (Long Range Attachment)
                Vector3 fromRoot = p - rootPos;
                float rootDist = fromRoot.magnitude;
                if (rootDist > _restArcLengths[i] && rootDist > 1e-8f)
                    p = rootPos + fromRoot * (_restArcLengths[i] / rootDist);

                // Body capsule colliders
                for (int c = 0; c < bodyCapsules.Length; c++)
                {
                    if (ResolveCapsule(ref p, in bodyCapsules[c], out Vector3 capNormal))
                    {
                        _collided[i] = true;
                        _colNormals[i] = capNormal;
                    }
                }

                // Exact segment length + analytical Head SDF projection
                if (ProjectSegmentOutsideSphere(_predPos[i - 1], ref p, _restSegLengths[i], headCenterWS, headSdf.Radius, out Vector3 headNormal))
                {
                    _collided[i] = true;
                    _colNormals[i] = headNormal;
                }

                // Extra collider: push out, then restore the exact segment length (twice, so a curved surface
                // cannot leave the node inside after the length fix by more than a sliver of the margin).
                if (collider != null)
                {
                    Vector3 parent = _predPos[i - 1];
                    for (int k = 0; k < 2; k++)
                    {
                        if (!collider.Resolve(ref p, out Vector3 colNormal)) break;
                        _collided[i] = true;
                        _colNormals[i] = colNormal;
                        Vector3 seg = p - parent;
                        float segLen = seg.magnitude;
                        if (segLen > 1e-8f) p = parent + seg * (_restSegLengths[i] / segLen);
                    }
                }

                _predPos[i] = p;
            }

            // DFTL velocity update + collision friction + sim LOD blend
            float invDt = 1.0f / dt;
            float sDamp = config.DftlDamping;
            float friction = Mathf.Clamp01(config.CollisionFriction);
            float lod = Mathf.Clamp01(config.SimLod);

            _positions[0] = rootPos;
            _velocities[0] = Vector3.zero;

            for (int i = 1; i < NodeCount; i++)
            {
                Vector3 v = (_predPos[i] - _prevPos[i]) * invDt;

                if (i < NodeCount - 1)
                {
                    Vector3 childCorr = _predPos[i + 1] - _preProjPos[i + 1];
                    v -= childCorr * (sDamp * invDt);
                }

                if (_collided[i])
                {
                    Vector3 nrm = _colNormals[i];
                    float vnMag = Vector3.Dot(v, nrm);
                    Vector3 vn = vnMag < 0.0f ? Vector3.zero : nrm * vnMag;
                    Vector3 vt = v - nrm * vnMag;
                    v = vn + vt * (1.0f - friction);
                }

                _positions[i] = lod < 0.9999f ? Vector3.Lerp(_restWorld[i], _predPos[i], lod) : _predPos[i];
                _velocities[i] = v * lod;
            }

            _prevHeadPos = headPos;
            _prevHeadRot = headRot;
        }
    }
}
