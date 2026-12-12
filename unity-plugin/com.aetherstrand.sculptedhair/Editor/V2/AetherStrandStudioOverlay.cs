#if UNITY_EDITOR
using System;
using UnityEditor;
using UnityEditor.Overlays;
using UnityEditor.Toolbars;
using UnityEngine;
using UnityEngine.UIElements;

namespace AetherStrand.V2.Editor
{
    /// <summary>
    /// Debug visualization modes exposed to the AetherStrand URP hair shader via global shader property.
    /// </summary>
    public enum AetherStrandDebugViewMode
    {
        Lit = 0,
        CardLayers = 1,
        FlowTangent = 2,
        RootTipGradient = 3,
        AmbientOcclusion = 4,
        L1SHIrradiance = 5,
        UV0Atlas = 6,
        OverdrawHeat = 7
    }

    /// <summary>
    /// Session-persisted state and SceneView gizmo renderer for the AetherStrand Studio Overlay.
    /// Survives Unity domain reloads via SessionState.
    /// </summary>
    [InitializeOnLoad]
    public static class AetherStrandOverlayState
    {
        private const string DebugModeKey = "AetherStrand.Overlay.DebugViewMode";
        private const string GuideShellKey = "AetherStrand.Overlay.ShowGuideShell";
        private const string HeadSdfKey = "AetherStrand.Overlay.ShowHeadSdf";

        private static readonly int DebugModeShaderId = Shader.PropertyToID("_AetherStrandDebugMode");

        public static event Action StateChanged;

        private static IAetherStrandStudioTarget _cachedFallbackTarget;
        private static bool _fallbackCacheValid;

        static AetherStrandOverlayState()
        {
            Shader.SetGlobalInt(DebugModeShaderId, (int)DebugViewMode);
            SceneView.duringSceneGui -= OnDuringSceneGui;
            SceneView.duringSceneGui += OnDuringSceneGui;
            EditorApplication.hierarchyChanged -= InvalidateTargetCache;
            EditorApplication.hierarchyChanged += InvalidateTargetCache;
            Selection.selectionChanged -= OnSelectionChanged;
            Selection.selectionChanged += OnSelectionChanged;
        }

        private static void InvalidateTargetCache()
        {
            _cachedFallbackTarget = null;
            _fallbackCacheValid = false;
            StateChanged?.Invoke();
        }

        private static void OnSelectionChanged()
        {
            StateChanged?.Invoke();
        }

        public static AetherStrandDebugViewMode DebugViewMode
        {
            get => (AetherStrandDebugViewMode)SessionState.GetInt(DebugModeKey, 0);
            set
            {
                if (DebugViewMode == value)
                {
                    return;
                }

                SessionState.SetInt(DebugModeKey, (int)value);
                Shader.SetGlobalInt(DebugModeShaderId, (int)value);
                NotifyChanged();
            }
        }

        public static bool ShowGuideShellGizmo
        {
            get => SessionState.GetBool(GuideShellKey, true);
            set
            {
                if (ShowGuideShellGizmo == value)
                {
                    return;
                }

                SessionState.SetBool(GuideShellKey, value);
                NotifyChanged();
            }
        }

        public static bool ShowHeadSdfWireframe
        {
            get => SessionState.GetBool(HeadSdfKey, false);
            set
            {
                if (ShowHeadSdfWireframe == value)
                {
                    return;
                }

                SessionState.SetBool(HeadSdfKey, value);
                NotifyChanged();
            }
        }

        public static IAetherStrandStudioTarget FindActiveTarget()
        {
            GameObject activeGo = Selection.activeGameObject;
            if (activeGo != null)
            {
                IAetherStrandStudioTarget selected = activeGo.GetComponentInParent<IAetherStrandStudioTarget>();
                if (selected != null)
                {
                    return selected;
                }
            }

            if (_fallbackCacheValid)
            {
                if (_cachedFallbackTarget is UnityEngine.Object unityObj && unityObj == null)
                {
                    _cachedFallbackTarget = null;
                    _fallbackCacheValid = false;
                }
                else
                {
                    return _cachedFallbackTarget;
                }
            }

            AetherStrandHairComponent hairComponent =
                UnityEngine.Object.FindFirstObjectByType<AetherStrandHairComponent>(FindObjectsInactive.Exclude);
            if (hairComponent != null)
            {
                _cachedFallbackTarget = hairComponent;
                _fallbackCacheValid = true;
                return hairComponent;
            }

            MonoBehaviour[] behaviours = UnityEngine.Object.FindObjectsByType<MonoBehaviour>(FindObjectsSortMode.None);
            for (int i = 0; i < behaviours.Length; i++)
            {
                if (behaviours[i] is IAetherStrandStudioTarget target)
                {
                    _cachedFallbackTarget = target;
                    _fallbackCacheValid = true;
                    return target;
                }
            }

            _cachedFallbackTarget = null;
            _fallbackCacheValid = true;
            return null;
        }

        public static void NotifyChanged()
        {
            StateChanged?.Invoke();
            SceneView.RepaintAll();
        }

        private static void OnDuringSceneGui(SceneView sceneView)
        {
            if (!ShowGuideShellGizmo && !ShowHeadSdfWireframe)
            {
                return;
            }

            IAetherStrandStudioTarget target = FindActiveTarget();
            if (target == null)
            {
                return;
            }

            Color prevColor = Handles.color;
            try
            {
                if (ShowGuideShellGizmo)
                {
                    Bounds b = target.WorldBounds;
                    Handles.color = new Color(0.20f, 0.85f, 0.95f, 0.85f);
                    Handles.DrawWireCube(b.center, b.size);

                    // Draw stylized guide-shell crown arcs around the volume bounds.
                    float radius = Mathf.Max(0.05f, b.extents.magnitude * 0.65f);
                    Handles.color = new Color(0.20f, 0.85f, 0.95f, 0.45f);
                    Handles.DrawWireArc(b.center, Vector3.right, Vector3.forward, 180f, radius);
                    Handles.DrawWireArc(b.center, Vector3.forward, Vector3.right, 180f, radius);
                }

                if (ShowHeadSdfWireframe)
                {
                    Vector3 center = target.HeadSdfCenterWorld;
                    float radius = Mathf.Max(0.02f, target.HeadSdfRadius);
                    Handles.color = new Color(1.0f, 0.55f, 0.15f, 0.90f);
                    Handles.DrawWireDisc(center, Vector3.up, radius);
                    Handles.DrawWireDisc(center, Vector3.right, radius);
                    Handles.DrawWireDisc(center, Vector3.forward, radius);
                }
            }
            finally
            {
                Handles.color = prevColor;
            }
        }
    }

    /// <summary>
    /// Unity 6 SceneView ToolbarOverlay for AetherStrand Hair Studio 2.0.
    /// </summary>
    [Overlay(
        typeof(SceneView),
        OverlayId,
        "AetherStrand Studio",
        defaultDisplay = true,
        defaultDockZone = DockZone.TopToolbar,
        defaultDockPosition = DockPosition.Top,
        defaultLayout = Layout.HorizontalToolbar)]
    public sealed class AetherStrandStudioOverlay : ToolbarOverlay
    {
        public const string OverlayId = "com.aetherstrand.hairstudio/studio-overlay";

        public AetherStrandStudioOverlay() : base(
            DebugViewModeDropdown.ElementId,
            GuideShellGizmoToggle.ElementId,
            HeadSdfWireframeToggle.ElementId,
            LiveRecompileButton.ElementId,
            BakeL1ShButton.ElementId)
        {
        }
    }

    [EditorToolbarElement(ElementId, typeof(SceneView))]
    internal sealed class DebugViewModeDropdown : EditorToolbarDropdown
    {
        public const string ElementId = "AetherStrand/DebugViewMode";

        public DebugViewModeDropdown()
        {
            name = ElementId;
            tooltip = "Select AetherStrand 2.0 URP hair shader debug visualization mode.";
            icon = EditorGUIUtility.IconContent("d_ViewToolOrbit").image as Texture2D;
            UpdateLabel();

            clicked += ShowDropdownMenu;
            RegisterCallback<AttachToPanelEvent>(_ => AetherStrandOverlayState.StateChanged += UpdateLabel);
            RegisterCallback<DetachFromPanelEvent>(_ => AetherStrandOverlayState.StateChanged -= UpdateLabel);
        }

        private void UpdateLabel()
        {
            text = $"View: {AetherStrandOverlayState.DebugViewMode}";
        }

        private void ShowDropdownMenu()
        {
            GenericMenu menu = new GenericMenu();
            AetherStrandDebugViewMode current = AetherStrandOverlayState.DebugViewMode;

            foreach (AetherStrandDebugViewMode mode in Enum.GetValues(typeof(AetherStrandDebugViewMode)))
            {
                AetherStrandDebugViewMode captured = mode;
                menu.AddItem(
                    new GUIContent(captured.ToString()),
                    captured == current,
                    () => AetherStrandOverlayState.DebugViewMode = captured);
            }

            menu.ShowAsContext();
        }
    }

    [EditorToolbarElement(ElementId, typeof(SceneView))]
    internal sealed class GuideShellGizmoToggle : EditorToolbarToggle
    {
        public const string ElementId = "AetherStrand/GuideShellGizmo";

        public GuideShellGizmoToggle()
        {
            name = ElementId;
            text = "Guide Shell";
            tooltip = "Toggle AetherStrand procedural guide-shell gizmo overlay in SceneView.";
            icon = EditorGUIUtility.IconContent("d_MeshFilter Icon").image as Texture2D;

            SetValueWithoutNotify(AetherStrandOverlayState.ShowGuideShellGizmo);
            this.RegisterValueChangedCallback(evt => AetherStrandOverlayState.ShowGuideShellGizmo = evt.newValue);

            RegisterCallback<AttachToPanelEvent>(_ => AetherStrandOverlayState.StateChanged += SyncValue);
            RegisterCallback<DetachFromPanelEvent>(_ => AetherStrandOverlayState.StateChanged -= SyncValue);
        }

        private void SyncValue()
        {
            SetValueWithoutNotify(AetherStrandOverlayState.ShowGuideShellGizmo);
        }
    }

    [EditorToolbarElement(ElementId, typeof(SceneView))]
    internal sealed class HeadSdfWireframeToggle : EditorToolbarToggle
    {
        public const string ElementId = "AetherStrand/HeadSdfWireframe";

        public HeadSdfWireframeToggle()
        {
            name = ElementId;
            text = "Head SDF";
            tooltip = "Toggle Head SDF collision wireframe in SceneView.";
            icon = EditorGUIUtility.IconContent("d_SphereCollider Icon").image as Texture2D;

            SetValueWithoutNotify(AetherStrandOverlayState.ShowHeadSdfWireframe);
            this.RegisterValueChangedCallback(evt => AetherStrandOverlayState.ShowHeadSdfWireframe = evt.newValue);

            RegisterCallback<AttachToPanelEvent>(_ => AetherStrandOverlayState.StateChanged += SyncValue);
            RegisterCallback<DetachFromPanelEvent>(_ => AetherStrandOverlayState.StateChanged -= SyncValue);
        }

        private void SyncValue()
        {
            SetValueWithoutNotify(AetherStrandOverlayState.ShowHeadSdfWireframe);
        }
    }

    [EditorToolbarElement(ElementId, typeof(SceneView))]
    internal sealed class LiveRecompileButton : EditorToolbarButton
    {
        public const string ElementId = "AetherStrand/LiveRecompile";

        public LiveRecompileButton()
        {
            name = ElementId;
            icon = EditorGUIUtility.IconContent("d_Refresh").image as Texture2D;
            clicked += OnClicked;
            RegisterCallback<AttachToPanelEvent>(_ =>
            {
                AetherStrandOverlayState.StateChanged += RefreshState;
                RefreshState();
            });
            RegisterCallback<DetachFromPanelEvent>(_ => AetherStrandOverlayState.StateChanged -= RefreshState);
            RefreshState();
        }

        private void RefreshState()
        {
            IAetherStrandStudioTarget target = AetherStrandOverlayState.FindActiveTarget();
            bool wired = target != null && target.SupportsLiveRecompile;
            text = wired ? "Recompile" : "Recompile (Not Wired)";
            tooltip = wired
                ? "Recompile the active AetherStrand 2.0 hair rig mesh and UV0-UV3 card attributes."
                : "Live runtime recompile is not wired on the active target yet.";
            SetEnabled(wired);
        }

        private static void OnClicked()
        {
            IAetherStrandStudioTarget target = AetherStrandOverlayState.FindActiveTarget();
            if (target == null)
            {
                Debug.LogWarning("[AetherStrand Studio] No active AetherStrand hair target found in selection or scene.");
                return;
            }

            if (!target.SupportsLiveRecompile)
            {
                Debug.LogWarning($"[AetherStrand Studio] Live recompile is not wired on '{target.DisplayName}'.");
                return;
            }

            double startTime = EditorApplication.timeSinceStartup;
            try
            {
                EditorUtility.DisplayProgressBar("AetherStrand 2.0", $"Recompiling {target.DisplayName}...", 0.35f);
                target.RecompileHairMesh();
                double elapsedMs = (EditorApplication.timeSinceStartup - startTime) * 1000.0;
                Debug.Log(
                    $"[AetherStrand Studio] Recompiled '{target.DisplayName}' in {elapsedMs:F1} ms " +
                    $"({target.TriangleCount:N0} tris / {target.VertexCount:N0} verts).");
                SceneView.RepaintAll();
            }
            finally
            {
                EditorUtility.ClearProgressBar();
            }
        }
    }

    [EditorToolbarElement(ElementId, typeof(SceneView))]
    internal sealed class BakeL1ShButton : EditorToolbarButton
    {
        public const string ElementId = "AetherStrand/BakeL1SH";

        public BakeL1ShButton()
        {
            name = ElementId;
            icon = EditorGUIUtility.IconContent("d_SceneviewLighting").image as Texture2D;
            clicked += OnClicked;
            RegisterCallback<AttachToPanelEvent>(_ =>
            {
                AetherStrandOverlayState.StateChanged += RefreshState;
                RefreshState();
            });
            RegisterCallback<DetachFromPanelEvent>(_ => AetherStrandOverlayState.StateChanged -= RefreshState);
            RefreshState();
        }

        private void RefreshState()
        {
            IAetherStrandStudioTarget target = AetherStrandOverlayState.FindActiveTarget();
            bool wired = target != null && target.SupportsL1ShBake;
            text = wired ? "Bake L1 SH" : "Bake L1 SH (Not Wired)";
            tooltip = wired
                ? "Bake L1 Spherical Harmonics directional ambient coefficients for the active hair rig."
                : "L1 SH baking is not wired on the active target yet.";
            SetEnabled(wired);
        }

        private static void OnClicked()
        {
            IAetherStrandStudioTarget target = AetherStrandOverlayState.FindActiveTarget();
            if (target == null)
            {
                Debug.LogWarning("[AetherStrand Studio] No active AetherStrand hair target found for L1 SH baking.");
                return;
            }

            if (!target.SupportsL1ShBake)
            {
                Debug.LogWarning($"[AetherStrand Studio] L1 SH baking is not wired on '{target.DisplayName}'.");
                return;
            }

            double startTime = EditorApplication.timeSinceStartup;
            try
            {
                EditorUtility.DisplayProgressBar("AetherStrand 2.0", $"Baking L1 SH for {target.DisplayName}...", 0.5f);
                target.BakeL1SphericalHarmonics();
                double elapsedMs = (EditorApplication.timeSinceStartup - startTime) * 1000.0;
                Debug.Log($"[AetherStrand Studio] Baked L1 SH for '{target.DisplayName}' in {elapsedMs:F1} ms.");
                SceneView.RepaintAll();
            }
            finally
            {
                EditorUtility.ClearProgressBar();
            }
        }
    }
}
#endif
