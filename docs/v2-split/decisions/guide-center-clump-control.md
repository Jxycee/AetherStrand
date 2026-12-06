# Center-clump coverage control — Dec 6, WIP

## Confirmed diagnosis

The opaque-atlas diagnostic preserves every triangle and the exact frozen marker. It changes only a return object in a disposable raster copy, with exact original-count equality checked for all twelve seed/views and the owning source/inventory unchanged. The all-one atlas is an upper bound only, not a scored candidate or altered reference.

Before the control, seed 27 back misses 6,410 pixels with fully opaque cards and another 3,974 because of opacity/filtering. The largest geometry component is 4,736 pixels. The native/reference overlay shows back_6 and back_7 following the enclosing curves around a central clump; crown_bridge_0 ends above it. Those paths leave the central V unsupported. Geometry and overlap, not filtering alone, must change.

## One fixed authoring change

Extended crown_bridge_0 along an explicit artist trace of the visible back center clump: rootward to tipward crop points (338,145), (347,172), (351,204), (347,239), (337,269), (334,296). This is a view-local WIP observation, not an independently approved root/cross-view correspondence. Rootward unobserved gap 27.993226px is retained. Existing three per-control depth clearances lift successfully without the envelope-on-miss option. Same 55-iteration numerical options as the preceding surface fit; converged in 32 iterations. No count, width, layer, detail setting or other authored control array changed. All 32 authored guides remain.

The existing lift writer rebases the raw first-control representation to the binding anchor. UV root and all actual compiled guide roots remain exactly equal in all three seeds; do not claim the stored p0 bytes are unchanged. All other authored compiled paths remain exactly equal, so their prior dense checks still apply. Procedural children may interpolate differently around the longer guide.

Dense compiled-curve symmetric RMS is 0.905883px, conservative maximum 2.266696px, against the unchanged 5.730340px limit. This proves the declared primary-view geometric check only. Coarse authored footprint improves 56/80 to 58/80; not a no-holes result.

## Frozen scoring

All guarded scores remain zero. Front, 3/4 and side coverage are exactly unchanged; back improves across all seeds but remains below 0.967. Bishop, zero post-mesh pushShare, zero penetration and zero invalid roots are unchanged. Full unclamped terms and raw per-zone flow for both inputs remain archived, including negative honest results.

| Seed | Bishop deg | Back before | Back after | Geometry misses before→after | Opacity misses before→after |
|---|---:|---:|---:|---:|---:|
| 20261127 | 23.682058 | 0.772470310 | 0.867040624 | 6410→1972 | 3974→4096 |
| 20261128 | 22.465789 | 0.786910031 | 0.882992243 | 6271→2324 | 3454→3016 |
| 20261129 | 22.465789 | 0.786866208 | 0.887900434 | 6858→1930 | 2869→3186 |

| Seed | View | Outline | Tips | Flow | Lock size |
|---|---|---:|---:|---:|---:|
| 20261127 | front | 0.015633 | 0.031123 | -0.169238 | -0.622674 |
| 20261127 | 34 | 0.230439 | 0.127362 | -0.364744 | -0.940392 |
| 20261127 | side | 0.077666 | -0.064458 | -0.008532 | -0.314168 |
| 20261127 | back | -0.459193 | -0.053621 | 0.434092 | -1.567269 |
| 20261128 | front | 0.019499 | -0.024985 | -0.167107 | -0.630940 |
| 20261128 | 34 | 0.228849 | 0.134883 | -0.369818 | -0.949447 |
| 20261128 | side | 0.077548 | 0.006280 | -0.013098 | -0.313600 |
| 20261128 | back | -0.458854 | 0.002299 | 0.444575 | -1.568433 |
| 20261129 | front | 0.021077 | -0.020718 | -0.155593 | -0.612892 |
| 20261129 | 34 | 0.230843 | 0.095860 | -0.359063 | -0.940780 |
| 20261129 | side | 0.076991 | -0.023934 | 0.006951 | -0.313534 |
| 20261129 | back | -0.457899 | -0.071299 | 0.439639 | -1.568630 |

Regressions retained: side Tips changes -0.023761→-0.064458, +0.010106→+0.006280, +0.003021→-0.023934. Some front/3/4 values also fall. Back outline is almost unchanged/slightly worse on two seeds, despite improved flow/coverage. This is a local coverage control, not a better accepted hairstyle.

## Native evidence

Native job m3-center-clump-01: ok, tree 4cc706e8bb5e0630b2dc83aceebd1e0dbd1e147d, same rig bf387c96dd651de323e8381b507e3c0ee97f1460a07870d86ec189194a98f234. Atlas1/MSAA1/ForceEnable recorded; no camera/capture/project-setting change. All four worldToClip matrices are exactly identical to m3-rear-fit-01, so this comparison has matched framing. Native back coverage 0.775→0.869 (native marker raster differs slightly from TS, retained as measured).

| View | Hair IoU | Silhouette IoU | Landmark error px | Check A |
|---|---:|---:|---:|---|
| front | 0.996829683 | 0.999357354 | 0.000281295 | True |
| 34 | 0.997940065 | 0.999470731 | 0.000163050 | True |
| side | 0.998772938 | 0.999520486 | 0.000263915 | True |
| back | 0.998688490 | 0.999341672 | 0.000233500 | True |

Five-LOD TS/C# parity passes. New diagnostics pass strict TypeScript independently of the evaluator's pre-existing imported diagnostic. The observation exporter passes real round-trip endpoint/order checks and rejects input drift, duplicate guide/view pairs and reserved 3/4 fitting; failed exports leave no output. Previous 33 focused tests remain the unchanged fitter/core check, not newly rerun here. All three seeds conserve emitted card, guide, child, inner-mass, vertex and triangle counts and exact actual guide roots; the other authored compiled paths are exact.

Inspected native front/3/4/side/back and then the back beauty and coverage images. A narrow central lock now covers part of the previously unsupported center. Two adjacent wedges and broad flat card shading remain. Open crown and vertical fringe remain; no forehead/quiff/global-outline acceptance. No Hime edits or fresh Hime acceptance claim.

[Native four-view before/after](../../previews/v2-slice2/guide-fit/center-clump-01/undercutLocks.png).

## Partial guides2d and remaining work

Archived undercut-rear-02.guides2d.json contains 15 explicitly selected rootward-to-tipward back observations, with bound cameras, original input/image hashes, trace orientation, extent, visibility/depth assumptions and unknown width/layer observations. It lists 17 unobserved guides. This is not a complete undercut/Hime or multiview sidecar, and candidate projections are never substituted for reference strokes.

Next: resolve remaining neighboring center-clump wedges/overlap and crown; author root-side front/quiff observations correctly; report joint layer ordering and full compiled mask constraints. M3–M6 remain incomplete. Private shag/search remain blocked; no frozen files or thresholds changed. Implementation remains local uncommitted WIP on codex/guide-fit at 88f15a0. No source commit, merge or PR.
