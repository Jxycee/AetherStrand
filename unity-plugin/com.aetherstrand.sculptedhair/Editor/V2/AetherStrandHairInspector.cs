#if UNITY_EDITOR
using System;
using UnityEditor;
using UnityEditor.UIElements;
using UnityEngine;
using UnityEngine.UIElements;

namespace AetherStrand.V2.Editor
{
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

            bool canCompile = target is IAetherStrandStudioTarget tCompile && tCompile.SupportsLiveRecompile;
            bool canBake = target is IAetherStrandStudioTarget tBake && tBake.SupportsL1ShBake;

            Button compileBtn = new Button(OnCompileClicked)
            {
                text = canCompile ? "Recompile Hair Mesh" : "Recompile Hair Mesh (Not Wired)",
                tooltip = canCompile
                    ? "Recompile the hair mesh and UV0-UV3 card attributes."
                    : "Not wired yet on AetherStrandHairComponent; compile presets through the authoring/compiler pipeline."
            };
            compileBtn.style.flexGrow = 1;
            compileBtn.style.marginRight = 4;
            compileBtn.SetEnabled(canCompile);

            Button bakeBtn = new Button(OnBakeL1ShClicked)
            {
                text = canBake ? "Bake L1 SH" : "Bake L1 SH (Not Wired)",
                tooltip = canBake
                    ? "Bake L1 Spherical Harmonics self-shadowing into UV1/UV3."
                    : "Not wired yet on AetherStrandHairComponent; requires compiled mesh data from live compilation."
            };
            bakeBtn.style.flexGrow = 1;
            bakeBtn.style.marginLeft = 4;
            bakeBtn.SetEnabled(canBake);

            actionRow.Add(compileBtn);
            actionRow.Add(bakeBtn);
            page.Add(actionRow);

            if (!canCompile || !canBake)
            {
                HelpBox notice = new HelpBox(
                    "Live runtime recompilation and L1 SH baking are not wired on AetherStrandHairComponent yet. " +
                    "Triangle/vertex counts above reflect the currently attached MeshFilter (if any).",
                    HelpBoxMessageType.Info);
                notice.style.marginTop = 6;
                page.Add(notice);
            }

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

            MeshFilter mf = comp.GetComponent<MeshFilter>();
            bool hasMesh = mf != null && mf.sharedMesh != null;

            string status = !hasMesh
                ? "No compiled MeshFilter attached (0 tris / 0 verts)."
                : (triPct > 100f || vertPct > 100f)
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
