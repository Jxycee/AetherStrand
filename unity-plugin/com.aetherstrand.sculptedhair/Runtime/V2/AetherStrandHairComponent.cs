using UnityEngine;

namespace AetherStrand.V2
{
    /// <summary>
    /// Optional compiler/baker contract implemented by runtime hair rig components so the overlay
    /// can trigger live recompilation and L1 SH baking without hard-coding concrete scene types.
    /// </summary>
    public interface IAetherStrandStudioTarget
    {
        string DisplayName { get; }
        Bounds WorldBounds { get; }
        Vector3 HeadSdfCenterWorld { get; }
        float HeadSdfRadius { get; }
        int TriangleCount { get; }
        int VertexCount { get; }
        bool SupportsLiveRecompile { get; }
        bool SupportsL1ShBake { get; }
        void RecompileHairMesh();
        void BakeL1SphericalHarmonics();
    }

    public enum HairQualityTier
    {
        Hero = 0,
        Gameplay = 1,
        Crowd = 2,
        Mobile = 3
    }

    public enum ShortHairFadePattern
    {
        SmoothTaper = 0,
        HighFade = 1,
        MidFade = 2,
        LowFade = 3,
        SkinFade = 4
    }

    public enum HatCompressionProfile
    {
        None = 0,
        Beanie = 1,
        Cap = 2,
        FullHelmet = 3,
        Hood = 4
    }

    /// <summary>
    /// Runtime host component bound by AetherStrandHairInspector.
    /// Stores serialized authoring parameters for Preset/Compiler, Style Dial,
    /// Short-Hair Fade, Physics/Hats, and live geometry budgets.
    /// </summary>
    [DisallowMultipleComponent]
    public class AetherStrandHairComponent : MonoBehaviour, IAetherStrandStudioTarget
    {
        [Header("Preset & Compiler")]
        public ScriptableObject presetAsset;
        public HairQualityTier qualityTier = HairQualityTier.Gameplay;
        public int deterministicSeed = 2026;
        public bool autoRecompile = true;
        public bool enableInnerMass = true;
        public bool enableMainLocks = true;
        public bool enableEdgeCards = true;
        public bool enableStrandCards = true;
        public bool enableFadeCaps = true;

        [Header("Style Dial")]
        [Range(0f, 1f)] public float clumping = 0.45f;
        [Range(0f, 1f)] public float frizzAmplitude = 0.15f;
        [Range(0f, 8f)] public float curlFrequency = 1.5f;
        [Range(-1f, 1f)] public float partingOffset = 0.0f;
        [Range(0f, 2f)] public float rootVolume = 1.0f;
        [Range(0f, 1f)] public float gravitySag = 0.35f;
        [Range(0.05f, 1f)] public float tipTaper = 0.25f;
        [Range(-0.5f, 0.5f)] public float specularShift = 0.08f;

        [Header("Short-Hair Fade")]
        public bool useShortHairFade = false;
        public ShortHairFadePattern fadePattern = ShortHairFadePattern.MidFade;
        [Range(0f, 1f)] public float fadeHeight = 0.35f;
        [Range(0.01f, 1f)] public float fadeTransitionSoftness = 0.25f;
        [Range(0f, 1f)] public float scalpBlendFalloff = 0.5f;
        [Range(0f, 1f)] public float crownWhirlStrength = 0.3f;

        [Header("Physics & Hats")]
        public bool enableSimulation = true;
        [Range(0f, 1f)] public float stiffness = 0.65f;
        [Range(0f, 1f)] public float damping = 0.22f;
        [Range(0f, 2f)] public float windSensitivity = 0.75f;
        [Range(0.05f, 0.25f)] public float headSdfRadius = 0.105f;
        public Vector3 headSdfLocalOffset = new Vector3(0f, 0.08f, 0f);
        [Range(0f, 0.05f)] public float headSdfCollisionMargin = 0.006f;
        public HatCompressionProfile hatProfile = HatCompressionProfile.None;
        [Range(0f, 1f)] public float hatCompressionDepth = 0.0f;
        [Range(0.01f, 0.5f)] public float hatRimBlend = 0.15f;

        [Header("Budget & Metrics")]
        [Min(500)] public int triangleBudget = 24000;
        [Min(500)] public int vertexBudget = 32000;
        [SerializeField] private int currentTriangles;
        [SerializeField] private int currentVertices;

        public string DisplayName => gameObject.name;

        public Bounds WorldBounds
        {
            get
            {
                Renderer r = GetComponentInChildren<Renderer>();
                return r != null ? r.bounds : new Bounds(transform.position + headSdfLocalOffset, Vector3.one * 0.35f);
            }
        }

        public Vector3 HeadSdfCenterWorld => transform.TransformPoint(headSdfLocalOffset);
        public float HeadSdfRadius => headSdfRadius;

        public int TriangleCount
        {
            get
            {
                MeshFilter mf = GetComponent<MeshFilter>();
                if (mf != null && mf.sharedMesh != null)
                {
                    Mesh mesh = mf.sharedMesh;
                    int indexCount = 0;
                    for (int s = 0; s < mesh.subMeshCount; s++)
                    {
                        indexCount += (int)mesh.GetIndexCount(s);
                    }
                    return indexCount / 3;
                }

                return currentTriangles;
            }
        }

        public int VertexCount
        {
            get
            {
                MeshFilter mf = GetComponent<MeshFilter>();
                if (mf != null && mf.sharedMesh != null)
                {
                    return mf.sharedMesh.vertexCount;
                }

                return currentVertices;
            }
        }

        public bool SupportsLiveRecompile => false;
        public bool SupportsL1ShBake => false;

        public void RecompileHairMesh()
        {
            // Live AetherStrandUniversalCompiler integration is not wired on this component yet.
            // Sync cached counts from any attached MeshFilter rather than writing synthetic estimates.
            MeshFilter mf = GetComponent<MeshFilter>();
            if (mf != null && mf.sharedMesh != null)
            {
                currentTriangles = TriangleCount;
                currentVertices = VertexCount;
            }
            else
            {
                currentTriangles = 0;
                currentVertices = 0;
            }

            Debug.LogWarning(
                $"[AetherStrand] Live runtime recompilation is not wired on '{gameObject.name}' yet. " +
                "Compile hair presets through the AetherStrand compiler/authoring pipeline.",
                this);
        }

        public void BakeL1SphericalHarmonics()
        {
            // Not wired yet: AetherStrandL1ShBaker.Bake needs CompiledHairMeshData from live compilation.
            Debug.LogWarning(
                $"[AetherStrand] L1 SH baking is not wired on '{gameObject.name}' yet " +
                "(requires CompiledHairMeshData from live compilation).",
                this);
        }
    }
}
