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
//  - measures coverage: head-surface vertices in the hair zone (follicle mask >= 0.5) cast a ray
//    outward along the vertex normal; the fraction that hits hair, split into top zone (main-lock
//    length) and fade zone. This is "how much bare scalp is there", as a number.
// Output: <out>/<tag>_{front,34,side,back}.png, <tag>_close_{front,34}.png, <tag>_look.json, "V2LOOK ..." log lines.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using AetherStrand.V2;
using AetherStrand.V2.Editor;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using HeadFit = global::AetherStrand.Editor.AetherStrandHeadFit;

public static class V2LookRender
{
    [Serializable] class V3 { public float x, y, z; }
    [Serializable] class Rig { public string bg, keyC, fillC, rimC, skyC, gndC; public V3 keyD, fillD, rimD; public float keyI, fillI, rimI, hemiI; }

    public static void Run()
    {
        try { Inner(); Debug.Log("V2LOOK RESULT PASS"); }
        catch (Exception e) { Debug.LogError("V2LOOK EXCEPTION " + e); }
    }

    // Unavailable metrics (empty sample set) are written as JSON null, not NaN.
    static string F(float v) { return float.IsNaN(v) || float.IsInfinity(v) ? "null" : v.ToString("0.###", CultureInfo.InvariantCulture); }

    static void Inner()
    {
        if (GraphicsSettings.currentRenderPipeline == null) throw new Exception("no URP asset active");
        ShaderUtil.allowAsyncCompilation = false;
        string presetPath = ParityRender.Env("SC_V2_PRESET", "Packages/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json");
        string tag = ParityRender.Env("SC_V2_TAG", "v2look");
        string outDir = ParityRender.Env("SC_PARITY_OUT", "<scratch>/parity_out");
        float margin = float.Parse(ParityRender.Env("SC_V2_MARGIN", "0.003"), CultureInfo.InvariantCulture);
        Directory.CreateDirectory(outDir);
        Directory.CreateDirectory("Assets/Parity");

        HairPresetV2 preset = AetherStrandPresetV2Json.FromJson(File.ReadAllText(presetPath));
        if (preset == null) throw new Exception("preset failed to load: " + presetPath);
        var sw = System.Diagnostics.Stopwatch.StartNew();
        HairCompileResult result = AetherStrandUniversalCompiler.Compile(preset);
        float compileMs = (float)sw.Elapsed.TotalMilliseconds;
        CompiledHairMeshData mesh = result.Mesh;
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

        AetherStrandV2HeadBinding.FitMeshToHead(mesh, fit);
        int moved = AetherStrandV2HeadBinding.PushOutOfHead(surface, mesh, margin, out int pushSkipped);
        var after = AetherStrandV2HeadBinding.MeasurePenetration(surface, mesh.Positions);

        // Roots: every card's first centre-line vertex is bound, so children count too.
        int cols = CardColumns(mesh);
        int rows = Mathf.Max(2, preset.GuideGeneration.SegmentsPerGuide) + 1;
        int vpc = rows * cols;
        int cardCount = mesh.VertexCount / vpc;
        int childCount = result.Children == null ? 0 : result.Children.Count;
        var roots = new Vector3[result.Guides.Count + childCount];
        for (int i = 0; i < result.Guides.Count; i++) roots[i] = AetherStrandV2HeadBinding.WebToHead(fit, result.Guides[i].Points[0]);
        for (int i = 0; i < childCount; i++) roots[result.Guides.Count + i] = AetherStrandV2HeadBinding.WebToHead(fit, result.Children[i].Points[0]);
        AetherStrandV2HeadBinding.ProjectRoots(surface, roots, out var rootStats);

        // ---- lift per card (centre line), by layer
        var liftMain = new List<float>(); var liftFade = new List<float>(); var liftCrown = new List<float>();
        // Measured on the compiled spline (guide or child points, fitted to the head), not on a ribbon vertex:
        // Curved4 has no vertex on the spline, so a ribbon vertex moves with card width and arch.
        for (int c = 0; c < cardCount; c++)
        {
            int b = c * vpc;
            Vector3[] spline = c < result.Guides.Count ? result.Guides[c].Points : result.Children[c - result.Guides.Count].Points;
            float maxH = float.NegativeInfinity;
            foreach (Vector3 q in spline)
            {
                var hit = AetherStrandV2HeadBinding.Closest(surface, AetherStrandV2HeadBinding.WebToHead(fit, q));
                if (hit.Triangle >= 0 && hit.SignedDistance > maxH) maxH = hit.SignedDistance;
            }
            if (float.IsInfinity(maxH)) continue;
            int layer = Mathf.RoundToInt(mesh.Uv3[b].w);
            (layer == (int)CardLayerId.FadeCaps ? liftFade : liftMain).Add(maxH * 1000f);
            // Crown zone: the high-lift top of the scalp grid (root v >= 0.7, |u - 0.5| <= 0.2). Cards are meshed
            // guides first, then children, one card per curve.
            Vector2 ruv = c < result.Guides.Count ? result.Guides[c].RootUv : result.Children[c - result.Guides.Count].RootUv;
            if (ruv.y >= 0.7f && Mathf.Abs(ruv.x - 0.5f) <= 0.2f) liftCrown.Add(maxH * 1000f);
        }

        // ---- arc length per card (head space, mm) and the curve with the worst Bishop frame step
        var arcMain = new List<float>(); var arcFade = new List<float>();
        for (int c = 0; c < cardCount; c++)
        {
            int b = c * vpc; float arc = 0f;
            Vector3[] spline = c < result.Guides.Count ? result.Guides[c].Points : result.Children[c - result.Guides.Count].Points;
            for (int r = 1; r < spline.Length; r++)
                arc += (AetherStrandV2HeadBinding.WebToHead(fit, spline[r]) - AetherStrandV2HeadBinding.WebToHead(fit, spline[r - 1])).magnitude;
            (Mathf.RoundToInt(mesh.Uv3[b].w) == (int)CardLayerId.FadeCaps ? arcFade : arcMain).Add(arc * 1000f);
        }
        arcMain.Sort(); arcFade.Sort();
        {
            var all = new List<CompiledGuideCurve>(result.Guides);
            if (result.Children != null) all.AddRange(result.Children);
            float worst = 0f; int wi = -1, wseg = -1;
            for (int i = 0; i < all.Count; i++)
            {
                var fr = AetherStrandRibbonGeometry.ComputeBishopFrames(all[i].Points, all[i].RootScalpNormal, preset.RibbonStyle.ScalpAlignBias);
                for (int k = 1; k < fr.Length; k++)
                {
                    float deg = Mathf.Acos(Mathf.Clamp(Vector3.Dot(fr[k - 1].Normal, fr[k].Normal), -1f, 1f)) * Mathf.Rad2Deg;
                    if (deg > worst) { worst = deg; wi = i; wseg = k; }
                }
            }
            if (wi >= 0)
            {
                var w = all[wi]; var sbp = new StringBuilder();
                foreach (var q in w.Points) sbp.Append(q.ToString("F4")).Append(' ');
                Debug.Log("V2LOOK worst bishop " + F(worst) + " deg at curve " + wi + (w.ParentIndex >= 0 ? " (child of " + w.ParentIndex + ")" : " (guide)") +
                          " seg " + wseg + " len " + F(w.TargetLength) + " uv " + w.RootUv + " pts " + sbp);
            }
        }
        Debug.Log("V2LOOK arc main p10/p50/p90 " + F(P(arcMain, 0.1f)) + "/" + F(P(arcMain, 0.5f)) + "/" + F(P(arcMain, 0.9f)) +
                  " mm, fade p50 " + F(P(arcFade, 0.5f)) + " mm");

        // ---- scene: hair parented to the head bone (positions are head-bone space)
        Mesh unityMesh = mesh.ToUnityMesh("V2_" + tag);
        AssetDatabase.CreateAsset(unityMesh, "Assets/Parity/V2Look_" + tag + ".asset");
        var core = new Material(Shader.Find("AetherStrand/HairV2_URP"));
        var tips = new Material(Shader.Find("AetherStrand/HairV2Tips_URP"));
        AssetDatabase.CreateAsset(core, "Assets/Parity/V2Look_" + tag + "_Core.mat");
        AssetDatabase.CreateAsset(tips, "Assets/Parity/V2Look_" + tag + "_Tips.mat");
        var hairGo = new GameObject("V2Hair_" + tag);
        hairGo.transform.SetParent(head, false);
        hairGo.AddComponent<MeshFilter>().sharedMesh = unityMesh;
        hairGo.AddComponent<MeshRenderer>().sharedMaterials = new[] { core, tips };

        // ---- coverage: outward rays from head vertices in the hair zone against a double-sided copy of the hair
        Coverage(surface, head, fit, preset, surfaceCfg, mesh, out int topN, out float topCov, out int fadeN, out float fadeCov);

        // ---- lights and renders (TobinFitTest's web studio rig)
        var rig = JsonUtility.FromJson<Rig>(File.ReadAllText(ParityRender.Env("SC_PARITY_RIG", "<scratch>/web_out/rig_studio.json")));
        Color bg; ColorUtility.TryParseHtmlString(rig.bg, out bg);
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
            Vector3 target = head.position + head.up * up;
            // yaw 0 = in front of the face (+z), positive yaw swings toward the character's right (+x); camera 8 deg above, looking down
            Vector3 dir = Quaternion.AngleAxis(yawDeg, Vector3.up) * tobin.transform.forward;
            float pitch = 8f * Mathf.Deg2Rad;
            Vector3 pos = target + (dir * Mathf.Cos(pitch) + Vector3.up * Mathf.Sin(pitch)) * radius;
            cam.transform.position = pos; cam.transform.LookAt(target);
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
        RenderTexture.active = null;

        // ---- report
        liftMain.Sort(); liftFade.Sort(); liftCrown.Sort();
        var sb = new StringBuilder();
        sb.Append("{\n");
        sb.AppendFormat("  \"tag\": \"{0}\", \"preset\": \"{1}\",\n", tag, preset.PresetId);
        sb.AppendFormat("  \"children\": {0},\n", childCount);
        sb.AppendFormat("  \"guides\": {0}, \"cards\": {1}, \"vertices\": {2}, \"triangles\": {3}, \"compileMs\": {4},\n",
            result.Guides.Count, cardCount, mesh.VertexCount, mesh.Indices.Length / 3, F(compileMs));
        sb.AppendFormat("  \"compiler\": {{ \"shellClampedPoints\": {0}, \"sdfPushedPoints\": {1}, \"maxBishopStepDeg\": {2}, \"schemaErrors\": {3} }},\n",
            result.Stats.ShellClampedPoints, result.Stats.SdfPushedPoints, F(result.Stats.MaxBishopNormalStepDeg),
            result.Stats.ValidationErrors == null ? 0 : result.Stats.ValidationErrors.Count);
        sb.AppendFormat("  \"roots\": {{ \"invalid\": {0}, \"minMm\": {1}, \"maxMm\": {2} }},\n", rootStats.InvalidBindings, F(rootStats.MinDistanceMm), F(rootStats.MaxDistanceMm));
        sb.AppendFormat("  \"pushOut\": {{ \"moved\": {0}, \"skipped\": {1} }}, \"penetrationAfter\": {2},\n", moved, pushSkipped, after.VerticesInside);
        sb.AppendFormat("  \"liftMainMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", liftMain.Count, F(P(liftMain, 0.5f)), F(P(liftMain, 0.9f)), F(P(liftMain, 1f)));
        sb.AppendFormat("  \"liftFadeMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", liftFade.Count, F(P(liftFade, 0.5f)), F(P(liftFade, 0.9f)), F(P(liftFade, 1f)));
        sb.AppendFormat("  \"liftCrownMm\": {{ \"cards\": {0}, \"p50\": {1}, \"p90\": {2}, \"max\": {3} }},\n", liftCrown.Count, F(P(liftCrown, 0.5f)), F(P(liftCrown, 0.9f)), F(P(liftCrown, 1f)));
        sb.AppendFormat("  \"coverage\": {{ \"topSamples\": {0}, \"top\": {1}, \"fadeSamples\": {2}, \"fade\": {3} }}\n", topN, F(topCov), fadeN, F(fadeCov));
        sb.Append("}\n");
        File.WriteAllText(Path.Combine(outDir, tag + "_look.json"), sb.ToString(), new UTF8Encoding(false));
        Debug.Log("V2LOOK " + tag + " guides " + result.Guides.Count + " children " + childCount + " cards " + cardCount + " verts " + mesh.VertexCount +
                  " | lift main p50/p90/max " + F(P(liftMain, 0.5f)) + "/" + F(P(liftMain, 0.9f)) + "/" + F(P(liftMain, 1f)) + " mm" +
                  " | crown " + F(P(liftCrown, 0.5f)) + "/" + F(P(liftCrown, 0.9f)) + "/" + F(P(liftCrown, 1f)) +
                  " | coverage top " + F(topCov) + " fade " + F(fadeCov) + " | invalid roots " + rootStats.InvalidBindings +
                  " | inside after push " + after.VerticesInside + " | bishop max " + F(result.Stats.MaxBishopNormalStepDeg));

        // Clean the generated assets so the scratch project stays as it was.
        AssetDatabase.DeleteAsset("Assets/Parity/V2Look_" + tag + ".asset");
        AssetDatabase.DeleteAsset("Assets/Parity/V2Look_" + tag + "_Core.mat");
        AssetDatabase.DeleteAsset("Assets/Parity/V2Look_" + tag + "_Tips.mat");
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
        float threshold = preset.RibbonStyle.LengthLayerThreshold;
        int topHit = 0, fadeHit = 0; topN = 0; fadeN = 0;
        Matrix4x4 l2w = head.localToWorldMatrix;
        for (int i = 0; i < s.RestVertices.Length; i++)
        {
            if (n[i].sqrMagnitude < 1e-20f) continue;
            Vector3 h = s.RestVertices[i];
            Vector3 web = new Vector3((h.x - fit.offset.x) / fit.scale.x, (h.y - fit.offset.y) / fit.scale.y, (h.z - fit.offset.z) / fit.scale.z);
            web.x = -web.x; // undo the V1 X mirror
            Vector2 uv = AetherStrandScalpFields.WorldToScalpUv(web, surfaceCfg);
            ScalpFieldSample f = AetherStrandScalpFields.SampleScalpFields(preset.ScalpFields, uv.x, uv.y);
            if (f.FollicleMask < 0.5f) continue;
            bool top = f.Length >= threshold;
            Vector3 nw = l2w.MultiplyVector(n[i].normalized).normalized;
            Vector3 pw = l2w.MultiplyPoint3x4(h) + nw * 0.0005f;
            bool hit = Physics.Raycast(pw, nw, 0.2f, 1 << layer);
            if (top) { topN++; if (hit) topHit++; } else { fadeN++; if (hit) fadeHit++; }
        }
        topCov = topN > 0 ? (float)topHit / topN : float.NaN;
        fadeCov = fadeN > 0 ? (float)fadeHit / fadeN : float.NaN;
        UnityEngine.Object.DestroyImmediate(colGo);
    }
}
