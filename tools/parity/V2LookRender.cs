// AetherStrand 2.0 slice 2 look harness (Claude lane, CL-1..CL-3). Scratch tool, not game code.
// Copy into the Unity project's Assets/Editor next to ParityRender.cs and run:
//   Unity -batchmode -projectPath <proj> -executeMethod V2LookRender.Run -quit -logFile <log>
// Env: SC_V2_PRESET (preset JSON path), SC_V2_TAG, SC_V2_MARGIN (push-out margin, m, default 0.003),
//      SC_PARITY_OUT (output folder), SC_PARITY_RIG (web studio rig JSON).
// Does the same fit + push-out as tools/parity/V2HeadBindingTest.cs (so the binding is identical), then:
//  - renders the slice 1 cameras: wide sheet r 0.68 m, target head + up 0.08, FOV 33, pitch 8,
//    yaw 0 / 35 / 90 / 180 (front, 3/4, side, back); proof close camera r 0.408 m, target + up 0.06, yaw 0 / 35;
//  - measures lift: per card, max signed distance of its centre line above the head surface (mm),
//    split by layer (main locks vs fade caps), p50 / p90 / max;
//  - pixel coverage (the CL-1 gate, PixelCoverage): share of the hair zone's visible scalp pixels that hair hides
//    at front / 3/4 / side / back, top zone (main-lock length) and fade zone; masks in <tag>_cov_<view>.png.
//    Needs tools/parity/ScalpMarker.shader in the project (Assets/Parity).
//  - rayCoverageGeom (reference only, not a gate): outward rays from hair-zone head vertices against the card
//    quads. It reads high: per vertex not per visible area, counts the cards' transparent parts, and counts any
//    card up to 20 cm out.
//  - CL-6 scalp fade paint (option B, default on; SC_V2_PAINT=0 = off): after the fit and the head surface, the head
//    renderer's mesh gets the scalp UV channel (AetherStrandScalpUvChannel) and its material becomes ScalpFadeV2 with a mask
//    baked from the preset's scalp fields. SC_V2_PAINTMAT="_Prop=v;_Color=#rrggbb" overrides paint material values,
//    SC_V2_PAINTW="radiusFull,radiusZero,normalDotFull,normalDotZero" the on-scalp weight, SC_V2_HAIR=0 hides the hair.
//  - SC_V2_CL6CHECK=1: the CL-6 memo's visual check (docs/v2-split/decisions/follicle-mask-uv.md). Close shots of the
//    frontal hairline, temple, behind the ear, nape and crown, each as beauty (cl6_*) and as debug (dbg_*: hair hidden,
//    the follicle mask painted red at every length, card roots as unlit dots: green main, blue fade cap, yellow
//    InnerMass); distant shots at 3 m and 9 m (dist3_*, dist9_*: small on screen, so the mask samples coarse mips and
//    the ScalpFadeV2 distance fallback range is crossed); a neck-weighted pose (neck pitched 25 deg forward and turned
//    30 deg; pose_*, dbgpose_*) and AET-43 nape views under head yaw +/-45 and pitch +/-30.
//  - SC_V2_LIGHTS: comma list of key, fill, rim, amb (default all four). The lights left out are not created and
//    "amb" off zeroes the trilight ambient, so "key" alone shows what the key light gives paint and cards (AET-53).
//    The log line "V2LOOK render path" names the active URP asset, its renderer and the renderer's configured rendering
//    mode (URP can still fall back from Deferred to Forward on a frame; the log does not see that).
//  - SC_V2_MOTION=1: head-motion test after the still shots (then exits: no gate capture or look.json). Each card gets a
//    DFTL chain (AetherStrandDftlSolver, default config) on its compiled curve; the head bone holds, swings yaw
//    (SC_V2_MOTION_YAW deg, default 40), nods (SC_V2_MOTION_NOD, default 20) and holds, at 60 Hz for 4.9 s. Every
//    SC_V2_MOTION_EVERY-th step (default 4) is written as <tag>_motion_###.png from SC_V2_MOTION_VIEW deg (default 35).
//    Solver overrides: SC_V2_MOTION_GCANCEL (RestGravityCancel), _GSTIFF / _LSTIFF (shape stiffness), _VDAMP / _DDAMP.
//    Settle hold after the nod: SC_V2_MOTION_SETTLE seconds (default 1).
//    Head collider: the preset head SDF (HeadSdfDftlCollider, default) or SC_V2_MOTION_COLLIDER=sphere.
// RunV1: V1 (web export through ApplyLive) on the same cameras and pixel coverage, zones from the V2 preset.
// Output: <out>/<tag>_{front,34,side,back}.png, <tag>_close_{front,34}.png, <tag>_look.json, "V2LOOK ..." log lines.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using AetherStrand.V2;
using AetherStrand.V2.Editor;
using AetherStrand.V2.Physics;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using HeadFit = global::AetherStrand.Editor.AetherStrandHeadFit;

public static class V2LookRender
{
    [Serializable] class V3 { public float x, y, z; }
    // Look-shot clear colour. Default is a light cream (#e8e2d8): dark hair on the rig's charcoal hid the top
    // silhouette (Jaycee, 2026-12-08: light background for all renders). SC_V2_LOOK_BG=rig keeps the studio rig's
    // colour; any other value is an HTML colour. Only the clear colour changes: lights, cameras, masks and the ID pass
    // do not read it. The shared rig file is left alone (the web/Unity parity tests use it).
    static Color LookBg(string rigBg)
    {
        string v = ParityRender.Env("SC_V2_LOOK_BG", "#e8e2d8");
        Color c; ColorUtility.TryParseHtmlString(v == "rig" ? rigBg : v, out c); return c;
    }
    [Serializable] class Rig { public string bg, keyC, fillC, rimC, skyC, gndC; public V3 keyD, fillD, rimD; public float keyI, fillI, rimI, hemiI; }

    public static void Run()
    {
        try { Inner(); Debug.Log("V2LOOK RESULT PASS"); }
        catch (Exception e) { Debug.LogError("V2LOOK EXCEPTION " + e); }
    }

    // Unavailable metrics (empty sample set) are written as JSON null, not NaN.
    static string F(double v) { return double.IsNaN(v) || double.IsInfinity(v) ? "null" : v.ToString("0.###", CultureInfo.InvariantCulture); }

    static void Inner()
    {
        if (GraphicsSettings.currentRenderPipeline == null) throw new Exception("no URP asset active");
        ShaderUtil.allowAsyncCompilation = false;
        string presetPath = ParityRender.Env("SC_V2_PRESET", "Packages/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json");
        string tag = ParityRender.Env("SC_V2_TAG", "v2look");
        // A layer-only diagnostic run writes under its own tag so it never replaces the full-look outputs.
        // Parsed once: the tag and the JSON use the invariant integer, so "00" or "+0" cannot break the report.
        string onlyLayerEnv = ParityRender.Env("SC_V2_ONLY_LAYER", "");
        string onlyLayer = onlyLayerEnv.Length > 0
            ? int.Parse(onlyLayerEnv, CultureInfo.InvariantCulture).ToString(CultureInfo.InvariantCulture) : "";
        if (onlyLayer.Length > 0) tag += "_layer" + onlyLayer;
        string outDir = ParityRender.Env("SC_PARITY_OUT", "<scratch>/parity_out");
        float margin = float.Parse(ParityRender.Env("SC_V2_MARGIN", "0.003"), CultureInfo.InvariantCulture);
        // Parsed up front with the other inputs, so a bad value fails before the tag's old assets are deleted.
        int msaa = int.Parse(ParityRender.Env("SC_V2_MSAA", "4"), CultureInfo.InvariantCulture);
        if (msaa != 1 && msaa != 2 && msaa != 4 && msaa != 8) throw new Exception("SC_V2_MSAA must be 1, 2, 4 or 8");
        var lightSet = new HashSet<string>(ParityRender.Env("SC_V2_LIGHTS", "key,fill,rim,amb").Split(','));
        foreach (string ln in lightSet) if (ln != "key" && ln != "fill" && ln != "rim" && ln != "amb") throw new Exception("SC_V2_LIGHTS: unknown light '" + ln + "'");
        Directory.CreateDirectory(outDir);
        Directory.CreateDirectory("Assets/Parity");

        HairPresetV2 preset = AetherStrandPresetV2Json.FromJson(File.ReadAllText(presetPath));
        if (preset == null) throw new Exception("preset failed to load: " + presetPath);
        // Stale tag assets are cleared only once the preset has loaded, so a bad preset cannot cost an existing run's assets.
        DeleteTagAssets(tag);
        if (!int.TryParse(ParityRender.Env("SC_V2_LOD", "0"), NumberStyles.Integer, CultureInfo.InvariantCulture, out int lod)
            || lod < 0 || lod > 4)
            throw new ArgumentException("SC_V2_LOD must be an integer from 0 to 4");
        var cardFrames = new Dictionary<CompiledGuideCurve, IReadOnlyList<RibbonFrame>>();
        void CaptureFrames(CompiledGuideCurve curve, IReadOnlyList<RibbonFrame> frames) => cardFrames.Add(curve, frames);
        var sw = System.Diagnostics.Stopwatch.StartNew();
        HairCompileResult result = lod == 0
            ? AetherStrandUniversalCompiler.Compile(preset, CaptureFrames)
            : AetherStrandUniversalCompiler.CompileLods(preset, CaptureFrames);
        float compileMs = (float)sw.Elapsed.TotalMilliseconds;
        CompiledHairMeshData mesh = lod == 0 ? result.Mesh : result.Lods[lod].Mesh;
        ScalpSurfaceConfig surfaceCfg = preset.UseCustomScalpSurface ? preset.ScalpSurface : ScalpSurfaceConfig.DefaultWebBust();

        EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var prefab = AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Tobin/TobinBase.fbx");
        if (prefab == null) throw new Exception("Assets/Tobin/TobinBase.fbx not found");
        var tobin = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
        tobin.transform.SetPositionAndRotation(Vector3.zero, Quaternion.identity);
        Transform head = null;
        foreach (var t in tobin.GetComponentsInChildren<Transform>(true)) if (t.name == "Head") head = t;
        if (head == null) throw new Exception("no Head bone");
        if (!HeadFit.TryCompute(tobin, head, out HeadFit.Fit fit)) throw new Exception("HeadFit.TryCompute failed");
        var surface = AetherStrandV2HeadBinding.BuildHeadSurface(tobin, head);
        if (surface == null) throw new Exception("no head surface");
        var scorerFitPoints = Environment.GetEnvironmentVariable("SC_V2_SCORER_EXPORT") == "1"
            ? HeadFit.HeadPoints(tobin, head) : null;
        if (Environment.GetEnvironmentVariable("SC_V2_BODYPROFILE") == "1") BodyProfile(tobin, head, fit);

        AetherStrandV2HeadBinding.FitMeshToHead(mesh, fit);
        int moved = AetherStrandV2HeadBinding.PushOutOfHead(surface, mesh, margin, out int pushSkipped);
        var after = AetherStrandV2HeadBinding.MeasurePenetration(surface, mesh.Positions);

        // One card per emitted curve, in this order: guides, children, InnerMass.
        int childCount = 0, innerCount = 0;
        var curves = new List<CompiledGuideCurve>();
        foreach (var g in result.Guides) if (g.MeshVertexCount > 0) curves.Add(g);
        if (result.Children != null)
            foreach (var g in result.Children) if (g.MeshVertexCount > 0) { curves.Add(g); childCount++; }
        int innerStart = curves.Count;
        if (result.InnerMass != null)
            foreach (var g in result.InnerMass) if (g.MeshVertexCount > 0) { curves.Add(g); innerCount++; }
        if (lod > 0)
        {
            int childStart = innerStart - childCount;
            int[] indices = result.Lods[lod].Plan.CardIndices;
            var survivors = new List<CompiledGuideCurve>(indices.Length);
            childCount = innerCount = 0;
            foreach (int index in indices)
            {
                survivors.Add(curves[index]);
                if (index >= innerStart) innerCount++;
                else if (index >= childStart) childCount++;
            }
            curves = survivors;
            innerStart = curves.Count - innerCount;
        }
        int cardCount = curves.Count;
        var cardBase = new int[cardCount];
        int vertexStart = 0;
        for (int c = 0; c < cardCount; c++)
        {
            cardBase[c] = lod == 0 ? curves[c].MeshVertexStart : vertexStart;
            vertexStart += curves[c].MeshVertexCount;
        }
        Debug.Log("V2LOOK lod " + lod + " cards " + cardCount + " tris " + mesh.Indices.Length / 3);
        // Roots: every card's first centre-line vertex is bound, so children and InnerMass count too.
        var roots = new Vector3[cardCount];
        for (int i = 0; i < cardCount; i++) roots[i] = AetherStrandV2HeadBinding.WebToHead(fit, curves[i].Points[0].ToUnityVector());
        var rootBindings = AetherStrandV2HeadBinding.ProjectRoots(surface, roots, out var rootStats);
        // Root gap to Tobin's skin by zone (head mm, + = above the skin). The fit is affine, so where the web
        // head and Tobin's skull differ the whole card hovers or sinks there; push-out only fixes the sinking.
        var gapFrontTop = new List<float>(); var gapTop = new List<float>(); var gapFade = new List<float>();
        for (int i = 0; i < cardCount; i++)
        {
            var hit = AetherStrandV2HeadBinding.Closest(surface, roots[i]);
            if (hit.Triangle < 0) continue;
            float mm = hit.SignedDistance * 1000f; Vector2d ruv = curves[i].RootUv;
            if (curves[i].TargetLength < preset.RibbonStyle.LengthLayerThreshold) gapFade.Add(mm);
            else if (ruv.y >= 0.7f && Math.Abs(ruv.x - 0.5) <= 0.2f) gapFrontTop.Add(mm);
            else gapTop.Add(mm);
        }
        gapFrontTop.Sort(); gapTop.Sort(); gapFade.Sort();
        Func<List<float>, string> Q3 = l => "{ \"n\": " + l.Count + ", \"p10\": " + F(P(l, 0.1f)) + ", \"p50\": " + F(P(l, 0.5f)) + ", \"p90\": " + F(P(l, 0.9f)) + " }";
        string rootGapJson = "{ \"frontTop\": " + Q3(gapFrontTop) + ", \"otherTop\": " + Q3(gapTop) + ", \"fade\": " + Q3(gapFade) + " }";
        Debug.Log("V2LOOK root gap to skin mm (before push-out) " + rootGapJson);

        // ---- lift per card (centre line), by layer
        var liftMain = new List<float>(); var liftFade = new List<float>(); var liftFront = new List<float>(); var liftBack = new List<float>(); var liftInner = new List<float>();
        // Measured on the compiled spline (guide or child points, fitted to the head), not on a ribbon vertex:
        // Curved4 has no vertex on the spline, so a ribbon vertex moves with card width and arch.
        for (int c = 0; c < cardCount; c++)
        {
            int b = cardBase[c];
            Vector3d[] spline = curves[c].Points;
            float maxH = float.NegativeInfinity;
            foreach (Vector3d q in spline)
            {
                var hit = AetherStrandV2HeadBinding.Closest(surface, AetherStrandV2HeadBinding.WebToHead(fit, q.ToUnityVector()));
                if (hit.Triangle >= 0 && hit.SignedDistance > maxH) maxH = hit.SignedDistance;
            }
            if (float.IsInfinity(maxH)) continue;
            int layer = Mathf.RoundToInt(mesh.Uv3[b].w);
            // InnerMass lies on the scalp by design: its own list, kept out of the outer-layer lift numbers.
            if (layer == (int)CardLayerId.InnerMass) { liftInner.Add(maxH * 1000f); continue; }
            (layer == (int)CardLayerId.FadeCaps ? liftFade : liftMain).Add(maxH * 1000f);
            // Top zones by root UV (u = 0.5 is the front): front-top = the quiff (v >= 0.7, |u - 0.5| <= 0.2),
            // back-top = the anatomical crown (v >= 0.7, u <= 0.15 or u >= 0.85). Cards are meshed guides
            // first, then children, one card per curve.
            Vector2d ruv = curves[c].RootUv;
            if (ruv.y >= 0.7f && Math.Abs(ruv.x - 0.5) <= 0.2f) liftFront.Add(maxH * 1000f);
            if (ruv.y >= 0.7f && (ruv.x <= 0.15f || ruv.x >= 0.85f)) liftBack.Add(maxH * 1000f);
        }

        // ---- arc length per card (head space, mm) and the curve with the worst Bishop frame step
        var arcMain = new List<float>(); var arcFade = new List<float>(); var arcInner = new List<float>();
        for (int c = 0; c < cardCount; c++)
        {
            int b = cardBase[c]; float arc = 0f;
            Vector3d[] spline = curves[c].Points;
            for (int r = 1; r < spline.Length; r++)
                arc += (AetherStrandV2HeadBinding.WebToHead(fit, spline[r].ToUnityVector()) - AetherStrandV2HeadBinding.WebToHead(fit, spline[r - 1].ToUnityVector())).magnitude;
            int layer = Mathf.RoundToInt(mesh.Uv3[b].w);
            (layer == (int)CardLayerId.InnerMass ? arcInner : layer == (int)CardLayerId.FadeCaps ? arcFade : arcMain).Add(arc * 1000f);
        }
        arcMain.Sort(); arcFade.Sort(); arcInner.Sort();
        {
            var all = curves;
            double worst = 0.0; int wi = -1, wseg = -1;
            for (int i = 0; i < all.Count; i++)
            {
                var fr = cardFrames[all[i]];
                for (int k = 1; k < fr.Count; k++)
                {
                    double deg = Math.Acos(Math.Clamp(Vector3d.Dot(fr[k - 1].Normal, fr[k].Normal), -1.0, 1.0)) * 180.0 / Math.PI;
                    if (deg > worst) { worst = deg; wi = i; wseg = k; }
                }
            }
            if (wi >= 0)
            {
                var w = all[wi]; var sbp = new StringBuilder();
                foreach (var q in w.Points)
                    sbp.AppendFormat(CultureInfo.InvariantCulture, "({0:F4}, {1:F4}, {2:F4}) ", q.x, q.y, q.z);
                Debug.Log("V2LOOK worst bishop " + F(worst) + " deg at curve " + wi + (wi >= innerStart ? " (InnerMass of " + w.ParentIndex + ")" : w.ParentIndex >= 0 ? " (child of " + w.ParentIndex + ")" : " (guide)") +
                          " seg " + wseg + " len " + F(w.TargetLength) + " uv (" + F(w.RootUv.x) + ", " + F(w.RootUv.y) + ") pts " + sbp);
            }
        }
        Debug.Log("V2LOOK arc main p10/p50/p90 " + F(P(arcMain, 0.1f)) + "/" + F(P(arcMain, 0.5f)) + "/" + F(P(arcMain, 0.9f)) +
                  " mm, fade p50 " + F(P(arcFade, 0.5f)) + " mm, InnerMass p50 " + F(P(arcInner, 0.5f)) + " mm");

        // Diagnostic: SC_V2_ONLY_LAYER=<CardLayerId> renders that layer alone (other cards collapse to a point),
        // so its own coverage can be seen. Metrics above are unaffected; the renders and pixel coverage are not.
        if (onlyLayer.Length > 0)
        {
            int keep = int.Parse(onlyLayer, CultureInfo.InvariantCulture);
            for (int c = 0; c < cardCount; c++)
            {
                int b = cardBase[c], e = c + 1 < cardCount ? cardBase[c + 1] : mesh.VertexCount;
                if (Mathf.RoundToInt(mesh.Uv3[b].w) == keep) continue;
                for (int v = b; v < e; v++) mesh.Positions[v] = mesh.Positions[b];
            }
            Debug.Log("V2LOOK only layer " + keep + " rendered");
        }

        // AET-46 diagnostic only (not a fix): SC_V2_FLIPWIND=1 reverses every triangle so its winding agrees with the
        // authored normal, to preview the look before the generator's index order is fixed.
        if (ParityRender.Env("SC_V2_FLIPWIND", "") == "1")
        {
            for (int i = 0; i + 2 < mesh.Indices.Length; i += 3) { int t = mesh.Indices[i + 1]; mesh.Indices[i + 1] = mesh.Indices[i + 2]; mesh.Indices[i + 2] = t; }
            Debug.Log("V2LOOK winding flipped (SC_V2_FLIPWIND)");
        }

        // ---- scene: fitted hair in neutral head space, skinned from each card's bound triangle
        bool renderCards = lod == 0 || cardCount > 0;
        Mesh unityMesh = renderCards ? mesh.ToUnityMesh("V2_" + tag) : null;
        var core = new Material(Shader.Find("AetherStrand/HairV2_URP"));
        var tips = new Material(Shader.Find("AetherStrand/HairV2Tips_URP"));
        // Colour is a preset choice (appearance.baseColor); without one the shader default stays.
        Color baseColor;
        if (preset.Appearance != null && !string.IsNullOrEmpty(preset.Appearance.BaseColor) &&
            ColorUtility.TryParseHtmlString(preset.Appearance.BaseColor, out baseColor))
        {
            core.SetColor("_BaseColor", baseColor); tips.SetColor("_BaseColor", baseColor);
            Debug.Log("V2LOOK base colour " + preset.Appearance.BaseColor);
        }
        if (preset.Appearance != null)
        {
            Color hc;
            if (!string.IsNullOrEmpty(preset.Appearance.HighlightColor) && ColorUtility.TryParseHtmlString(preset.Appearance.HighlightColor, out hc))
            { core.SetColor("_SpecColor1", hc); tips.SetColor("_SpecColor1", hc); }
            if (!string.IsNullOrEmpty(preset.Appearance.SecondaryHighlightColor) && ColorUtility.TryParseHtmlString(preset.Appearance.SecondaryHighlightColor, out hc))
            { core.SetColor("_SpecColor2", hc); tips.SetColor("_SpecColor2", hc); }
            if (preset.Appearance.AngelRingWeight >= 0.0)
            { core.SetFloat("_HighlightRingWeight", (float)preset.Appearance.AngelRingWeight); tips.SetFloat("_HighlightRingWeight", (float)preset.Appearance.AngelRingWeight); }
            Debug.Log("V2LOOK highlights " + preset.Appearance.HighlightColor + " / " + preset.Appearance.SecondaryHighlightColor + " ring " + preset.Appearance.AngelRingWeight);
        }
        // Per-strand highlight breakup (AET-59 step 1c): SC_V2_STRAND_SHIFT=1 binds the card-space strand map
        // (tools/cards/bake_strand_shift.mjs) as _ShiftMap; SC_V2_LOCK_STRAND_SHIFT / SC_V2_STRAND_SPECVAR set how far it
        // moves (R) and brightens or dims (G) each strand's highlight. Off by default: renders stay as before.
        if (ParityRender.Env("SC_V2_STRAND_SHIFT", "0") == "1")
        {
            const string shiftPath = "Packages/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2StrandShift.png";
            var shiftTex = AssetDatabase.LoadAssetAtPath<Texture2D>(shiftPath);
            if (shiftTex == null) throw new Exception("strand shift map not found: " + shiftPath);
            float lockShift = float.Parse(ParityRender.Env("SC_V2_LOCK_STRAND_SHIFT", "0.25"), CultureInfo.InvariantCulture);
            float specVar = float.Parse(ParityRender.Env("SC_V2_STRAND_SPECVAR", "0.6"), CultureInfo.InvariantCulture);
            foreach (var m in new[] { core, tips })
            {
                m.SetTexture("_ShiftMap", shiftTex);
                m.SetFloat("_LockStrandShift", lockShift);
                m.SetFloat("_StrandSpecVar", specVar);
            }
            Debug.Log("V2LOOK strand shift " + shiftPath + " " + shiftTex.width + "x" + shiftTex.height + " lockShift " + lockShift + " specVar " + specVar);
        }
        // Lock highlight edge fade (AET-59 foundation pass): SC_V2_LOCK_EDGE_SPEC_FADE sets _LockEdgeSpecFade, the share of
        // the card width per side over which the lock highlight fades. Unset keeps the shader default (0.4, as before).
        string edgeFadeEnv = ParityRender.Env("SC_V2_LOCK_EDGE_SPEC_FADE", "");
        if (edgeFadeEnv != "")
        {
            float edgeFade = float.Parse(edgeFadeEnv, CultureInfo.InvariantCulture);
            foreach (var m in new[] { core, tips }) m.SetFloat("_LockEdgeSpecFade", edgeFade);
            Debug.Log("V2LOOK lock edge spec fade " + edgeFade);
        }
        // Strand alpha (AET-51): the package's strand card alpha on both card materials, so cards break into strands
        // toward the tip (uv0.y = 1) instead of drawing as solid leaf-shaped meshes. SC_V2_ALPHA=0 renders without it
        // (the shader default is white, every card solid), for before/after sheets.
        if (ParityRender.Env("SC_V2_ALPHA", "1") != "0")
        {
            // SC_V2_ATLAS=1 (AET-32): the per-card clump atlas (src/v2/cardAtlas.ts, baked by tools/cards/bake_atlas.ts),
            // one tile per card picked from its seed and layer, instead of the stock strip stretched across every card.
            bool atlas = ParityRender.Env("SC_V2_ATLAS", "0") == "1";
            // Diagnostic: SC_V2_ATLAS_PATH="Assets/Parity/<file>.png" swaps in another atlas (same layout) for a look
            // comparison without touching the package texture.
            string atlasOverride = ParityRender.Env("SC_V2_ATLAS_PATH", "");
            string alphaPath = atlas
                ? (atlasOverride.Length > 0 ? atlasOverride : "Packages/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2CardAtlas.png")
                : "Packages/com.aetherstrand.sculptedhair/Textures/AetherStrand_AlphaCard.png";
            var alphaTex = AssetDatabase.LoadAssetAtPath<Texture2D>(alphaPath);
            if (alphaTex == null) throw new Exception("strand alpha not found: " + alphaPath);
            core.SetTexture("_AlphaMap", alphaTex); tips.SetTexture("_AlphaMap", alphaTex);
            foreach (var m in new[] { core, tips })
            {
                m.SetFloat("_AtlasMode", atlas ? 1f : 0f);
                // Layout of CARD_ATLAS_DEFAULTS: 8 x 4 tiles, 16 px margin, half-texel inset; mass 0-3, locks 4-15,
                // edge 16-19, strand 20-23, fade caps 24-31.
                m.SetVector("_AtlasGrid", new Vector4(8, 4, 16, 0.5f));
                m.SetVector("_AtlasLayerStart", new Vector4(0, 4, 16, 20));
                m.SetVector("_AtlasLayerCount", new Vector4(4, 12, 4, 4));
                m.SetVector("_AtlasFadeTiles", new Vector4(24, 8, 0, 0));
            }
            Debug.Log("V2LOOK strand alpha " + alphaPath + " " + alphaTex.width + "x" + alphaTex.height + " wrap " + alphaTex.wrapModeU + "/" + alphaTex.wrapModeV + (atlas ? " (card atlas)" : ""));
            // Diagnostic: SC_V2_ALPHA_TILE="0.12" maps each card's width to that share of the texture (_AlphaMap_ST.x),
            // standing in for a narrow per-card clump tile (AET-32 atlas) instead of the whole 512 px strand sheet.
            string tile = ParityRender.Env("SC_V2_ALPHA_TILE", "");
            if (tile.Length > 0)
            {
                float tx = float.Parse(tile, CultureInfo.InvariantCulture);
                core.SetTextureScale("_AlphaMap", new Vector2(tx, 1f)); tips.SetTextureScale("_AlphaMap", new Vector2(tx, 1f));
                Debug.Log("V2LOOK strand alpha tile x " + tile);
            }
        }
        // Diagnostic: SC_V2_MAT="_Prop=0.5;_Other=#808080" overrides hair material floats or colours on both materials.
        foreach (string kv in ParityRender.Env("SC_V2_MAT", "").Split(new[] { ';' }, StringSplitOptions.RemoveEmptyEntries))
        {
            string[] p = kv.Split('=');
            if (p.Length != 2) continue;
            Color mc;
            if (p[1].StartsWith("#") && ColorUtility.TryParseHtmlString(p[1], out mc)) { core.SetColor(p[0], mc); tips.SetColor(p[0], mc); }
            else { float mv = float.Parse(p[1], CultureInfo.InvariantCulture); core.SetFloat(p[0], mv); tips.SetFloat(p[0], mv); }
            Debug.Log("V2LOOK material override " + p[0] + " = " + p[1]);
        }
        AssetDatabase.CreateAsset(core, "Assets/Parity/V2Look_" + tag + "_Core.mat");
        AssetDatabase.CreateAsset(tips, "Assets/Parity/V2Look_" + tag + "_Tips.mat");
        SkinnedMeshRenderer hairRenderer = null;
        bool hideHair = ParityRender.Env("SC_V2_HAIR", "1") == "0";
        if (renderCards)
        {
            var hairGo = new GameObject("V2Hair_" + tag);
            var cards = new (int FirstVertex, int VertexCount, AetherStrandV2HeadBinding.RootBinding Root)[cardCount];
            for (int i = 0; i < cardCount; i++) cards[i] = (cardBase[i], curves[i].MeshVertexCount, rootBindings[i]);
            hairRenderer = AetherStrandV2HeadBinding.AttachSkinnedHair(hairGo, head, surface, mesh, unityMesh, cards, new[] { core, tips });
            AssetDatabase.CreateAsset(unityMesh, "Assets/Parity/V2Look_" + tag + ".asset");
            if (hideHair) { hairRenderer.enabled = false; Debug.Log("V2LOOK hair hidden (paint only)"); }
        }

        // Paint can split the source skin vertices, so it runs after the hair has read their weights.
        string paintJson = "null";
        if (ParityRender.Env("SC_V2_PAINT", "1") != "0")
        {
            // SC_V2_SKINTEST=1 (AET-52 proof): a URP Lit skin with a patterned base map and a strong normal map, made here,
            // so a render shows whether the fade keeps the avatar's own skin inputs.
            if (ParityRender.Env("SC_V2_SKINTEST", "0") == "1") surface.Renderer.sharedMaterial = SkinTestMaterial(surface.Renderer.sharedMaterial);
            // The painted hair shades with the card material's diffuse style (AET-46): CreatePaintMaterial copies it.
            paintJson = PaintHead(surface.Renderer, head, fit, preset, surfaceCfg, tag, core);
            // SC_V2_PAINTMAT goes on after the card values are copied, so it can override them too.
            foreach (string kv in ParityRender.Env("SC_V2_PAINTMAT", "").Split(new[] { ';' }, StringSplitOptions.RemoveEmptyEntries))
            {
                string[] p = kv.Split('=');
                if (p.Length != 2) continue;
                Color mc;
                if (p[1].StartsWith("#") && ColorUtility.TryParseHtmlString(p[1], out mc)) s_paint.SetColor(p[0], mc);
                else s_paint.SetFloat(p[0], float.Parse(p[1], CultureInfo.InvariantCulture));
                Debug.Log("V2LOOK paint override " + p[0] + " = " + p[1]);
            }
            // Term isolation (AET-46): SC_V2_PAINT_KK / SC_V2_PAINT_RING override the paint's highlight weights,
            // SC_V2_PAINT_DEBUG sets its debug view (1 flow, 2 normal), SC_V2_CARD_SHVIS=0 turns off the cards' L1 SH self-shadow.
            Material pm = s_paint;
            string kk = ParityRender.Env("SC_V2_PAINT_KK", ""), ring = ParityRender.Env("SC_V2_PAINT_RING", ""), pdbg = ParityRender.Env("SC_V2_PAINT_DEBUG", "");
            if (kk != "") pm.SetFloat("_HairKKWeight", float.Parse(kk, System.Globalization.CultureInfo.InvariantCulture));
            if (ring != "") pm.SetFloat("_HairRingWeight", float.Parse(ring, System.Globalization.CultureInfo.InvariantCulture));
            if (pdbg != "") pm.SetFloat("_PaintDebugView", float.Parse(pdbg, System.Globalization.CultureInfo.InvariantCulture));
        }
        // SC_V2_DEBUG_TERM: same debug term on paint and cards (11 albedo, 12 diffuse, 13 highlights, 14 ambient; cards
        // also 15-18). Card settings apply with or without paint (SC_V2_PAINT=0).
        string dterm = ParityRender.Env("SC_V2_DEBUG_TERM", "");
        if (dterm != "")
        {
            float dv = float.Parse(dterm, CultureInfo.InvariantCulture);
            if (paintJson != "null") s_paint.SetFloat("_PaintDebugView", dv);
            core.SetFloat("_HairDebugView", dv); tips.SetFloat("_HairDebugView", dv);
        }
        if (ParityRender.Env("SC_V2_CARD_SHVIS", "1") == "0") { core.SetFloat("_SHShadowStrength", 0f); tips.SetFloat("_SHShadowStrength", 0f); }

        // ---- geometric ray coverage (kept for reference only, not a gate: see PixelCoverage)
        int topN = 0, fadeN = 0;
        float topCov = 0, fadeCov = 0;
        if (renderCards)
            Coverage(surface, head, fit, preset, surfaceCfg, mesh, out topN, out topCov, out fadeN, out fadeCov);

        // ---- lights and renders (TobinFitTest's web studio rig)
        var rig = JsonUtility.FromJson<Rig>(File.ReadAllText(ParityRender.Env("SC_PARITY_RIG", "<scratch>/web_out/rig_studio.json")));
        Color bg = LookBg(rig.bg);
        Action<string, V3, string, float> Dir = (n, d, col, inten) =>
        {
            var g = new GameObject(n); var l = g.AddComponent<Light>(); l.type = LightType.Directional;
            Color c; ColorUtility.TryParseHtmlString(col, out c); l.color = c; l.intensity = inten / Mathf.PI; l.shadows = LightShadows.None;
            var dd = new Vector3(-d.x, d.y, d.z); g.transform.rotation = Quaternion.LookRotation(-dd.normalized);
        };
        if (lightSet.Contains("key")) Dir("key", rig.keyD, rig.keyC, rig.keyI);
        if (lightSet.Contains("fill")) Dir("fill", rig.fillD, rig.fillC, rig.fillI);
        if (lightSet.Contains("rim")) Dir("rim", rig.rimD, rig.rimC, rig.rimI);
        LogRenderPath(string.Join(",", lightSet));
        RenderSettings.ambientMode = AmbientMode.Trilight;
        Color sky, gnd; ColorUtility.TryParseHtmlString(rig.skyC, out sky); ColorUtility.TryParseHtmlString(rig.gndC, out gnd);
        float hi = lightSet.Contains("amb") ? rig.hemiI / Mathf.PI : 0f;
        RenderSettings.ambientSkyColor = sky.linear * hi; RenderSettings.ambientEquatorColor = Color.Lerp(sky.linear, gnd.linear, 0.5f) * hi; RenderSettings.ambientGroundColor = gnd.linear * hi;
        RenderSettings.fog = false;

        var camGo = new GameObject("cam"); var cam = camGo.AddComponent<Camera>();
        cam.fieldOfView = 33; cam.aspect = 1; cam.nearClipPlane = 0.02f; cam.farClipPlane = 20;
        // MSAA (AET-51): the card shader's alpha-to-coverage needs MSAA samples to give soft strand edges; without them it
        // is a hard cutout. Look shots use SC_V2_MSAA samples (default 4; 1 = off). The pixel-coverage gate keeps its own
        // single-sample target, so it stays a hard 0.5 cutout comparable with earlier runs.
        cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = ParityRender.InverseBg(bg).gamma; cam.allowHDR = true; cam.allowMSAA = msaa > 1;
        camGo.AddComponent<UniversalAdditionalCameraData>().renderPostProcessing = false;
        var rt = new RenderTexture(1024, 1024, 24, RenderTextureFormat.ARGBHalf, RenderTextureReadWrite.Linear) { antiAliasing = msaa };
        var rtCov = new RenderTexture(1024, 1024, 24, RenderTextureFormat.ARGBHalf, RenderTextureReadWrite.Linear);
        Debug.Log("V2LOOK msaa " + msaa + " (look shots; coverage single-sample)");

        // Long hair: the four standard views widen to hold the whole hair (V2OutlineCapture.Frame); close shots stay close.
        Bounds? frameHair = hairRenderer != null && !hideHair ? hairRenderer.bounds : (Bounds?)null;
        // SC_V2_FRAME_BOUNDS="cx,cy,cz,sx,sy,sz" pins the framing box (A/B renders at one camera even when the hair bounds move).
        string pinBounds = Environment.GetEnvironmentVariable("SC_V2_FRAME_BOUNDS");
        if (!string.IsNullOrEmpty(pinBounds))
        {
            var b = pinBounds.Split(',').Select(x => float.Parse(x, CultureInfo.InvariantCulture)).ToArray();
            if (b.Length != 6) throw new ArgumentException("SC_V2_FRAME_BOUNDS needs cx,cy,cz,sx,sy,sz");
            frameHair = new Bounds(new Vector3(b[0], b[1], b[2]), new Vector3(b[3], b[4], b[5]));
        }
        if (frameHair.HasValue) Debug.Log("V2LOOK frame bounds " + string.Join(",", new[] { frameHair.Value.center.x, frameHair.Value.center.y, frameHair.Value.center.z, frameHair.Value.size.x, frameHair.Value.size.y, frameHair.Value.size.z }.Select(x => x.ToString("R", CultureInfo.InvariantCulture))) + (string.IsNullOrEmpty(pinBounds) ? " (hair)" : " (pinned)"));
        Action<string, float, float, float> Shot = (name, radius, up, yawDeg) =>
        {
            Vector3 target = head.position + head.up * up;
            // yaw 0 = in front of the face (+z), positive yaw swings toward the character's right (+x); camera 8 deg above, looking down
            Vector3 dir = Quaternion.AngleAxis(yawDeg, Vector3.up) * tobin.transform.forward;
            V2OutlineCapture.Frame(cam, target, dir, radius, name.StartsWith("close") ? (Bounds?)null : frameHair);
            cam.targetTexture = rt; cam.Render(); RenderTexture.active = rt;
            var th = new Texture2D(1024, 1024, TextureFormat.RGBAHalf, false); th.ReadPixels(new Rect(0, 0, 1024, 1024), 0, 0); th.Apply();
            var tt = ParityRender.ToneMapDownsample(th, bg);
            File.WriteAllBytes(Path.Combine(outDir, tag + "_" + name + ".png"), tt.EncodeToPNG());
        };
        // Warm-up: the very first Render() after scene setup came out unlit (black hair) in the first run,
        // so render once and discard before the saved views.
        Shot("warmup", 0.68f, 0.08f, 0f); File.Delete(Path.Combine(outDir, tag + "_warmup.png"));
        Shot("front", 0.68f, 0.08f, 0f); Shot("34", 0.68f, 0.08f, 35f); Shot("side", 0.68f, 0.08f, 90f); Shot("back", 0.68f, 0.08f, 180f);
        Shot("close_front", 0.408f, 0.06f, 0f); Shot("close_34", 0.408f, 0.06f, 35f);
        // SC_V2_MOTION=1: short head-motion test (DFTL guide solver on every card), frames only; the gate captures are skipped.
        if (renderCards && !hideHair && ParityRender.Env("SC_V2_MOTION", "") == "1")
        {
            MotionTest(tobin, head, fit, preset, curves, cardBase, hairRenderer, core, tips, Shot, outDir, tag);
            RenderTexture.active = null;
            return;
        }
        // AET-5 outline gate: card-only masks at front/34/side/back plus projected head landmarks, scored by
        // tools/parity/outline-gate.ts against the preset's reference sidecar.
        if (renderCards && !hideHair)
            V2OutlineCapture.Capture(new Renderer[] { hairRenderer }, head, tobin.transform, fit, surface, cam,
                outDir, tag, frameHair, scorerFitPoints);
        if (renderCards && ParityRender.Env("SC_V2_CL6CHECK", "") == "1")
            Cl6Check(tobin, head, fit, surfaceCfg, surface, hairRenderer, curves, roots, innerStart, preset, cam, rt, bg, outDir, tag);
        RenderTexture.active = null;
        // Paint-only runs (SC_V2_HAIR=0) have no cards in their shots, so no card coverage is measured for them.
        string pixLog = "";
        cam.allowMSAA = false;
        string pixJson = !renderCards || hideHair ? "null" : PixelCoverage(tobin, head, surface, fit, preset, surfaceCfg, new Renderer[] { hairRenderer },
            new Renderer[0], cam, rtCov, outDir, tag, out pixLog);

        // ---- report
        liftMain.Sort(); liftFade.Sort(); liftFront.Sort(); liftBack.Sort(); liftInner.Sort();
        var sb = new StringBuilder();
        sb.Append("{\n");
        sb.AppendFormat("  \"tag\": \"{0}\", \"preset\": \"{1}\", \"onlyLayer\": {2},\n", tag, preset.PresetId,
            onlyLayer.Length > 0 ? onlyLayer : "null");
        sb.AppendFormat("  \"children\": {0}, \"innerMass\": {1},\n", childCount, innerCount);
        sb.AppendFormat("  \"guides\": {0}, \"cards\": {1}, \"vertices\": {2}, \"triangles\": {3}, \"compileMs\": {4},\n",
            result.Guides.Count, cardCount, mesh.VertexCount, mesh.Indices.Length / 3, F(compileMs));
        sb.AppendFormat("  \"compiler\": {{ \"shellClampedPoints\": {0}, \"sdfPushedPoints\": {1}, \"maxBishopStepDeg\": {2}, \"schemaErrors\": {3} }},\n",
            result.Stats.ShellClampedPoints, result.Stats.SdfPushedPoints, F(result.Stats.MaxBishopNormalStepDeg),
            result.Stats.ValidationErrors == null ? 0 : result.Stats.ValidationErrors.Count);
        sb.AppendFormat("  \"roots\": {{ \"invalid\": {0}, \"minMm\": {1}, \"maxMm\": {2} }},\n", rootStats.InvalidBindings, F(rootStats.MinDistanceMm), F(rootStats.MaxDistanceMm));
        sb.Append("  \"rootGapMm\": ").Append(rootGapJson).Append(",\n");
        sb.AppendFormat("  \"pushOut\": {{ \"moved\": {0}, \"skipped\": {1} }}, \"penetrationAfter\": {2},\n", moved, pushSkipped, after.VerticesInside);
        sb.AppendFormat("  \"liftMainMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", liftMain.Count, F(P(liftMain, 0.5f)), F(P(liftMain, 0.9f)), F(P(liftMain, 1f)));
        sb.AppendFormat("  \"liftFadeMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", liftFade.Count, F(P(liftFade, 0.5f)), F(P(liftFade, 0.9f)), F(P(liftFade, 1f)));
        sb.AppendFormat("  \"liftFrontTopMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", liftFront.Count, F(P(liftFront, 0.5f)), F(P(liftFront, 0.9f)), F(P(liftFront, 1f)));
        sb.AppendFormat("  \"liftInnerMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3}, \"arcP50\": {4} }},\n", liftInner.Count, F(P(liftInner, 0.5f)), F(P(liftInner, 0.9f)), F(P(liftInner, 1f)), F(P(arcInner, 0.5f)));
        sb.AppendFormat("  \"liftBackTopMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", liftBack.Count, F(P(liftBack, 0.5f)), F(P(liftBack, 0.9f)), F(P(liftBack, 1f)));
        sb.AppendFormat("  \"rayCoverageGeom\": {{ \"topSamples\": {0}, \"top\": {1}, \"fadeSamples\": {2}, \"fade\": {3} }},\n", topN, F(topCov), fadeN, F(fadeCov));
        sb.Append("  \"paint\": ").Append(paintJson).Append(",\n");
        sb.Append("  \"pixelCoverage\": ").Append(pixJson).Append("\n");
        sb.Append("}\n");
        File.WriteAllText(Path.Combine(outDir, tag + "_look.json"), sb.ToString(), new UTF8Encoding(false));
        Debug.Log("V2LOOK " + tag + " guides " + result.Guides.Count + " children " + childCount + " innerMass " + innerCount + " cards " + cardCount + " verts " + mesh.VertexCount +
                  " | lift main p50/p90/max " + F(P(liftMain, 0.5f)) + "/" + F(P(liftMain, 0.9f)) + "/" + F(P(liftMain, 1f)) + " mm" +
                  " | front-top " + F(P(liftFront, 0.5f)) + "/" + F(P(liftFront, 0.9f)) + "/" + F(P(liftFront, 1f)) +
                  " | back-top " + F(P(liftBack, 0.5f)) + "/" + F(P(liftBack, 0.9f)) + "/" + F(P(liftBack, 1f)) +
                  " | pixel coverage " + pixLog + " | ray (geom) top " + F(topCov) + " fade " + F(fadeCov) + " | invalid roots " + rootStats.InvalidBindings +
                  " | inside after push " + after.VerticesInside + " | bishop max " + F(result.Stats.MaxBishopNormalStepDeg));

        // SC_V2_ID_PASS=1: guide/card ID frames, run after every look shot, metric and report above, so none of them change.
        if (renderCards && !hideHair && ParityRender.Env("SC_V2_ID_PASS", "0") == "1")
            IdPass(result, curves, cardBase, innerStart, mesh.VertexCount, unityMesh, hairRenderer, tobin, head, cam, frameHair, core, outDir, tag);

        // Clean the generated assets so the scratch project stays as it was.
        DeleteTagAssets(tag);
    }

    // ---- SC_V2_ID_PASS=1: which guide or card made each pixel (debug only).
    // Draws a copy of the hair mesh (same vertices, UVs, bones and bind poses; only vertex colours added) through the
    // hair's own SkinnedMeshRenderer, so it lands on exactly the pixels of the look shots (a BakeMesh copy does not:
    // batchmode does not tick the skinning, see WithBakedSkins). The compiled mesh and the parity hash are untouched.
    // The shader is unlit
    // that keeps the hair shader's alpha (SampleHairAlphaCard: atlas tile and lock core) as a hard cutout at _A2CCutoff,
    // no MSAA, the head and body drawn black as occluders. Each card writes its index + 1 as 24-bit RGB (R low byte).
    // Output per pinned view (front, 34, side, back): <tag>_id_<view>.png and <tag>_family_<view>.png (one hue per family);
    // <tag>_id_legend.json maps RGB to {card, guideId, family, childIndex, kind} and gives every card's projected tip per
    // view. Labels are drawn from that by tools/v2-diagnostics/id_overlay.py.
    const string IdShaderSource = @"Shader ""Hidden/AetherStrand/V2IdPass""
{
    Properties { _AlphaMap (""Alpha"", 2D) = ""white"" {} }
    SubShader
    {
        Tags { ""RenderPipeline"" = ""UniversalPipeline"" ""RenderType"" = ""Opaque"" ""Queue"" = ""Geometry"" }
        Pass
        {
            Name ""IdPass""
            Tags { ""LightMode"" = ""UniversalForward"" }
            Cull Off ZWrite On ZTest LEqual
            HLSLPROGRAM
            #pragma target 4.5
            #pragma vertex IdVert
            #pragma fragment IdFrag
            #include ""Packages/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrandHairV2Common.hlsl""
            float _IdOccluder;
            struct IdIn { float4 positionOS : POSITION; float4 uv0 : TEXCOORD0; float4 uv1 : TEXCOORD1; float4 uv3 : TEXCOORD3; float4 color : COLOR; };
            struct IdOut { float4 positionCS : SV_POSITION; float4 uv0 : TEXCOORD0; float2 key : TEXCOORD1; nointerpolation float4 color : COLOR; };
            IdOut IdVert(IdIn i) { IdOut o; o.positionCS = TransformObjectToHClip(i.positionOS.xyz); o.uv0 = i.uv0; o.key = float2(i.uv1.w, i.uv3.w); o.color = i.color; return o; }
            float4 IdFrag(IdOut i) : SV_Target
            {
                if (_IdOccluder > 0.5) return float4(0, 0, 0, 1);
                clip(SampleHairAlphaCard(i.uv0, i.key) - _A2CCutoff);
                return float4(i.color.rgb, 1);
            }
            ENDHLSL
        }
    }
}";

    static string IdFamily(string id, int layer)
    {
        if (string.IsNullOrEmpty(id)) return layer == (int)CardLayerId.InnerMass ? "inner" : ((CardLayerId)layer).ToString();
        int cut = id.LastIndexOf('_');
        string f = cut > 0 ? id.Substring(0, cut) : id;
        return f.StartsWith("flare") ? "flare" : f;
    }

    static void IdPass(HairCompileResult result, List<CompiledGuideCurve> curves, int[] cardBase, int innerStart, int vertexCount, Mesh unityMesh,
        SkinnedMeshRenderer hairRenderer, GameObject tobin, Transform head, Camera cam, Bounds? frameHair, Material core, string outDir, string tag)
    {
        int cardCount = curves.Count;
        if (cardCount >= (1 << 24) - 1) throw new Exception("ID pass: too many cards for 24-bit ids");
        var guideIndex = new Dictionary<CompiledGuideCurve, int>();
        for (int k = 0; k < result.Guides.Count; k++) guideIndex[result.Guides[k]] = k;
        var uv3 = new List<Vector4>(); unityMesh.GetUVs(3, uv3);
        var uv0 = new List<Vector4>(); unityMesh.GetUVs(0, uv0);

        // Card metadata (a debug list only; nothing is written into the mesh).
        var gid = new string[cardCount]; var fam = new string[cardCount]; var kind = new string[cardCount]; var child = new int[cardCount]; var parent = new int[cardCount];
        var childSeen = new Dictionary<int, int>();
        for (int c = 0; c < cardCount; c++)
        {
            var g = curves[c]; int layer = Mathf.RoundToInt(uv3[cardBase[c]].w);
            int p = g.ParentIndex >= 0 ? g.ParentIndex : (guideIndex.TryGetValue(g, out int gi) ? gi : -1);
            parent[c] = p;
            var src = p >= 0 && p < result.Guides.Count ? result.Guides[p] : g;
            string id = src.AuthoredGuide != null ? src.AuthoredGuide.Id : null;
            kind[c] = c >= innerStart ? "inner" : g.ParentIndex >= 0 ? "child" : "guide";
            if (kind[c] == "child") { childSeen.TryGetValue(p, out int n); child[c] = n; childSeen[p] = n + 1; } else child[c] = -1;
            fam[c] = kind[c] == "inner" ? "inner" : IdFamily(id, layer);
            gid[c] = id ?? (kind[c] == "inner" ? "inner_" + (c - innerStart) : "guide#" + p);
        }
        var families = fam.Distinct().OrderBy(s => s, StringComparer.Ordinal).ToList();
        var known = new Dictionary<string, Color32>
        {
            { "fringe", new Color32(255, 70, 70, 255) }, { "base", new Color32(255, 220, 0, 255) }, { "under", new Color32(255, 140, 0, 255) },
            { "crest", new Color32(60, 200, 255, 255) }, { "mid", new Color32(60, 90, 255, 255) }, { "flare", new Color32(200, 70, 255, 255) },
            { "crown", new Color32(40, 220, 90, 255) }, { "top", new Color32(150, 255, 150, 255) }, { "inner", new Color32(110, 110, 110, 255) },
        };
        var famColor = new Dictionary<string, Color32>();
        int extra = 0;
        foreach (string f in families)
        {
            if (known.TryGetValue(f, out var kc)) { famColor[f] = kc; continue; }
            Color h = Color.HSVToRGB((0.13f + 0.37f * extra++) % 1f, 0.55f, 1f); famColor[f] = h;
        }

        // Copy of the hair mesh for colours, drawn by the hair renderer itself (swapped back in the finally below).
        var bm = UnityEngine.Object.Instantiate(hairRenderer.sharedMesh);
        var oldMesh = hairRenderer.sharedMesh; var oldMats = hairRenderer.sharedMaterials;
        Vector3[] bv = bm.vertices;
        var idCols = new Color32[vertexCount]; var famCols = new Color32[vertexCount];
        for (int c = 0; c < cardCount; c++)
        {
            int b = cardBase[c], e = c + 1 < cardCount ? cardBase[c + 1] : vertexCount, id = c + 1;
            var ic = new Color32((byte)(id & 255), (byte)((id >> 8) & 255), (byte)((id >> 16) & 255), 255);
            for (int v = b; v < e; v++) { idCols[v] = ic; famCols[v] = famColor[fam[c]]; }
        }
        var shader = ShaderUtil.CreateShaderAsset(IdShaderSource, true);
        var idMat = new Material(shader);
        foreach (string pn in new[] { "_AtlasMode", "_A2CCutoff", "_MipCoverageScale" }) if (core.HasProperty(pn)) idMat.SetFloat(pn, core.GetFloat(pn));
        foreach (string pn in new[] { "_AtlasGrid", "_AtlasLayerStart", "_AtlasLayerCount", "_AtlasFadeTiles", "_AlphaMap_ST" }) if (core.HasProperty(pn)) idMat.SetVector(pn, core.GetVector(pn));
        idMat.SetTexture("_AlphaMap", core.GetTexture("_AlphaMap"));
        idMat.SetFloat("_IdOccluder", 0f);
        var occ = new Material(shader); occ.SetFloat("_IdOccluder", 1f);
        hairRenderer.sharedMesh = bm;
        hairRenderer.sharedMaterials = Enumerable.Repeat(idMat, oldMats.Length).ToArray();
        var restore = new List<(Renderer r, Material[] m)>();
        foreach (var r in tobin.GetComponentsInChildren<Renderer>())
        {
            if (!r.enabled || r == hairRenderer) continue;
            restore.Add((r, r.sharedMaterials));
            r.sharedMaterials = Enumerable.Repeat(occ, r.sharedMaterials.Length).ToArray();
        }
        var oldBg = cam.backgroundColor; bool oldHdr = cam.allowHDR, oldMsaa = cam.allowMSAA; var oldRt = cam.targetTexture;
        var rtId = new RenderTexture(1024, 1024, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.Linear) { antiAliasing = 1 };
        cam.backgroundColor = new Color(0, 0, 0, 0); cam.allowHDR = false; cam.allowMSAA = false;
        var sb = new StringBuilder();
        sb.Append("{\n  \"tag\": \"").Append(tag).Append("\", \"encoding\": \"rgb = card + 1, R low byte; 0 = no hair\", \"cutoff\": ")
          .Append(F(idMat.GetFloat("_A2CCutoff"))).Append(",\n  \"families\": {");
        sb.Append(string.Join(", ", families.Select(f => "\"" + f + "\": [" + famColor[f].r + "," + famColor[f].g + "," + famColor[f].b + "]"))).Append("},\n  \"views\": {");
        var tipsByView = new List<string>();
        var views = new (string name, float yaw)[] { ("front", 0f), ("34", 35f), ("side", 90f), ("back", 180f) };
        var tex = new Texture2D(1024, 1024, TextureFormat.RGBA32, false, true);
        // Tip of each card: centre of its tip-most vertices (largest uv0.y), mesh space (checked against the id frames).
        var tipLocal = new Vector3[cardCount];
        for (int c = 0; c < cardCount; c++)
        {
            int b = cardBase[c], e = c + 1 < cardCount ? cardBase[c + 1] : vertexCount;
            float vmax = float.NegativeInfinity; for (int v = b; v < e; v++) vmax = Mathf.Max(vmax, uv0[v].y);
            Vector3 sum = Vector3.zero; int n = 0;
            for (int v = b; v < e; v++) if (uv0[v].y >= vmax - 1e-4f) { sum += bv[v]; n++; }
            tipLocal[c] = sum / Mathf.Max(1, n);
        }
        try
        {
            for (int vi = 0; vi < views.Length; vi++)
            {
                var (name, yaw) = views[vi];
                Vector3 target = head.position + head.up * 0.08f;
                Vector3 dir = Quaternion.AngleAxis(yaw, Vector3.up) * tobin.transform.forward;
                V2OutlineCapture.Frame(cam, target, dir, 0.68f, frameHair);
                cam.targetTexture = rtId;
                foreach (var pass in new[] { "id", "family" })
                {
                    bm.colors32 = pass == "id" ? idCols : famCols;
                    cam.Render(); RenderTexture.active = rtId;
                    tex.ReadPixels(new Rect(0, 0, 1024, 1024), 0, 0); tex.Apply();
                    File.WriteAllBytes(Path.Combine(outDir, tag + "_" + pass + "_" + name + ".png"), tex.EncodeToPNG());
                }
                // Projected tips, png pixels (y down); z = distance in front of the camera.
                var tips = new StringBuilder();
                for (int c = 0; c < cardCount; c++)
                {
                    Vector3 sp = cam.WorldToScreenPoint(hairRenderer.transform.TransformPoint(tipLocal[c]));
                    if (c > 0) tips.Append(',');
                    tips.Append('[').Append(F(sp.x)).Append(',').Append(F(1023 - sp.y)).Append(',').Append(F(sp.z)).Append(']');
                }
                tipsByView.Add("\"" + name + "\": [" + tips + "]");
                Matrix4x4 vp = cam.projectionMatrix * cam.worldToCameraMatrix;
                sb.Append(vi > 0 ? ", " : "").Append('"').Append(name).Append("\": { \"worldToClip\": [")
                  .Append(string.Join(",", Enumerable.Range(0, 16).Select(k => F(vp[k % 4, k / 4])))).Append("] }");
            }
        }
        finally
        {
            foreach (var (r, m) in restore) r.sharedMaterials = m;
            cam.targetTexture = oldRt; cam.backgroundColor = oldBg; cam.allowHDR = oldHdr; cam.allowMSAA = oldMsaa;
            hairRenderer.sharedMesh = oldMesh; hairRenderer.sharedMaterials = oldMats;
            RenderTexture.active = null;
            UnityEngine.Object.DestroyImmediate(bm); rtId.Release();
        }
        sb.Append("},\n  \"cards\": [\n");
        for (int c = 0; c < cardCount; c++)
        {
            int id = c + 1;
            sb.Append("    {\"card\": ").Append(c).Append(", \"rgb\": [").Append(id & 255).Append(',').Append((id >> 8) & 255).Append(',').Append((id >> 16) & 255)
              .Append("], \"guideId\": \"").Append(gid[c]).Append("\", \"family\": \"").Append(fam[c]).Append("\", \"kind\": \"").Append(kind[c])
              .Append("\", \"parent\": ").Append(parent[c]).Append(", \"childIndex\": ").Append(child[c]).Append(", \"layer\": ")
              .Append(Mathf.RoundToInt(uv3[cardBase[c]].w)).Append(c + 1 < cardCount ? "},\n" : "}\n");
        }
        sb.Append("  ],\n  \"tips\": {").Append(string.Join(", ", tipsByView)).Append("}\n}\n");
        File.WriteAllText(Path.Combine(outDir, tag + "_id_legend.json"), sb.ToString(), new UTF8Encoding(false));
        Debug.Log("V2LOOK id pass: " + cardCount + " cards, " + families.Count + " families (" + string.Join(",", families) + ")");
    }

    // Which URP asset, renderer and rendering mode (Forward / Forward+ / Deferred) this run draws with, read from the
    // serialized assets so it does not depend on which URP fields are public in this version.
    static void LogRenderPath(string lights)
    {
        var rp = GraphicsSettings.currentRenderPipeline;
        string rendererName = "none", mode = "?";
        if (rp != null)
        {
            var so = new SerializedObject(rp);
            var list = so.FindProperty("m_RendererDataList");
            int idx = so.FindProperty("m_DefaultRendererIndex") != null ? so.FindProperty("m_DefaultRendererIndex").intValue : 0;
            if (list != null && list.isArray && idx < list.arraySize && list.GetArrayElementAtIndex(idx).objectReferenceValue != null)
            {
                var rd = list.GetArrayElementAtIndex(idx).objectReferenceValue;
                rendererName = rd.name + " (" + rd.GetType().Name + ")";
                var m = new SerializedObject(rd).FindProperty("m_RenderingMode");
                if (m != null) mode = m.enumDisplayNames.Length > m.enumValueIndex && m.enumValueIndex >= 0 ? m.enumDisplayNames[m.enumValueIndex] : m.intValue.ToString(CultureInfo.InvariantCulture);
            }
        }
        Debug.Log("V2LOOK render path asset " + (rp != null ? rp.name : "none") + " renderer " + rendererName + " configured mode " + mode + " | lights " + lights);
    }

    // The assets a run creates under its tag. Cleared before a run as well as after it: a run that threw leaves them
    // behind, and CreateAsset over a stale mesh or material left the next run with that tag drawing no cards (rj1).
    static void DeleteTagAssets(string tag)
    {
        foreach (string suffix in new[] { ".asset", "_Core.mat", "_Tips.mat", "_Head.asset", "_Paint.mat" })
            AssetDatabase.DeleteAsset("Assets/Parity/V2Look_" + tag + suffix);
    }

    // CL-6 memo visual check (see SC_V2_CL6CHECK in the header).
    static void Cl6Check(GameObject tobin, Transform head, HeadFit.Fit fit, ScalpSurfaceConfig cfg, AetherStrandV2HeadBinding.HeadSurface skin, Renderer hairR, List<CompiledGuideCurve> curves,
        Vector3[] roots, int innerStart, HairPresetV2 preset, Camera cam, RenderTexture rt, Color bg, string outDir, string tag)
    {
        SkinnedMeshRenderer headR = skin.Renderer;
        Action<string, float, float, float, float> Shot = (name, radius, up, yawDeg, pitchDeg) =>
        {
            Vector3 target = head.position + head.up * up;
            Vector3 dir = Quaternion.AngleAxis(yawDeg, Vector3.up) * tobin.transform.forward;
            float pitch = pitchDeg * Mathf.Deg2Rad;
            cam.transform.position = target + (dir * Mathf.Cos(pitch) + Vector3.up * Mathf.Sin(pitch)) * radius;
            cam.transform.LookAt(target);
            cam.targetTexture = rt; cam.Render(); RenderTexture.active = rt;
            var th = new Texture2D(1024, 1024, TextureFormat.RGBAHalf, false); th.ReadPixels(new Rect(0, 0, 1024, 1024), 0, 0); th.Apply();
            var tt = ParityRender.ToneMapDownsample(th, bg);
            File.WriteAllBytes(Path.Combine(outDir, tag + "_" + name + ".png"), tt.EncodeToPNG());
            UnityEngine.Object.DestroyImmediate(th); UnityEngine.Object.DestroyImmediate(tt);
        };
        // Aimed at a scalp point (u, v): the camera sits out along the scalp normal there (through the fit and the head
        // bone, so a posed head is followed), tilted up by liftDeg, `dist` m away.
        Action<string, double, double, float, float> At = (name, u, v, dist, liftDeg) =>
        {
            ScalpSurfacePoint sp = AetherStrandScalpFields.EvalScalpSurface(u, v, cfg);
            Vector3 pw = sp.Position.ToUnityVector(), nw = sp.Normal.ToUnityVector();
            Vector3 p0 = head.TransformPoint(AetherStrandV2HeadBinding.WebToHead(fit, pw));
            Vector3 p1 = head.TransformPoint(AetherStrandV2HeadBinding.WebToHead(fit, pw + nw * 0.05f));
            Vector3 n = (p1 - p0).normalized;
            Vector3 side = Vector3.Cross(Vector3.up, n); if (side.sqrMagnitude < 1e-6f) side = tobin.transform.right;
            n = Quaternion.AngleAxis(-liftDeg, side.normalized) * n;
            cam.transform.position = p0 + n * dist; cam.transform.LookAt(p0, Vector3.up);
            cam.targetTexture = rt; cam.Render(); RenderTexture.active = rt;
            var th = new Texture2D(1024, 1024, TextureFormat.RGBAHalf, false); th.ReadPixels(new Rect(0, 0, 1024, 1024), 0, 0); th.Apply();
            var tt = ParityRender.ToneMapDownsample(th, bg);
            File.WriteAllBytes(Path.Combine(outDir, tag + "_" + name + ".png"), tt.EncodeToPNG());
            UnityEngine.Object.DestroyImmediate(th); UnityEngine.Object.DestroyImmediate(tt);
        };
        // The five places (u = 0.5 front, 0.25 / 0.75 the sides, 0 / 1 the back; v = 0 low, 1 the crown pole): frontal
        // hairline, temple, behind the ear, nape seam (the back meridian, where the scalp UV is unwrapped), crown.
        Action<string> Places = prefix =>
        {
            At(prefix + "hairline", 0.5, 0.50, 0.20f, 10f);
            At(prefix + "temple", 0.36, 0.40, 0.20f, 5f);
            At(prefix + "ear", 0.17, 0.22, 0.20f, 5f);
            At(prefix + "nape", 0.0, 0.12, 0.20f, 5f);
            At(prefix + "crown", 0.0, 0.93, 0.22f, 0f);
        };

        // The paint is its own slot in submesh mode (AET-52 A2), slot 0 (the whole head) in replace mode.
        Material paint = s_paint != null ? s_paint : headR.sharedMaterial;
        int paintSlot = s_paint != null ? s_paintSlot : 0;
        var dbg = new Material(paint) { name = "CL6Debug" };
        dbg.SetColor("_HairBaseColor", new Color(0.85f, 0.05f, 0.05f)); dbg.SetColor("_HairTipColor", new Color(0.85f, 0.05f, 0.05f));
        dbg.SetFloat("_FadeStartMm", 0f); dbg.SetFloat("_FadeFullMm", 0.5f); dbg.SetFloat("_FadeCurve", 1f);
        dbg.SetFloat("_HairKKWeight", 0f); dbg.SetFloat("_HairRingWeight", 0f);
        var unlit = Shader.Find("Universal Render Pipeline/Unlit");
        Func<Color, Material> Dot = c => { var m = new Material(unlit); m.SetColor("_BaseColor", c); return m; };
        Material mMain = Dot(new Color(0.1f, 0.9f, 0.2f)), mFade = Dot(new Color(0.15f, 0.45f, 1f)), mInner = Dot(new Color(1f, 0.85f, 0.1f));
        var dotsGo = new GameObject("CL6Roots"); dotsGo.transform.SetParent(head, false);
        float dotLocal = 0.0024f / Mathf.Max(head.lossyScale.x, 1e-6f);
        // A root under Tobin's skin (the affine fit sinks the web scalp in places; the card's push-out lifts the card,
        // not this dot) would hide its dot, so a sunk dot is drawn 0.6 mm above the closest skin point instead.
        int sunk = 0;
        for (int i = 0; i < curves.Count; i++)
        {
            Vector3 at = roots[i];
            var hit = AetherStrandV2HeadBinding.Closest(skin, at);
            if (hit.Triangle >= 0 && hit.SignedDistance < 0.0006f) { at = hit.Point + hit.Normal * 0.0006f; sunk++; }
            var d = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            UnityEngine.Object.DestroyImmediate(d.GetComponent<Collider>());
            d.transform.SetParent(dotsGo.transform, false);
            d.transform.localPosition = at; d.transform.localScale = Vector3.one * dotLocal;
            d.GetComponent<Renderer>().sharedMaterial = i >= innerStart ? mInner
                : curves[i].TargetLength < preset.RibbonStyle.LengthLayerThreshold ? mFade : mMain;
        }
        dotsGo.SetActive(false);
        Debug.Log("V2LOOK cl6 root dots " + curves.Count + ", lifted to the skin (root under or within 0.6 mm of it) " + sunk);
        Renderer headDraw = headR, hairDraw = hairR;
        bool showHair = hairR.enabled;
        Action<bool> Debug_ = on =>
        {
            Material[] mats = headDraw.sharedMaterials;
            mats[paintSlot] = on ? dbg : paint;
            headDraw.sharedMaterials = mats;
            hairDraw.enabled = !on && showHair; dotsGo.SetActive(on);
        };

        Places("cl6_");
        Debug_(true); Places("dbg_"); Debug_(false);
        Shot("dist3_side", 3f, 0.05f, 90f, 8f); Shot("dist3_back", 3f, 0.05f, 180f, 8f);
        Shot("dist9_side", 9f, 0.05f, 90f, 8f); Shot("dist9_back", 9f, 0.05f, 180f, 8f);

        // Neck-weighted pose: the first transform named like a neck bone, pitched forward and turned.
        Transform neck = null;
        foreach (var t in tobin.GetComponentsInChildren<Transform>(true))
            if (t.name.IndexOf("neck", StringComparison.OrdinalIgnoreCase) >= 0 && t != head && head.IsChildOf(t)) { neck = t; break; }
        if (neck != null)
        {
            Quaternion was = neck.localRotation;
            try
            {
                neck.rotation = Quaternion.AngleAxis(30f, Vector3.up) * Quaternion.AngleAxis(25f, tobin.transform.right) * neck.rotation;
                WithBakedSkins(() =>
                {
                    Shot("pose_side", 0.45f, 0.06f, 90f, 4f); Shot("pose_back", 0.45f, 0.06f, 180f, 4f); At("pose_nape", 0.0, 0.12, 0.20f, 5f);
                    Debug_(true); At("dbgpose_nape", 0.0, 0.12, 0.20f, 5f); Shot("dbgpose_side", 0.45f, 0.06f, 90f, 4f); Debug_(false);
                });
            }
            finally { neck.localRotation = was; }
            Debug.Log("V2LOOK cl6 neck pose on " + neck.name);
        }
        else Debug.Log("V2LOOK cl6 no neck bone found; pose shots skipped");

        Quaternion headRest = head.localRotation;
        try
        {
            foreach (var (name, euler) in AetherStrandV2HeadBinding.RootDriftBonePoses())
            {
                head.localRotation = headRest * Quaternion.Euler(euler);
                string shot = "aet43_nape_" + name.Substring("head ".Length).Replace(" ", "_").Replace("+", "plus").Replace("-", "minus");
                WithBakedSkins(() => At(shot, 0.0, 0.12, 0.20f, 5f));
            }
        }
        finally { head.localRotation = headRest; }

        UnityEngine.Object.DestroyImmediate(dotsGo);
        Debug.Log("V2LOOK cl6 check shots written");

        // Batchmode renders do not tick the player loop. Draw baked copies of the posed skin and hair.
        void WithBakedSkins(Action shots)
        {
            var posed = new List<GameObject>();
            var paused = new List<SkinnedMeshRenderer>();
            try
            {
                foreach (var r in tobin.GetComponentsInChildren<SkinnedMeshRenderer>())
                {
                    if (!r.enabled || !r.gameObject.activeInHierarchy) continue;
                    var go = new GameObject(r.name + "_posed");
                    posed.Add(go);
                    go.transform.SetPositionAndRotation(r.transform.position, r.transform.rotation);
                    var bm = new Mesh();
                    go.AddComponent<MeshFilter>().sharedMesh = bm;
                    r.BakeMesh(bm, true);
                    var mr = go.AddComponent<MeshRenderer>();
                    mr.sharedMaterials = r.sharedMaterials;
                    if (r == headR) headDraw = mr;
                    if (r == hairR) hairDraw = mr;
                    r.enabled = false;
                    paused.Add(r);
                }
                shots();
            }
            finally
            {
                foreach (var r in paused) r.enabled = true;
                foreach (var go in posed)
                {
                    UnityEngine.Object.DestroyImmediate(go.GetComponent<MeshFilter>().sharedMesh);
                    UnityEngine.Object.DestroyImmediate(go);
                }
                headDraw = headR;
                hairDraw = hairR;
            }
        }
    }

    /// <summary>
    /// Head-motion test (SC_V2_MOTION=1). Nothing in the V2 runtime moves cards yet, so this harness does it: one DFTL
    /// chain per card (AetherStrandDftlSolver) on the card's own compiled curve, whose points are the card's mesh rows.
    /// Each row's vertices follow their node: position, plus the rest offset from the node turned by the rotation that
    /// takes the rigidly turned rest tangent to the simulated one (so cards keep their width when they bend). Colliders:
    /// a head sphere that clears every rest node above its centre, and the preset's body capsules (headSdf.body) fixed at
    /// the rest pose. The head bone runs a yaw swing, a nod and a hold at 60 Hz; every SC_V2_MOTION_EVERY-th step is
    /// rendered.
    /// </summary>
    static void MotionTest(GameObject tobin, Transform head, HeadFit.Fit fit, HairPresetV2 preset, List<CompiledGuideCurve> curves,
        int[] cardBase, SkinnedMeshRenderer hairRenderer, Material core, Material tips, Action<string, float, float, float> shot,
        string outDir, string tag)
    {
        const float dt = 1f / 60f;
        int every = int.Parse(ParityRender.Env("SC_V2_MOTION_EVERY", "4"), CultureInfo.InvariantCulture);
        float yawDeg = float.Parse(ParityRender.Env("SC_V2_MOTION_YAW", "40"), CultureInfo.InvariantCulture);
        float nodDeg = float.Parse(ParityRender.Env("SC_V2_MOTION_NOD", "20"), CultureInfo.InvariantCulture);
        float view = float.Parse(ParityRender.Env("SC_V2_MOTION_VIEW", "35"), CultureInfo.InvariantCulture);
        Vector3 W(Vector3d web) => head.TransformPoint(AetherStrandV2HeadBinding.WebToHead(fit, web.ToUnityVector()));

        // Rest hair in world space, from the skinned renderer as it draws.
        var baked = new Mesh();
        hairRenderer.BakeMesh(baked, true);
        Transform hrT = hairRenderer.transform;
        Vector3[] rv = baked.vertices, rn = baked.normals;
        Vector4[] rt = baked.tangents;
        for (int i = 0; i < rv.Length; i++)
        {
            rv[i] = hrT.TransformPoint(rv[i]);
            rn[i] = hrT.TransformDirection(rn[i]);
            Vector3 t3 = hrT.TransformDirection(rt[i]);
            rt[i] = new Vector4(t3.x, t3.y, t3.z, rt[i].w);
        }
        var motionMesh = UnityEngine.Object.Instantiate(baked);
        motionMesh.MarkDynamic();
        motionMesh.vertices = rv; motionMesh.normals = rn; motionMesh.tangents = rt;
        var hairGo = new GameObject("V2MotionHair");
        hairGo.AddComponent<MeshFilter>().sharedMesh = motionMesh;
        hairGo.AddComponent<MeshRenderer>().sharedMaterials = new[] { core, tips };
        hairRenderer.enabled = false;

        // Chains: rest nodes in head-local unscaled space (the solver's convention: world = headPos + headRot * local).
        Vector3 headPos0 = head.position; Quaternion headRot0 = head.rotation, invRot0 = Quaternion.Inverse(headRot0);
        int n = curves.Count;
        var solvers = new AetherStrandDftlSolver[n];
        var restNodes = new Vector3[n][];
        var cols = new int[n];
        int skipped = 0;
        for (int c = 0; c < n; c++)
        {
            var pts = curves[c].Points;
            int rows = pts.Length;
            if (rows < 2 || curves[c].MeshVertexCount % rows != 0) { skipped++; continue; }
            cols[c] = curves[c].MeshVertexCount / rows;
            restNodes[c] = new Vector3[rows];
            var local = new Vector3[rows];
            for (int r = 0; r < rows; r++) { restNodes[c][r] = W(pts[r]); local[r] = invRot0 * (restNodes[c][r] - headPos0); }
            solvers[c] = new AetherStrandDftlSolver(local, (c * 0.618034f) % 1f, headPos0, headRot0);
        }

        // Head sphere: centred on the scalp surface centre, touching no rest node above that centre.
        ScalpSurfaceConfig sc = preset.UseCustomScalpSurface ? preset.ScalpSurface : ScalpSurfaceConfig.DefaultWebBust();
        Vector3 centerW = W(sc.Center);
        float radius = float.MaxValue;
        for (int c = 0; c < n; c++)
            if (restNodes[c] != null)
                for (int r = 1; r < restNodes[c].Length; r++)
                    if (restNodes[c][r].y > centerW.y) radius = Mathf.Min(radius, Vector3.Distance(restNodes[c][r], centerW));
        var headSphere = new HeadSphereSdf { LocalCenter = invRot0 * (centerW - headPos0), Radius = radius * 0.98f };
        // Head collider: the preset's head SDF (the shape the compiler drapes hair over) at the compile margin, mapped
        // through the head bone and the inverse head fit (web = mirrored X, (head - offset) / scale). The sphere is then
        // off: it clears only the nodes above its centre and would shove side and bang nodes out on the first step.
        // SC_V2_MOTION_COLLIDER=sphere keeps the sphere alone.
        HeadSdfDftlCollider sdfCollider = null;
        Matrix4x4 webFromHead = Matrix4x4.Scale(new Vector3(-1f / fit.scale.x, 1f / fit.scale.y, 1f / fit.scale.z)) * Matrix4x4.Translate(-fit.offset);
        if (ParityRender.Env("SC_V2_MOTION_COLLIDER", "sdf") != "sphere")
        {
            HeadSdfConfig hsdf = preset.UseCustomHeadSdf ? preset.HeadSdf : HeadSdfConfig.DefaultWebBust();
            sdfCollider = new HeadSdfDftlCollider(in hsdf, (float)preset.GuideGeneration.SdfMargin);
            sdfCollider.SetTransform(webFromHead * head.worldToLocalMatrix);
            headSphere.Radius = 0f;
            int inside = 0, restCount = 0;
            for (int c = 0; c < n; c++)
                if (restNodes[c] != null)
                    for (int r = 1; r < restNodes[c].Length; r++) { restCount++; if (sdfCollider.Distance(restNodes[c][r]) < sdfCollider.Margin - 1e-4f) inside++; }
            Debug.Log("V2LOOK motion head SDF collider margin " + sdfCollider.Margin.ToString("0.000", CultureInfo.InvariantCulture)
                + ", rest nodes more than 1e-4 inside the margin " + inside + " of " + restCount);
        }
        // Body capsules from the preset, mapped at the rest pose (the torso does not turn with the head).
        var caps = new List<BodyCapsuleCollider>();
        if (preset.HeadSdf.Body != null)
            foreach (var b in preset.HeadSdf.Body)
            {
                Vector3 a = W(b.A), bb = W(b.B);
                float rw = Vector3.Distance(a, W(b.A + new Vector3d(b.Radius, 0, 0)));
                caps.Add(new BodyCapsuleCollider { A = a, B = bb, Radius = rw });
            }
        // SC_V2_MOTION_BODY=capsules: the measured capsules above as solver capsules (radius measured along web x through
        // a per-axis fit, so their depth on the back is off when the fit scales x and z differently). Default: the
        // preset's body SDF itself, as the compiler draped it.
        MotionBodyCollider bodyCollider = null;
        if (ParityRender.Env("SC_V2_MOTION_BODY", "sdf") != "capsules" && preset.HeadSdf.Body != null && preset.HeadSdf.Body.Length > 0)
        {
            HeadSdfConfig hb = preset.UseCustomHeadSdf ? preset.HeadSdf : HeadSdfConfig.DefaultWebBust();
            bodyCollider = new MotionBodyCollider(preset.HeadSdf.Body, hb.SmoothK, (float)preset.GuideGeneration.SdfMargin, webFromHead * head.worldToLocalMatrix);
            caps.Clear();
        }
        var capsArr = caps.ToArray();
        IDftlCollider collider = sdfCollider != null || bodyCollider != null ? new MotionColliders(sdfCollider, bodyCollider) : null;
        Debug.Log("V2LOOK motion fit scale " + fit.scale.ToString("F4") + ", body " + (bodyCollider != null ? "SDF (rest frame)" : "capsules " + caps.Count));
        // Regions for the drift log: bangs (front, short), hair touching the body at rest, and the rest.
        var region = new int[n];
        for (int c = 0; c < n; c++)
        {
            if (restNodes[c] == null) continue;
            var cv = curves[c];
            bool front = Math.Abs(cv.RootUv.x - 0.5) < 55.0 / 360.0 && cv.RootUv.y >= 0.4;
            if (front && cv.TargetLength < 0.6) { region[c] = 1; continue; }
            if (bodyCollider != null)
                for (int r = 1; r < restNodes[c].Length; r++)
                    if (bodyCollider.Distance(restNodes[c][r]) < preset.GuideGeneration.SdfMargin + 0.02) { region[c] = 2; break; }
        }
        int maxInsideHead = 0;
        var cfg = DftlSolverConfig.Default;
        // Solver overrides for tuning (unset = DftlSolverConfig.Default).
        float EnvF(string k, float d) => float.Parse(ParityRender.Env(k, d.ToString(CultureInfo.InvariantCulture)), CultureInfo.InvariantCulture);
        cfg.RestGravityCancel = EnvF("SC_V2_MOTION_GCANCEL", cfg.RestGravityCancel);
        cfg.GlobalShapeStiffness = EnvF("SC_V2_MOTION_GSTIFF", cfg.GlobalShapeStiffness);
        cfg.LocalShapeStiffness = EnvF("SC_V2_MOTION_LSTIFF", cfg.LocalShapeStiffness);
        cfg.VelocityDamping = EnvF("SC_V2_MOTION_VDAMP", cfg.VelocityDamping);
        cfg.DftlDamping = EnvF("SC_V2_MOTION_DDAMP", cfg.DftlDamping);
        cfg.ShapeFadePower = EnvF("SC_V2_MOTION_FADE", cfg.ShapeFadePower);
        cfg.ShapeTipFloor = EnvF("SC_V2_MOTION_TIPFLOOR", cfg.ShapeTipFloor);
        Debug.Log("V2LOOK motion chains " + (n - skipped) + " (skipped " + skipped + "), head sphere r "
            + headSphere.Radius.ToString("0.000", CultureInfo.InvariantCulture) + " m, body capsules " + capsArr.Length
            + ", every " + every + " steps, yaw " + yawDeg + " nod " + nodDeg + ", gravity cancel " + cfg.RestGravityCancel
            + " shape " + cfg.GlobalShapeStiffness + "/" + cfg.LocalShapeStiffness + " fade " + cfg.ShapeFadePower + " floor " + cfg.ShapeTipFloor + " damping " + cfg.VelocityDamping + "/" + cfg.DftlDamping);

        // Head motion: hold 0.5 s, yaw swing (two periods of 1.2 s, eased out), nod (one period of 1 s), hold 1 s to settle.
        Quaternion headLocal0 = head.localRotation;
        float Smooth(float x) => x * x * (3f - 2f * x);
        Quaternion Pose(float t)
        {
            float yaw = 0f, nod = 0f;
            if (t > 0.5f && t <= 2.9f) { float u = (t - 0.5f) / 1.2f; yaw = yawDeg * Mathf.Sin(2f * Mathf.PI * u) * Smooth(Mathf.Clamp01((2.9f - t) / 0.3f)); }
            else if (t > 2.9f && t <= 3.9f) { float u = (t - 2.9f) / 1.0f; nod = nodDeg * Mathf.Sin(2f * Mathf.PI * u); }
            return Quaternion.Euler(nod, yaw, 0f);
        }
        float total = 3.9f + Mathf.Max(0f, EnvF("SC_V2_MOTION_SETTLE", 1f)); // settle hold after the nod, seconds
        int steps = Mathf.RoundToInt(total / dt);
        var verts = (Vector3[])rv.Clone(); var norms = (Vector3[])rn.Clone(); var tans = (Vector4[])rt.Clone();
        var bodies = new List<SkinnedMeshRenderer>();
        foreach (var r in tobin.GetComponentsInChildren<SkinnedMeshRenderer>())
            if (r.enabled && r.gameObject.activeInHierarchy && r != hairRenderer) bodies.Add(r);
        int frame = 0;
        float maxStretch = 0f;
        try
        {
            for (int s = 0; s <= steps; s++)
            {
                float t = s * dt;
                head.localRotation = headLocal0 * Pose(t);
                Vector3 hp = head.position; Quaternion hq = head.rotation;
                bool draw = s % every == 0;
                // The head turn itself; each node then adds its bend away from the rigidly turned rest.
                Quaternion turn = hq * invRot0;
                sdfCollider?.SetTransform(webFromHead * head.worldToLocalMatrix);
                for (int c = 0; c < n; c++)
                {
                    var solver = solvers[c];
                    if (solver == null) continue;
                    solver.Step(dt, t, hp, hq, in headSphere, capsArr, in cfg, collider, s == 0);
                    if (!draw) continue;
                    var pos = solver.Positions;
                    var rest = restNodes[c];
                    int rows = rest.Length, b0 = cardBase[c], k = cols[c];
                    for (int r = 0; r < rows; r++)
                    {
                        Vector3 restT = (rest[Mathf.Min(rows - 1, r + 1)] - rest[Mathf.Max(0, r - 1)]).normalized;
                        Vector3 simT = (pos[Mathf.Min(rows - 1, r + 1)] - pos[Mathf.Max(0, r - 1)]).normalized;
                        Quaternion q = Quaternion.FromToRotation(turn * restT, simT) * turn;
                        if (r > 0)
                        {
                            float restLen = Vector3.Distance(rest[r], rest[r - 1]);
                            if (restLen > 1e-6f) maxStretch = Mathf.Max(maxStretch, Mathf.Abs(Vector3.Distance(pos[r], pos[r - 1]) / restLen - 1f));
                        }
                        for (int j = 0; j < k; j++)
                        {
                            int v = b0 + r * k + j;
                            verts[v] = pos[r] + q * (rv[v] - rest[r]);
                            norms[v] = q * rn[v];
                            Vector3 t3 = q * (Vector3)rt[v];
                            tans[v] = new Vector4(t3.x, t3.y, t3.z, rt[v].w);
                        }
                    }
                }
                if (s == 29 || s == steps)
                {
                    // End of the opening hold (no head motion yet): how far each chain has drifted from its rest pose.
                    var drift = new List<float>();
                    var byRegion = new[] { new List<float>(), new List<float>(), new List<float>() };
                    float worst = 0f; int worstC = -1;
                    for (int c = 0; c < n; c++)
                    {
                        if (solvers[c] == null) continue;
                        var pos = solvers[c].Positions;
                        float m = 0f;
                        for (int r = 1; r < pos.Length; r++) m = Mathf.Max(m, Vector3.Distance(pos[r], restNodes[c][r]));
                        drift.Add(m);
                        byRegion[region[c]].Add(m);
                        if (m > worst) { worst = m; worstC = c; }
                    }
                    drift.Sort();
                    Debug.Log("V2LOOK motion " + (s == steps ? "end" : "hold") + " drift mm p50 " + (1000f * drift[drift.Count / 2]).ToString("0.0", CultureInfo.InvariantCulture)
                        + " p90 " + (1000f * drift[drift.Count * 9 / 10]).ToString("0.0", CultureInfo.InvariantCulture)
                        + " max " + (1000f * worst).ToString("0.0", CultureInfo.InvariantCulture) + " at curve " + worstC
                        + " root uv " + curves[worstC].RootUv.x.ToString("0.000", CultureInfo.InvariantCulture) + "," + curves[worstC].RootUv.y.ToString("0.000", CultureInfo.InvariantCulture)
                        + " length " + curves[worstC].TargetLength.ToString("0.00", CultureInfo.InvariantCulture));
                    string[] regionNames = { "other", "bangs", "body-touching" };
                    for (int g = 0; g < 3; g++)
                    {
                        var l = byRegion[g];
                        if (l.Count == 0) continue;
                        l.Sort();
                        Debug.Log("V2LOOK motion " + (s == steps ? "end" : "hold") + " drift " + regionNames[g] + " n " + l.Count + " p50 "
                            + (1000f * l[l.Count / 2]).ToString("0.0", CultureInfo.InvariantCulture) + " p90 "
                            + (1000f * l[l.Count * 9 / 10]).ToString("0.0", CultureInfo.InvariantCulture) + " mm");
                    }
                }
                if (sdfCollider != null && s % 4 == 0)
                {
                    int ins = 0;
                    for (int c = 0; c < n; c++)
                    {
                        if (solvers[c] == null) continue;
                        var pos = solvers[c].Positions;
                        for (int r = 1; r < pos.Length; r++) if (sdfCollider.Distance(pos[r]) < -1e-4f) ins++;
                    }
                    maxInsideHead = Math.Max(maxInsideHead, ins);
                }
                if (!draw) continue;
                motionMesh.vertices = verts; motionMesh.normals = norms; motionMesh.tangents = tans;
                motionMesh.RecalculateBounds();
                // Batchmode renders do not tick the player loop: draw baked copies of the posed avatar.
                var posed = new List<GameObject>();
                foreach (var r in bodies)
                {
                    var go = new GameObject(r.name + "_posed");
                    go.transform.SetPositionAndRotation(r.transform.position, r.transform.rotation);
                    var bm = new Mesh();
                    r.BakeMesh(bm, true);
                    go.AddComponent<MeshFilter>().sharedMesh = bm;
                    go.AddComponent<MeshRenderer>().sharedMaterials = r.sharedMaterials;
                    r.enabled = false;
                    posed.Add(go);
                }
                try { shot("motion_" + frame.ToString("000", CultureInfo.InvariantCulture), 0.68f, 0.08f, view); }
                finally
                {
                    foreach (var r in bodies) r.enabled = true;
                    foreach (var go in posed) { UnityEngine.Object.DestroyImmediate(go.GetComponent<MeshFilter>().sharedMesh); UnityEngine.Object.DestroyImmediate(go); }
                }
                frame++;
            }
        }
        finally { head.localRotation = headLocal0; hairRenderer.enabled = true; UnityEngine.Object.DestroyImmediate(hairGo); }
        Debug.Log("V2LOOK motion frames " + frame + " max segment stretch " + maxStretch.ToString("0.0000", CultureInfo.InvariantCulture)
            + ", most nodes inside the head SDF on one step " + maxInsideHead);
    }

    /// <summary>
    /// The preset's body capsules (headSdf.body) as one smooth-min SDF, the same union the compiler drapes long hair
    /// over, held in the rest frame (the torso does not turn with the head). World to SDF space is fixed at the rest pose.
    /// </summary>
    sealed class MotionBodyCollider : IDftlCollider
    {
        readonly CapsulePrimitive[] _body;
        readonly double _k;
        readonly float _margin;
        readonly Matrix4x4 _w2s, _s2w, _n2w;
        public MotionBodyCollider(CapsulePrimitive[] body, double smoothK, float margin, Matrix4x4 worldToSdf)
        {
            _body = body; _k = smoothK; _margin = margin; _w2s = worldToSdf; _s2w = worldToSdf.inverse; _n2w = worldToSdf.transpose;
        }
        double D(Vector3d q)
        {
            double d = AetherStrandHeadSdf.SdfCapsule(q, _body[0]);
            for (int i = 1; i < _body.Length; i++) d = AetherStrandHeadSdf.SminPoly(d, AetherStrandHeadSdf.SdfCapsule(q, _body[i]), _k);
            return d;
        }
        public float Distance(Vector3 worldPos) => (float)D(_w2s.MultiplyPoint3x4(worldPos));
        public bool Resolve(ref Vector3 worldPos, out Vector3 normal)
        {
            Vector3 q = _w2s.MultiplyPoint3x4(worldPos);
            double d = D(q);
            if (d >= _margin) { normal = Vector3.zero; return false; }
            const double e = 1e-3;
            var g = new Vector3((float)(D(q + new Vector3(1e-3f, 0, 0)) - D(q - new Vector3(1e-3f, 0, 0))),
                (float)(D(q + new Vector3(0, 1e-3f, 0)) - D(q - new Vector3(0, 1e-3f, 0))),
                (float)(D(q + new Vector3(0, 0, 1e-3f)) - D(q - new Vector3(0, 0, 1e-3f)))) / (float)(2 * e);
            g = g.sqrMagnitude > 1e-12f ? g.normalized : Vector3.up;
            q += g * (float)(_margin - d);
            worldPos = _s2w.MultiplyPoint3x4(q);
            normal = _n2w.MultiplyVector(g).normalized;
            return true;
        }
    }

    /// <summary>Head SDF (moving head frame) then body SDF (rest frame), each resolved on its own.</summary>
    sealed class MotionColliders : IDftlCollider
    {
        readonly IDftlCollider _head, _body;
        public MotionColliders(IDftlCollider head, IDftlCollider body) { _head = head; _body = body; }
        public bool Resolve(ref Vector3 worldPos, out Vector3 normal)
        {
            normal = Vector3.zero;
            bool a = false;
            if (_head != null && _head.Resolve(ref worldPos, out Vector3 nh)) { normal = nh; a = true; }
            if (_body != null && _body.Resolve(ref worldPos, out Vector3 nb)) { normal = nb; return true; }
            return a;
        }
    }

    // CL-6: scalp UV channel on the head mesh + ScalpFadeV2 material (mask from the preset's own scalp fields, so the paint
    // and the card roots read one field). Returns the report JSON.
    // The paint material and its slot on the head renderer, set by PaintHead (slot 0 = replace mode).
    static Material s_paint;
    static int s_paintSlot;

    static Material SkinTestMaterial(Material was)
    {
        const int N = 512;
        var baseTex = new Texture2D(N, N, TextureFormat.RGBA32, true) { name = "SkinTestBase", wrapMode = TextureWrapMode.Repeat };
        var nrmTex = new Texture2D(N, N, TextureFormat.RGBA32, true, true) { name = "SkinTestNormal", wrapMode = TextureWrapMode.Repeat };
        var bp = new Color32[N * N];
        var np = new Color32[N * N];
        // 16 x 16 checker in two skin tones, and a 24 x 24 egg-crate height field for the normals.
        const float cells = 24f, amp = 0.9f;
        for (int y = 0; y < N; y++)
            for (int x = 0; x < N; x++)
            {
                bool odd = (((x * 16) / N) + ((y * 16) / N)) % 2 == 1;
                bp[y * N + x] = odd ? new Color32(190, 132, 108, 255) : new Color32(238, 202, 178, 255);
                float ax = 2f * Mathf.PI * cells * x / N, ay = 2f * Mathf.PI * cells * y / N;
                float dx = amp * Mathf.Cos(ax) * Mathf.Sin(ay), dy = amp * Mathf.Sin(ax) * Mathf.Cos(ay);
                Vector3 n = new Vector3(-dx, -dy, 1f).normalized;
                // RGBA = (x, y, z, 1) unpacks right through UnpackNormalRGorAG (alpha x red = x, then AG = (x, y)).
                np[y * N + x] = new Color32((byte)(255f * (n.x * 0.5f + 0.5f)), (byte)(255f * (n.y * 0.5f + 0.5f)), (byte)(255f * (n.z * 0.5f + 0.5f)), 255);
            }
        baseTex.SetPixels32(bp); baseTex.Apply(true);
        nrmTex.SetPixels32(np); nrmTex.Apply(true);
        var m = new Material(Shader.Find("Universal Render Pipeline/Lit")) { name = "SkinTest" };
        m.SetTexture("_BaseMap", baseTex);
        m.SetTextureScale("_BaseMap", new Vector2(4f, 4f));
        m.SetColor("_BaseColor", Color.white);
        m.SetTexture("_BumpMap", nrmTex);
        m.SetTextureScale("_BumpMap", new Vector2(4f, 4f));
        m.SetFloat("_BumpScale", 1.5f);
        m.EnableKeyword("_NORMALMAP");
        m.SetFloat("_Smoothness", 0.45f);
        Debug.Log("V2LOOK skin test material on slot 0 (was " + (was != null ? was.name : "none") + ")");
        return m;
    }

    // SC_V2_BODYPROFILE=1 (debug view for body collision): Tobin's bind-pose skin in web-bust units through the inverse
    // head fit, per 0.05 height band from y +0.1 down: back and front depth in four |x| bins (0-0.1, 0.1-0.2, 0.2-0.3,
    // 0.3-0.4) and the widest |x|. Body capsules in a preset's headSdf.body are read off this instead of guessed.
    static void BodyProfile(GameObject tobin, Transform head, HeadFit.Fit fit)
    {
        const float step = 0.05f; const int bands = 32;
        const int bins = 4;
        var back = new float[bands * bins]; var front = new float[bands * bins]; var wide = new float[bands];
        for (int i = 0; i < bands * bins; i++) { back[i] = float.PositiveInfinity; front[i] = float.NegativeInfinity; }
        foreach (var r in tobin.GetComponentsInChildren<SkinnedMeshRenderer>())
        {
            if (!r.enabled || !r.gameObject.activeInHierarchy) continue;
            var bm = new Mesh();
            r.BakeMesh(bm, true);
            Matrix4x4 toWorld = Matrix4x4.TRS(r.transform.position, r.transform.rotation, Vector3.one);
            foreach (Vector3 v in bm.vertices)
            {
                Vector3 h = head.InverseTransformPoint(toWorld.MultiplyPoint3x4(v));
                Vector3d w = AetherStrandScalpUvChannel.HeadToWeb(h, fit.offset, fit.scale);
                int b = (int)Math.Floor((0.1 - w.y) / step);
                if (b < 0 || b >= bands) continue;
                wide[b] = Mathf.Max(wide[b], (float)Math.Abs(w.x));
                int k = (int)Math.Floor(Math.Abs(w.x) / 0.1);
                if (k < bins) { back[b * bins + k] = Mathf.Min(back[b * bins + k], (float)w.z); front[b * bins + k] = Mathf.Max(front[b * bins + k], (float)w.z); }
            }
            UnityEngine.Object.DestroyImmediate(bm);
        }
        var sb = new StringBuilder("V2LOOK body profile (web units; band top y: back z / front z per |x| bin 0-0.1 0.1-0.2 0.2-0.3 0.3-0.4, max |x|)");
        for (int b = 0; b < bands; b++)
        {
            sb.Append(string.Format(CultureInfo.InvariantCulture, " | {0:0.00}:", 0.1f - b * step));
            for (int k = 0; k < bins; k++)
                sb.Append(string.Format(CultureInfo.InvariantCulture, " {0:0.000}/{1:0.000}", back[b * bins + k], front[b * bins + k]));
            sb.Append(string.Format(CultureInfo.InvariantCulture, " {0:0.000}", wide[b]));
        }
        Debug.Log(sb.ToString());
    }

    static string PaintHead(SkinnedMeshRenderer smr, Transform head, HeadFit.Fit fit, HairPresetV2 preset, ScalpSurfaceConfig cfg, string tag,
        Material hairCards)
    {
        // SC_V2_PAINTMODE: submesh (AET-52 A2: the paint is one more submesh and material on the head, drawn over the
        // avatar's own skin; the default since the a52 renders) or replace (the paint material replaces the head
        // material, the old path, kept for comparison).
        string mode = ParityRender.Env("SC_V2_PAINTMODE", "submesh");
        Mesh src = smr.sharedMesh;
        int ch = AetherStrandScalpUvChannel.FindFreeUvChannel(src, 1);
        if (ch < 0) throw new Exception("no free UV channel on " + src.name);
        var ws = ScalpUvWeightSettings.Default;
        string wEnv = ParityRender.Env("SC_V2_PAINTW", "");
        if (wEnv.Length > 0)
        {
            string[] w = wEnv.Split(',');
            ws.RadiusFull = double.Parse(w[0], CultureInfo.InvariantCulture); ws.RadiusZero = double.Parse(w[1], CultureInfo.InvariantCulture);
            ws.NormalDotFull = double.Parse(w[2], CultureInfo.InvariantCulture); ws.NormalDotZero = double.Parse(w[3], CultureInfo.InvariantCulture);
        }
        AetherStrandScalpUvChannel.BakeRest(smr, head, out Vector3[] rp, out Vector3[] rn);
        Mesh baked = AetherStrandScalpUvChannel.Bake(src, rp, rn, fit.offset, fit.scale, cfg, ws, ch, out ScalpUvBakeStats st);
        int paintSub = -1;
        if (mode == "submesh")
        {
            paintSub = AetherStrandScalpUvChannel.AppendPaintSubmesh(baked, ch, null, out PaintSubmeshStats ps);
            if (paintSub < 0) throw new Exception("no head triangle is on the scalp; nothing to paint");
            Debug.Log("V2LOOK paint submesh " + paintSub + ": " + ps.Triangles + " triangles from slots [" + string.Join(",", ps.PerSourceSubmesh) + "]" +
                (ps.SourceSubmeshesUsed > 1 ? " - more than one slot: the avatar owner should confirm them" : ""));
        }
        else if (mode != "replace") throw new Exception("SC_V2_PAINTMODE is '" + mode + "'; use submesh or replace");
        AssetDatabase.CreateAsset(baked, "Assets/Parity/V2Look_" + tag + "_Head.asset");
        smr.sharedMesh = baked;

        // Split check: every duplicate must sit on its source vertex in the neutral pose and with the strongest blendshapes on.
        var scratch = new Mesh();
        float splitNeutral = 0f, splitShapes = 0f;
        smr.BakeMesh(scratch, true);
        Vector3[] bv = scratch.vertices;
        for (int k = 0; k < st.DuplicateOf.Length; k++) splitNeutral = Mathf.Max(splitNeutral, (bv[st.SourceVertices + k] - bv[st.DuplicateOf[k]]).magnitude);
        int shapes = Mathf.Min(baked.blendShapeCount, 149);
        for (int b = 0; b < shapes; b++) smr.SetBlendShapeWeight(b, 100f);
        smr.BakeMesh(scratch, true);
        bv = scratch.vertices;
        for (int k = 0; k < st.DuplicateOf.Length; k++) splitShapes = Mathf.Max(splitShapes, (bv[st.SourceVertices + k] - bv[st.DuplicateOf[k]]).magnitude);
        for (int b = 0; b < shapes; b++) smr.SetBlendShapeWeight(b, 0f);
        UnityEngine.Object.DestroyImmediate(scratch);

        // On-scalp weight percentiles where the mask says hair (diagnostic for the ear threshold).
        var zHair = new List<float>();
        var uvs = new List<Vector3>(); baked.GetUVs(ch, uvs);
        for (int i = 0; i < st.SourceVertices; i++)
        {
            ScalpFieldSample f = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, uvs[i].x, uvs[i].y);
            if (f.FollicleMask >= 0.5) zHair.Add(uvs[i].z);
        }
        zHair.Sort();

        // Web units to mm on this head: mean fit scale (head-bone units per web unit) times the head bone's world scale.
        Vector3 ls = head.lossyScale;
        double webToMm = 1000.0 * (fit.scale.x * ls.x + fit.scale.y * ls.y + fit.scale.z * ls.z) / 3.0;
        double maxLenMm = AetherStrandScalpUvChannel.MaskLengthRangeMm(preset, webToMm);
        Texture2D mask = AetherStrandScalpUvChannel.BakeFieldMaskTexture(preset.ScalpFields, 256, 128, webToMm, maxLenMm);

        Material mat = AetherStrandScalpUvChannel.CreatePaintMaterial(Shader.Find("AetherStrand/ScalpFadeV2_URP"), smr.sharedMaterial, null,
            preset, webToMm, maxLenMm, ch, hairCards);
        if (paintSub >= 0) AetherStrandScalpUvChannel.ConfigurePaintOverlay(mat);
        AssetDatabase.CreateAsset(mat, "Assets/Parity/V2Look_" + tag + "_Paint.mat");
        // The mask goes into the material asset first; a texture reference set before CreateAsset was dropped (null at render).
        AssetDatabase.AddObjectToAsset(mask, mat);
        mat.SetTexture("_FollicleMaskTex", mask);
        if (paintSub >= 0) smr.sharedMaterials = AetherStrandScalpUvChannel.WithPaintSlot(smr.sharedMaterials, mat, paintSub);
        else smr.sharedMaterial = mat;
        s_paint = mat;
        s_paintSlot = paintSub >= 0 ? paintSub : 0;
        Debug.Log("V2LOOK paint mode " + mode + ", head materials [" + string.Join(", ", Array.ConvertAll(smr.sharedMaterials, x => x != null ? x.name : "null")) + "]");

        string json = string.Format(CultureInfo.InvariantCulture,
            "{{ \"channel\": {0}, \"vertices\": {1}, \"out\": {2}, \"split\": {3}, \"shifted\": {4}, \"seamTris\": {5}, \"onScalp\": {6}, " +
            "\"maxUSpread\": {7}, \"maxUSpreadPole\": {8}, \"splitGapMm\": {9}, \"splitGapShapesMm\": {10}, \"webToMm\": {11}, " +
            "\"fadeStartMm\": {17}, \"fadeFullMm\": {12}, \"fadeCurve\": {18}, \"zHair\": {{ \"n\": {13}, \"p05\": {14}, \"p25\": {15}, \"p50\": {16} }} }}",
            ch, st.SourceVertices, st.OutputVertices, st.SplitVertices, st.ShiftedVertices, st.SeamTriangles, st.OnScalpVertices,
            F(st.MaxUSpread), F(st.MaxUSpreadNearPole), F(splitNeutral * 1000f), F(splitShapes * 1000f), F(webToMm),
            F(mat.GetFloat("_FadeFullMm")), zHair.Count, F(P(zHair, 0.05f)), F(P(zHair, 0.25f)), F(P(zHair, 0.5f)),
            F(mat.GetFloat("_FadeStartMm")), F(mat.GetFloat("_FadeCurve")));
        Debug.Log("V2LOOK paint " + json);
        return json;
    }

    // V1 on the same cameras and the same pixel coverage, for the CL-1 comparison. Hair goes on through the live
    // import (AetherStrandWebImport.ApplyLive, which also builds the scalp paint), hair material on the web rig as
    // HybridProofTest. Zones come from the V2 preset (SC_V2_PRESET), so V1 and V2 are scored on the same scalp area.
    // Env: SC_V1_GEO (PresetGeometry.json), SC_V1_RECIPE, SC_V1_PAINT (1 = scalp paint on, default; 0 = off),
    //      SC_V2_PRESET, SC_V2_TAG, SC_PARITY_OUT, SC_PARITY_RIG.
    public static void RunV1()
    {
        try { InnerV1(); Debug.Log("V2LOOK RESULT PASS"); }
        catch (Exception e) { Debug.LogError("V2LOOK EXCEPTION " + e); }
    }

    static void InnerV1()
    {
        if (GraphicsSettings.currentRenderPipeline == null) throw new Exception("no URP asset active");
        ShaderUtil.allowAsyncCompilation = false;
        string presetPath = ParityRender.Env("SC_V2_PRESET", "Packages/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json");
        string tag = ParityRender.Env("SC_V2_TAG", "v1look");
        string outDir = ParityRender.Env("SC_PARITY_OUT", "<scratch>/parity_out");
        string geo = ParityRender.Env("SC_V1_GEO", "");
        string recipe = ParityRender.Env("SC_V1_RECIPE", "");
        bool paint = ParityRender.Env("SC_V1_PAINT", "1") == "1";
        if (!File.Exists(geo) || !File.Exists(recipe)) throw new Exception("SC_V1_GEO / SC_V1_RECIPE missing: " + geo + " | " + recipe);
        Directory.CreateDirectory(outDir);
        Directory.CreateDirectory("Assets/Parity");
        HairPresetV2 preset = AetherStrandPresetV2Json.FromJson(File.ReadAllText(presetPath));
        if (preset == null) throw new Exception("preset failed to load: " + presetPath);
        ScalpSurfaceConfig surfaceCfg = preset.UseCustomScalpSurface ? preset.ScalpSurface : ScalpSurfaceConfig.DefaultWebBust();

        EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        var tobin = (GameObject)PrefabUtility.InstantiatePrefab(AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Tobin/TobinBase.fbx"));
        tobin.transform.SetPositionAndRotation(Vector3.zero, Quaternion.identity);
        Transform head = null;
        foreach (var t in tobin.GetComponentsInChildren<Transform>(true)) if (t.name == "Head") head = t;
        if (head == null) throw new Exception("no Head bone");
        var anim = tobin.GetComponent<Animator>(); if (anim != null) anim.enabled = false;
        if (!HeadFit.TryCompute(tobin, head, out HeadFit.Fit fit)) throw new Exception("HeadFit.TryCompute failed");
        var surface = AetherStrandV2HeadBinding.BuildHeadSurface(tobin, head);
        if (surface == null) throw new Exception("no head surface");
        var before = new HashSet<Renderer>(tobin.GetComponentsInChildren<Renderer>(true));

        var hair = global::AetherStrand.Editor.AetherStrandWebImport.ApplyLive(tobin, geo, recipe, "Assets/Parity", "V1Look_" + tag, true);
        if (hair == null) throw new Exception("ApplyLive failed");
        var rig = JsonUtility.FromJson<Rig>(File.ReadAllText(ParityRender.Env("SC_PARITY_RIG", "<scratch>/web_out/rig_studio.json")));
        Func<string, float, Vector4> LinC = (h, k) => { Color c; ColorUtility.TryParseHtmlString(h, out c); c = c.linear * k; return new Vector4(c.r, c.g, c.b, 0); };
        Func<V3, Vector4> MDir = d => { var v = new Vector3(-d.x, d.y, d.z).normalized; return new Vector4(v.x, v.y, v.z, 0); };
        var m = hair.material;
        m.SetFloat("_UseWebRig", 1f);
        m.SetVector("_KeyDirW", MDir(rig.keyD)); m.SetVector("_KeyColW", LinC(rig.keyC, rig.keyI * 0.42f));
        m.SetVector("_FillDirW", MDir(rig.fillD)); m.SetVector("_FillColW", LinC(rig.fillC, rig.fillI * 0.38f));
        m.SetVector("_RimDirW", MDir(rig.rimD)); m.SetVector("_RimColW", LinC(rig.rimC, rig.rimI * 0.42f));
        m.SetVector("_AmbColW", LinC(rig.skyC, rig.hemiI * 0.48f));
        hair.Rebuild(); // the live hair builds its mesh in Start (play mode only); build it now, at the rest pose

        // everything ApplyLive added (hair, mass, paint) keeps its materials; paint off = its renderer disabled
        var added = new List<Renderer>();
        foreach (var r in tobin.GetComponentsInChildren<Renderer>(true)) if (!before.Contains(r)) added.Add(r);
        var paintT = head.Find(global::AetherStrand.Editor.AetherStrandScalpPaint.ObjectName);
        Renderer paintR = paintT != null ? paintT.GetComponent<Renderer>() : null;
        if (paintR != null && !paint) { paintR.enabled = false; added.Remove(paintR); }

        Color bg = LookBg(rig.bg);
        Action<string, V3, string, float> Dir = (n, d, col, inten) =>
        {
            var g = new GameObject(n); var l = g.AddComponent<Light>(); l.type = LightType.Directional;
            Color c; ColorUtility.TryParseHtmlString(col, out c); l.color = c; l.intensity = inten / Mathf.PI; l.shadows = LightShadows.None;
            var dd = new Vector3(-d.x, d.y, d.z); g.transform.rotation = Quaternion.LookRotation(-dd.normalized);
        };
        Dir("key", rig.keyD, rig.keyC, rig.keyI); Dir("fill", rig.fillD, rig.fillC, rig.fillI); Dir("rim", rig.rimD, rig.rimC, rig.rimI);
        RenderSettings.ambientMode = AmbientMode.Trilight;
        Color sky, gnd; ColorUtility.TryParseHtmlString(rig.skyC, out sky); ColorUtility.TryParseHtmlString(rig.gndC, out gnd);
        float hi = rig.hemiI / Mathf.PI;
        RenderSettings.ambientSkyColor = sky.linear * hi; RenderSettings.ambientEquatorColor = Color.Lerp(sky.linear, gnd.linear, 0.5f) * hi; RenderSettings.ambientGroundColor = gnd.linear * hi;
        RenderSettings.fog = false;

        var camGo = new GameObject("cam"); var cam = camGo.AddComponent<Camera>();
        cam.fieldOfView = 33; cam.aspect = 1; cam.nearClipPlane = 0.02f; cam.farClipPlane = 20;
        cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = ParityRender.InverseBg(bg).gamma; cam.allowHDR = true; cam.allowMSAA = false;
        camGo.AddComponent<UniversalAdditionalCameraData>().renderPostProcessing = false;
        var rt = new RenderTexture(1024, 1024, 24, RenderTextureFormat.ARGBHalf, RenderTextureReadWrite.Linear);
        Action<string, float, float, float> Shot = (name, radius, up, yawDeg) =>
        {
            Place(cam, head, tobin, radius, up, yawDeg);
            cam.targetTexture = rt; cam.Render(); RenderTexture.active = rt;
            var th = new Texture2D(1024, 1024, TextureFormat.RGBAHalf, false); th.ReadPixels(new Rect(0, 0, 1024, 1024), 0, 0); th.Apply();
            File.WriteAllBytes(Path.Combine(outDir, tag + "_" + name + ".png"), ParityRender.ToneMapDownsample(th, bg).EncodeToPNG());
        };
        Shot("warmup", 0.68f, 0.08f, 0f); File.Delete(Path.Combine(outDir, tag + "_warmup.png"));
        Shot("front", 0.68f, 0.08f, 0f); Shot("34", 0.68f, 0.08f, 35f); Shot("side", 0.68f, 0.08f, 90f); Shot("back", 0.68f, 0.08f, 180f);
        RenderTexture.active = null;

        string pixJson = PixelCoverage(tobin, head, surface, fit, preset, surfaceCfg, added.ToArray(), new Renderer[0], cam, rt, outDir, tag, out string pixLog);
        File.WriteAllText(Path.Combine(outDir, tag + "_look.json"),
            "{\n  \"tag\": \"" + tag + "\", \"v1Geo\": \"" + Path.GetFileName(Path.GetDirectoryName(geo)) + "\", \"scalpPaint\": " + (paint && paintR != null ? "true" : "false") +
            ",\n  \"pixelCoverage\": " + pixJson + "\n}\n", new UTF8Encoding(false));
        Debug.Log("V2LOOK " + tag + " V1 " + geo + " paint " + (paint && paintR != null) + " | pixel coverage " + pixLog);
    }

    static float P(List<float> sorted, float q)
    {
        if (sorted.Count == 0) return float.NaN;
        int i = Mathf.Clamp(Mathf.RoundToInt(q * (sorted.Count - 1)), 0, sorted.Count - 1);
        return sorted[i];
    }

    // Columns per card row: UV0.x of a row runs 0..1 across the cross-section, so count until it wraps to 0 again.
    static int CardColumns(CompiledHairMeshData m)
    {
        int c = 1;
        while (c < m.VertexCount && m.Uv0[c].x > m.Uv0[c - 1].x) c++;
        return c;
    }

    // Hair zone of a head-bone-space rest vertex, from the zone preset's scalp fields: 0 none, 1 top (main-lock
    // length), 2 fade. Same rule as the ray coverage: follicle mask >= 0.5, split at lengthLayerThreshold.
    static int Zone(Vector3 h, HeadFit.Fit fit, HairPresetV2 preset, ScalpSurfaceConfig surfaceCfg)
    {
        Vector3 web = new Vector3((h.x - fit.offset.x) / fit.scale.x, (h.y - fit.offset.y) / fit.scale.y, (h.z - fit.offset.z) / fit.scale.z);
        web.x = -web.x; // undo the V1 X mirror
        Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(web, surfaceCfg);
        ScalpFieldSample f = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, uv.x, uv.y);
        if (f.FollicleMask < 0.5f) return 0;
        return f.Length >= preset.RibbonStyle.LengthLayerThreshold ? 1 : 2;
    }

    // Visible-scalp coverage from the picture (the CL-1 gate). The head patch is drawn unlit in marker colours
    // (green = top zone, blue = fade zone) exactly on the skin; every other character renderer is unlit black;
    // the hair keeps its real materials, so alpha clip and blended tips count as they render. Per view: one render
    // with the hair, one without; raw half-float read before tone mapping. A pixel is scalp in a zone when that
    // marker channel is > 0.5 and over twice the other two (hair colours never pass). Coverage = 1 - visible scalp
    // pixels with hair / scalp pixels without hair. `keep` renderers keep their materials (hair, V1 scalp paint);
    // `hide` renderers are switched off. Writes <tag>_cov_<view>.png: bright = scalp seen, dark red = covered.
    static string PixelCoverage(GameObject tobin, Transform head, AetherStrandV2HeadBinding.HeadSurface s, HeadFit.Fit fit,
        HairPresetV2 zonePreset, ScalpSurfaceConfig surfaceCfg, Renderer[] keep, Renderer[] hide, Camera cam, RenderTexture rt,
        string outDir, string tag, out string log)
    {
        var shader = Shader.Find("Hidden/AetherStrand/ScalpMarker");
        if (shader == null) throw new Exception("Hidden/AetherStrand/ScalpMarker not imported (copy tools/parity/ScalpMarker.shader into Assets/Parity)");
        var black = new Material(shader); black.SetColor("_Color", Color.black); black.SetFloat("_UseVC", 0f); black.SetFloat("_OffsetFactor", 1f); black.SetFloat("_OffsetUnits", 8f);
        var marker = new Material(shader); marker.SetFloat("_UseVC", 1f);

        // marker patch: the head surface itself (rest pose, head-bone space), coloured by zone
        var cols = new Color[s.RestVertices.Length];
        for (int i = 0; i < cols.Length; i++)
        {
            int z = Zone(s.RestVertices[i], fit, zonePreset, surfaceCfg);
            cols[i] = z == 1 ? Color.green : z == 2 ? Color.blue : Color.black;
        }
        var mm = new Mesh { indexFormat = IndexFormat.UInt32 };
        mm.SetVertices(s.RestVertices); mm.SetColors(cols); mm.SetTriangles(s.Triangles, 0);
        var mgo = new GameObject("scalpMarker");
        mgo.transform.SetParent(head, false);
        mgo.AddComponent<MeshFilter>().sharedMesh = mm;
        mgo.AddComponent<MeshRenderer>().sharedMaterial = marker;

        var keepSet = new HashSet<Renderer>(keep);
        var saved = new List<KeyValuePair<Renderer, Material[]>>();
        foreach (var r in tobin.GetComponentsInChildren<Renderer>(true))
        {
            if (keepSet.Contains(r) || r.gameObject == mgo) continue;
            saved.Add(new KeyValuePair<Renderer, Material[]>(r, r.sharedMaterials));
            var arr = new Material[r.sharedMaterials.Length]; for (int k = 0; k < arr.Length; k++) arr[k] = black;
            r.sharedMaterials = arr;
        }
        var hideWas = new bool[hide.Length];
        for (int k = 0; k < hide.Length; k++) { hideWas[k] = hide[k].enabled; hide[k].enabled = false; }
        Color clearWas = cam.backgroundColor; cam.backgroundColor = Color.black;

        string[] names = { "front", "34", "side", "back" }; float[] yaws = { 0f, 35f, 90f, 180f };
        // SC_V2_UVPROBE=1 (diagnostic): per view, a second marker pass coloured by scalp UV tells where the
        // top-zone scalp that stays visible sits, binned on the 16x12 scalp-field grid ("V2LOOK uvprobe").
        bool uvProbe = Environment.GetEnvironmentVariable("SC_V2_UVPROBE") == "1";
        Color[] uvCols = null;
        if (uvProbe)
        {
            uvCols = new Color[s.RestVertices.Length];
            for (int i = 0; i < uvCols.Length; i++)
            {
                Vector3 h = s.RestVertices[i];
                Vector3 web = new Vector3((h.x - fit.offset.x) / fit.scale.x, (h.y - fit.offset.y) / fit.scale.y, (h.z - fit.offset.z) / fit.scale.z);
                web.x = -web.x;
                Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(web, surfaceCfg);
                uvCols[i] = new Color((float)uv.x, (float)uv.y, 0f, 1f);
            }
        }
        var sb = new StringBuilder("{ ");
        var lg = new StringBuilder();
        long allTopSeen = 0, allTop = 0, allFadeSeen = 0, allFade = 0;
        for (int v = 0; v < 4; v++)
        {
            Place(cam, head, tobin, 0.68f, 0.08f, yaws[v]);
            Color[] with = Grab(cam, rt);
            foreach (var r in keep) r.enabled = false;
            Color[] without = Grab(cam, rt);
            foreach (var r in keep) r.enabled = true;
            long topSeen = 0, top = 0, fadeSeen = 0, fade = 0;
            var png = new Texture2D(1024, 1024, TextureFormat.RGB24, false);
            var px = new Color32[with.Length];
            for (int i = 0; i < with.Length; i++)
            {
                int z0 = MarkerZone(without[i]);
                int z1 = MarkerZone(with[i]);
                if (z0 == 1) { top++; if (z1 == 1) topSeen++; }
                else if (z0 == 2) { fade++; if (z1 == 2) fadeSeen++; }
                px[i] = z0 == 0 ? new Color32(0, 0, 0, 255)
                      : z1 == 1 ? new Color32(60, 255, 60, 255)
                      : z1 == 2 ? new Color32(70, 120, 255, 255)
                      : new Color32(90, 20, 20, 255);
            }
            if (uvProbe)
            {
                mm.SetColors(uvCols);
                Color[] uvImg = Grab(cam, rt);
                mm.SetColors(cols);
                var bins = new Dictionary<string, int>();
                for (int i = 0; i < with.Length; i++)
                {
                    if (MarkerZone(without[i]) != 1 || MarkerZone(with[i]) != 1) continue;
                    int bu = Mathf.Clamp(Mathf.FloorToInt(uvImg[i].r * 16f), 0, 15), bv = Mathf.Clamp(Mathf.FloorToInt(uvImg[i].g * 12f), 0, 11);
                    string key = bu + "," + bv; bins[key] = bins.TryGetValue(key, out int n) ? n + 1 : 1;
                }
                var top5 = new List<KeyValuePair<string, int>>(bins); top5.Sort((a, b) => b.Value.CompareTo(a.Value));
                var ub = new StringBuilder("V2LOOK uvprobe " + names[v] + " (u,v bin: px)");
                for (int k = 0; k < Math.Min(12, top5.Count); k++) ub.Append(' ').Append(top5[k].Key).Append(':').Append(top5[k].Value);
                Debug.Log(ub.ToString());
            }
            png.SetPixels32(px); png.Apply();
            File.WriteAllBytes(Path.Combine(outDir, tag + "_cov_" + names[v] + ".png"), png.EncodeToPNG());
            float ct = top > 0 ? 1f - (float)topSeen / top : float.NaN, cf = fade > 0 ? 1f - (float)fadeSeen / fade : float.NaN;
            sb.AppendFormat("\"{0}\": {{ \"topPx\": {1}, \"top\": {2}, \"fadePx\": {3}, \"fade\": {4} }}, ", names[v], top, F(ct), fade, F(cf));
            lg.Append(names[v]).Append(' ').Append(F(ct)).Append('/').Append(F(cf)).Append(' ');
            allTopSeen += topSeen; allTop += top; allFadeSeen += fadeSeen; allFade += fade;
        }
        float at = allTop > 0 ? 1f - (float)allTopSeen / allTop : float.NaN, af = allFade > 0 ? 1f - (float)allFadeSeen / allFade : float.NaN;
        sb.AppendFormat("\"all\": {{ \"top\": {0}, \"fade\": {1} }} }}", F(at), F(af));
        log = "top/fade " + lg + "| all " + F(at) + "/" + F(af);

        cam.backgroundColor = clearWas;
        for (int k = 0; k < hide.Length; k++) hide[k].enabled = hideWas[k];
        foreach (var kv in saved) kv.Key.sharedMaterials = kv.Value;
        UnityEngine.Object.DestroyImmediate(mgo);
        return sb.ToString();
    }

    static int MarkerZone(Color c)
    {
        if (c.g > 0.5f && c.g > 2f * Mathf.Max(c.r, c.b)) return 1;
        if (c.b > 0.5f && c.b > 2f * Mathf.Max(c.r, c.g)) return 2;
        return 0;
    }

    static void Place(Camera cam, Transform head, GameObject tobin, float radius, float up, float yawDeg)
    {
        Vector3 target = head.position + head.up * up;
        Vector3 dir = Quaternion.AngleAxis(yawDeg, Vector3.up) * tobin.transform.forward;
        float pitch = 8f * Mathf.Deg2Rad;
        cam.transform.position = target + (dir * Mathf.Cos(pitch) + Vector3.up * Mathf.Sin(pitch)) * radius;
        cam.transform.LookAt(target);
    }

    static Color[] Grab(Camera cam, RenderTexture rt)
    {
        cam.targetTexture = rt; cam.Render(); RenderTexture.active = rt;
        var th = new Texture2D(rt.width, rt.height, TextureFormat.RGBAHalf, false);
        th.ReadPixels(new Rect(0, 0, rt.width, rt.height), 0, 0); th.Apply();
        RenderTexture.active = null;
        Color[] c = th.GetPixels();
        UnityEngine.Object.DestroyImmediate(th);
        return c;
    }

    static void Coverage(AetherStrandV2HeadBinding.HeadSurface s, Transform head, HeadFit.Fit fit, HairPresetV2 preset,
        ScalpSurfaceConfig surfaceCfg, CompiledHairMeshData mesh, out int topN, out float topCov, out int fadeN, out float fadeCov)
    {
        // Double-sided collider copy (physics raycasts hit front faces only).
        var pos = mesh.Positions; var idx = mesh.Indices;
        var tri2 = new int[idx.Length * 2];
        for (int i = 0; i < idx.Length; i += 3)
        {
            tri2[i] = idx[i]; tri2[i + 1] = idx[i + 1]; tri2[i + 2] = idx[i + 2];
            tri2[idx.Length + i] = idx[i]; tri2[idx.Length + i + 1] = idx[i + 2]; tri2[idx.Length + i + 2] = idx[i + 1];
        }
        var cm = new Mesh { indexFormat = IndexFormat.UInt32 };
        cm.SetVertices(pos); cm.SetTriangles(tri2, 0);
        const int layer = 31; // own layer, so Tobin's own colliders never count as hair
        var colGo = new GameObject("hairCollider") { layer = layer };
        colGo.transform.SetParent(head, false);
        var mc = colGo.AddComponent<MeshCollider>(); mc.sharedMesh = cm;
        Physics.SyncTransforms();

        // Smooth vertex normals of the head patch (rest pose, head-bone space).
        var n = new Vector3[s.RestVertices.Length];
        for (int i = 0; i + 2 < s.Triangles.Length; i += 3)
        {
            int a = s.Triangles[i], b = s.Triangles[i + 1], c = s.Triangles[i + 2];
            Vector3 cr = Vector3.Cross(s.RestVertices[b] - s.RestVertices[a], s.RestVertices[c] - s.RestVertices[a]) * s.WindingSign;
            if (!(cr.sqrMagnitude > 1e-20f) || float.IsInfinity(cr.sqrMagnitude)) continue;
            n[a] += cr; n[b] += cr; n[c] += cr;
        }
        double threshold = preset.RibbonStyle.LengthLayerThreshold;
        int topHit = 0, fadeHit = 0; topN = 0; fadeN = 0;
        // Diagnostic (SC_V2_COVMAP=1): top-zone vertices by scalp UV, 48 x 24 cells: '#' all hit, '.' none, '+' mixed.
        bool covMap = ParityRender.Env("SC_V2_COVMAP", "") == "1";
        var cellN = new int[48, 24]; var cellHit = new int[48, 24];
        Matrix4x4 l2w = head.localToWorldMatrix;
        for (int i = 0; i < s.RestVertices.Length; i++)
        {
            if (n[i].sqrMagnitude < 1e-20f) continue;
            Vector3 h = s.RestVertices[i];
            Vector3 web = new Vector3((h.x - fit.offset.x) / fit.scale.x, (h.y - fit.offset.y) / fit.scale.y, (h.z - fit.offset.z) / fit.scale.z);
            web.x = -web.x; // undo the V1 X mirror
            Vector2d uv = AetherStrandScalpFields.WorldToScalpUv(web, surfaceCfg);
            ScalpFieldSample f = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, uv.x, uv.y);
            if (f.FollicleMask < 0.5f) continue;
            bool top = f.Length >= threshold;
            Vector3 nw = l2w.MultiplyVector(n[i].normalized).normalized;
            Vector3 pw = l2w.MultiplyPoint3x4(h) + nw * 0.0005f;
            bool hit = Physics.Raycast(pw, nw, 0.2f, 1 << layer);
            if (top) { topN++; if (hit) topHit++; } else { fadeN++; if (hit) fadeHit++; }
            if (covMap && top)
            {
                int cu = Mathf.Clamp((int)(uv.x * 48), 0, 47), cv = Mathf.Clamp((int)(uv.y * 24), 0, 23);
                cellN[cu, cv]++; if (hit) cellHit[cu, cv]++;
            }
        }
        if (covMap)
        {
            var map = new System.Text.StringBuilder("V2LOOK covmap top zone (u 0..1 left to right, 0.5 front; v top row = 1)\n");
            for (int cv = 23; cv >= 0; cv--)
            {
                for (int cu = 0; cu < 48; cu++)
                    map.Append(cellN[cu, cv] == 0 ? ' ' : cellHit[cu, cv] == cellN[cu, cv] ? '#' : cellHit[cu, cv] == 0 ? '.' : '+');
                map.Append('\n');
            }
            Debug.Log(map.ToString());
        }
        topCov = topN > 0 ? (float)topHit / topN : float.NaN;
        fadeCov = fadeN > 0 ? (float)fadeHit / fadeN : float.NaN;
        UnityEngine.Object.DestroyImmediate(colGo);
    }
}
