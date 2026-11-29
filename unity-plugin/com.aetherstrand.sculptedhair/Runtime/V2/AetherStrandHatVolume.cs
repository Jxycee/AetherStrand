// AetherStrand 2.0 — M5 Analytical Hat / Helmet Exclusion Volume (Unity C#)
// Issue: AET-34 | Mirrors hatExclusionVolume.ts within float32 tolerance | Clean-room, deterministic.

using System;
using UnityEngine;

namespace AetherStrand.V2.Physics
{
    /// <summary>
    /// Analytical headgear exclusion volume shape.
    /// </summary>
    public enum HatVolumeShape
    {
        Dome = 0,
        Cylinder = 1,
        Capsule = 2,
        EllipsoidCap = 3
    }

    /// <summary>
    /// Serializable parameter block for analytical hat / helmet exclusion volumes.
    /// Mirrors HatExclusionVolumeParams in hatExclusionVolume.ts.
    /// </summary>
    [Serializable]
    public struct HatExclusionVolumeParams
    {
        [Tooltip("Brim center in head-local space (meters).")]
        public Vector3 Center;

        [Tooltip("Tilt orientation in degrees (pitch X, yaw Y, roll Z) matching Unity Euler Z->X->Y order.")]
        public Vector3 TiltEulerDeg;

        [Tooltip("Analytical headgear geometry shape.")]
        public HatVolumeShape Shape;

        [Min(0.001f)] public float RadiusX;
        [Min(0.001f)] public float RadiusZ;
        [Min(0.001f)] public float Height;

        [Tooltip("Soft transition band height below the brim plane (meters) so hair peeks cleanly out.")]
        [Min(0.0001f)] public float BrimSoftness;

        [Tooltip("Radial signed-distance transition band width (meters).")]
        [Min(0.0001f)] public float ShellSoftness;

        [Tooltip("Safety inset inside the inner headgear shell (meters) to prevent crown clipping.")]
        [Min(0f)] public float ShrinkInset;

        [Range(0f, 1f)] public float ShrinkStrength;
        [Range(0f, 1f)] public float CullThreshold;
        public bool Enabled;

        public static HatExclusionVolumeParams Default => new HatExclusionVolumeParams
        {
            Center = new Vector3(0f, 0.055f, 0f),
            TiltEulerDeg = new Vector3(-8f, 0f, 0f),
            Shape = HatVolumeShape.EllipsoidCap,
            RadiusX = 0.105f,
            RadiusZ = 0.120f,
            Height = 0.135f,
            BrimSoftness = 0.025f,
            ShellSoftness = 0.012f,
            ShrinkInset = 0.008f,
            ShrinkStrength = 1.0f,
            CullThreshold = 0.05f,
            Enabled = true
        };
    }

    /// <summary>
    /// Per-vertex evaluation result from AetherStrandHatVolume.
    /// </summary>
    public struct HatVertexEvaluation
    {
        /// <summary>0 = fully culled/shrunk inside headgear, 1 = full unobstructed hair.</summary>
        public float HatMask;

        /// <summary>Radial shrink-wrap displacement vector in head-local space (meters).</summary>
        public Vector3 ShrinkDisplacement;

        /// <summary>Analytical signed distance to the headgear volume (&lt; 0 inside, &gt; 0 outside).</summary>
        public float SignedDistance;

        /// <summary>True when HatMask &lt;= CullThreshold.</summary>
        public bool IsCulled;
    }

    /// <summary>
    /// Unity component and static math kernel for analytical Hat / Helmet Exclusion Volumes.
    /// Mirrors hatExclusionVolume.ts within float32 tolerance.
    /// </summary>
    public sealed class AetherStrandHatVolume : MonoBehaviour
    {
        private const float Epsilon = 1e-6f;
        private const float DegToRad = Mathf.PI / 180f;

        [Header("Headgear Volume Configuration")]
        public HatExclusionVolumeParams Parameters = HatExclusionVolumeParams.Default;

        [Header("GPU Application (no mesh changes)")]
        [Tooltip("Head bone or head-space transform the volume's Center is expressed in. Defaults to this transform.")]
        public Transform HeadSpaceReference;

        [Tooltip("Hair renderers using AetherStrand/HairV2_URP (and the Tips companion) that should respect this hat.")]
        public Renderer[] HairRenderers;

        private struct Mat3
        {
            public float M00, M01, M02;
            public float M10, M11, M12;
            public float M20, M21, M22;
        }

        private static Mat3 BuildRotationMatrixZXY(Vector3 eulerDeg)
        {
            float rx = eulerDeg.x * DegToRad;
            float ry = eulerDeg.y * DegToRad;
            float rz = eulerDeg.z * DegToRad;

            float cx = Mathf.Cos(rx), sx = Mathf.Sin(rx);
            float cy = Mathf.Cos(ry), sy = Mathf.Sin(ry);
            float cz = Mathf.Cos(rz), sz = Mathf.Sin(rz);

            return new Mat3
            {
                M00 = cy * cz + sy * sx * sz,
                M01 = -cy * sz + sy * sx * cz,
                M02 = sy * cx,
                M10 = cx * sz,
                M11 = cx * cz,
                M12 = -sx,
                M20 = -sy * cz + cy * sx * sz,
                M21 = sy * sz + cy * sx * cz,
                M22 = cy * cx
            };
        }

        private static Vector3 MulMat3TransposeVec(in Mat3 m, Vector3 v)
        {
            return new Vector3(
                m.M00 * v.x + m.M10 * v.y + m.M20 * v.z,
                m.M01 * v.x + m.M11 * v.y + m.M21 * v.z,
                m.M02 * v.x + m.M12 * v.y + m.M22 * v.z);
        }

        private static Vector3 MulMat3Vec(in Mat3 m, Vector3 v)
        {
            return new Vector3(
                m.M00 * v.x + m.M01 * v.y + m.M02 * v.z,
                m.M10 * v.x + m.M11 * v.y + m.M12 * v.z,
                m.M20 * v.x + m.M21 * v.y + m.M22 * v.z);
        }

        private static float Smoothstep(float edge0, float edge1, float x)
        {
            float denom = edge1 - edge0;
            if (Mathf.Abs(denom) < Epsilon)
            {
                return x >= edge1 ? 1f : 0f;
            }
            float t = Mathf.Clamp01((x - edge0) / denom);
            return t * t * (3f - 2f * t);
        }

        private static float EvaluateShapeShellSdf(Vector3 q, in HatExclusionVolumeParams p)
        {
            float rx = Mathf.Max(p.RadiusX, 1e-4f);
            float rz = Mathf.Max(p.RadiusZ, 1e-4f);
            float h = Mathf.Max(p.Height, 1e-4f);

            switch (p.Shape)
            {
                case HatVolumeShape.Dome:
                {
                    float sy = q.y * (rx / h);
                    return Mathf.Sqrt(q.x * q.x + q.z * q.z + sy * sy) - rx;
                }

                case HatVolumeShape.Cylinder:
                {
                    float rho = Mathf.Sqrt((q.x / rx) * (q.x / rx) + (q.z / rz) * (q.z / rz));
                    float rEff = 0.5f * (rx + rz);
                    float sdRad = (rho - 1f) * rEff;
                    float sdTop = q.y - h;
                    float dx = Mathf.Max(sdRad, 0f);
                    float dy = Mathf.Max(sdTop, 0f);
                    return Mathf.Sqrt(dx * dx + dy * dy) + Mathf.Min(Mathf.Max(sdRad, sdTop), 0f);
                }

                case HatVolumeShape.Capsule:
                {
                    float r = 0.5f * (rx + rz);
                    float segH = Mathf.Max(0f, h - r);
                    float cy = Mathf.Clamp(q.y, 0f, segH);
                    float dy = q.y - cy;
                    return Mathf.Sqrt(q.x * q.x + dy * dy + q.z * q.z) - r;
                }

                case HatVolumeShape.EllipsoidCap:
                default:
                {
                    float nx = q.x / rx;
                    float ny = q.y / h;
                    float nz = q.z / rz;
                    float k0 = Mathf.Sqrt(nx * nx + ny * ny + nz * nz);
                    if (k0 < Epsilon)
                    {
                        return -Mathf.Min(rx, Mathf.Min(h, rz));
                    }
                    float gx = q.x / (rx * rx);
                    float gy = q.y / (h * h);
                    float gz = q.z / (rz * rz);
                    float k1 = Mathf.Sqrt(gx * gx + gy * gy + gz * gz);
                    return (k0 * (k0 - 1f)) / Mathf.Max(k1, Epsilon);
                }
            }
        }

        /// <summary>
        /// Evaluates hatMask and radial shrink-wrap displacement for a single head-local vertex.
        /// Mirrors evaluateHatExclusionVertex in hatExclusionVolume.ts within float32 tolerance.
        /// </summary>
        public static HatVertexEvaluation EvaluateVertex(Vector3 headLocalPos, in HatExclusionVolumeParams p)
        {
            if (!p.Enabled)
            {
                return new HatVertexEvaluation
                {
                    HatMask = 1f,
                    ShrinkDisplacement = Vector3.zero,
                    SignedDistance = 1f,
                    IsCulled = false
                };
            }

            Mat3 rot = BuildRotationMatrixZXY(p.TiltEulerDeg);
            return EvaluateVertexWithMatrix(headLocalPos, in p, in rot);
        }

        private static HatVertexEvaluation EvaluateVertexWithMatrix(
            Vector3 headLocalPos,
            in HatExclusionVolumeParams p,
            in Mat3 rot)
        {
            Vector3 rel = headLocalPos - p.Center;

            // Transform into hat-local space (q.y >= 0 is above the brim plane).
            Vector3 q = MulMat3TransposeVec(in rot, rel);

            float sdShell = EvaluateShapeShellSdf(q, in p);
            float sdBrim = -q.y;
            float sdVolume = Mathf.Max(sdShell, sdBrim);

            float brimSoft = Mathf.Max(p.BrimSoftness, 1e-4f);
            float shellSoft = Mathf.Max(p.ShellSoftness, 1e-4f);

            // Smooth brim band: 0 at/below -BrimSoftness (hair peeks out cleanly), 1 at/above brim plane (q.y >= 0).
            float brimFactor = Smoothstep(-brimSoft, 0f, q.y);

            // Smooth radial/crown containment: 1 well inside shell, 0 outside shell.
            float insideShell = 1f - Smoothstep(-shellSoft, shellSoft, sdShell);

            float occlusion = Mathf.Clamp01(insideShell * brimFactor);
            float hatMask = Mathf.Clamp01(1f - occlusion);

            // Radial shrink-wrap displacement pulling trapped vertices safely inside the headgear cavity.
            Vector3 dispHead = Vector3.zero;
            float strength = Mathf.Clamp01(p.ShrinkStrength);

            if (occlusion > Epsilon && strength > Epsilon)
            {
                float h = Mathf.Max(p.Height, 1e-4f);
                float coreY = Mathf.Clamp(q.y * 0.25f, 0f, h * 0.25f);
                Vector3 toVert = new Vector3(q.x, q.y - coreY, q.z);
                float dist = toVert.magnitude;

                Vector3 inwardDir = dist > Epsilon ? (-toVert / dist) : Vector3.down;

                float inset = Mathf.Max(p.ShrinkInset, 0f);
                float rawPull = (Mathf.Max(0f, -sdShell) * 0.25f + inset) * occlusion * strength;
                float maxSafePull = dist > Epsilon ? dist * 0.85f : inset;
                float pullDist = Mathf.Min(rawPull, maxSafePull);

                Vector3 dispLocal = inwardDir * pullDist;
                dispHead = MulMat3Vec(in rot, dispLocal);
            }

            return new HatVertexEvaluation
            {
                HatMask = hatMask,
                ShrinkDisplacement = dispHead,
                SignedDistance = sdVolume,
                IsCulled = hatMask <= Mathf.Clamp01(p.CullThreshold)
            };
        }

        /// <summary>
        /// Batch-evaluates an array of head-local positions, precomputing the rotation matrix once.
        /// </summary>
        public static HatVertexEvaluation[] EvaluateBatch(Vector3[] headLocalPositions, in HatExclusionVolumeParams p)
        {
            if (headLocalPositions == null)
            {
                return Array.Empty<HatVertexEvaluation>();
            }

            int count = headLocalPositions.Length;
            HatVertexEvaluation[] results = new HatVertexEvaluation[count];

            if (!p.Enabled)
            {
                for (int i = 0; i < count; i++)
                {
                    results[i] = new HatVertexEvaluation
                    {
                        HatMask = 1f,
                        ShrinkDisplacement = Vector3.zero,
                        SignedDistance = 1f,
                        IsCulled = false
                    };
                }
                return results;
            }

            Mat3 rot = BuildRotationMatrixZXY(p.TiltEulerDeg);
            for (int i = 0; i < count; i++)
            {
                results[i] = EvaluateVertexWithMatrix(headLocalPositions[i], in p, in rot);
            }

            return results;
        }

        private static readonly int s_WorldToHead = Shader.PropertyToID("_HatWorldToHead");
        private static readonly int s_HeadToWorld = Shader.PropertyToID("_HatHeadToWorld");
        private static readonly int s_HeadToHat = Shader.PropertyToID("_HatHeadToHat");
        private static readonly int s_CenterShape = Shader.PropertyToID("_HatCenterShape");
        private static readonly int s_Radii = Shader.PropertyToID("_HatRadii");
        private static readonly int s_Softness = Shader.PropertyToID("_HatSoftness");
        private static readonly int s_Cull = Shader.PropertyToID("_HatCull");

        private MaterialPropertyBlock _block;

        /// <summary>
        /// Pushes the volume to the hair renderers' shaders (AetherStrandHatVolume.hlsl), which displace and cull
        /// hair per vertex on the GPU. The mesh is never modified: vertex colours (AET-24 wind/outline RGB and
        /// stiffness A) and positions stay as compiled, and unequipping the hat is just disabling this component.
        /// Replaces the old ApplyToHairMesh, which overwrote colour alpha, defaulted missing colours to white and
        /// moved vertices permanently (red-team fix 4).
        /// </summary>
        public void PushToRenderers()
        {
            if (HairRenderers == null || HairRenderers.Length == 0) return;
            _block ??= new MaterialPropertyBlock();

            Transform space = HeadSpaceReference != null ? HeadSpaceReference : transform;
            bool active = isActiveAndEnabled && Parameters.Enabled;
            Mat3 rot = BuildRotationMatrixZXY(Parameters.TiltEulerDeg);
            // Shader wants head -> hat for directions, which is the transpose of the tilt matrix (see MulMat3TransposeVec).
            var headToHat = new Matrix4x4(
                new Vector4(rot.M00, rot.M01, rot.M02, 0f),
                new Vector4(rot.M10, rot.M11, rot.M12, 0f),
                new Vector4(rot.M20, rot.M21, rot.M22, 0f),
                new Vector4(0f, 0f, 0f, 1f));

            foreach (Renderer r in HairRenderers)
            {
                if (r == null) continue;
                r.GetPropertyBlock(_block);
                _block.SetMatrix(s_WorldToHead, space.worldToLocalMatrix);
                _block.SetMatrix(s_HeadToWorld, space.localToWorldMatrix);
                _block.SetMatrix(s_HeadToHat, headToHat);
                _block.SetVector(s_CenterShape, new Vector4(Parameters.Center.x, Parameters.Center.y, Parameters.Center.z, (float)Parameters.Shape));
                _block.SetVector(s_Radii, new Vector4(Parameters.RadiusX, Parameters.Height, Parameters.RadiusZ, active ? 1f : 0f));
                _block.SetVector(s_Softness, new Vector4(Parameters.BrimSoftness, Parameters.ShellSoftness, Parameters.ShrinkInset, Parameters.ShrinkStrength));
                _block.SetVector(s_Cull, new Vector4(Parameters.CullThreshold, 0f, 0f, 0f));
                r.SetPropertyBlock(_block);
            }
        }

        private void LateUpdate() => PushToRenderers();

        private void OnDisable() => PushToRenderers();

        private void OnValidate() => PushToRenderers();

#if UNITY_EDITOR
        private void OnDrawGizmosSelected()
        {
            if (!Parameters.Enabled)
            {
                return;
            }

            Transform space = HeadSpaceReference != null ? HeadSpaceReference : transform;
            Matrix4x4 prevMatrix = Gizmos.matrix;
            Quaternion localRot = Quaternion.Euler(Parameters.TiltEulerDeg);
            Gizmos.matrix = space.localToWorldMatrix * Matrix4x4.TRS(Parameters.Center, localRot, Vector3.one);

            Gizmos.color = new Color(0.25f, 0.85f, 1.0f, 0.8f);
            DrawEllipseRing(0f, Parameters.RadiusX, Parameters.RadiusZ, 32);

            Gizmos.color = new Color(1.0f, 0.75f, 0.25f, 0.55f);
            DrawEllipseRing(-Parameters.BrimSoftness, Parameters.RadiusX, Parameters.RadiusZ, 32);

            Gizmos.color = new Color(0.25f, 0.85f, 1.0f, 0.5f);
            Gizmos.DrawLine(Vector3.zero, Vector3.up * Parameters.Height);

            Gizmos.matrix = prevMatrix;
        }

        private static void DrawEllipseRing(float y, float rx, float rz, int segments)
        {
            Vector3 prev = new Vector3(rx, y, 0f);
            for (int i = 1; i <= segments; i++)
            {
                float angle = (i / (float)segments) * Mathf.PI * 2f;
                Vector3 next = new Vector3(Mathf.Cos(angle) * rx, y, Mathf.Sin(angle) * rz);
                Gizmos.DrawLine(prev, next);
                prev = next;
            }
        }
#endif
    }
}
