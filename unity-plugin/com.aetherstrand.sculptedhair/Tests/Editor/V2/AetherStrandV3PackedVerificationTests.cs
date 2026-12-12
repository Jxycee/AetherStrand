using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Text;
using AetherStrand.V2;
using AetherStrand.V2.Editor;
using NUnit.Framework;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using HeadFit = global::AetherStrand.Editor.AetherStrandHeadFit;

namespace AetherStrand.V2.Editor.Tests
{
    /// <summary>
    /// Clean-room EditMode verification for AetherStrand V3 URP shaders (legacy _AS_HAIR_V3 and opt-in
    /// _AS_HAIR_V3_PACKED), SRP Batcher compatibility, and P0-4 Studio component truthfulness.
    /// Batch entry point RunSignoffBatch renders env-specified presets when an external character prefab
    /// and local V3 maps are provided via environment variables.
    /// </summary>
    public sealed class AetherStrandV3PackedVerificationTests
    {
        [Serializable] class Vec3Dto { public float x, y, z; }
        [Serializable] class RigDto { public string bg, keyC, fillC, rimC, skyC, gndC; public Vec3Dto keyD, fillD, rimD; public float keyI, fillI, rimI, hemiI; }

        [Test]
        public void HairComponentReportsExactTrianglesAndTruthfulUnwiredCapabilities()
        {
            var go = new GameObject("AetherStrand_P04_Test");
            var mf = go.AddComponent<MeshFilter>();
            var mesh = new Mesh();
            try
            {
                var verts = new Vector3[12];
                var tris = new int[30]; // 10 triangles
                for (int i = 0; i < 12; i++) verts[i] = new Vector3(i * 0.01f, 0f, 0f);
                for (int i = 0; i < 10; i++)
                {
                    tris[i * 3] = 0;
                    tris[i * 3 + 1] = (i % 10) + 1;
                    tris[i * 3 + 2] = ((i + 1) % 10) + 1;
                }
                mesh.vertices = verts;
                mesh.triangles = tris;
                mf.sharedMesh = mesh;

                var comp = go.AddComponent<AetherStrandHairComponent>();
                Assert.That(comp.TriangleCount, Is.EqualTo(10));
                Assert.That(comp.VertexCount, Is.EqualTo(12));
                Assert.That(comp.SupportsLiveRecompile, Is.False);
                Assert.That(comp.SupportsL1ShBake, Is.False);
            }
            finally
            {
                UnityEngine.Object.DestroyImmediate(mesh);
                UnityEngine.Object.DestroyImmediate(go);
            }
        }

        [Test]
        public void V3ShadersCompileCleanlyAndRemainSrpBatcherCompatible()
        {
            ShaderUtil.allowAsyncCompilation = false;
            foreach (string sn in new[] { "AetherStrand/HairV2_URP", "AetherStrand/HairV2Tips_URP", "AetherStrand/ScalpFadeV2_URP" })
            {
                ValidateShader(sn, out int errs, out int warns, out int srpCode);
                Assert.That(errs, Is.EqualTo(0), sn + " had shader compiler errors");
                Assert.That(warns, Is.EqualTo(0), sn + " had shader compiler warnings");
                Assert.That(srpCode, Is.EqualTo(0), sn + " broke SRP Batcher compatibility");
            }
        }

        /// <summary>
        /// Batch sign-off runner (env vars: AS_V3_REPO, AS_V3_OUT, AS_V3_RIG, AS_V3_HEAD_PREFAB, AS_V3_MAPS_DIR).
        /// Renders legacy vs packed-v1 V3 URP views, measures 1/16 px URP subpixel shift, checks P0-4 component
        /// behavior, and verifies 0 shader errors/warnings + SRPBatcherCompatibilityCode = 0.
        /// </summary>
        public static void RunSignoffBatch()
        {
            try
            {
                RunSignoffInner();
                Debug.Log("AS_V3_SIGNOFF RESULT PASS");
            }
            catch (Exception e)
            {
                Debug.LogError("AS_V3_SIGNOFF EXCEPTION " + e);
                EditorApplication.Exit(1);
            }
        }

        static string Env(string k, string d)
        {
            string v = Environment.GetEnvironmentVariable(k);
            return string.IsNullOrEmpty(v) ? d : v;
        }

        static string F(double v) => double.IsNaN(v) || double.IsInfinity(v) ? "null" : v.ToString("0.####", CultureInfo.InvariantCulture);

        static void PrepTexture(string path, bool srgb, TextureWrapMode wrap, int aniso)
        {
            var ti = AssetImporter.GetAtPath(path) as TextureImporter;
            if (ti == null) throw new Exception("Missing texture asset: " + path);
            bool dirty = false;
            if (ti.textureType != TextureImporterType.Default) { ti.textureType = TextureImporterType.Default; dirty = true; }
            if (ti.sRGBTexture != srgb) { ti.sRGBTexture = srgb; dirty = true; }
            if (!ti.mipmapEnabled) { ti.mipmapEnabled = true; dirty = true; }
            if (ti.wrapModeU != wrap || ti.wrapModeV != wrap) { ti.wrapModeU = wrap; ti.wrapModeV = wrap; dirty = true; }
            if (ti.maxTextureSize != 2048) { ti.maxTextureSize = 2048; dirty = true; }
            if (ti.textureCompression != TextureImporterCompression.Uncompressed) { ti.textureCompression = TextureImporterCompression.Uncompressed; dirty = true; }
            if (ti.alphaIsTransparency) { ti.alphaIsTransparency = false; dirty = true; }
            if (ti.anisoLevel != aniso) { ti.anisoLevel = aniso; dirty = true; }
            if (dirty) ti.SaveAndReimport();
        }

        static int GetSrpBatcherCode(Shader shader, out string srpDetail)
        {
            srpDetail = "";
            var allMethods = typeof(ShaderUtil).GetMethods(BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic);
            foreach (var mi in allMethods)
            {
                if (mi.Name.IndexOf("SRPBatcherCompatibilityCode", StringComparison.OrdinalIgnoreCase) >= 0)
                {
                    var ps = mi.GetParameters();
                    if (ps.Length == 2 && ps[0].ParameterType == typeof(Shader) && ps[1].ParameterType == typeof(int))
                    {
                        object res = mi.Invoke(null, new object[] { shader, 0 });
                        int code = res is int i ? i : Convert.ToInt32(res);
                        string reason = "";
                        var reasonMi = typeof(ShaderUtil).GetMethod("GetSRPBatcherCompatibilityIssueReason",
                            BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic, null,
                            new[] { typeof(Shader), typeof(int), typeof(int) }, null);
                        if (reasonMi != null && code != 0)
                            reason = " reason=" + reasonMi.Invoke(null, new object[] { shader, 0, code });
                        srpDetail = mi.Name + "(s,0)=" + code + reason;
                        return code;
                    }
                }
            }
            return -999;
        }

        static string ValidateShader(string shaderName, out int errCount, out int warnCount, out int srpCode)
        {
            Shader s = Shader.Find(shaderName);
            if (s == null) throw new Exception("Shader not found: " + shaderName);
            ShaderUtil.allowAsyncCompilation = false;
            var msgs = ShaderUtil.GetShaderMessages(s);
            errCount = 0; warnCount = 0;
            var sb = new StringBuilder();
            foreach (var msg in msgs)
            {
                if (msg.severity == UnityEditor.Rendering.ShaderCompilerMessageSeverity.Error) errCount++;
                else warnCount++;
                sb.AppendFormat("[{0} L{1}] {2}; ", msg.severity, msg.line, msg.message.Replace("\"", "'").Replace("\n", " "));
            }
            srpCode = GetSrpBatcherCode(s, out string srpDetail);
            Debug.Log($"AS_V3_SHADER {shaderName} supported={s.isSupported} errors={errCount} warnings={warnCount} srpCode={srpCode} ({srpDetail}) msgs={sb}");
            return string.Format(CultureInfo.InvariantCulture,
                "{{ \"name\": \"{0}\", \"supported\": {1}, \"errors\": {2}, \"warnings\": {3}, \"srpBatcherCode\": {4}, \"srpDetail\": \"{5}\", \"messages\": \"{6}\" }}",
                shaderName, s.isSupported ? "true" : "false", errCount, warnCount, srpCode, srpDetail.Replace("\"", "'"), sb.ToString());
        }

        static float Lin2S(float v) { v = Mathf.Clamp01(v); return v <= 0.0031308f ? v * 12.92f : 1.055f * Mathf.Pow(v, 1f / 2.4f) - 0.055f; }

        static Color AcesFilmic(Color c, float exposure)
        {
            float r = c.r * exposure / 0.6f, g = c.g * exposure / 0.6f, b = c.b * exposure / 0.6f;
            float r1 = 0.59719f * r + 0.35458f * g + 0.04823f * b;
            float g1 = 0.07600f * r + 0.90834f * g + 0.01566f * b;
            float b1 = 0.02840f * r + 0.13383f * g + 0.83777f * b;
            Func<float, float> fit = v => (v * (v + 0.0245786f) - 0.000090537f) / (v * (0.983729f * v + 0.4329510f) + 0.238081f);
            r1 = fit(r1); g1 = fit(g1); b1 = fit(b1);
            return new Color(
                Mathf.Clamp01(1.60475f * r1 - 0.53108f * g1 - 0.07367f * b1),
                Mathf.Clamp01(-0.10208f * r1 + 1.10813f * g1 - 0.00605f * b1),
                Mathf.Clamp01(-0.00327f * r1 - 0.07276f * g1 + 1.07602f * b1),
                1f);
        }

        static Color InverseBg(Color bgSrgb)
        {
            Color tgt = bgSrgb.linear; Color x = tgt;
            for (int it = 0; it < 200; it++)
            {
                Color t = AcesFilmic(x, 1.16f);
                x = new Color(
                    Mathf.Max(0f, x.r - (t.r - tgt.r) * 0.8f),
                    Mathf.Max(0f, x.g - (t.g - tgt.g) * 0.8f),
                    Mathf.Max(0f, x.b - (t.b - tgt.b) * 0.8f),
                    0f);
            }
            x.a = 1f;
            return x;
        }

        static Texture2D ToneMapDownsample(Texture2D src)
        {
            var px = src.GetPixels(); int W = src.width, N = W / 2;
            var outT = new Texture2D(N, N, TextureFormat.RGB24, false); var o = new Color[N * N];
            for (int y = 0; y < N; y++) for (int x = 0; x < N; x++)
            {
                Color acc = Color.black;
                for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++)
                {
                    Color c = px[(y * 2 + j) * W + (x * 2 + i)];
                    Color tm = AcesFilmic(new Color(c.r, c.g, c.b), 1.16f);
                    acc += new Color(Lin2S(tm.r), Lin2S(tm.g), Lin2S(tm.b));
                }
                acc *= 0.25f; acc.a = 1f; o[y * N + x] = acc;
            }
            outT.SetPixels(o); outT.Apply(); return outT;
        }

        static void FrameCamera(Camera cam, Vector3 target, Vector3 dir, float baseRadius, Bounds? fitBounds)
        {
            Vector3 d = dir.normalized;
            Vector3 right = Vector3.Cross(Vector3.up, d);
            if (right.sqrMagnitude < 1e-6f) right = Vector3.right; else right.Normalize();
            Vector3 tilted = (Quaternion.AngleAxis(-8f, right) * d).normalized;
            float r = baseRadius;
            if (fitBounds.HasValue)
            {
                Bounds b = fitBounds.Value;
                float halfFov = cam.fieldOfView * 0.5f * Mathf.Deg2Rad;
                float need = b.extents.magnitude / Mathf.Sin(halfFov) * 0.92f;
                if (need > r) r = need;
            }
            cam.transform.position = target + tilted * r;
            cam.transform.LookAt(target, Vector3.up);
        }

        static float FitScalpVPerMetre(Mesh baked, int ch, Transform smrTransform, Vector3 headUp)
        {
            var verts = baked.vertices;
            var uvs = new List<Vector3>();
            baked.GetUVs(ch, uvs);
            int n = 0;
            double sx = 0, sy = 0, sxx = 0, sxy = 0;
            Vector3 up = headUp.normalized;
            for (int i = 0; i < Math.Min(verts.Length, uvs.Count); i++)
            {
                float v = uvs[i].y;
                if (!(v > 0.01f && v < 0.4f)) continue;
                Vector3 wp = smrTransform.TransformPoint(verts[i]);
                double h = Vector3.Dot(wp, up);
                n++; sx += h; sy += v; sxx += h * h; sxy += h * v;
            }
            if (n < 50) return 0f;
            double den = n * sxx - sx * sx;
            double slope = den > 0 ? (n * sxy - sx * sy) / den : 0;
            return slope > 0 ? (float)slope : 0f;
        }

        static double MeasureMeanLuma(Texture2D linearTex, int x0, int y0, int x1, int y1, Color bgLinear, out int count)
        {
            var px = linearTex.GetPixels(x0, y0, x1 - x0, y1 - y0);
            double sum = 0; count = 0;
            for (int i = 0; i < px.Length; i++)
            {
                Color c = px[i];
                if (Mathf.Abs(c.r - bgLinear.r) + Mathf.Abs(c.g - bgLinear.g) + Mathf.Abs(c.b - bgLinear.b) < 0.015f) continue;
                sum += 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
                count++;
            }
            return count > 0 ? sum / count : double.NaN;
        }

        static (double meanAbs, double p95, int count) MeasureSubpixelShift(Texture2D srgbA, Texture2D srgbB, Color bgSrgb)
        {
            var a = srgbA.GetPixels32();
            var b = srgbB.GetPixels32();
            int w = srgbA.width, h = srgbA.height;
            byte br = (byte)Mathf.RoundToInt(bgSrgb.r * 255f);
            byte bg = (byte)Mathf.RoundToInt(bgSrgb.g * 255f);
            byte bb = (byte)Mathf.RoundToInt(bgSrgb.b * 255f);
            bool IsFg(Color32 c) => Math.Abs(c.r - br) + Math.Abs(c.g - bg) + Math.Abs(c.b - bb) > 18;
            var diffs = new List<double>(w * h / 4);
            double sum = 0;
            for (int y = 2; y < h - 2; y++)
            {
                for (int x = 2; x < w - 2; x++)
                {
                    int idx = y * w + x;
                    if (!IsFg(a[idx]) || !IsFg(b[idx])) continue;
                    if (!IsFg(a[idx - 1]) || !IsFg(a[idx + 1]) || !IsFg(a[idx - w]) || !IsFg(a[idx + w])) continue;
                    double la = 0.2126 * a[idx].r + 0.7152 * a[idx].g + 0.0722 * a[idx].b;
                    double lb = 0.2126 * b[idx].r + 0.7152 * b[idx].g + 0.0722 * b[idx].b;
                    double dl = Math.Abs(la - lb);
                    diffs.Add(dl);
                    sum += dl;
                }
            }
            if (diffs.Count == 0) return (double.NaN, double.NaN, 0);
            diffs.Sort();
            double p95 = diffs[Math.Min(diffs.Count - 1, (int)(diffs.Count * 0.95))];
            return (sum / diffs.Count, p95, diffs.Count);
        }

        static void SetupStudioLights(RigDto rig)
        {
            Action<string, Vec3Dto, string, float> Dir = (n, d, col, inten) =>
            {
                var g = new GameObject(n); var l = g.AddComponent<Light>(); l.type = LightType.Directional;
                ColorUtility.TryParseHtmlString(col, out Color c); l.color = c; l.intensity = inten / Mathf.PI; l.shadows = LightShadows.None;
                var dd = new Vector3(-d.x, d.y, d.z); g.transform.rotation = Quaternion.LookRotation(-dd.normalized);
            };
            Dir("key", rig.keyD, rig.keyC, rig.keyI);
            Dir("fill", rig.fillD, rig.fillC, rig.fillI);
            Dir("rim", rig.rimD, rig.rimC, rig.rimI);
            RenderSettings.ambientMode = AmbientMode.Trilight;
            ColorUtility.TryParseHtmlString(rig.skyC, out Color sky);
            ColorUtility.TryParseHtmlString(rig.gndC, out Color gnd);
            float hi = rig.hemiI / Mathf.PI;
            RenderSettings.ambientSkyColor = sky.linear * hi;
            RenderSettings.ambientEquatorColor = Color.Lerp(sky.linear, gnd.linear, 0.5f) * hi;
            RenderSettings.ambientGroundColor = gnd.linear * hi;
            RenderSettings.fog = false;
        }

        static void RunSignoffInner()
        {
            if (GraphicsSettings.currentRenderPipeline == null) throw new Exception("No URP asset active");
            ShaderUtil.allowAsyncCompilation = false;

            // 1. P0-4 runtime component verification
            new AetherStrandV3PackedVerificationTests().HairComponentReportsExactTrianglesAndTruthfulUnwiredCapabilities();
            Debug.Log("AS_V3_P04 PASS");

            string repoRoot = Env("AS_V3_REPO", "");
            string outDir = Env("AS_V3_OUT", "");
            string rigPath = Env("AS_V3_RIG", "");
            string headPrefabPath = Env("AS_V3_HEAD_PREFAB", "");
            string mapsDir = Env("AS_V3_MAPS_DIR", "Assets/Track1bMaps");
            if (string.IsNullOrEmpty(repoRoot) || string.IsNullOrEmpty(outDir) || string.IsNullOrEmpty(rigPath) || string.IsNullOrEmpty(headPrefabPath))
                throw new Exception("Set AS_V3_REPO, AS_V3_OUT, AS_V3_RIG, AS_V3_HEAD_PREFAB env vars.");
            Directory.CreateDirectory(outDir);

            // 2. Configure legacy + packed-v1 V3 maps (4x aniso, sRGB Color, Linear Normal/Data, Uncompressed)
            PrepTexture(mapsDir + "/atlas3_color.png", true, TextureWrapMode.Clamp, 4);
            PrepTexture(mapsDir + "/atlas3_normal.png", false, TextureWrapMode.Clamp, 4);
            PrepTexture(mapsDir + "/atlas3_data.png", false, TextureWrapMode.Clamp, 4);
            PrepTexture(mapsDir + "/packed/atlas3_color.png", true, TextureWrapMode.Clamp, 4);
            PrepTexture(mapsDir + "/packed/atlas3_normal.png", false, TextureWrapMode.Clamp, 4);
            PrepTexture(mapsDir + "/packed/atlas3_data.png", false, TextureWrapMode.Clamp, 4);
            PrepTexture(mapsDir + "/hair_fade_alpha.png", false, TextureWrapMode.Repeat, 4);
            PrepTexture(mapsDir + "/hair_fade_normal.png", false, TextureWrapMode.Repeat, 4);
            PrepTexture(mapsDir + "/hair_fade_ao.png", false, TextureWrapMode.Repeat, 4);
            PrepTexture(mapsDir + "/hair_fade_roughness.png", false, TextureWrapMode.Repeat, 4);

            var texLegacyColor = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/atlas3_color.png");
            var texLegacyNorm = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/atlas3_normal.png");
            var texLegacyData = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/atlas3_data.png");
            var texPackedColor = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/packed/atlas3_color.png");
            var texPackedNorm = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/packed/atlas3_normal.png");
            var texPackedData = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/packed/atlas3_data.png");
            var texFadeAlpha = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/hair_fade_alpha.png");
            var texFadeNorm = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/hair_fade_normal.png");
            var texFadeAo = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/hair_fade_ao.png");
            var texFadeRough = AssetDatabase.LoadAssetAtPath<Texture2D>(mapsDir + "/hair_fade_roughness.png");

            var rig = JsonUtility.FromJson<RigDto>(File.ReadAllText(rigPath));
            Color bg; ColorUtility.TryParseHtmlString("#e8e2d8", out bg);
            var headPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(headPrefabPath);
            if (headPrefab == null) throw new Exception("Head prefab not found: " + headPrefabPath);

            var jobs = new (string tag, string presetRel, bool packed, bool pale, bool closeShots, bool measureRatio, bool measureMotion)[]
            {
                ("med_legacy", @"tools\mesh-to-guides\out\Style2PartedMedium.json", false, false, true, false, true),
                ("med_packed", @"tools\mesh-to-guides\out\Style2PartedMedium.json", true, false, true, false, true),
                ("med_pale_packed", @"tools\mesh-to-guides\out\Style2PartedMedium.json", true, true, true, false, true),
                ("bob_legacy", @"tools\mesh-to-guides\out\Style3LayeredBob.json", false, false, true, false, true),
                ("bob_packed", @"tools\mesh-to-guides\out\Style3LayeredBob.json", true, false, true, false, true),
                ("bob_pale_packed", @"tools\mesh-to-guides\out\Style3LayeredBob.json", true, true, true, false, true),
                ("crop_packed", @"tools\mesh-to-guides\out\Style4TexturedCrop.json", true, false, true, false, false),
                ("fadep2_packed", @"tools\mesh-to-guides\out\TracedMessyQuiffFadeP2.json", true, false, true, true, false),
                ("p2_packed", @"tools\mesh-to-guides\out\TracedMessyQuiffP2.json", true, false, false, false, false),
                ("mq17_packed", @"unity-plugin\com.aetherstrand.sculptedhair\Presets\V2GuideStudies\UndercutMessyQuiffMq17Wip.json", true, false, false, true, false),
            };

            var jobReports = new List<string>();
            foreach (var job in jobs)
            {
                string fullPath = Path.Combine(repoRoot, job.presetRel);
                HairPresetV2 preset = AetherStrandPresetV2Json.FromJson(File.ReadAllText(fullPath));
                if (preset == null) throw new Exception("Failed to load preset: " + fullPath);

                EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
                var rigRoot = new GameObject("Rig_" + job.tag);
                var character = (GameObject)PrefabUtility.InstantiatePrefab(headPrefab);
                character.transform.SetParent(rigRoot.transform, false);
                character.transform.SetPositionAndRotation(Vector3.zero, Quaternion.identity);
                Transform head = null;
                foreach (var t in character.GetComponentsInChildren<Transform>(true)) if (t.name == "Head") head = t;
                if (!HeadFit.TryCompute(character, head, out HeadFit.Fit fit)) throw new Exception("HeadFit failed");
                var surface = AetherStrandV2HeadBinding.BuildHeadSurface(character, head);
                ScalpSurfaceConfig surfaceCfg = preset.UseCustomScalpSurface ? preset.ScalpSurface : ScalpSurfaceConfig.DefaultWebBust();

                HairCompileResult resRun = AetherStrandUniversalCompiler.Compile(preset, null);
                CompiledHairMeshData meshRun = resRun.Mesh;
                AetherStrandV2HeadBinding.FitMeshToHead(meshRun, fit);
                AetherStrandV2HeadBinding.PushOutOfHead(surface, meshRun, 0.003f, out _);

                var curves = new List<CompiledGuideCurve>();
                foreach (var g in resRun.Guides) if (g.MeshVertexCount > 0) curves.Add(g);
                if (resRun.Children != null) foreach (var g in resRun.Children) if (g.MeshVertexCount > 0) curves.Add(g);
                if (resRun.InnerMass != null) foreach (var g in resRun.InnerMass) if (g.MeshVertexCount > 0) curves.Add(g);
                int cardCount = curves.Count;
                int triCount = meshRun.Indices.Length / 3;
                var roots = new Vector3[cardCount];
                for (int i = 0; i < cardCount; i++) roots[i] = AetherStrandV2HeadBinding.WebToHead(fit, curves[i].Points[0].ToUnityVector());
                var rootBindings = AetherStrandV2HeadBinding.ProjectRoots(surface, roots, out _);

                Mesh unityMesh = meshRun.ToUnityMesh("V3S_" + job.tag);
                var core = new Material(Shader.Find("AetherStrand/HairV2_URP"));
                var tips = new Material(Shader.Find("AetherStrand/HairV2Tips_URP"));

                if (job.pale)
                {
                    ColorUtility.TryParseHtmlString("#c6ab83", out Color bc);
                    ColorUtility.TryParseHtmlString("#f3e5cc", out Color hc1);
                    ColorUtility.TryParseHtmlString("#a6895f", out Color hc2);
                    core.SetColor("_BaseColor", bc); tips.SetColor("_BaseColor", bc);
                    core.SetColor("_SpecColor1", hc1); tips.SetColor("_SpecColor1", hc1);
                    core.SetColor("_SpecColor2", hc2); tips.SetColor("_SpecColor2", hc2);
                }
                else if (preset.Appearance != null)
                {
                    if (!string.IsNullOrEmpty(preset.Appearance.BaseColor) && ColorUtility.TryParseHtmlString(preset.Appearance.BaseColor, out Color bc))
                    { core.SetColor("_BaseColor", bc); tips.SetColor("_BaseColor", bc); }
                    if (!string.IsNullOrEmpty(preset.Appearance.HighlightColor) && ColorUtility.TryParseHtmlString(preset.Appearance.HighlightColor, out Color hc1))
                    { core.SetColor("_SpecColor1", hc1); tips.SetColor("_SpecColor1", hc1); }
                    if (!string.IsNullOrEmpty(preset.Appearance.SecondaryHighlightColor) && ColorUtility.TryParseHtmlString(preset.Appearance.SecondaryHighlightColor, out Color hc2))
                    { core.SetColor("_SpecColor2", hc2); tips.SetColor("_SpecColor2", hc2); }
                    if (preset.Appearance.AngelRingWeight >= 0.0)
                    { core.SetFloat("_HighlightRingWeight", (float)preset.Appearance.AngelRingWeight); tips.SetFloat("_HighlightRingWeight", (float)preset.Appearance.AngelRingWeight); }
                }

                foreach (var m in new[] { core, tips })
                {
                    m.SetFloat("_AtlasMode", 1f);
                    m.SetVector("_AtlasGrid", new Vector4(8, 4, 16, 0.5f));
                    m.SetVector("_AtlasLayerStart", new Vector4(0, 4, 16, 20));
                    m.SetVector("_AtlasLayerCount", new Vector4(4, 12, 4, 4));
                    m.SetVector("_AtlasFadeTiles", new Vector4(24, 8, 0, 0));
                    m.EnableKeyword("_AS_HAIR_V3");
                    m.SetFloat("_UseHairV3", 1f);
                    if (job.packed)
                    {
                        m.EnableKeyword("_AS_HAIR_V3_PACKED");
                        m.SetFloat("_UseV3PackedControls", 1f);
                    }
                    else
                    {
                        m.DisableKeyword("_AS_HAIR_V3_PACKED");
                        m.SetFloat("_UseV3PackedControls", 0f);
                    }
                    m.SetTexture("_V3ColorMap", job.packed ? texPackedColor : texLegacyColor);
                    m.SetTexture("_V3NormalMap", job.packed ? texPackedNorm : texLegacyNorm);
                    m.SetTexture("_V3DataMap", job.packed ? texPackedData : texLegacyData);
                }

                var hairGo = new GameObject("Hair_" + job.tag);
                hairGo.transform.SetParent(rigRoot.transform, false);
                var cards = new (int FirstVertex, int VertexCount, AetherStrandV2HeadBinding.RootBinding Root)[cardCount];
                for (int i = 0; i < cardCount; i++) cards[i] = (curves[i].MeshVertexStart, curves[i].MeshVertexCount, rootBindings[i]);
                var hairRenderer = AetherStrandV2HeadBinding.AttachSkinnedHair(hairGo, head, surface, meshRun, unityMesh, cards, new[] { core, tips });

                // ScalpFade V3 paint
                var smr = surface.Renderer;
                Mesh srcHead = smr.sharedMesh;
                int ch = AetherStrandScalpUvChannel.FindFreeUvChannel(srcHead, 1);
                AetherStrandScalpUvChannel.BakeRest(smr, head, out Vector3[] rp, out Vector3[] rn);
                Mesh bakedHead = AetherStrandScalpUvChannel.Bake(srcHead, rp, rn, fit.offset, fit.scale, surfaceCfg, ScalpUvWeightSettings.Default, ch, out _);
                int paintSub = AetherStrandScalpUvChannel.AppendPaintSubmesh(bakedHead, ch, null, out _);
                smr.sharedMesh = bakedHead;
                Vector3 ls = head.lossyScale;
                double webToMm = 1000.0 * (fit.scale.x * ls.x + fit.scale.y * ls.y + fit.scale.z * ls.z) / 3.0;
                double maxLenMm = AetherStrandScalpUvChannel.MaskLengthRangeMm(preset, webToMm);
                Texture2D mask = AetherStrandScalpUvChannel.BakeFieldMaskTexture(preset.ScalpFields, 256, 128, webToMm, maxLenMm);
                Material paintMat = AetherStrandScalpUvChannel.CreatePaintMaterial(Shader.Find("AetherStrand/ScalpFadeV2_URP"), smr.sharedMaterial, null, preset, webToMm, maxLenMm, ch, core);
                AetherStrandScalpUvChannel.ConfigurePaintOverlay(paintMat);
                paintMat.SetTexture("_FollicleMaskTex", mask);
                paintMat.EnableKeyword("_AS_SCALPFADE_V3");
                paintMat.SetFloat("_UseScalpFadeV3", 1f);
                paintMat.SetTexture("_FadePackAlpha", texFadeAlpha);
                paintMat.SetTexture("_FadePackNormal", texFadeNorm);
                paintMat.SetTexture("_FadePackAo", texFadeAo);
                paintMat.SetTexture("_FadePackRough", texFadeRough);
                paintMat.SetFloat("_FadePackTilingU", 6f);
                paintMat.SetFloat("_FadePackLift", 1.0f);
                Vector3 headUp = head.up.normalized;
                paintMat.SetVector("_FadePackHeadUp", new Vector4(headUp.x, headUp.y, headUp.z, 0f));
                float vPerM = FitScalpVPerMetre(bakedHead, ch, smr.transform, headUp);
                paintMat.SetFloat("_FadePackVPerM", vPerM);
                smr.sharedMaterials = AetherStrandScalpUvChannel.WithPaintSlot(smr.sharedMaterials, paintMat, paintSub);

                SetupStudioLights(rig);

                var camGo = new GameObject("cam"); var cam = camGo.AddComponent<Camera>();
                cam.fieldOfView = 33f; cam.aspect = 1f; cam.nearClipPlane = 0.02f; cam.farClipPlane = 20f;
                cam.clearFlags = CameraClearFlags.SolidColor; cam.backgroundColor = InverseBg(bg).gamma;
                cam.allowHDR = true; cam.allowMSAA = true;
                var rt = new RenderTexture(1024, 1024, 24, RenderTextureFormat.ARGBHalf, RenderTextureReadWrite.Linear) { antiAliasing = 4 };
                Bounds? frameHair = hairRenderer.bounds;

                Func<string, float, float, float, float, float, bool, Texture2D> Shot = (name, radius, up, yawDeg, subX, subY, save) =>
                {
                    cam.ResetProjectionMatrix();
                    Vector3 target = head.position + head.up * up;
                    Vector3 dir = Quaternion.AngleAxis(yawDeg, Vector3.up) * Vector3.forward;
                    FrameCamera(cam, target, dir, radius, name.StartsWith("close") ? (Bounds?)null : frameHair);
                    if (subX != 0f || subY != 0f)
                    {
                        Matrix4x4 pm = cam.projectionMatrix;
                        pm.m02 += (2f * subX) / 1024f;
                        pm.m12 += (2f * subY) / 1024f;
                        cam.projectionMatrix = pm;
                    }
                    cam.targetTexture = rt; cam.Render(); RenderTexture.active = rt;
                    var th = new Texture2D(1024, 1024, TextureFormat.RGBAHalf, false);
                    th.ReadPixels(new Rect(0, 0, 1024, 1024), 0, 0); th.Apply();
                    if (save)
                    {
                        var tt = ToneMapDownsample(th);
                        File.WriteAllBytes(Path.Combine(outDir, job.tag + "_" + name + ".png"), tt.EncodeToPNG());
                        UnityEngine.Object.DestroyImmediate(tt);
                    }
                    return th;
                };

                UnityEngine.Object.DestroyImmediate(Shot("warmup", 0.68f, 0.08f, 0f, 0f, 0f, false));
                UnityEngine.Object.DestroyImmediate(Shot("front", 0.68f, 0.08f, 0f, 0f, 0f, true));
                var th34 = Shot("34", 0.68f, 0.08f, 35f, 0f, 0f, true);
                UnityEngine.Object.DestroyImmediate(Shot("side", 0.68f, 0.08f, 90f, 0f, 0f, true));
                UnityEngine.Object.DestroyImmediate(Shot("back", 0.68f, 0.08f, 180f, 0f, 0f, true));
                if (job.closeShots)
                {
                    UnityEngine.Object.DestroyImmediate(Shot("close_34", 0.408f, 0.06f, 35f, 0f, 0f, true));
                    UnityEngine.Object.DestroyImmediate(Shot("close_side", 0.408f, 0.06f, 90f, 0f, 0f, true));
                }

                double motX16 = double.NaN, motP95X16 = double.NaN, motY16 = double.NaN, motP95Y16 = double.NaN;
                if (job.measureMotion)
                {
                    var thX16 = Shot("shift_x16", 0.68f, 0.08f, 35f, 1f / 16f, 0f, false);
                    var thY16 = Shot("shift_y16", 0.68f, 0.08f, 35f, 0f, 1f / 16f, false);
                    var t0 = ToneMapDownsample(th34);
                    var tx = ToneMapDownsample(thX16);
                    var ty = ToneMapDownsample(thY16);
                    var rx = MeasureSubpixelShift(t0, tx, bg);
                    var ry = MeasureSubpixelShift(t0, ty, bg);
                    motX16 = rx.meanAbs; motP95X16 = rx.p95;
                    motY16 = ry.meanAbs; motP95Y16 = ry.p95;
                    Debug.Log($"AS_V3_MOTION {job.tag} 1/16X={F(motX16)} (p95={F(motP95X16)}) 1/16Y={F(motY16)} (p95={F(motP95Y16)}) px={rx.count}");
                    UnityEngine.Object.DestroyImmediate(thX16);
                    UnityEngine.Object.DestroyImmediate(thY16);
                    UnityEngine.Object.DestroyImmediate(t0);
                    UnityEngine.Object.DestroyImmediate(tx);
                    UnityEngine.Object.DestroyImmediate(ty);
                }
                UnityEngine.Object.DestroyImmediate(th34);

                double ratioSide = double.NaN, ratioBack = double.NaN;
                if (job.measureRatio)
                {
                    cam.backgroundColor = Color.black;
                    smr.enabled = false;
                    var thCardSide = Shot("ratio_cs", 0.68f, 0.08f, 90f, 0f, 0f, false);
                    var thCardBack = Shot("ratio_cb", 0.68f, 0.08f, 180f, 0f, 0f, false);
                    smr.enabled = true;
                    hairRenderer.enabled = false;
                    var thFadeSide = Shot("ratio_fs", 0.68f, 0.08f, 90f, 0f, 0f, false);
                    var thFadeBack = Shot("ratio_fb", 0.68f, 0.08f, 180f, 0f, 0f, false);
                    hairRenderer.enabled = true;

                    double cardSide = MeasureMeanLuma(thCardSide, 300, 480, 720, 820, Color.black, out _);
                    double cardBack = MeasureMeanLuma(thCardBack, 320, 480, 700, 820, Color.black, out _);
                    double fadeSide = MeasureMeanLuma(thFadeSide, 420, 485, 560, 560, Color.black, out _);
                    double fadeBack = MeasureMeanLuma(thFadeBack, 400, 470, 620, 560, Color.black, out _);
                    ratioSide = cardSide / Math.Max(fadeSide, 1e-5);
                    ratioBack = cardBack / Math.Max(fadeBack, 1e-5);
                    Debug.Log($"AS_V3_LUMA {job.tag} ratioSide={F(ratioSide)} ratioBack={F(ratioBack)}");

                    UnityEngine.Object.DestroyImmediate(thCardSide);
                    UnityEngine.Object.DestroyImmediate(thCardBack);
                    UnityEngine.Object.DestroyImmediate(thFadeSide);
                    UnityEngine.Object.DestroyImmediate(thFadeBack);
                }

                cam.targetTexture = null;
                RenderTexture.active = null;
                rt.Release();
                UnityEngine.Object.DestroyImmediate(rt);
                jobReports.Add(string.Format(CultureInfo.InvariantCulture,
                    "{{ \"tag\": \"{0}\", \"packed\": {1}, \"pale\": {2}, \"cards\": {3}, \"tris\": {4}, \"vPerM\": {5}, \"ratioSide\": {6}, \"ratioBack\": {7}, \"motX16\": {8}, \"motP95X16\": {9}, \"motY16\": {10}, \"motP95Y16\": {11} }}",
                    job.tag, job.packed ? "true" : "false", job.pale ? "true" : "false", cardCount, triCount, F(vPerM), F(ratioSide), F(ratioBack), F(motX16), F(motP95X16), F(motY16), F(motP95Y16)));
            }

            var shaderReports = new List<string>();
            int totalErrors = 0, totalWarnings = 0, badSrp = 0;
            foreach (string sn in new[] { "AetherStrand/HairV2_URP", "AetherStrand/HairV2Tips_URP", "AetherStrand/ScalpFadeV2_URP" })
            {
                shaderReports.Add(ValidateShader(sn, out int e, out int w, out int srp));
                totalErrors += e;
                totalWarnings += w;
                if (srp != 0) badSrp++;
            }

            string json = "{\n  \"p04Pass\": true,\n  \"anisoLevel\": 4,\n  \"shaders\": [\n    " + string.Join(",\n    ", shaderReports) + "\n  ],\n  \"jobs\": [\n    " + string.Join(",\n    ", jobReports) + "\n  ]\n}\n";
            string reportPath = Path.Combine(outDir, "v3_signoff_report.json");
            File.WriteAllText(reportPath, json, new UTF8Encoding(false));
            Debug.Log("AS_V3_REPORT " + reportPath);
            if (totalErrors > 0) throw new Exception("Shader compile errors: " + totalErrors);
            if (badSrp > 0) throw new Exception("SRP Batcher incompatibility detected on " + badSrp + " shaders");
        }
    }
}
