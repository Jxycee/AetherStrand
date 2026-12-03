# Explicit guide tools

The compiler accepts an optional root `useLockGuides` flag and `lockGuides` block. An explicit false disables it. With a block and no flag, TS and native JsonUtility enable it. Old inputs without the block use the unchanged field path.

```json
{
  "useLockGuides": true,
  "lockGuides": {
    "version": 1,
    "space": "headFrame",
    "layerThickness": 0.004,
    "samplesPerSpan": 4,
    "interpolationGuides": 3,
    "interpolateHairline": true,
    "guides": [{
      "id": "fringe_left_1",
      "zone": "fringe",
      "root": {"u": 0.45, "v": 0.58},
      "points": [
        {"x": -0.05, "y": 0.62, "z": 0.22},
        {"x": -0.05, "y": 0.69, "z": 0.20},
        {"x": -0.04, "y": 0.76, "z": 0.12},
        {"x": -0.03, "y": 0.74, "z": 0.05}
      ],
      "layer": 2,
      "width": [0.065, 0.058, 0],
      "thickness": 0.12,
      "tip": {"shape": "point"},
      "strands": 1
    }]
  }
}
```

Merge this block into a complete V2 preset. Coordinates and widths are canonical preset units. `points[0]` is anchored to the scalp UV on binding; the rest of the path translates by the root correction. A point tip requires a zero final width. A blunt tip permits a positive final width, but the chosen atlas alpha still affects the visible end. Split tips currently need further authoring support; `split` is rejected. IDs must be unique and stable. Consecutive coincident controls are rejected because they have no tangent. There is no count or control-point cap tied to a style.

`samplesPerSpan` and `interpolationGuides` default to 4 and 3. Other displayed fields should be authored explicitly. Layers set continuous minimum head clearance; this does not itself prove the absence of every inter-card crossing. `interpolateHairline` defaults off and preserves row widths/roots while adopting guide flow. Fine fade rows remain a separate path.

```powershell
node --import tsx tools/v2-diagnostics/validateLockGuides.ts profile.json work/guide-report.json
node --import tsx tools/v2-diagnostics/makeGuideProofs.ts
node --import tsx tools/v2-diagnostics/makeGuideProfiles.ts
```

The last two commands generate separate experimental studies under `work/guide-authoring/`; they do not overwrite shipped styles. The complete proof/profile copies in the Unity package are explicitly named as studies. Validation prints data errors, authored-guide turns and displacement, raw collision/push counts, and a coarse geometric support report with uncovered UV samples. It is not a hairstyle acceptance score.

For mesh-assisted placement, provide a hair-only OBJ aligned to canonical `headFrame` coordinates, or provide a neutral head-metric mesh and its explicit `HeadFit` JSON. Do not guess Tripo mesh units or orientation. Flow and guide identity come from the agent's existing strokes; the tool projects controls to the surface and offsets them along the normal. Root anchors stay on the real scalp.

```powershell
node --import tsx tools/v2-diagnostics/snapGuidesToProxy.ts --preset profile.json --proxy hair.obj --proxy-space headFrame --offset 0.001 --out work/snapped.json
node --import tsx tools/v2-diagnostics/snapGuidesToProxy.ts --preset profile.json --proxy neutral-hair.obj --proxy-space headMetric --fit head-fit.json --out work/snapped.json
node --import tsx tools/v2-diagnostics/validateLockGuides.ts work/snapped.json work/snapped-validation.json
```

The snap report records each control movement and the compiled curves' residual from the proxy. `--projection outward` uses the outermost hit along the real-head normal, with a reported nearest-surface fallback if the ray misses. This helps when a stroke starts inside a thick clump and its nearest surface is the underside. Root-to-surface transitions and spline interpolation may remain off the proxy; card edges are not projected by this authoring tool. Inspect those residuals, the head-clearance report and actual renders. It refuses accidental in-place overwrite unless `--replace` is explicit. `--winding -1` handles reversed surface orientation. No generation service or credits are involved.

Local source intake, without service calls:

```powershell
node tools/v2-diagnostics/unpackProxyGlb.mjs owned-model.glb work/proxy
node --import tsx tools/v2-diagnostics/previewProxy.ts work/proxy/proxy-data.json texture.png work/proxy/axes.png
node --import tsx tools/v2-diagnostics/extractDarkProxyRegion.ts work/proxy/proxy-data.json texture.png work/hair-region --min-y 0.07 --seed-y 0.30 --max-luma 0.25
node --import tsx tools/v2-diagnostics/renderProxyViews.ts work/hair-region/proxy-data.json work/hair-region/geometry.png
```

The GLB intake handles one static triangle primitive with embedded texture and meshopt compression; it rejects scene transforms/rigs rather than guessing. JPEG texture can be losslessly decoded to PNG with ordinary image tools for analysis. `previewProxy` inspects source axes and UV orientation. The solid geometry renderer currently uses the inspected example's +X front/+Y up convention, so adjust its view mapping for another source convention. Region extraction is a mask-assisted selection, not semantic hair segmentation; inspect nape/collar boundaries. Source assets stay in ignored work storage. No source texture or character mesh is silently shipped with the compiler.

Native schema verification is `V2GuideJsonCheck.Run`, using the existing snapshot runner with both guide/real-head JSON check scripts listed. The generic compiler path is mirrored in `AetherStrandLockGuides.cs`; parity runs against the normal production compiler and every LOD, not a separate preview implementation.
