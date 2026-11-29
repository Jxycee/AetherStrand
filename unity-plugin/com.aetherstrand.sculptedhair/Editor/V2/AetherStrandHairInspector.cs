#if UNITY_EDITOR
using System;
using UnityEditor;
using UnityEditor.UIElements;
using UnityEngine;
using UnityEngine.UIElements;

namespace AetherStrand.HairStudio.Editor
{
    /// <summary>
    /// Canonical 5-layer card architecture shared across AetherStrand 2.0 Unity & Blender tools.
    /// </summary>
    public enum CardLayerId
    {
        InnerMass = 0,
        MainLocks = 1,
        EdgeCards = 2,
        StrandCards = 3,
        FadeCaps = 4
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
                    return mf.sharedMesh.triangles.Length / 3;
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

        public void RecompileHairMesh()
        {
            // Compute deterministic telemetry estimate when no compiled MeshFilter is attached yet.
            int activeLayers =
                (enableInnerMass ? 1 : 0) +
                (enableMainLocks ? 1 : 0) +
                (enableEdgeCards ? 1 : 0) +
                (enableStrandCards ? 1 : 0) +
                (enableFadeCaps ? 1 : 0);

            float tierScale = qualityTier switch
            {
                HairQualityTier.Hero => 1.35f,
                HairQualityTier.Gameplay => 1.00f,
                HairQualityTier.Crowd => 0.55f,
                HairQualityTier.Mobile => 0.35f,
                _ => 1.00f
            };

            currentTriangles = Mathf.RoundToInt(activeLayers * 3600f * tierScale);
            currentVertices = Mathf.RoundToInt(currentTriangles * 1.28f);
        }

        public void BakeL1SphericalHarmonics()
        {
            // Placeholder hook for the M4/M5 L1 SH irradiance baker pipeline.
            EditorUtility.SetDirty(this);
        }
    }

    /// <summary>
    /// Unity 6 UI Toolkit CustomEditor for AetherStrandHairComponent.
    /// Strictly uses CreateInspectorGUI() with zero legacy IMGUI calls.
    /// </summary>
    [CustomEditor(typeof(AetherStrandHairComponent))]
    [CanEditMultipleObjects]
    public sealed class AetherStrandHairInspector : UnityEditor.Editor
    {
        private const string ActiveTabSessionKey = "AetherStrand.Inspector.ActiveTab";

        private enum InspectorTab
        {
            PresetCompiler = 0,
            StyleDial = 1,
            ShortHairFade = 2,
            PhysicsHats = 3
        }

        private InspectorTab _activeTab;
        private Button[] _tabButtons;
        private VisualElement[] _tabPages;

        private ProgressBar _triBudgetBar;
        private ProgressBar _vertBudgetBar;
        private Label _budgetSummaryLabel;
        private Label _layerStatusLabel;

        public override VisualElement CreateInspectorGUI()
        {
            _activeTab = (InspectorTab)SessionState.GetInt(ActiveTabSessionKey, 0);

            VisualElement root = new VisualElement();
            root.style.paddingTop = 4;
            root.style.paddingBottom = 6;

            root.Add(BuildHeaderBanner());
            root.Add(BuildLiveBudgetCard());
            root.Add(BuildTabStrip());

            VisualElement pageContainer = new VisualElement();
            pageContainer.style.marginTop = 6;
            pageContainer.style.paddingTop = 8;
            pageContainer.style.paddingBottom = 8;
            pageContainer.style.paddingLeft = 8;
            pageContainer.style.paddingRight = 8;
            pageContainer.style.backgroundColor = new Color(0.18f, 0.18f, 0.18f, 0.45f);
            pageContainer.style.borderTopLeftRadius = 6;
            pageContainer.style.borderTopRightRadius = 6;
            pageContainer.style.borderBottomLeftRadius = 6;
            pageContainer.style.borderBottomRightRadius = 6;

            _tabPages = new[]
            {
                BuildPresetCompilerPage(),
                BuildStyleDialPage(),
                BuildShortHairFadePage(),
                BuildPhysicsHatsPage()
            };

            for (int i = 0; i < _tabPages.Length; i++)
            {
                pageContainer.Add(_tabPages[i]);
            }

            root.Add(pageContainer);

            SelectTab(_activeTab);
            RefreshBudgetBar();

            // Live reactive updates whenever serialized properties change or mesh updates.
            root.TrackSerializedObjectValue(serializedObject, _ => RefreshBudgetBar());
            root.schedule.Execute(RefreshBudgetBar).Every(350);

            return root;
        }

        private VisualElement BuildHeaderBanner()
        {
            VisualElement header = new VisualElement();
            header.style.flexDirection = FlexDirection.Row;
            header.style.justifyContent = Justify.SpaceBetween;
            header.style.alignItems = Align.Center;
            header.style.marginBottom = 6;

            Label title = new Label("AetherStrand Hair Studio 2.0");
            title.style.unityFontStyleAndWeight = FontStyle.Bold;
            title.style.fontSize = 14;

            Label badge = new Label("Unity 6 URP");
            badge.style.fontSize = 10;
            badge.style.paddingLeft = 6;
            badge.style.paddingRight = 6;
            badge.style.paddingTop = 2;
            badge.style.paddingBottom = 2;
            badge.style.borderTopLeftRadius = 4;
            badge.style.borderTopRightRadius = 4;
            badge.style.borderBottomLeftRadius = 4;
            badge.style.borderBottomRightRadius = 4;
            badge.style.backgroundColor = new Color(0.14f, 0.45f, 0.62f, 0.85f);
            badge.style.color = Color.white;

            header.Add(title);
            header.Add(badge);
            return header;
        }

        private VisualElement BuildLiveBudgetCard()
        {
            VisualElement card = new VisualElement();
            card.style.marginBottom = 8;
            card.style.paddingTop = 6;
            card.style.paddingBottom = 6;
            card.style.paddingLeft = 8;
            card.style.paddingRight = 8;
            card.style.backgroundColor = new Color(0.14f, 0.15f, 0.17f, 0.75f);
            card.style.borderTopWidth = 1;
            card.style.borderBottomWidth = 1;
            card.style.borderLeftWidth = 1;
            card.style.borderRightWidth = 1;
            card.style.borderTopColor = new Color(0.30f, 0.34f, 0.40f, 0.6f);
            card.style.borderBottomColor = new Color(0.30f, 0.34f, 0.40f, 0.6f);
            card.style.borderLeftColor = new Color(0.30f, 0.34f, 0.40f, 0.6f);
            card.style.borderRightColor = new Color(0.30f, 0.34f, 0.40f, 0.6f);
            card.style.borderTopLeftRadius = 6;
            card.style.borderTopRightRadius = 6;
            card.style.borderBottomLeftRadius = 6;
            card.style.borderBottomRightRadius = 6;

            Label cardTitle = new Label("Live Triangle & Vertex Budget");
            cardTitle.style.unityFontStyleAndWeight = FontStyle.Bold;
            cardTitle.style.fontSize = 11;
            cardTitle.style.marginBottom = 4;

            _triBudgetBar = new ProgressBar { lowValue = 0f, highValue = 100f };
            _triBudgetBar.style.marginBottom = 3;

            _vertBudgetBar = new ProgressBar { lowValue = 0f, highValue = 100f };
            _vertBudgetBar.style.marginBottom = 4;

            _budgetSummaryLabel = new Label();
            _budgetSummaryLabel.style.fontSize = 11;

            _layerStatusLabel = new Label();
            _layerStatusLabel.style.fontSize = 10;
            _layerStatusLabel.style.color = new Color(0.75f, 0.80f, 0.85f, 0.9f);
            _layerStatusLabel.style.marginTop = 2;

            card.Add(cardTitle);
            card.Add(_triBudgetBar);
            card.Add(_vertBudgetBar);
            card.Add(_budgetSummaryLabel);
            card.Add(_layerStatusLabel);
            return card;
        }

        private VisualElement BuildTabStrip()
        {
            VisualElement strip = new VisualElement();
            strip.style.flexDirection = FlexDirection.Row;
            strip.style.justifyContent = Justify.SpaceBetween;

            string[] labels = { "Preset / Compiler", "Style Dial", "Short-Hair Fade", "Physics / Hats" };
            _tabButtons = new Button[labels.Length];

            for (int i = 0; i < labels.Length; i++)
            {
                InspectorTab capturedTab = (InspectorTab)i;
                Button btn = new Button(() => SelectTab(capturedTab))
                {
                    text = labels[i]
                };
                btn.style.flexGrow = 1;
                btn.style.marginLeft = i == 0 ? 0 : 2;
                btn.style.marginRight = i == labels.Length - 1 ? 0 : 2;
                btn.style.paddingTop = 5;
                btn.style.paddingBottom = 5;
                btn.style.fontSize = 11;

                _tabButtons[i] = btn;
                strip.Add(btn);
            }

            return strip;
        }

        private VisualElement BuildPresetCompilerPage()
        {
            VisualElement page = new VisualElement();
            page.Add(CreateSectionHeader("Preset & Compiler Pipeline"));
            page.Add(CreatePropertyField("presetAsset", "Hair Preset Asset"));
            page.Add(CreatePropertyField("qualityTier", "Quality Tier"));
            page.Add(CreatePropertyField("deterministicSeed", "Deterministic Seed"));
            page.Add(CreatePropertyField("autoRecompile", "Auto-Recompile on Edit"));
            page.Add(CreatePropertyField("triangleBudget", "Triangle Budget"));
            page.Add(CreatePropertyField("vertexBudget", "Vertex Budget"));

            page.Add(CreateSectionHeader("Canonical 5 Card Layers (CardLayerId)"));
            page.Add(CreatePropertyField("enableInnerMass", "0. InnerMass"));
            page.Add(CreatePropertyField("enableMainLocks", "1. MainLocks"));
            page.Add(CreatePropertyField("enableEdgeCards", "2. EdgeCards"));
            page.Add(CreatePropertyField("enableStrandCards", "3. StrandCards"));
            page.Add(CreatePropertyField("enableFadeCaps", "4. FadeCaps"));

            VisualElement actionRow = new VisualElement();
            actionRow.style.flexDirection = FlexDirection.Row;
            actionRow.style.marginTop = 8;

            Button compileBtn = new Button(OnCompileClicked) { text = "Recompile Hair Mesh" };
            compileBtn.style.flexGrow = 1;
            compileBtn.style.marginRight = 4;

            Button bakeBtn = new Button(OnBakeL1ShClicked) { text = "Bake L1 SH" };
            bakeBtn.style.flexGrow = 1;
            bakeBtn.style.marginLeft = 4;

            actionRow.Add(compileBtn);
            actionRow.Add(bakeBtn);
            page.Add(actionRow);

            return page;
        }

        private VisualElement BuildStyleDialPage()
        {
            VisualElement page = new VisualElement();
            page.Add(CreateSectionHeader("Procedural Style Dial"));
            page.Add(CreatePropertyField("clumping", "Clumping"));
            page.Add(CreatePropertyField("frizzAmplitude", "Frizz / Flyaways"));
            page.Add(CreatePropertyField("curlFrequency", "Curl Frequency"));
            page.Add(CreatePropertyField("partingOffset", "Parting Offset"));
            page.Add(CreatePropertyField("rootVolume", "Root Volume"));
            page.Add(CreatePropertyField("gravitySag", "Gravity Sag"));
            page.Add(CreatePropertyField("tipTaper", "Tip Taper"));
            page.Add(CreatePropertyField("specularShift", "Anisotropic Specular Shift"));
            return page;
        }

        private VisualElement BuildShortHairFadePage()
        {
            VisualElement page = new VisualElement();
            page.Add(CreateSectionHeader("Short-Hair Fade & Scalp Caps"));
            page.Add(CreatePropertyField("useShortHairFade", "Enable Short-Hair Fade"));
            page.Add(CreatePropertyField("fadePattern", "Fade Pattern"));
            page.Add(CreatePropertyField("fadeHeight", "Fade Height"));
            page.Add(CreatePropertyField("fadeTransitionSoftness", "Transition Softness"));
            page.Add(CreatePropertyField("scalpBlendFalloff", "Scalp Blend Falloff"));
            page.Add(CreatePropertyField("crownWhirlStrength", "Crown Whirl Strength"));
            return page;
        }

        private VisualElement BuildPhysicsHatsPage()
        {
            VisualElement page = new VisualElement();
            page.Add(CreateSectionHeader("Simulation & Head SDF Collision"));
            page.Add(CreatePropertyField("enableSimulation", "Enable Physics Simulation"));
            page.Add(CreatePropertyField("stiffness", "Strand Stiffness"));
            page.Add(CreatePropertyField("damping", "Velocity Damping"));
            page.Add(CreatePropertyField("windSensitivity", "Wind Sensitivity"));
            page.Add(CreatePropertyField("headSdfRadius", "Head SDF Radius (m)"));
            page.Add(CreatePropertyField("headSdfLocalOffset", "Head SDF Local Offset"));
            page.Add(CreatePropertyField("headSdfCollisionMargin", "SDF Collision Margin (m)"));

            page.Add(CreateSectionHeader("Hat & Helmet Compression"));
            page.Add(CreatePropertyField("hatProfile", "Hat Compression Profile"));
            page.Add(CreatePropertyField("hatCompressionDepth", "Compression Depth"));
            page.Add(CreatePropertyField("hatRimBlend", "Rim Blend Width"));
            return page;
        }

        private VisualElement CreateSectionHeader(string title)
        {
            Label label = new Label(title);
            label.style.unityFontStyleAndWeight = FontStyle.Bold;
            label.style.fontSize = 11;
            label.style.marginTop = 6;
            label.style.marginBottom = 4;
            label.style.color = new Color(0.82f, 0.90f, 0.98f, 1.0f);
            return label;
        }

        private VisualElement CreatePropertyField(string propertyName, string label)
        {
            SerializedProperty prop = serializedObject.FindProperty(propertyName);
            if (prop == null)
            {
                return new HelpBox($"Missing serialized property '{propertyName}'.", HelpBoxMessageType.Warning);
            }

            PropertyField field = new PropertyField(prop, label);
            field.Bind(serializedObject);
            return field;
        }

        private void SelectTab(InspectorTab tab)
        {
            _activeTab = tab;
            SessionState.SetInt(ActiveTabSessionKey, (int)tab);

            for (int i = 0; i < _tabPages.Length; i++)
            {
                bool isSelected = i == (int)tab;
                _tabPages[i].style.display = isSelected ? DisplayStyle.Flex : DisplayStyle.None;

                if (_tabButtons != null && i < _tabButtons.Length)
                {
                    _tabButtons[i].style.backgroundColor = isSelected
                        ? new Color(0.18f, 0.46f, 0.68f, 0.95f)
                        : new Color(0.24f, 0.24f, 0.24f, 0.75f);
                    _tabButtons[i].style.color = isSelected ? Color.white : new Color(0.85f, 0.85f, 0.85f, 1f);
                }
            }
        }

        private void RefreshBudgetBar()
        {
            if (target is not AetherStrandHairComponent comp)
            {
                return;
            }

            int tris = comp.TriangleCount;
            int triBudget = Mathf.Max(1, comp.triangleBudget);
            float triPct = (tris / (float)triBudget) * 100f;

            int verts = comp.VertexCount;
            int vertBudget = Mathf.Max(1, comp.vertexBudget);
            float vertPct = (verts / (float)vertBudget) * 100f;

            _triBudgetBar.value = Mathf.Clamp(triPct, 0f, 100f);
            _triBudgetBar.title = $"Triangles: {tris:N0} / {triBudget:N0} ({triPct:F1}%)";
            ApplyBudgetColor(_triBudgetBar, triPct);

            _vertBudgetBar.value = Mathf.Clamp(vertPct, 0f, 100f);
            _vertBudgetBar.title = $"Vertices: {verts:N0} / {vertBudget:N0} ({vertPct:F1}%)";
            ApplyBudgetColor(_vertBudgetBar, vertPct);

            string status = (triPct > 100f || vertPct > 100f)
                ? "OVER BUDGET — reduce layer density or lower Quality Tier."
                : (triPct >= 80f || vertPct >= 80f)
                    ? "Near budget limit — verify LOD cascade."
                    : "Within target geometry budget.";

            _budgetSummaryLabel.text = status;
            _layerStatusLabel.text =
                $"Layers: InnerMass={(comp.enableInnerMass ? "On" : "Off")} | " +
                $"MainLocks={(comp.enableMainLocks ? "On" : "Off")} | " +
                $"EdgeCards={(comp.enableEdgeCards ? "On" : "Off")} | " +
                $"StrandCards={(comp.enableStrandCards ? "On" : "Off")} | " +
                $"FadeCaps={(comp.enableFadeCaps ? "On" : "Off")}";
        }

        private static void ApplyBudgetColor(ProgressBar bar, float pct)
        {
            VisualElement progressFill = bar.Q(className: "unity-progress-bar__progress");
            if (progressFill == null)
            {
                return;
            }

            if (pct > 100f)
            {
                progressFill.style.backgroundColor = new Color(0.85f, 0.22f, 0.22f, 1f);
            }
            else if (pct >= 80f)
            {
                progressFill.style.backgroundColor = new Color(0.90f, 0.65f, 0.15f, 1f);
            }
            else
            {
                progressFill.style.backgroundColor = new Color(0.22f, 0.72f, 0.42f, 1f);
            }
        }

        private void OnCompileClicked()
        {
            foreach (UnityEngine.Object obj in targets)
            {
                if (obj is AetherStrandHairComponent comp)
                {
                    Undo.RecordObject(comp, "Recompile AetherStrand Hair Mesh");
                    comp.RecompileHairMesh();
                    EditorUtility.SetDirty(comp);
                }
            }

            serializedObject.Update();
            RefreshBudgetBar();
            SceneView.RepaintAll();
        }

        private void OnBakeL1ShClicked()
        {
            foreach (UnityEngine.Object obj in targets)
            {
                if (obj is AetherStrandHairComponent comp)
                {
                    comp.BakeL1SphericalHarmonics();
                }
            }

            SceneView.RepaintAll();
        }
    }
}
#endif
