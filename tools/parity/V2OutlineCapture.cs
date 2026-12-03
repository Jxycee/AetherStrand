using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using AetherStrand.V2.Editor;
using UnityEngine;
using Object = UnityEngine.Object;
using HeadFit = AetherStrand.Editor.AetherStrandHeadFit;

public static class V2OutlineCapture
{
    private const int Size = 1024;
    private static readonly string[] Views = { "front", "34", "side", "back" };
    private static readonly float[] Yaws = { 0f, 35f, 90f, 180f };

    // createStylizedBust's head and two ear groups, in head-pivot-local space, sampled with
    // tools/preview/outline.ts headLandmarkPoints and DEFAULT_HEAD_LANDMARKS. These belong
    // to the canonical web head shared by the V2 presets.
    private static readonly Vector3 Chin = new Vector3(0f, 0.012f, 0.056680f);
    private static readonly Vector3 EarTopPositive = new Vector3(0.290181f, 0.272640f, -0.053476f);
    private static readonly Vector3 EarTopNegative = new Vector3(-0.289929f, 0.272041f, -0.061491f);
    private static readonly Vector3 EarLobePositive = new Vector3(0.262323f, 0.197532f, -0.059908f);
    private static readonly Vector3 EarLobeNegative = new Vector3(-0.262323f, 0.197532f, -0.059908f);

    [Serializable]
    private sealed class Run
    {
        public string tag, landmarkSource;
        public int atlas, msaa;
        public string anisotropicFiltering;
        public View[] views;
    }

    [Serializable]
    private sealed class View
    {
        public string name, mask, silhouetteMask, landmarkImage;
        public int width, height;
        public float yawDeg;
        // Unity's CPU projection * worldToCameraMatrix, row-major. Image landmarks
        // use top-left pixel coordinates, with the origin at the outer image corner.
        public float[] worldToClip;
        public Landmarks landmarks;
    }

    [Serializable]
    private sealed class Landmarks
    {
        public Vector2 chin, earTop, earLobe, earTopL, earTopR, earLobeL, earLobeR;
    }

    /// <summary>Capture registered card, paint and silhouette masks after the normal look shots.</summary>
    public static void Capture(Renderer[] hair, Transform head, Transform avatarRoot, HeadFit.Fit fit,
        AetherStrandV2HeadBinding.HeadSurface headSurface, Camera camera, string outDir, string tag,
        Bounds? frameHair = null, IReadOnlyList<Vector3> scorerFitPoints = null)
    {
        var filtering = QualitySettings.anisotropicFiltering;
        Debug.Log("V2OUTLINE " + tag + ": QualitySettings.anisotropicFiltering=" + filtering);
        if (filtering != AnisotropicFiltering.ForceEnable)
            throw new InvalidOperationException("V2 outline capture requires QualitySettings.anisotropicFiltering=ForceEnable.");
        var hairSet = new HashSet<Renderer>(hair);
        if (hairSet.Count == 0) throw new ArgumentException("Supply at least one V2 hair renderer.", nameof(hair));
        var markerShader = Shader.Find("Hidden/AetherStrand/ScalpMarker");
        if (markerShader == null)
            throw new InvalidOperationException("Hidden/AetherStrand/ScalpMarker not imported (copy tools/parity/ScalpMarker.shader into Assets/Parity).");
        var originals = new Dictionary<Renderer, Material[]>();
        var cards = new Dictionary<Renderer, Material[]>();
        var avatarBlack = new Dictionary<Renderer, Material[]>();
        var avatarPaint = new Dictionary<Renderer, Material[]>();
        var avatarShape = new Dictionary<Renderer, Material[]>();
        var cardCopies = new Dictionary<Material, Material>();
        var paintCopies = new Dictionary<Material, Material>();
        var hidden = new List<Renderer>();
        var previousActive = RenderTexture.active;
        var previousTarget = camera.targetTexture;
        var previousBackground = camera.backgroundColor;
        var previousClearFlags = camera.clearFlags;
        var previousPosition = camera.transform.position;
        var previousRotation = camera.transform.rotation;
        if (previousTarget == null) throw new ArgumentException("Supply the look camera after its shots.", nameof(camera));
        int atlas = -1;
        foreach (var renderer in hairSet)
        foreach (var material in renderer.sharedMaterials)
        {
            int mode = material != null && material.HasProperty("_AtlasMode") ? Mathf.RoundToInt(material.GetFloat("_AtlasMode")) : -1;
            if (mode < 0 || (atlas >= 0 && mode != atlas)) throw new InvalidOperationException("Capture card materials disagree on atlas mode.");
            atlas = mode;
        }

        bool measured = TryMeasureLandmarks(headSurface?.RestVertices, fit, out HeadPoints points);
        if (!measured)
        {
            Debug.LogWarning("V2OUTLINE " + tag + ": couldn't measure the avatar chin and both ears; using fitted web-bust landmarks.");
            Vector3 Fit(Vector3 v) => AetherStrandV2HeadBinding.WebToHead(fit, v);
            points = new HeadPoints
            {
                Chin = Fit(Chin), TopA = Fit(EarTopPositive), TopB = Fit(EarTopNegative),
                LobeA = Fit(EarLobePositive), LobeB = Fit(EarLobeNegative),
            };
        }
        else Debug.Log("V2OUTLINE " + tag + ": using avatar mesh chin and ear landmarks.");

        RenderTexture target = null;
        Texture2D readback = null, shadedReadback = null;
        Material black = null, white = null;
        try
        {
            // Marker defaults use no vertex color and write depth at zero offset.
            black = new Material(markerShader);
            black.SetColor("_Color", Color.black);
            white = new Material(black);
            white.SetColor("_Color", Color.white);
            foreach (var renderer in hairSet)
            {
                if (renderer == null || !renderer.enabled || renderer.forceRenderingOff ||
                    !renderer.gameObject.activeInHierarchy)
                    throw new ArgumentException("Supply visible V2 hair renderers.", nameof(hair));

                var materials = renderer.sharedMaterials;
                originals.Add(renderer, materials);
                var slots = new Material[materials.Length];
                for (int i = 0; i < slots.Length; i++)
                {
                    var source = materials[i];
                    if (source == null || !source.HasProperty("_HairDebugView"))
                        throw new ArgumentException("Outline capture requires V2 card materials.", nameof(hair));
                    slots[i] = DebugMaterial(source, cardCopies, "_HairDebugView");
                }
                cards.Add(renderer, slots);
            }
            foreach (var renderer in Object.FindObjectsByType<Renderer>())
            {
                if (hairSet.Contains(renderer) || renderer.forceRenderingOff || !renderer.enabled) continue;
                if (!renderer.transform.IsChildOf(avatarRoot))
                {
                    hidden.Add(renderer);
                    renderer.forceRenderingOff = true;
                    continue;
                }

                var materials = renderer.sharedMaterials;
                originals.Add(renderer, materials);
                var blackSlots = new Material[materials.Length];
                var paintSlots = new Material[materials.Length];
                var shapeSlots = new Material[materials.Length];
                var shapeMaterial = headSurface == null || renderer == headSurface.Renderer ? white : black;
                for (int i = 0; i < materials.Length; i++)
                {
                    var source = materials[i];
                    blackSlots[i] = black;
                    shapeSlots[i] = shapeMaterial;
                    // In overlay mode the original skin slots supply depth and the paint retains
                    // ZTest Equal. In replace mode the paint supplies its own depth.
                    paintSlots[i] = source != null && source.HasProperty("_PaintDebugView")
                        ? DebugMaterial(source, paintCopies, "_PaintDebugView") : black;
                }
                avatarBlack.Add(renderer, blackSlots);
                avatarPaint.Add(renderer, paintSlots);
                avatarShape.Add(renderer, shapeSlots);
            }

            int samples = camera.allowMSAA ? previousTarget.antiAliasing : 1;
            target = RenderTexture.GetTemporary(Size, Size, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.Linear, samples);
            readback = new Texture2D(Size, Size, TextureFormat.RGBA32, false, true);
            shadedReadback = new Texture2D(previousTarget.width, previousTarget.height, TextureFormat.RGBAHalf, false, true);
            Directory.CreateDirectory(outDir);
            if (scorerFitPoints != null)
                ExportScorerHead(outDir, tag, head, headSurface, scorerFitPoints, originals, hairSet);
            string manifest = Path.Combine(outDir, tag + "_outline.json");
            File.Delete(manifest);
            var run = new Run
            {
                tag = tag, landmarkSource = measured ? "avatar-mesh" : "web-bust-fallback",
                atlas = atlas, msaa = samples, anisotropicFiltering = filtering.ToString(),
                views = new View[Views.Length],
            };
            // One framing distance for every view: the gate registers all views with one head scale (taken from the
            // bilateral views), so a view that backed off on its own (a fringe jutting past the side frame) drew the head
            // smaller than that scale and scored against a misregistered reference.
            float radius = 0f;
            for (int i = 0; i < Views.Length; i++) radius = Mathf.Max(radius, PlaceRadius(camera, head, avatarRoot, Yaws[i], frameHair));
            for (int i = 0; i < Views.Length; i++)
            {
                Place(camera, head, avatarRoot, Yaws[i], radius);
                string stem = tag + "_outline_" + Views[i];
                var view = new View
                {
                    name = Views[i], yawDeg = Yaws[i], width = Size, height = Size,
                    mask = stem + ".png", silhouetteMask = stem + "_silhouette.png",
                    landmarkImage = stem + "_landmarks.png",
                    worldToClip = WorldToClip(camera), landmarks = ProjectLandmarks(camera, head, points),
                };

                SetMaterials(originals);
                camera.clearFlags = previousClearFlags;
                camera.backgroundColor = previousBackground;
                Render(camera, previousTarget, shadedReadback);
                SaveLandmarkImage(Path.Combine(outDir, view.landmarkImage), shadedReadback, view);

                camera.clearFlags = CameraClearFlags.SolidColor;
                camera.backgroundColor = Color.black;
                SetMaterials(cards);
                SetMaterials(avatarBlack);
                if (i == 0)
                {
                    camera.targetTexture = target;
                    camera.Render(); // Warm the mask material variants before saving the first view.
                }
                Render(camera, target, readback);
                Color32[] cardPixels = readback.GetPixels32();
                Color32[] paintPixels = null;
                if (paintCopies.Count > 0)
                {
                    // Measure paint independently. Blended card tips and sub-threshold paint
                    // must not add up to coverage when neither passes 50% on its own.
                    foreach (var renderer in hairSet) renderer.forceRenderingOff = true;
                    SetMaterials(avatarPaint);
                    Render(camera, target, readback);
                    paintPixels = readback.GetPixels32();
                    foreach (var renderer in hairSet) renderer.forceRenderingOff = false;
                }
                if (scorerFitPoints != null)
                {
                    SaveMask(Path.Combine(outDir, stem + "_cards.png"), readback, (Color32[])cardPixels.Clone());
                    if (paintPixels != null)
                        SaveMask(Path.Combine(outDir, stem + "_paint.png"), readback, (Color32[])paintPixels.Clone());
                }
                SaveMask(Path.Combine(outDir, view.mask), readback, cardPixels, paintPixels);

                SetMaterials(avatarShape);
                Render(camera, target, readback);
                SaveMask(Path.Combine(outDir, view.silhouetteMask), readback, readback.GetPixels32());
                run.views[i] = view;
            }
            File.WriteAllText(manifest, JsonUtility.ToJson(run, true));
        }
        finally
        {
            foreach (var renderer in hidden) renderer.forceRenderingOff = false;
            // Every hair renderer was visible before any mask pass toggled its visibility.
            foreach (var renderer in cards.Keys) renderer.forceRenderingOff = false;
            SetMaterials(originals);
            foreach (var material in cardCopies.Values) Object.DestroyImmediate(material);
            foreach (var material in paintCopies.Values) Object.DestroyImmediate(material);
            if (black != null) Object.DestroyImmediate(black);
            if (white != null) Object.DestroyImmediate(white);
            camera.transform.SetPositionAndRotation(previousPosition, previousRotation);
            camera.targetTexture = previousTarget;
            camera.backgroundColor = previousBackground;
            camera.clearFlags = previousClearFlags;
            RenderTexture.active = previousActive;
            if (target != null) RenderTexture.ReleaseTemporary(target);
            if (readback != null) Object.DestroyImmediate(readback);
            if (shadedReadback != null) Object.DestroyImmediate(shadedReadback);
        }
    }

    // Write the binding surface separately from the geometry that actually supplies occlusion in the mask pass.
    // The little-endian stream stores the fit samples and the render vertices, UVs and triangles in draw groups.
    private static void ExportScorerHead(string outDir, string tag, Transform head,
        AetherStrandV2HeadBinding.HeadSurface surface, IReadOnlyList<Vector3> fitPoints,
        Dictionary<Renderer, Material[]> renderers, HashSet<Renderer> hair)
    {
        using (var obj = new StreamWriter(Path.Combine(outDir, tag + "_tobin_rest.obj"), false, new UTF8Encoding(false)))
        {
            obj.WriteLine("# Tobin, neutral head-bone space, in metres");
            foreach (Vector3 p in surface.RestVertices)
                obj.WriteLine(string.Format(CultureInfo.InvariantCulture, "v {0:R} {1:R} {2:R}", p.x, p.y, p.z));
            int[] indices = surface.Triangles;
            for (int i = 0; i < indices.Length; i += 3)
                obj.WriteLine(string.Format(CultureInfo.InvariantCulture, "f {0} {1} {2}", indices[i] + 1, indices[i + 1] + 1, indices[i + 2] + 1));
        }

        using var output = new BinaryWriter(File.Create(Path.Combine(outDir, tag + "_tobin_render.bin")));
        void Vector(Vector3 p) { output.Write(p.x); output.Write(p.y); output.Write(p.z); }
        output.Write(1);
        output.Write(surface.WindingSign);
        Matrix4x4 headToWorld = head.localToWorldMatrix;
        for (int row = 0; row < 4; row++)
        for (int column = 0; column < 4; column++)
            output.Write(headToWorld[row, column]);
        output.Write(fitPoints.Count);
        foreach (Vector3 p in fitPoints) Vector(p);

        var draws = new List<Renderer>();
        foreach (var renderer in renderers.Keys)
            if (!hair.Contains(renderer) && (renderer is SkinnedMeshRenderer || renderer.GetComponent<MeshFilter>() != null))
                draws.Add(renderer);
        draws.Sort((a, b) => string.CompareOrdinal(RendererPath(a.transform), RendererPath(b.transform)));
        output.Write(draws.Count);
        var scratch = new Mesh();
        try
        {
            foreach (var renderer in draws)
            {
                Mesh source;
                Vector3[] positions;
                if (renderer is SkinnedMeshRenderer skinned)
                {
                    source = skinned.sharedMesh;
                    scratch.Clear();
                    skinned.BakeMesh(scratch, false);
                    positions = scratch.vertices;
                }
                else
                {
                    source = renderer.GetComponent<MeshFilter>().sharedMesh;
                    positions = source.vertices;
                }

                bool isHead = renderer == surface.Renderer;
                Material[] materials = renderers[renderer];
                Material paint = Array.Find(materials, material => material != null && material.HasProperty("_PaintDebugView"));
                var scalp = new List<Vector3>();
                if (paint != null)
                {
                    int channel = 1;
                    for (int ch = 2; ch <= 7; ch++)
                        if (paint.IsKeywordEnabled("_SCALPUV_UV" + ch)) channel = ch;
                    source.GetUVs(channel, scalp);
                    if (scalp.Count != positions.Length) throw new InvalidDataException("Scorer scalp UV count differs from positions.");
                }
                Vector2[] skin = source.uv;
                output.Write(isHead);
                output.Write(positions.Length);
                for (int i = 0; i < positions.Length; i++)
                {
                    Vector(renderer.transform.TransformPoint(positions[i]));
                    Vector(paint == null ? Vector3.zero : scalp[i]);
                    Vector2 uv = skin.Length == positions.Length ? skin[i] : Vector2.zero;
                    output.Write(uv.x); output.Write(uv.y);
                }
                output.Write(source.subMeshCount);
                for (int submesh = 0; submesh < source.subMeshCount; submesh++)
                {
                    bool painted = paint != null && materials[Math.Min(submesh, materials.Length - 1)] == paint;
                    output.Write(painted);
                    int[] indices = source.GetTriangles(submesh);
                    output.Write(indices.Length);
                    foreach (int index in indices) output.Write(index);
                }
            }
        }
        finally { Object.DestroyImmediate(scratch); }
    }

    private static string RendererPath(Transform transform) =>
        transform.parent == null ? transform.name : RendererPath(transform.parent) + "/" + transform.name;

    private static Material DebugMaterial(Material source, Dictionary<Material, Material> copies, string property)
    {
        if (copies.TryGetValue(source, out Material material)) return material;
        material = new Material(source);
        // Cards return flat white. Paint view 22 returns coverage x (1 - lodBlend).
        // Disable the baked distance fallback on this diagnostic copy to read raw paint coverage.
        material.SetFloat(property, 22f);
        if (property == "_PaintDebugView" && material.HasProperty("_UseBakedFallback"))
            material.SetFloat("_UseBakedFallback", 0f);
        copies.Add(source, material);
        return material;
    }

    private static void SetMaterials(Dictionary<Renderer, Material[]> materials)
    {
        foreach (var pair in materials) pair.Key.sharedMaterials = pair.Value;
    }

    private static void Render(Camera camera, RenderTexture target, Texture2D readback)
    {
        camera.targetTexture = target;
        camera.Render();
        RenderTexture.active = target;
        readback.ReadPixels(new Rect(0, 0, target.width, target.height), 0, 0, false);
    }

    private static void SaveMask(string path, Texture2D readback, Color32[] pixels, Color32[] paint = null)
    {
        // The 50% linear threshold intentionally excludes blended tips below 50% coverage.
        for (int i = 0; i < pixels.Length; i++)
        {
            byte value = pixels[i].r >= 128 || (paint != null && paint[i].r >= 128) ? (byte)255 : (byte)0;
            pixels[i] = new Color32(value, value, value, 255);
        }
        readback.SetPixels32(pixels);
        readback.Apply(false);
        File.WriteAllBytes(path, readback.EncodeToPNG());
    }

    private static void SaveLandmarkImage(string path, Texture2D shaded, View view)
    {
        var image = ParityRender.ToneMapDownsample(shaded, Color.black);
        try
        {
            void Dot(Vector2 pixel, Color color)
            {
                int x = Mathf.FloorToInt(pixel.x * image.width / view.width);
                int y = image.height - 1 - Mathf.FloorToInt(pixel.y * image.height / view.height);
                for (int dy = -5; dy <= 5; dy++)
                for (int dx = -5; dx <= 5; dx++)
                {
                    int d2 = dx * dx + dy * dy;
                    if (d2 <= 25 && x + dx >= 0 && x + dx < image.width && y + dy >= 0 && y + dy < image.height)
                        image.SetPixel(x + dx, y + dy, d2 > 9 ? Color.black : color);
                }
            }
            var lm = view.landmarks;
            Dot(lm.chin, Color.cyan);
            if (view.name == "34" || view.name == "side")
            {
                Dot(lm.earTop, Color.yellow);
                Dot(lm.earLobe, Color.green);
            }
            else
            {
                Dot(lm.earTopL, Color.yellow);
                Dot(lm.earTopR, Color.yellow);
                Dot(lm.earLobeL, Color.green);
                Dot(lm.earLobeR, Color.green);
            }
            image.Apply(false);
            File.WriteAllBytes(path, image.EncodeToPNG());
        }
        finally
        {
            Object.DestroyImmediate(image);
        }
    }

    /// <summary>The distance <see cref="Frame"/> picks for this view (0.68 unless the hair bounds need more).</summary>
    private static float PlaceRadius(Camera camera, Transform head, Transform avatarRoot, float yaw, Bounds? frameHair)
    {
        Vector3 aim = head.position + head.up * 0.08f;
        Vector3 direction = Quaternion.AngleAxis(yaw, Vector3.up) * avatarRoot.forward;
        return Frame(camera, aim, direction, 0.68f, frameHair);
    }

    private static void Place(Camera camera, Transform head, Transform avatarRoot, float yaw, float radius)
    {
        Vector3 aim = head.position + head.up * 0.08f;
        Vector3 direction = Quaternion.AngleAxis(yaw, Vector3.up) * avatarRoot.forward;
        PlaceAt(camera, aim, direction, radius);
    }

    /// <summary>
    /// Places a head shot: camera 8 deg above, looking down at <paramref name="aim"/> from <paramref name="radius"/>
    /// along <paramref name="direction"/>. When any corner of <paramref name="hair"/>'s bounds projects outside that frame
    /// (long hair), the shot backs off along the same line (same aim, same angle) until all 8 corners project inside the
    /// viewport with a 5% margin (through the real camera, so pitch, perspective and aspect count); hair that fits keeps the
    /// fixed shot unchanged. Returns the distance it placed the camera at.
    /// </summary>
    public static float Frame(Camera camera, Vector3 aim, Vector3 direction, float radius, Bounds? hair)
    {
        PlaceAt(camera, aim, direction, radius);
        if (!hair.HasValue) return radius;
        Bounds b = hair.Value;
        // Trigger and fit both project the bounds' corners through the real camera. A world-extent test (horizontal
        // box diagonal against the frame half-height) reframed the undercut (og3); this one leaves it at the
        // harness pose (og4 byte-identical to og2) and only moves long hair. The aim stays on the head: re-aiming
        // at the bounds' centre tilted the view up at the head (hime3: the 3/4 crown read low against the reference).
        // Backing off along the same line keeps the reference angle; the head is just smaller in the frame.
        const float margin = 0.05f;
        if (MaxViewportExtent(camera, b) <= 0.5f - margin) return radius;
        // Extent from the viewport centre scales about 1/distance; a few passes settle perspective.
        for (int pass = 0; pass < 8; pass++)
        {
            PlaceAt(camera, aim, direction, radius);
            float extent = MaxViewportExtent(camera, b);
            if (extent <= 0.5f - margin && extent > 0.5f - 2f * margin) break;
            radius *= float.IsInfinity(extent) ? 2f : extent / (0.5f - 1.5f * margin);
        }
        PlaceAt(camera, aim, direction, radius);
        if (MaxViewportExtent(camera, b) > 0.5f - margin * 0.5f)
            Debug.LogWarning("V2OUTLINE frame: hair bounds still touch the viewport edge");
        return radius;
    }

    private static void PlaceAt(Camera camera, Vector3 aim, Vector3 direction, float radius)
    {
        float pitch = 8f * Mathf.Deg2Rad;
        camera.transform.position = aim + (direction * Mathf.Cos(pitch) + Vector3.up * Mathf.Sin(pitch)) * radius;
        camera.transform.LookAt(aim);
    }

    private static float MaxViewportExtent(Camera camera, Bounds b)
    {
        float extent = 0f;
        for (int k = 0; k < 8; k++)
        {
            var corner = new Vector3((k & 1) == 0 ? b.min.x : b.max.x, (k & 2) == 0 ? b.min.y : b.max.y, (k & 4) == 0 ? b.min.z : b.max.z);
            Vector3 v = camera.WorldToViewportPoint(corner);
            if (v.z <= 0f) return float.PositiveInfinity;
            extent = Mathf.Max(extent, Mathf.Abs(v.x - 0.5f), Mathf.Abs(v.y - 0.5f));
        }
        return extent;
    }

    private static float[] WorldToClip(Camera camera)
    {
        Matrix4x4 matrix = camera.projectionMatrix * camera.worldToCameraMatrix;
        var values = new float[16];
        for (int row = 0; row < 4; row++)
        for (int column = 0; column < 4; column++)
            values[4 * row + column] = matrix[row, column];
        return values;
    }

    private struct HeadPoints
    {
        public Vector3 Chin, TopA, TopB, LobeA, LobeB;
    }

    private static bool TryMeasureLandmarks(Vector3[] vertices, HeadFit.Fit fit, out HeadPoints points)
    {
        points = default;
        if (vertices == null || vertices.Length == 0) return false;
        float chinY = fit.chinY, height = fit.height;
        float centerX = fit.offset.x, centerZ = fit.offset.z;
        if (!(height > 0f && fit.width > 0f && fit.depth > 0f)) return false;

        // Restrict the search to the front midline by the lower jaw, away from the neck.
        float lowest = float.PositiveInfinity;
        foreach (var p in vertices)
        {
            if (Mathf.Abs(p.x - centerX) > fit.width * 0.05f || p.z < centerZ + fit.depth * 0.16f ||
                p.y < chinY - height * 0.02f || p.y > chinY + height * 0.22f || p.y >= lowest)
                continue;
            lowest = p.y;
            points.Chin = p;
        }
        return float.IsFinite(lowest) &&
            TryMeasureEar(vertices, fit, 1f, out points.TopA, out points.LobeA) &&
            TryMeasureEar(vertices, fit, -1f, out points.TopB, out points.LobeB);
    }

    private static bool TryMeasureEar(Vector3[] vertices, HeadFit.Fit fit, float side, out Vector3 top, out Vector3 lobe)
    {
        top = lobe = default;
        float X(Vector3 p) => (p.x - fit.offset.x) * side;
        float Y(Vector3 p) => (p.y - fit.chinY) / fit.height;
        bool InEarBand(Vector3 p) => Y(p) >= 0.22f && Y(p) <= 0.76f &&
            Mathf.Abs(p.z - fit.offset.z) <= fit.depth * 0.31f;
        float cranium = 0f, peak = 0f;
        foreach (var p in vertices)
        {
            if (Y(p) >= 0.68f) cranium = Mathf.Max(cranium, X(p));
            if (InEarBand(p)) peak = Mathf.Max(peak, X(p));
        }

        // Require a lateral protrusion past the upper cranium before trusting the extrema.
        if (cranium <= 0f || peak < cranium * 1.04f) return false;
        float edge = Mathf.Max(cranium * 1.02f, peak * 0.89f);
        int count = 0;
        foreach (var p in vertices)
        {
            if (!InEarBand(p) || X(p) < edge) continue;
            if (count == 0 || p.y > top.y) top = p;
            if (count == 0 || p.y < lobe.y) lobe = p;
            count++;
        }
        return count >= 3 && top.y - lobe.y >= fit.height * 0.06f;
    }

    private static Landmarks ProjectLandmarks(Camera camera, Transform head, HeadPoints points)
    {
        Vector3 Project(Vector3 local)
        {
            Vector3 p = camera.WorldToViewportPoint(head.TransformPoint(local));
            return new Vector3(p.x * Size, (1f - p.y) * Size, p.z);
        }

        Vector3 topA = Project(points.TopA), topB = Project(points.TopB);
        Vector3 lobeA = Project(points.LobeA), lobeB = Project(points.LobeB);
        bool aNear = topA.z + lobeA.z < topB.z + lobeB.z;
        bool aLeft = topA.x + lobeA.x < topB.x + lobeB.x;
        return new Landmarks
        {
            chin = Project(points.Chin),
            earTop = aNear ? topA : topB,
            earLobe = aNear ? lobeA : lobeB,
            earTopL = aLeft ? topA : topB,
            earTopR = aLeft ? topB : topA,
            earLobeL = aLeft ? lobeA : lobeB,
            earLobeR = aLeft ? lobeB : lobeA,
        };
    }
}
