// AET-36 slice 1 harness: compile a V2 preset, fit it onto Tobin's MetaPerson head, and record the
// numbers AET-36 asks for. Copy into the Unity project's Assets/Editor (like TobinFitTest) and run:
//   Unity -batchmode -projectPath <proj> -executeMethod V2HeadBindingTest.Run -quit -logFile -
// Env: SC_V2_PRESET (preset JSON path), SC_V2_TAG, SC_V2_MARGIN (push-out margin in metres),
//      SC_PARITY_OUT (report folder).
// Output: <out>/v2_headbinding_<tag>.json, "V2HEAD ..." log lines, and a scene
// Assets/Parity/V2HeadBinding_<tag>.unity with the fitted hair on Tobin for front and 3/4 checks.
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
using DriftSample = AetherStrand.V2.Editor.AetherStrandV2HeadBinding.DriftSample;
using HeadFit = global::AetherStrand.Editor.AetherStrandHeadFit;
using RootProjectionStats = AetherStrand.V2.Editor.AetherStrandV2HeadBinding.RootProjectionStats;

public static class V2HeadBindingTest
{
    public static void Run()
    {
        try { Inner(); Debug.Log("V2HEAD RESULT PASS"); }
        catch (Exception e) { Debug.LogError("V2HEAD EXCEPTION " + e); }
    }

    static string F(float v) { return v.ToString("0.###", CultureInfo.InvariantCulture); }
    static string SampleNumber(int count, float v) { return count > 0 ? F(v) : "null"; }

    static string DriftText(DriftSample sample)
    {
        return sample.Samples > 0 ? "max " + F(sample.MaxMm) + " mm, mean " + F(sample.MeanMm) + " mm" : "no samples";
    }

    static void Inner()
    {
        string presetPath = ParityRender.Env("SC_V2_PRESET", "Packages/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json");
        string tag = ParityRender.Env("SC_V2_TAG", "undercut");
        string outDir = ParityRender.Env("SC_PARITY_OUT", "<scratch>/parity_out");
        // 3 mm: a starting margin so card backs sit just off the skin. Tune from the front/3-4 renders.
        float margin = float.Parse(ParityRender.Env("SC_V2_MARGIN", "0.003"), CultureInfo.InvariantCulture);
        Directory.CreateDirectory(outDir);
        Directory.CreateDirectory("Assets/Parity");

        HairPresetV2 preset = AetherStrandPresetV2Json.FromJson(File.ReadAllText(presetPath));
        if (preset == null) throw new Exception("preset failed to load: " + presetPath);
        HairCompileResult result = AetherStrandUniversalCompiler.Compile(preset);
        CompiledHairMeshData mesh = result.Mesh;

        EditorSceneManager.NewScene(NewSceneSetup.DefaultGameObjects, NewSceneMode.Single);
        var prefab = AssetDatabase.LoadAssetAtPath<GameObject>("Assets/Tobin/TobinBase.fbx");
        if (prefab == null) throw new Exception("Assets/Tobin/TobinBase.fbx not found");
        var tobin = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
        tobin.transform.SetPositionAndRotation(Vector3.zero, Quaternion.identity);
        Transform head = null;
        foreach (var t in tobin.GetComponentsInChildren<Transform>(true)) if (t.name == "Head") head = t;
        if (head == null) throw new Exception("no Head bone");

        var surface = AetherStrandV2HeadBinding.BuildHeadSurface(tobin, head);
        if (surface == null) throw new Exception("no head surface (no head-weighted triangles)");
        if (!AetherStrandV2HeadBinding.TryComputeFit(surface, out HeadFit.Fit fit)) throw new Exception("V2 neutral head fit failed");

        AetherStrandV2HeadBinding.FitMeshToHead(mesh, fit);
        var before = AetherStrandV2HeadBinding.MeasurePenetration(surface, mesh.Positions);
        var prePush = (Vector3[])mesh.Positions.Clone();
        int moved = AetherStrandV2HeadBinding.PushOutOfHead(surface, mesh, margin, out int pushSkipped);
        var pushMm = new List<float>();
        for (int i = 0; i < prePush.Length; i++)
        {
            float dmm = (mesh.Positions[i] - prePush[i]).magnitude * 1000f;
            if (dmm > 0f) pushMm.Add(dmm);
        }
        pushMm.Sort();
        float pushP50 = pushMm.Count > 0 ? pushMm[pushMm.Count / 2] : 0f, pushMax = pushMm.Count > 0 ? pushMm[pushMm.Count - 1] : 0f;
        int degenerate = CountDegenerate(surface);
        string selfCheck = DegenerateSelfCheck();
        var after = AetherStrandV2HeadBinding.MeasurePenetration(surface, mesh.Positions);

        var (rootStats, neutralOffset, drift) = MeasureRoots(surface, head, fit, result.Guides);
        var (childStats, childNeutralOffset, childDrift) = MeasureRoots(surface, head, fit, result.Children);
        var (innerMassStats, innerMassNeutralOffset, innerMassDrift) = MeasureRoots(surface, head, fit, result.InnerMass);
        var residuals = AetherStrandV2HeadBinding.LandmarkResiduals(fit);
        AetherStrandMeshSchema.Validate(mesh, out var schemaErrors);

        // Scene for the visual check: hair parented to the head bone (positions are head-bone space).
        Mesh unityMesh = mesh.ToUnityMesh("V2_" + tag);
        AssetDatabase.CreateAsset(unityMesh, "Assets/Parity/V2_" + tag + ".asset");
        var core = new Material(Shader.Find("AetherStrand/HairV2_URP"));
        var tips = new Material(Shader.Find("AetherStrand/HairV2Tips_URP"));
        AssetDatabase.CreateAsset(core, "Assets/Parity/V2_" + tag + "_Core.mat");
        AssetDatabase.CreateAsset(tips, "Assets/Parity/V2_" + tag + "_Tips.mat");
        var hairGo = new GameObject("V2Hair_" + tag);
        hairGo.transform.SetParent(head, false);
        hairGo.AddComponent<MeshFilter>().sharedMesh = unityMesh;
        hairGo.AddComponent<MeshRenderer>().sharedMaterials = new[] { core, tips };
        EditorSceneManager.SaveScene(EditorSceneManager.GetActiveScene(), "Assets/Parity/V2HeadBinding_" + tag + ".unity");

        var sb = new StringBuilder();
        sb.Append("{\n");
        sb.AppendFormat("  \"preset\": \"{0}\",\n", preset.PresetId);
        sb.AppendFormat("  \"guides\": {0}, \"vertices\": {1}, \"triangles\": {2},\n", result.Guides.Count, mesh.VertexCount, mesh.Indices.Length / 3);
        sb.AppendFormat("  \"fit\": {{ \"scale\": [{0}, {1}, {2}], \"offset\": [{3}, {4}, {5}] }},\n",
            F(fit.scale.x), F(fit.scale.y), F(fit.scale.z), F(fit.offset.x), F(fit.offset.y), F(fit.offset.z));
        sb.Append("  \"landmarkResidualMm\": {");
        for (int i = 0; i < residuals.Count; i++)
            sb.AppendFormat("{0}\"{1}\": {2}", i > 0 ? ", " : " ", residuals[i].Name, F(residuals[i].ResidualMm));
        sb.Append(" },\n");
        sb.AppendFormat("  \"headSurfaceTriangles\": {0},\n", surface.Triangles.Length / 3);
        AppendRootProjection(sb, "rootProjection", rootStats);
        sb.AppendFormat("  \"penetrationBefore\": {{ \"verticesInside\": {0}, \"maxInsideMm\": {1}, \"templeVerticesInside\": {2}, \"maxTempleInsideMm\": {3} }},\n",
            before.VerticesInside, F(before.MaxInsideMm), before.TempleVerticesInside, F(before.MaxTempleInsideMm));
        sb.AppendFormat("  \"pushOut\": {{ \"marginMm\": {0}, \"verticesMoved\": {1}, \"skipped\": {2}, \"p50Mm\": {3}, \"maxMm\": {4} }},\n",
            F(margin * 1000f), moved, pushSkipped, F(pushP50), F(pushMax));
        sb.AppendFormat("  \"degenerateHeadTriangles\": {0},\n", degenerate);
        sb.AppendFormat("  \"degenerateSelfCheck\": \"{0}\",\n", selfCheck);
        sb.AppendFormat("  \"penetrationAfter\": {{ \"verticesInside\": {0}, \"maxInsideMm\": {1}, \"templeVerticesInside\": {2}, \"maxTempleInsideMm\": {3} }},\n",
            after.VerticesInside, F(after.MaxInsideMm), after.TempleVerticesInside, F(after.MaxTempleInsideMm));
        AppendDrift(sb, "neutralOffsetMm", "rootDriftMm", neutralOffset, drift);
        AppendRootProjection(sb, "childRootProjection", childStats);
        AppendDrift(sb, "childNeutralOffsetMm", "childRootDriftMm", childNeutralOffset, childDrift);
        AppendRootProjection(sb, "innerMassRootProjection", innerMassStats);
        AppendDrift(sb, "innerMassNeutralOffsetMm", "innerMassRootDriftMm", innerMassNeutralOffset, innerMassDrift);
        sb.AppendFormat("  \"schemaErrors\": {0}\n", schemaErrors == null ? 0 : schemaErrors.Count);
        sb.Append("}\n");
        string reportPath = Path.Combine(outDir, "v2_headbinding_" + tag + ".json");
        File.WriteAllText(reportPath, sb.ToString(), new UTF8Encoding(false));

        Debug.Log("V2HEAD roots " + rootStats.Roots + " invalid " + rootStats.InvalidBindings +
                  (rootStats.Samples == 0 ? " (no samples)" : "") +
                  " | temple inside before " + F(before.MaxTempleInsideMm) + " mm, after " + F(after.MaxTempleInsideMm) + " mm" +
                  " | pushed " + moved + " skipped " + pushSkipped + " p50 " + F(pushP50) + " max " + F(pushMax) + " mm" +
                  " | degenerate tris " + degenerate + " | selfcheck " + selfCheck +
                  " | neutral offset " + DriftText(neutralOffset) +
                  " | drift " + DriftText(drift[drift.Count - 1]) + " | report " + reportPath);
        LogRootMeasurements("child", childStats, childNeutralOffset, childDrift[childDrift.Count - 1]);
        LogRootMeasurements("inner mass", innerMassStats, innerMassNeutralOffset, innerMassDrift[innerMassDrift.Count - 1]);
        if (rootStats.InvalidBindings > 0) throw new Exception(rootStats.InvalidBindings + " roots have invalid bindings");
        if (childStats.InvalidBindings > 0) throw new Exception(childStats.InvalidBindings + " child roots have invalid bindings");
        if (innerMassStats.InvalidBindings > 0) throw new Exception(innerMassStats.InvalidBindings + " inner mass roots have invalid bindings");
        if (!selfCheck.StartsWith("pass")) throw new Exception("degenerate self-check failed: " + selfCheck);
    }

    static (RootProjectionStats projection, DriftSample neutralOffset, List<DriftSample> drift) MeasureRoots(
        AetherStrandV2HeadBinding.HeadSurface surface, Transform head, HeadFit.Fit fit, IReadOnlyList<CompiledGuideCurve> curves)
    {
        var roots = new Vector3[curves.Count];
        for (int i = 0; i < roots.Length; i++)
            roots[i] = AetherStrandV2HeadBinding.WebToHead(fit, curves[i].Points[0].ToUnityVector());
        var bindings = AetherStrandV2HeadBinding.ProjectRoots(surface, roots, out var projection);
        var drift = AetherStrandV2HeadBinding.MeasureRootDrift(surface, head, bindings, out var neutralOffset);
        return (projection, neutralOffset, drift);
    }

    static void AppendRootProjection(StringBuilder sb, string key, RootProjectionStats projection)
    {
        sb.AppendFormat("  \"{0}\": {{ \"roots\": {1}, \"invalid\": {2}, \"minDistanceMm\": {3}, \"maxDistanceMm\": {4}, \"samples\": {5} }},\n",
            key, projection.Roots, projection.InvalidBindings, SampleNumber(projection.Samples, projection.MinDistanceMm),
            SampleNumber(projection.Samples, projection.MaxDistanceMm), projection.Samples);
    }

    static void AppendDrift(StringBuilder sb, string neutralKey, string driftKey, DriftSample neutralOffset, IReadOnlyList<DriftSample> drift)
    {
        sb.AppendFormat("  \"{0}\": {{ \"max\": {1}, \"mean\": {2}, \"samples\": {3} }},\n",
            neutralKey, SampleNumber(neutralOffset.Samples, neutralOffset.MaxMm),
            SampleNumber(neutralOffset.Samples, neutralOffset.MeanMm), neutralOffset.Samples);
        sb.AppendFormat("  \"{0}\": [\n", driftKey);
        for (int i = 0; i < drift.Count; i++)
        {
            var sample = drift[i];
            sb.AppendFormat("    {{ \"pose\": \"{0}\", \"max\": {1}, \"mean\": {2}, \"samples\": {3} }}{4}\n",
                sample.Pose.Replace("\"", "'"), SampleNumber(sample.Samples, sample.MaxMm),
                SampleNumber(sample.Samples, sample.MeanMm), sample.Samples, i + 1 < drift.Count ? "," : "");
        }
        sb.Append("  ],\n");
    }

    static void LogRootMeasurements(string group, RootProjectionStats projection, DriftSample neutralOffset, DriftSample drift)
    {
        Debug.Log("V2HEAD " + group + " roots " + projection.Roots + " invalid " + projection.InvalidBindings +
                  (projection.Samples == 0 ? " (no samples)" : "") +
                  " | neutral offset " + DriftText(neutralOffset) + " | drift " + DriftText(drift));
    }

    static int CountDegenerate(AetherStrandV2HeadBinding.HeadSurface s)
    {
        int n = 0;
        for (int i = 0; i + 2 < s.Triangles.Length; i += 3)
        {
            Vector3 a = s.RestVertices[s.Triangles[i]], b = s.RestVertices[s.Triangles[i + 1]], c = s.RestVertices[s.Triangles[i + 2]];
            float area2 = Vector3.Cross(b - a, c - a).sqrMagnitude;
            if (!(area2 > AetherStrandV2HeadBinding.MinTriangleArea2) || float.IsInfinity(area2)) n++;
        }
        return n;
    }

    // Closest() on synthetic meshes: degenerate triangles must never win, and an all-degenerate
    // surface must return no hit. Returns "pass (...)" or "fail: <case>".
    static string DegenerateSelfCheck()
    {
        Func<Vector3[], int[], AetherStrandV2HeadBinding.HeadSurface> S = (v, t) =>
            new AetherStrandV2HeadBinding.HeadSurface { RestVertices = v, Triangles = t, WindingSign = 1f, BoundsMin = -Vector3.one, BoundsMax = Vector3.one };
        var g = new[] { new Vector3(-1, 0, -1), new Vector3(0, 0, 1), new Vector3(1, 0, -1) }; // valid triangle in the y=0 plane
        Vector3 q = new Vector3(0, 0.1f, 0); // query 0.1 above it; every degenerate triangle passes through or next to q
        var cases = new (string name, Vector3[] v, int[] t, bool expectHit)[]
        {
            ("tiny", new[] { g[0], g[1], g[2], q, q + new Vector3(1e-6f, 0, 0), q + new Vector3(0, 0, 1e-6f) }, new[] { 0, 1, 2, 3, 4, 5 }, true),
            ("collinear", new[] { g[0], g[1], g[2], new Vector3(-1, 0.1f, 0), q, new Vector3(1, 0.1f, 0) }, new[] { 0, 1, 2, 3, 4, 5 }, true),
            ("repeated", new[] { g[0], g[1], g[2], q }, new[] { 0, 1, 2, 3, 3, 3 }, true),
            ("nan", new[] { g[0], g[1], g[2], new Vector3(float.NaN, 0.1f, 0), q, new Vector3(1, 0.1f, 1) }, new[] { 0, 1, 2, 3, 4, 5 }, true),
            ("allDegenerate", new[] { q, q + new Vector3(1, 0, 0), q + new Vector3(2, 0, 0) }, new[] { 0, 1, 2 }, false),
        };
        foreach (var c in cases)
        {
            var hit = AetherStrandV2HeadBinding.Closest(S(c.v, c.t), q);
            if (!c.expectHit) { if (hit.Triangle >= 0) return "fail: " + c.name + " returned triangle " + hit.Triangle; continue; }
            if (hit.Triangle != 0) return "fail: " + c.name + " picked triangle " + hit.Triangle;
            if (Mathf.Abs(hit.Normal.sqrMagnitude - 1f) > 1e-4f || Mathf.Abs(Mathf.Abs(hit.SignedDistance) - 0.1f) > 1e-5f)
                return "fail: " + c.name + " normal " + hit.Normal + " dist " + hit.SignedDistance;
        }
        return "pass (" + cases.Length + " cases)";
    }

}
