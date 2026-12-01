using System;
using System.Collections.Generic;
using System.IO;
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
        public string tag;
        public View[] views;
    }

    [Serializable]
    private sealed class View
    {
        public string name, mask;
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

    /// <summary>Capture visible cards on the look camera, using the avatar as a black depth occluder.</summary>
    public static void Capture(Renderer[] hair, Transform head, Transform avatarRoot, HeadFit.Fit fit,
        Camera camera, string outDir, string tag)
    {
        var hairSet = new HashSet<Renderer>(hair);
        if (hairSet.Count == 0) throw new ArgumentException("Supply at least one V2 hair renderer.", nameof(hair));
        var markerShader = Shader.Find("Hidden/AetherStrand/ScalpMarker");
        if (markerShader == null)
            throw new InvalidOperationException("Hidden/AetherStrand/ScalpMarker not imported (copy tools/parity/ScalpMarker.shader into Assets/Parity).");
        var originals = new Dictionary<Renderer, Material[]>();
        var whiteMaterials = new Dictionary<Material, Material>();
        var hidden = new List<Renderer>();
        var previousActive = RenderTexture.active;
        var previousTarget = camera.targetTexture;
        var previousBackground = camera.backgroundColor;
        var previousClearFlags = camera.clearFlags;
        var previousPosition = camera.transform.position;
        var previousRotation = camera.transform.rotation;
        RenderTexture target = null;
        Texture2D readback = null;
        Material blackOccluder = null;
        try
        {
            // Reuse the look harness's opaque marker shader at the avatar's true depth.
            blackOccluder = new Material(markerShader);
            blackOccluder.SetColor("_Color", Color.black);
            blackOccluder.SetFloat("_UseVC", 0f);
            blackOccluder.SetFloat("_OffsetFactor", 0f);
            blackOccluder.SetFloat("_OffsetUnits", 0f);
            foreach (var renderer in hairSet)
            {
                if (renderer == null || !renderer.enabled || renderer.forceRenderingOff ||
                    !renderer.gameObject.activeInHierarchy)
                    throw new ArgumentException("Supply visible V2 hair renderers.", nameof(hair));

                var materials = renderer.sharedMaterials;
                originals.Add(renderer, materials);
                var white = new Material[materials.Length];
                for (int i = 0; i < materials.Length; i++)
                {
                    var source = materials[i];
                    if (source == null || !source.HasProperty("_HairDebugView"))
                        throw new ArgumentException("Outline capture requires V2 card materials.", nameof(hair));
                    if (!whiteMaterials.TryGetValue(source, out var copy))
                    {
                        copy = new Material(source);
                        whiteMaterials.Add(source, copy);
                        // The existing flat-white debug mode keeps the card shader's alpha/depth passes.
                        copy.SetFloat("_HairDebugView", 22f);
                    }
                    white[i] = copy;
                }
                renderer.sharedMaterials = white;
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
                // Replace every slot, including the AET-52 paint overlay when present.
                for (int i = 0; i < blackSlots.Length; i++) blackSlots[i] = blackOccluder;
                renderer.sharedMaterials = blackSlots;
            }

            // Render visible cards against black. Thresholding linear coverage at 50%
            // intentionally excludes blended tips below 50% coverage.
            int samples = camera.allowMSAA && previousTarget != null ? previousTarget.antiAliasing : 1;
            target = RenderTexture.GetTemporary(Size, Size, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.Linear, samples);
            readback = new Texture2D(Size, Size, TextureFormat.RGBA32, false, true);
            camera.targetTexture = target;
            camera.clearFlags = CameraClearFlags.SolidColor;
            camera.backgroundColor = Color.black;
            Directory.CreateDirectory(outDir);
            string manifest = Path.Combine(outDir, tag + "_outline.json");
            File.Delete(manifest);
            var run = new Run { tag = tag, views = new View[Views.Length] };
            for (int i = 0; i < Views.Length; i++)
            {
                Place(camera, head, avatarRoot, Yaws[i]);
                var view = new View
                {
                    name = Views[i],
                    yawDeg = Yaws[i],
                    width = Size,
                    height = Size,
                    mask = tag + "_outline_" + Views[i] + ".png",
                    worldToClip = WorldToClip(camera),
                    landmarks = ProjectLandmarks(camera, head, fit),
                };
                if (i == 0) camera.Render(); // Warm the capture target before saving the first view.
                camera.Render();
                RenderTexture.active = target;
                readback.ReadPixels(new Rect(0, 0, Size, Size), 0, 0, false);
                Color32[] pixels = readback.GetPixels32();
                for (int p = 0; p < pixels.Length; p++)
                {
                    byte value = pixels[p].r >= 128 ? (byte)255 : (byte)0;
                    pixels[p] = new Color32(value, value, value, 255);
                }
                readback.SetPixels32(pixels);
                readback.Apply(false);
                File.WriteAllBytes(Path.Combine(outDir, view.mask), readback.EncodeToPNG());
                run.views[i] = view;
            }
            File.WriteAllText(manifest, JsonUtility.ToJson(run, true));
        }
        finally
        {
            foreach (var renderer in hidden) renderer.forceRenderingOff = false;
            foreach (var pair in originals) pair.Key.sharedMaterials = pair.Value;
            foreach (var material in whiteMaterials.Values) Object.DestroyImmediate(material);
            if (blackOccluder != null) Object.DestroyImmediate(blackOccluder);
            camera.transform.SetPositionAndRotation(previousPosition, previousRotation);
            camera.targetTexture = previousTarget;
            camera.backgroundColor = previousBackground;
            camera.clearFlags = previousClearFlags;
            RenderTexture.active = previousActive;
            if (target != null) RenderTexture.ReleaseTemporary(target);
            if (readback != null) Object.DestroyImmediate(readback);
        }
    }

    private static void Place(Camera camera, Transform head, Transform avatarRoot, float yaw)
    {
        Vector3 aim = head.position + head.up * 0.08f;
        Vector3 direction = Quaternion.AngleAxis(yaw, Vector3.up) * avatarRoot.forward;
        float pitch = 8f * Mathf.Deg2Rad;
        camera.transform.position = aim + (direction * Mathf.Cos(pitch) + Vector3.up * Mathf.Sin(pitch)) * 0.68f;
        camera.transform.LookAt(aim);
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

    private static Landmarks ProjectLandmarks(Camera camera, Transform head, HeadFit.Fit fit)
    {
        Vector3 Project(Vector3 web)
        {
            Vector3 world = head.TransformPoint(AetherStrandV2HeadBinding.WebToHead(fit, web));
            Vector3 p = camera.WorldToViewportPoint(world);
            return new Vector3(p.x * Size, (1f - p.y) * Size, p.z);
        }

        Vector3 topA = Project(EarTopPositive), topB = Project(EarTopNegative);
        Vector3 lobeA = Project(EarLobePositive), lobeB = Project(EarLobeNegative);
        bool aNear = topA.z + lobeA.z < topB.z + lobeB.z;
        bool aLeft = topA.x + lobeA.x < topB.x + lobeB.x;
        return new Landmarks
        {
            chin = Project(Chin),
            earTop = aNear ? topA : topB,
            earLobe = aNear ? lobeA : lobeB,
            earTopL = aLeft ? topA : topB,
            earTopR = aLeft ? topB : topA,
            earLobeL = aLeft ? lobeA : lobeB,
            earLobeR = aLeft ? lobeB : lobeA,
        };
    }
}
