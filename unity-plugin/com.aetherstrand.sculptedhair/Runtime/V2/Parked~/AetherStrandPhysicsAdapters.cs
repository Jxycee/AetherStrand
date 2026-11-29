// AetherStrand 2.0 — M5 Physics Adapters & Blendable Simulation Profiles
// Issue: AET-34 | Clean-room reflection/adapter layer with zero hard compile-time assembly dependencies.

using System;
using System.Collections;
using System.Collections.Generic;
using System.Reflection;
using UnityEngine;

namespace AetherStrand.V2.Physics
{
    /// <summary>
    /// Built-in blendable hair simulation profile presets.
    /// </summary>
    public enum HairSimulationPreset
    {
        Dry = 0,
        Wet = 1,
        Windy = 2,
        Aiming = 3,
        CutsceneLocked = 4
    }

    /// <summary>
    /// Target physics backend identifier.
    /// </summary>
    public enum PhysicsBackendKind
    {
        Auto = 0,
        DynamicBone = 1,
        MagicaCloth2 = 2,
        VrmSpringBone = 3
    }

    /// <summary>
    /// Unified, backend-agnostic hair simulation profile supporting smooth cross-fade blending.
    /// </summary>
    [Serializable]
    public struct HairSimulationProfile
    {
        public string ProfileName;

        [Range(0f, 1f)] public float Damping;
        [Range(0f, 1f)] public float Elasticity;
        [Range(0f, 1f)] public float Stiffness;
        [Range(0f, 1f)] public float Inert;
        [Range(0f, 3f)] public float GravityMultiplier;
        [Range(0f, 1f)] public float DragForce;
        [Min(0.001f)] public float HitRadius;

        [Min(0f)] public float WindAmplitude;
        [Min(0f)] public float WindFrequency;
        [Range(0f, 1f)] public float WindTurbulence;

        /// <summary>
        /// 0 = locked to animated bind pose (CutsceneLocked), 1 = full physics simulation.
        /// </summary>
        [Range(0f, 1f)] public float BlendWeight;

        /// <summary>
        /// Controls root-to-tip AnimationCurve tapering for stiffness/elasticity (0 = uniform, 1 = steep tip taper).
        /// </summary>
        [Range(0f, 1f)] public float RootToTipStiffnessFalloff;

        /// <summary>
        /// Controls root-to-tip collider radius taper (1 = constant radius, 0.3 = narrow tips).
        /// </summary>
        [Range(0.1f, 1f)] public float RootToTipRadiusScale;

        public Vector3 GravityDirection;
        public Vector3 WindDirection;

        public static HairSimulationProfile GetPreset(HairSimulationPreset preset)
        {
            switch (preset)
            {
                case HairSimulationPreset.Wet:
                    return new HairSimulationProfile
                    {
                        ProfileName = "Wet",
                        Damping = 0.45f,
                        Elasticity = 0.08f,
                        Stiffness = 0.35f,
                        Inert = 0.25f,
                        GravityMultiplier = 1.65f,
                        DragForce = 0.55f,
                        HitRadius = 0.018f,
                        WindAmplitude = 0.12f,
                        WindFrequency = 0.9f,
                        WindTurbulence = 0.15f,
                        BlendWeight = 1.0f,
                        RootToTipStiffnessFalloff = 0.45f,
                        RootToTipRadiusScale = 0.65f,
                        GravityDirection = Vector3.down,
                        WindDirection = Vector3.right
                    };

                case HairSimulationPreset.Windy:
                    return new HairSimulationProfile
                    {
                        ProfileName = "Windy",
                        Damping = 0.14f,
                        Elasticity = 0.18f,
                        Stiffness = 0.16f,
                        Inert = 0.08f,
                        GravityMultiplier = 0.85f,
                        DragForce = 0.20f,
                        HitRadius = 0.024f,
                        WindAmplitude = 4.50f,
                        WindFrequency = 2.60f,
                        WindTurbulence = 0.65f,
                        BlendWeight = 1.0f,
                        RootToTipStiffnessFalloff = 0.72f,
                        RootToTipRadiusScale = 0.50f,
                        GravityDirection = Vector3.down,
                        WindDirection = Vector3.right
                    };

                case HairSimulationPreset.Aiming:
                    return new HairSimulationProfile
                    {
                        ProfileName = "Aiming",
                        Damping = 0.62f,
                        Elasticity = 0.32f,
                        Stiffness = 0.68f,
                        Inert = 0.55f,
                        GravityMultiplier = 0.90f,
                        DragForce = 0.65f,
                        HitRadius = 0.020f,
                        WindAmplitude = 0.08f,
                        WindFrequency = 0.75f,
                        WindTurbulence = 0.10f,
                        BlendWeight = 0.45f,
                        RootToTipStiffnessFalloff = 0.25f,
                        RootToTipRadiusScale = 0.75f,
                        GravityDirection = Vector3.down,
                        WindDirection = Vector3.right
                    };

                case HairSimulationPreset.CutsceneLocked:
                    return new HairSimulationProfile
                    {
                        ProfileName = "CutsceneLocked",
                        Damping = 0.95f,
                        Elasticity = 0.95f,
                        Stiffness = 0.98f,
                        Inert = 1.00f,
                        GravityMultiplier = 0.00f,
                        DragForce = 0.95f,
                        HitRadius = 0.020f,
                        WindAmplitude = 0.00f,
                        WindFrequency = 0.00f,
                        WindTurbulence = 0.00f,
                        BlendWeight = 0.00f,
                        RootToTipStiffnessFalloff = 0.00f,
                        RootToTipRadiusScale = 1.00f,
                        GravityDirection = Vector3.down,
                        WindDirection = Vector3.right
                    };

                case HairSimulationPreset.Dry:
                default:
                    return new HairSimulationProfile
                    {
                        ProfileName = "Dry",
                        Damping = 0.18f,
                        Elasticity = 0.15f,
                        Stiffness = 0.22f,
                        Inert = 0.12f,
                        GravityMultiplier = 1.00f,
                        DragForce = 0.25f,
                        HitRadius = 0.022f,
                        WindAmplitude = 0.35f,
                        WindFrequency = 1.25f,
                        WindTurbulence = 0.25f,
                        BlendWeight = 1.00f,
                        RootToTipStiffnessFalloff = 0.60f,
                        RootToTipRadiusScale = 0.55f,
                        GravityDirection = Vector3.down,
                        WindDirection = Vector3.right
                    };
            }
        }

        /// <summary>
        /// Linearly interpolates two simulation profiles with clamped t in [0, 1].
        /// </summary>
        public static HairSimulationProfile LerpProfile(HairSimulationProfile a, HairSimulationProfile b, float t)
        {
            float u = Mathf.Clamp01(t);
            Vector3 gravDir = Vector3.Lerp(a.GravityDirection, b.GravityDirection, u);
            Vector3 windDir = Vector3.Lerp(a.WindDirection, b.WindDirection, u);

            return new HairSimulationProfile
            {
                ProfileName = u < 0.5f ? a.ProfileName : b.ProfileName,
                Damping = Mathf.Lerp(a.Damping, b.Damping, u),
                Elasticity = Mathf.Lerp(a.Elasticity, b.Elasticity, u),
                Stiffness = Mathf.Lerp(a.Stiffness, b.Stiffness, u),
                Inert = Mathf.Lerp(a.Inert, b.Inert, u),
                GravityMultiplier = Mathf.Lerp(a.GravityMultiplier, b.GravityMultiplier, u),
                DragForce = Mathf.Lerp(a.DragForce, b.DragForce, u),
                HitRadius = Mathf.Lerp(a.HitRadius, b.HitRadius, u),
                WindAmplitude = Mathf.Lerp(a.WindAmplitude, b.WindAmplitude, u),
                WindFrequency = Mathf.Lerp(a.WindFrequency, b.WindFrequency, u),
                WindTurbulence = Mathf.Lerp(a.WindTurbulence, b.WindTurbulence, u),
                BlendWeight = Mathf.Lerp(a.BlendWeight, b.BlendWeight, u),
                RootToTipStiffnessFalloff = Mathf.Lerp(a.RootToTipStiffnessFalloff, b.RootToTipStiffnessFalloff, u),
                RootToTipRadiusScale = Mathf.Lerp(a.RootToTipRadiusScale, b.RootToTipRadiusScale, u),
                GravityDirection = gravDir.sqrMagnitude > 1e-6f ? gravDir.normalized : Vector3.down,
                WindDirection = windDir.sqrMagnitude > 1e-6f ? windDir.normalized : Vector3.right
            };
        }

        /// <summary>
        /// Smooth C1 cubic Hermite cross-fade between two simulation profiles.
        /// </summary>
        public static HairSimulationProfile SmoothLerpProfile(HairSimulationProfile a, HairSimulationProfile b, float t)
        {
            float u = Mathf.Clamp01(t);
            float s = u * u * (3f - 2f * u);
            return LerpProfile(a, b, s);
        }

        /// <summary>
        /// Computes a deterministic wind force vector for cutscene replay reproducibility.
        /// </summary>
        public Vector3 EvaluateDeterministicWind(float simTime, int chainId, int seed)
        {
            if (WindAmplitude <= 1e-5f)
            {
                return Vector3.zero;
            }

            Vector3 dir = WindDirection.sqrMagnitude > 1e-6f ? WindDirection.normalized : Vector3.right;
            float phase = AetherStrandBoneChainGenerator.HashToSignedUnit(chainId, seed) * Mathf.PI;
            float primaryWave = 0.65f + 0.35f * Mathf.Sin(simTime * WindFrequency * 2f * Mathf.PI + phase);
            float gustWave = 0.5f + 0.5f * Mathf.Sin(simTime * WindFrequency * 0.73f * 2f * Mathf.PI + phase * 1.7f);
            float magnitude = WindAmplitude * Mathf.Lerp(primaryWave, primaryWave * gustWave, WindTurbulence);

            Vector3 perp = Vector3.Cross(dir, Vector3.up);
            if (perp.sqrMagnitude < 1e-4f)
            {
                perp = Vector3.forward;
            }
            perp.Normalize();

            float lateral = Mathf.Sin(simTime * WindFrequency * 1.41f * 2f * Mathf.PI + phase * 2.3f)
                            * WindTurbulence * WindAmplitude * 0.25f;

            return dir * magnitude + perp * lateral;
        }
    }

    /// <summary>
    /// Common contract for clean-room physics backend adapters.
    /// </summary>
    public interface IAetherStrandPhysicsAdapter
    {
        string BackendName { get; }
        bool IsAvailable { get; }
        bool AttachChains(Transform rigRoot, GeneratedBoneChain[] chains, HairSimulationProfile profile, Transform[] colliderRoots = null);
        void ApplyProfile(HairSimulationProfile profile, float simTime, int deterministicSeed = 0);
        void RunCutscenePreRoll(HairSimulationProfile profile, int frames, float fixedDeltaTime, int seed);
        void Detach();
    }

    /// <summary>
    /// Shared reflection helpers with zero hard compile-time assembly dependencies.
    /// </summary>
    internal static class SafeReflectionUtil
    {
        private static readonly Dictionary<string, Type> TypeCache = new Dictionary<string, Type>(16);

        public static Type FindType(params string[] candidateFullNames)
        {
            if (candidateFullNames == null)
            {
                return null;
            }

            foreach (string name in candidateFullNames)
            {
                if (TypeCache.TryGetValue(name, out Type cached))
                {
                    if (cached != null)
                    {
                        return cached;
                    }
                    continue;
                }

                Type resolved = Type.GetType(name);
                if (resolved == null)
                {
                    Assembly[] assemblies = AppDomain.CurrentDomain.GetAssemblies();
                    for (int i = 0; i < assemblies.Length; i++)
                    {
                        resolved = assemblies[i].GetType(name);
                        if (resolved != null)
                        {
                            break;
                        }
                    }
                }

                TypeCache[name] = resolved;
                if (resolved != null)
                {
                    return resolved;
                }
            }

            return null;
        }

        public static bool SetMemberValue(object target, string memberName, object value)
        {
            if (target == null || string.IsNullOrEmpty(memberName))
            {
                return false;
            }

            Type t = target.GetType();
            const BindingFlags flags = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic;

            FieldInfo field = t.GetField(memberName, flags);
            if (field != null && IsAssignableValue(field.FieldType, value))
            {
                field.SetValue(target, value);
                return true;
            }

            PropertyInfo prop = t.GetProperty(memberName, flags);
            if (prop != null && prop.CanWrite && IsAssignableValue(prop.PropertyType, value))
            {
                prop.SetValue(target, value, null);
                return true;
            }

            return false;
        }

        public static object GetMemberValue(object target, string memberName)
        {
            if (target == null || string.IsNullOrEmpty(memberName))
            {
                return null;
            }

            Type t = target.GetType();
            const BindingFlags flags = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic;

            FieldInfo field = t.GetField(memberName, flags);
            if (field != null)
            {
                return field.GetValue(target);
            }

            PropertyInfo prop = t.GetProperty(memberName, flags);
            if (prop != null && prop.CanRead)
            {
                return prop.GetValue(target, null);
            }

            return null;
        }

        public static bool TryInvoke(object target, string methodName, params object[] args)
        {
            if (target == null || string.IsNullOrEmpty(methodName))
            {
                return false;
            }

            Type t = target.GetType();
            const BindingFlags flags = BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic;
            MethodInfo[] methods = t.GetMethods(flags);

            for (int i = 0; i < methods.Length; i++)
            {
                MethodInfo m = methods[i];
                if (m.Name != methodName)
                {
                    continue;
                }

                ParameterInfo[] parms = m.GetParameters();
                int argCount = args != null ? args.Length : 0;
                if (parms.Length != argCount)
                {
                    continue;
                }

                bool match = true;
                for (int p = 0; p < argCount; p++)
                {
                    if (!IsAssignableValue(parms[p].ParameterType, args[p]))
                    {
                        match = false;
                        break;
                    }
                }

                if (match)
                {
                    m.Invoke(target, args);
                    return true;
                }
            }

            return false;
        }

        private static bool IsAssignableValue(Type targetType, object value)
        {
            if (value == null)
            {
                return !targetType.IsValueType || Nullable.GetUnderlyingType(targetType) != null;
            }
            return targetType.IsInstanceOfType(value);
        }

        public static AnimationCurve BuildRootToTipCurve(float rootValue, float tipValue)
        {
            return new AnimationCurve(
                new Keyframe(0f, rootValue, 0f, 0f),
                new Keyframe(0.5f, Mathf.Lerp(rootValue, tipValue, 0.45f)),
                new Keyframe(1f, tipValue, 0f, 0f));
        }
    }

    /// <summary>
    /// Clean-room adapter for Dynamic Bone (maps damping, elasticity, stiffness, inert, radius,
    /// gravity/wind, and root-to-tip AnimationCurves via safe reflection or optional #if symbol).
    /// </summary>
    public sealed class DynamicBoneAdapter : IAetherStrandPhysicsAdapter
    {
        private readonly List<Component> _attachedComponents = new List<Component>();
        private GeneratedBoneChain[] _chains = Array.Empty<GeneratedBoneChain>();

        public string BackendName => "DynamicBone";

        private static Type ResolveDynamicBoneType()
        {
#if AETHERSTRAND_DYNAMIC_BONE
            return typeof(global::DynamicBone);
#else
            return SafeReflectionUtil.FindType("DynamicBone");
#endif
        }

        private static Type ResolveColliderBaseType()
        {
            return SafeReflectionUtil.FindType("DynamicBoneColliderBase", "DynamicBoneCollider");
        }

        public bool IsAvailable => ResolveDynamicBoneType() != null;

        public bool AttachChains(
            Transform rigRoot,
            GeneratedBoneChain[] chains,
            HairSimulationProfile profile,
            Transform[] colliderRoots = null)
        {
            Detach();
            Type dbType = ResolveDynamicBoneType();
            if (dbType == null || rigRoot == null || chains == null || chains.Length == 0)
            {
                return false;
            }

            _chains = chains;
            List<Component> discoveredColliders = CollectColliders(colliderRoots, ResolveColliderBaseType());

            for (int i = 0; i < chains.Length; i++)
            {
                GeneratedBoneChain chain = chains[i];
                if (chain == null || chain.RootBone == null)
                {
                    continue;
                }

                Component comp = rigRoot.gameObject.AddComponent(dbType);
                SafeReflectionUtil.SetMemberValue(comp, "m_Root", chain.RootBone);

                if (discoveredColliders.Count > 0)
                {
                    object colliderListObj = SafeReflectionUtil.GetMemberValue(comp, "m_Colliders");
                    if (colliderListObj is IList list)
                    {
                        list.Clear();
                        for (int c = 0; c < discoveredColliders.Count; c++)
                        {
                            list.Add(discoveredColliders[c]);
                        }
                    }
                }

                _attachedComponents.Add(comp);
            }

            ApplyProfile(profile, 0f, 1337);
            return _attachedComponents.Count > 0;
        }

        public void ApplyProfile(HairSimulationProfile profile, float simTime, int deterministicSeed = 0)
        {
            AnimationCurve dampingCurve = SafeReflectionUtil.BuildRootToTipCurve(1f, 0.75f);
            AnimationCurve elasticityCurve = SafeReflectionUtil.BuildRootToTipCurve(1f, 1f - profile.RootToTipStiffnessFalloff * 0.5f);
            AnimationCurve stiffnessCurve = SafeReflectionUtil.BuildRootToTipCurve(1f, 1f - profile.RootToTipStiffnessFalloff);
            AnimationCurve inertCurve = SafeReflectionUtil.BuildRootToTipCurve(1f, 0.6f);
            AnimationCurve radiusCurve = SafeReflectionUtil.BuildRootToTipCurve(1f, profile.RootToTipRadiusScale);

            Vector3 gravityVec = profile.GravityDirection.normalized * (0.01f * profile.GravityMultiplier);

            for (int i = 0; i < _attachedComponents.Count; i++)
            {
                Component comp = _attachedComponents[i];
                if (comp == null)
                {
                    continue;
                }

                int chainId = (i < _chains.Length && _chains[i] != null) ? _chains[i].CurveId : i;
                Vector3 windForce = profile.EvaluateDeterministicWind(simTime, chainId, deterministicSeed) * 0.01f;

                SafeReflectionUtil.SetMemberValue(comp, "m_Damping", profile.Damping);
                SafeReflectionUtil.SetMemberValue(comp, "m_DampingDistrib", dampingCurve);
                SafeReflectionUtil.SetMemberValue(comp, "m_Elasticity", profile.Elasticity);
                SafeReflectionUtil.SetMemberValue(comp, "m_ElasticityDistrib", elasticityCurve);
                SafeReflectionUtil.SetMemberValue(comp, "m_Stiffness", profile.Stiffness);
                SafeReflectionUtil.SetMemberValue(comp, "m_StiffnessDistrib", stiffnessCurve);
                SafeReflectionUtil.SetMemberValue(comp, "m_Inert", profile.Inert);
                SafeReflectionUtil.SetMemberValue(comp, "m_InertDistrib", inertCurve);
                SafeReflectionUtil.SetMemberValue(comp, "m_Radius", profile.HitRadius);
                SafeReflectionUtil.SetMemberValue(comp, "m_RadiusDistrib", radiusCurve);
                SafeReflectionUtil.SetMemberValue(comp, "m_Gravity", gravityVec);
                SafeReflectionUtil.SetMemberValue(comp, "m_Force", windForce);
                SafeReflectionUtil.SetMemberValue(comp, "m_Weight", profile.BlendWeight);

                SafeReflectionUtil.TryInvoke(comp, "UpdateParameters");
            }
        }

        public void RunCutscenePreRoll(HairSimulationProfile profile, int frames, float fixedDeltaTime, int seed)
        {
            int steps = Mathf.Max(0, frames);
            float dt = Mathf.Max(1f / 240f, fixedDeltaTime);
            for (int f = 0; f < steps; f++)
            {
                float simTime = f * dt;
                ApplyProfile(profile, simTime, seed);
                for (int i = 0; i < _attachedComponents.Count; i++)
                {
                    if (_attachedComponents[i] != null)
                    {
                        SafeReflectionUtil.TryInvoke(_attachedComponents[i], "UpdateDynamicBones", dt);
                    }
                }
            }
        }

        public void Detach()
        {
            for (int i = 0; i < _attachedComponents.Count; i++)
            {
                if (_attachedComponents[i] != null)
                {
                    if (Application.isPlaying)
                    {
                        UnityEngine.Object.Destroy(_attachedComponents[i]);
                    }
                    else
                    {
                        UnityEngine.Object.DestroyImmediate(_attachedComponents[i]);
                    }
                }
            }
            _attachedComponents.Clear();
            _chains = Array.Empty<GeneratedBoneChain>();
        }

        private static List<Component> CollectColliders(Transform[] roots, Type colliderType)
        {
            List<Component> result = new List<Component>();
            if (roots == null || colliderType == null)
            {
                return result;
            }

            for (int i = 0; i < roots.Length; i++)
            {
                if (roots[i] == null)
                {
                    continue;
                }
                Component[] found = roots[i].GetComponentsInChildren(colliderType, true);
                result.AddRange(found);
            }

            return result;
        }
    }

    /// <summary>
    /// Clean-room adapter for Magica Cloth 2 (maps BoneCloth root transforms, inertia,
    /// gravity, damping, stiffness, radius, and blend weight via safe reflection).
    /// </summary>
    public sealed class MagicaCloth2Adapter : IAetherStrandPhysicsAdapter
    {
        private Component _clothComponent;
        private GeneratedBoneChain[] _chains = Array.Empty<GeneratedBoneChain>();

        public string BackendName => "MagicaCloth2";

        private static Type ResolveMagicaClothType()
        {
#if AETHERSTRAND_MAGICA_CLOTH_2
            return typeof(global::MagicaCloth2.MagicaCloth);
#else
            return SafeReflectionUtil.FindType("MagicaCloth2.MagicaCloth");
#endif
        }

        public bool IsAvailable => ResolveMagicaClothType() != null;

        public bool AttachChains(
            Transform rigRoot,
            GeneratedBoneChain[] chains,
            HairSimulationProfile profile,
            Transform[] colliderRoots = null)
        {
            Detach();
            Type mcType = ResolveMagicaClothType();
            if (mcType == null || rigRoot == null || chains == null || chains.Length == 0)
            {
                return false;
            }

            _chains = chains;
            _clothComponent = rigRoot.gameObject.AddComponent(mcType);

            object serializeData = SafeReflectionUtil.GetMemberValue(_clothComponent, "SerializeData");
            if (serializeData != null)
            {
                // Set ClothType = BoneCloth (enum value 0 in Magica Cloth 2).
                FieldInfo clothTypeField = serializeData.GetType().GetField("clothType");
                if (clothTypeField != null && clothTypeField.FieldType.IsEnum)
                {
                    object boneClothEnum = Enum.ToObject(clothTypeField.FieldType, 0);
                    clothTypeField.SetValue(serializeData, boneClothEnum);
                }

                // Populate rootBones list with every generated chain root transform.
                object rootBonesObj = SafeReflectionUtil.GetMemberValue(serializeData, "rootBones");
                if (rootBonesObj is IList rootList)
                {
                    rootList.Clear();
                    for (int i = 0; i < chains.Length; i++)
                    {
                        if (chains[i] != null && chains[i].RootBone != null)
                        {
                            rootList.Add(chains[i].RootBone);
                        }
                    }
                }
            }

            ApplyProfile(profile, 0f, 1337);
            SafeReflectionUtil.TryInvoke(_clothComponent, "BuildAndRun");
            return true;
        }

        public void ApplyProfile(HairSimulationProfile profile, float simTime, int deterministicSeed = 0)
        {
            if (_clothComponent == null)
            {
                return;
            }

            object serializeData = SafeReflectionUtil.GetMemberValue(_clothComponent, "SerializeData");
            if (serializeData == null)
            {
                return;
            }

            // Gravity & direction
            SafeReflectionUtil.SetMemberValue(serializeData, "gravity", 9.81f * profile.GravityMultiplier);
            SafeReflectionUtil.SetMemberValue(serializeData, "gravityDirection", profile.GravityDirection.normalized);
            SafeReflectionUtil.SetMemberValue(serializeData, "blendWeight", profile.BlendWeight);

            // Damping & Radius (CurveSerializeData or float fallback)
            SetCurveOrFloat(serializeData, "damping", profile.Damping, profile.Damping * 0.85f);
            SetCurveOrFloat(serializeData, "radius", profile.HitRadius, profile.HitRadius * profile.RootToTipRadiusScale);

            // Inertia constraint mapping
            object inertia = SafeReflectionUtil.GetMemberValue(serializeData, "inertiaConstraint");
            if (inertia != null)
            {
                SafeReflectionUtil.SetMemberValue(inertia, "worldInertia", Mathf.Clamp01(1f - profile.Inert));
                SafeReflectionUtil.SetMemberValue(inertia, "localInertia", Mathf.Clamp01(1f - profile.Inert * 0.8f));
                SafeReflectionUtil.SetMemberValue(inertia, "depthInertia", Mathf.Clamp01(profile.DragForce));
            }

            // Angle restoration (stiffness)
            object angleRestore = SafeReflectionUtil.GetMemberValue(serializeData, "angleRestorationConstraint");
            if (angleRestore != null)
            {
                SetCurveOrFloat(angleRestore, "stiffness", profile.Stiffness, profile.Stiffness * (1f - profile.RootToTipStiffnessFalloff));
                SafeReflectionUtil.SetMemberValue(angleRestore, "velocityAttenuation", profile.Damping);
            }

            // Wind influence
            object wind = SafeReflectionUtil.GetMemberValue(serializeData, "wind");
            if (wind != null)
            {
                SafeReflectionUtil.SetMemberValue(wind, "influence", Mathf.Clamp01(profile.WindAmplitude / 5f));
                SafeReflectionUtil.SetMemberValue(wind, "frequency", profile.WindFrequency);
                SafeReflectionUtil.SetMemberValue(wind, "turbulence", profile.WindTurbulence);
            }

            SafeReflectionUtil.TryInvoke(_clothComponent, "SetParameterChange");
        }

        public void RunCutscenePreRoll(HairSimulationProfile profile, int frames, float fixedDeltaTime, int seed)
        {
            if (_clothComponent == null)
            {
                return;
            }

            ApplyProfile(profile, 0f, seed);
            SafeReflectionUtil.TryInvoke(_clothComponent, "ResetCloth");

            int steps = Mathf.Max(0, frames);
            float dt = Mathf.Max(1f / 240f, fixedDeltaTime);
            for (int f = 0; f < steps; f++)
            {
                ApplyProfile(profile, f * dt, seed);
            }
        }

        public void Detach()
        {
            if (_clothComponent != null)
            {
                if (Application.isPlaying)
                {
                    UnityEngine.Object.Destroy(_clothComponent);
                }
                else
                {
                    UnityEngine.Object.DestroyImmediate(_clothComponent);
                }
                _clothComponent = null;
            }
            _chains = Array.Empty<GeneratedBoneChain>();
        }

        private static void SetCurveOrFloat(object owner, string memberName, float rootVal, float tipVal)
        {
            object member = SafeReflectionUtil.GetMemberValue(owner, memberName);
            if (member == null)
            {
                SafeReflectionUtil.SetMemberValue(owner, memberName, rootVal);
                return;
            }

            // Magica Cloth 2 uses CurveSerializeData with value + useCurve + curve fields.
            if (!SafeReflectionUtil.SetMemberValue(member, "value", rootVal))
            {
                SafeReflectionUtil.SetMemberValue(owner, memberName, rootVal);
                return;
            }

            SafeReflectionUtil.SetMemberValue(member, "useCurve", true);
            SafeReflectionUtil.SetMemberValue(member, "curve", SafeReflectionUtil.BuildRootToTipCurve(1f, rootVal > 1e-5f ? tipVal / rootVal : 1f));
        }
    }

    /// <summary>
    /// Clean-room adapter for VRM SpringBone (supports both VRM 1.0 VRM10SpringBoneJoint and
    /// VRM 0.x VRMSpringBone with head/body collider group binding via safe reflection).
    /// </summary>
    public sealed class VrmSpringBoneAdapter : IAetherStrandPhysicsAdapter
    {
        private readonly List<Component> _attachedComponents = new List<Component>();
        private bool _isVrm10;

        public string BackendName => _isVrm10 ? "VRM10SpringBone" : "VRMSpringBone";

        private static Type ResolveVrm10JointType()
        {
#if AETHERSTRAND_VRM_SPRINGBONE
            return SafeReflectionUtil.FindType("UniVRM10.VRM10SpringBoneJoint");
#else
            return SafeReflectionUtil.FindType("UniVRM10.VRM10SpringBoneJoint");
#endif
        }

        private static Type ResolveVrm0xSpringType()
        {
            return SafeReflectionUtil.FindType("VRM.VRMSpringBone");
        }

        public bool IsAvailable => ResolveVrm10JointType() != null || ResolveVrm0xSpringType() != null;

        public bool AttachChains(
            Transform rigRoot,
            GeneratedBoneChain[] chains,
            HairSimulationProfile profile,
            Transform[] colliderRoots = null)
        {
            Detach();
            if (rigRoot == null || chains == null || chains.Length == 0)
            {
                return false;
            }

            Type vrm10Type = ResolveVrm10JointType();
            if (vrm10Type != null)
            {
                _isVrm10 = true;
                for (int c = 0; c < chains.Length; c++)
                {
                    GeneratedBoneChain chain = chains[c];
                    if (chain == null || chain.Bones == null)
                    {
                        continue;
                    }

                    // VRM 1.0 attaches a VRM10SpringBoneJoint to each bone along the chain.
                    for (int b = 0; b < chain.Bones.Length; b++)
                    {
                        if (chain.Bones[b] == null)
                        {
                            continue;
                        }
                        Component joint = chain.Bones[b].gameObject.AddComponent(vrm10Type);
                        _attachedComponents.Add(joint);
                    }
                }

                ApplyProfile(profile, 0f, 1337);
                return _attachedComponents.Count > 0;
            }

            Type vrm0xType = ResolveVrm0xSpringType();
            if (vrm0xType != null)
            {
                _isVrm10 = false;
                Component spring = rigRoot.gameObject.AddComponent(vrm0xType);

                object rootBonesObj = SafeReflectionUtil.GetMemberValue(spring, "RootBones");
                if (rootBonesObj is IList rootList)
                {
                    rootList.Clear();
                    for (int c = 0; c < chains.Length; c++)
                    {
                        if (chains[c] != null && chains[c].RootBone != null)
                        {
                            rootList.Add(chains[c].RootBone);
                        }
                    }
                }

                // Bind discovered head/body VRMSpringBoneColliderGroups.
                Type colliderGroupType = SafeReflectionUtil.FindType("VRM.VRMSpringBoneColliderGroup");
                if (colliderGroupType != null && colliderRoots != null)
                {
                    List<Component> groups = new List<Component>();
                    for (int i = 0; i < colliderRoots.Length; i++)
                    {
                        if (colliderRoots[i] != null)
                        {
                            groups.AddRange(colliderRoots[i].GetComponentsInChildren(colliderGroupType, true));
                        }
                    }

                    if (groups.Count > 0)
                    {
                        Array typedArray = Array.CreateInstance(colliderGroupType, groups.Count);
                        for (int g = 0; g < groups.Count; g++)
                        {
                            typedArray.SetValue(groups[g], g);
                        }
                        SafeReflectionUtil.SetMemberValue(spring, "ColliderGroups", typedArray);
                    }
                }

                _attachedComponents.Add(spring);
                ApplyProfile(profile, 0f, 1337);
                return true;
            }

            return false;
        }

        public void ApplyProfile(HairSimulationProfile profile, float simTime, int deterministicSeed = 0)
        {
            // Scale stiffness up cleanly when BlendWeight drops toward CutsceneLocked.
            float effectiveStiffness = Mathf.Lerp(4.0f, Mathf.Clamp(profile.Stiffness * 2.5f, 0.05f, 4.0f), profile.BlendWeight);
            float effectiveGravity = profile.GravityMultiplier * profile.BlendWeight;
            float effectiveDrag = Mathf.Lerp(1.0f, profile.DragForce, profile.BlendWeight);
            Vector3 gravDir = profile.GravityDirection.sqrMagnitude > 1e-6f ? profile.GravityDirection.normalized : Vector3.down;

            for (int i = 0; i < _attachedComponents.Count; i++)
            {
                Component comp = _attachedComponents[i];
                if (comp == null)
                {
                    continue;
                }

                if (_isVrm10)
                {
                    SafeReflectionUtil.SetMemberValue(comp, "m_stiffnessForce", effectiveStiffness);
                    SafeReflectionUtil.SetMemberValue(comp, "m_gravityPower", effectiveGravity);
                    SafeReflectionUtil.SetMemberValue(comp, "m_gravityDir", gravDir);
                    SafeReflectionUtil.SetMemberValue(comp, "m_dragForce", effectiveDrag);
                    SafeReflectionUtil.SetMemberValue(comp, "m_jointRadius", profile.HitRadius);
                }
                else
                {
                    SafeReflectionUtil.SetMemberValue(comp, "m_stiffnessForce", effectiveStiffness);
                    SafeReflectionUtil.SetMemberValue(comp, "m_gravityPower", effectiveGravity);
                    SafeReflectionUtil.SetMemberValue(comp, "m_gravityDir", gravDir);
                    SafeReflectionUtil.SetMemberValue(comp, "m_dragForce", effectiveDrag);
                    SafeReflectionUtil.SetMemberValue(comp, "m_hitRadius", profile.HitRadius);
                }
            }
        }

        public void RunCutscenePreRoll(HairSimulationProfile profile, int frames, float fixedDeltaTime, int seed)
        {
            ApplyProfile(profile, 0f, seed);
            int steps = Mathf.Max(0, frames);
            float dt = Mathf.Max(1f / 240f, fixedDeltaTime);
            for (int f = 0; f < steps; f++)
            {
                ApplyProfile(profile, f * dt, seed);
                for (int i = 0; i < _attachedComponents.Count; i++)
                {
                    if (_attachedComponents[i] != null)
                    {
                        SafeReflectionUtil.TryInvoke(_attachedComponents[i], "Setup");
                    }
                }
            }
        }

        public void Detach()
        {
            for (int i = 0; i < _attachedComponents.Count; i++)
            {
                if (_attachedComponents[i] != null)
                {
                    if (Application.isPlaying)
                    {
                        UnityEngine.Object.Destroy(_attachedComponents[i]);
                    }
                    else
                    {
                        UnityEngine.Object.DestroyImmediate(_attachedComponents[i]);
                    }
                }
            }
            _attachedComponents.Clear();
        }
    }

    /// <summary>
    /// Runtime MonoBehaviour orchestrating backend adapter selection, smooth profile cross-fades
    /// (Dry / Wet / Windy / Aiming / CutsceneLocked), and deterministic cutscene pre-roll.
    /// </summary>
    public sealed class AetherStrandPhysicsController : MonoBehaviour
    {
        [Header("Backend Selection")]
        public PhysicsBackendKind PreferredBackend = PhysicsBackendKind.Auto;
        public Transform[] ColliderRoots;

        [Header("Simulation Profile Blending")]
        public HairSimulationPreset InitialPreset = HairSimulationPreset.Dry;
        public int DeterministicSeed = 1337;

        private IAetherStrandPhysicsAdapter _activeAdapter;
        private HairSimulationProfile _fromProfile;
        private HairSimulationProfile _targetProfile;
        private HairSimulationProfile _currentProfile;
        private float _blendElapsed;
        private float _blendDuration;
        private float _simTime;

        public HairSimulationProfile CurrentProfile => _currentProfile;
        public string ActiveBackendName => _activeAdapter != null ? _activeAdapter.BackendName : "None";

        private void Awake()
        {
            _currentProfile = HairSimulationProfile.GetPreset(InitialPreset);
            _fromProfile = _currentProfile;
            _targetProfile = _currentProfile;
        }

        public bool Initialize(GeneratedBoneChain[] chains)
        {
            _activeAdapter = ResolveAdapter(PreferredBackend);
            if (_activeAdapter == null || !_activeAdapter.IsAvailable)
            {
                return false;
            }

            return _activeAdapter.AttachChains(transform, chains, _currentProfile, ColliderRoots);
        }

        public void TransitionToPreset(HairSimulationPreset preset, float fadeDurationSeconds = 0.35f)
        {
            TransitionToProfile(HairSimulationProfile.GetPreset(preset), fadeDurationSeconds);
        }

        public void TransitionToProfile(HairSimulationProfile target, float fadeDurationSeconds = 0.35f)
        {
            _fromProfile = _currentProfile;
            _targetProfile = target;
            _blendElapsed = 0f;
            _blendDuration = Mathf.Max(0f, fadeDurationSeconds);

            if (_blendDuration <= 1e-5f)
            {
                _currentProfile = target;
                _activeAdapter?.ApplyProfile(_currentProfile, _simTime, DeterministicSeed);
            }
        }

        public void TriggerCutscenePreRoll(int seed, int frames = 30, float fixedDeltaTime = 1f / 60f)
        {
            DeterministicSeed = seed;
            _simTime = 0f;
            _activeAdapter?.RunCutscenePreRoll(_currentProfile, frames, fixedDeltaTime, seed);
        }

        private void LateUpdate()
        {
            if (_activeAdapter == null)
            {
                return;
            }

            float dt = Time.deltaTime;
            _simTime += dt;

            if (_blendDuration > 1e-5f && _blendElapsed < _blendDuration)
            {
                _blendElapsed = Mathf.Min(_blendElapsed + dt, _blendDuration);
                float t = _blendElapsed / _blendDuration;
                _currentProfile = HairSimulationProfile.SmoothLerpProfile(_fromProfile, _targetProfile, t);
            }

            _activeAdapter.ApplyProfile(_currentProfile, _simTime, DeterministicSeed);
        }

        private void OnDestroy()
        {
            _activeAdapter?.Detach();
            _activeAdapter = null;
        }

        public static IAetherStrandPhysicsAdapter ResolveAdapter(PhysicsBackendKind kind)
        {
            if (kind == PhysicsBackendKind.DynamicBone)
            {
                return new DynamicBoneAdapter();
            }
            if (kind == PhysicsBackendKind.MagicaCloth2)
            {
                return new MagicaCloth2Adapter();
            }
            if (kind == PhysicsBackendKind.VrmSpringBone)
            {
                return new VrmSpringBoneAdapter();
            }

            // Auto-detect first installed backend in priority order.
            IAetherStrandPhysicsAdapter[] candidates =
            {
                new MagicaCloth2Adapter(),
                new VrmSpringBoneAdapter(),
                new DynamicBoneAdapter()
            };

            for (int i = 0; i < candidates.Length; i++)
            {
                if (candidates[i].IsAvailable)
                {
                    return candidates[i];
                }
            }

            return null;
        }
    }
}
