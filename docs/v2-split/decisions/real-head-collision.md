# Real-head collision: milestone 1 (Dec 3, 2026)

Collision acceptance is met: all three presets, at all three seeds, compile with **zero vertices inside Tobin’s real head before scorer push**, and require zero scorer pushes. Legacy meshes are byte-identical in TS and C#, and float32 parity passes. **Hairstyle quality is not accepted:** all after cases fail the untouched Bishop guard; one fade seed also fails two coverage floors. Native renders remain patchy at the locks crown/back and retain the hime shoulder band.

Base: `scorer/stop2` (`e9b37ce`). Branch: `codex/guide-m1-real-head`. The AET-45 follow-up was saved separately as `19253bc` (`WIP: not accepted`) on `codex/aet45-shape`; that branch was then left alone. Jaycee explicitly waived the unavailable-Claude coordination blocker. No merge or PR.

## Reproduction and corrected diagnosis

The first seeds reproduce the reported pushed shares and raw inside counts: fade 0.288972 / 4,906; locks 0.469078 / 2,709; hime 0.145892 / 13,958. Of pushed vertices, the analytic compiler calls 82.58%, 93.62%, and 85.91% clear respectively. “Clear” means at least the preset’s existing collision margin, rather than merely positive SDF.

The locks’ reported 2,370 “children” reproduce as **1,982 inner-mass vertices + 388 child vertices**. Only **109** inside vertices are direct children of short locks. Treating every curve with a parent index as a lock child conflates different geometry paths. The hime’s first-seed inside p05 is **−37.722 mm**, not approximately −26 mm, under the bounded frozen query. The complete groups and percentile convention appear below.

The source head is open: 136 boundary edges in three loops (64/36/36) and two zero-area faces. An unrestricted closest-feature sign around an open neck is not a signed solid; far long-hair points can acquire meaningless negative signs. The audit deliberately uses the frozen scorer’s 20 mm proximity bound for inside and its 23 mm bound for 3 mm push. Percentiles describe only bounded inside vertices; negative values are penetration depths. Raw audit inside is distinct from scorer guard `inside`, which is measured after its push.

## Representation and fit

Use a **sparse narrow-band distance grid with retained source triangles for exact near-surface queries**. A cranium-normal height field cannot represent this head’s ear folds, multiple intersections and open-neck/nape boundary reliably. The 3-D representation avoids forcing those surfaces into a single height. Analytic ears, neck and body remain unioned; the real solid replaces cranium/jaw. This is generic binding data: the baker accepts a neutral head mesh and fit, and the compiler never reads a preset or avatar name.

Resolution: 0.012 preset units (about 4.0–4.25 mm for this fit), dimensions **70 × 83 × 76**, 441,560 possible nodes, 99,500 stored narrow-band samples. Band 0.06 units; quantization 0.00001 units. X is fastest. Sparse runs and saturated-inside ranges remain numeric JSON arrays. A trilinear lower bound subtracts the half-cell diagonal and quantization error, then exact sealed-triangle distance resolves the near/inside region. This avoids a coarse-grid clearance tax. A source-feature check in the finite band preserves compatibility with the frozen open render mesh sign.

For a solid collision volume, the baker welds identical positions, discards only zero-area collision faces and ear-clips the three boundary loops. Render geometry is untouched. Nonconvex caps require ear clipping; a triangle fan was rejected. Runtime source geometry retains original head-metric coordinates and baked fit, so nonuniform inverse fitting cannot change closest-feature pseudonormal signs. Queries enter in preset space and use that stored metric internally. The grid and all authored curve data remain in preset space.

The scorer and Unity capture use the same fit samples and function: scale `[0.3329645395, 0.3413320184, 0.3542175889]`, offset `[-0.0006952696, -0.0655902848, 0.0414491333]`, X reflected. The baker reads capture samples directly; equality is tested. Check A passes all twelve native views with its unchanged thresholds. Rebinding requires a new bake for the new head; do not stretch old head data and call that a rebind.

Each real-head block adds **1,428,849 bytes**. Final raw file sizes are fade **1,451,157**, locks **1,452,459**, hime **1,450,462 bytes**. This is larger than the hoped-for height field: exact source triangles are retained to avoid losing folds and boundary behavior. It passes the frozen 8 MiB/file and 32 MiB bundle checks. It is about 1.36 MiB added per preset, with no external avatar dependency. The duplicated blocks are identical and numeric/diffable, but still expensive to review; sharing a versioned binding asset is a later format improvement, not hidden in this milestone.

`useCustomRealHead` is the outer JsonUtility flag. Explicit false disables the block; an omitted flag with a block enables it, matching other custom blocks. Runtime collision fields are nonserialized and cannot activate a disabled block. Native JsonUtility tests cover absent, false, enabled and poisoned runtime state, plus all five legacy LODs.

All collision paths receive the resolved head: root/segment push-out, layer stacking, child sink, inner-mass lay surface, control/vertex minima and final ribbon vertices at every LOD. Root residuals are cleared before becoming pivots; hem-cut vertices are checked again. The projector uses verified clear endpoints and bisection when local Newton steps fail. A 2^-30 coordinate lattice resolves floating-point closest-feature ties; it is far below the data quantum. Existing facing rules are reapplied after deformation; no triangles or visual features are removed to hide intersections.

## Fixed-seed before / after

Push p95 is in millimetres. Bishop is the maximum adjacent frame-normal turn in degrees. Guard reasons and all terms are copied from the frozen evaluator. Locks use the **frozen fade anchors** as an explicit diagnostic, because the frozen style list has no locks anchor; no anchor was added or retuned.

| Preset | Seed | Raw inside before → after | Pushed share before → after | Push p95 mm before → after | Bishop ° before → after | Guards before → after |
|---|---:|---:|---:|---:|---:|---|
| undercutFade | 20261127 | 4,906 → 0 | 0.288972 → 0.000000 | 8.789 → 0.000 | 33.694 → 39.721 | PASS → Bishop step worse than shipped |
| undercutFade | 20261128 | 4,338 → 0 | 0.280411 → 0.000000 | 8.737 → 0.000 | 32.045 → 36.554 | front top coverage below 0.895 → Bishop step worse than shipped; 34 top coverage below 0.902; front top coverage below 0.895 |
| undercutFade | 20261129 | 4,877 → 0 | 0.283590 → 0.000000 | 8.684 → 0.000 | 34.652 → 35.664 | PASS → Bishop step worse than shipped |
| undercutLocks | 20261127 | 2,709 → 0 | 0.469078 → 0.000000 | 9.463 → 0.000 | 45.315 → 73.978 | Bishop step worse than shipped; pushed share above 1.25x shipped → Bishop step worse than shipped |
| undercutLocks | 20261128 | 3,351 → 0 | 0.472789 → 0.000000 | 9.428 → 0.000 | 40.640 → 72.072 | Bishop step worse than shipped; pushed share above 1.25x shipped → Bishop step worse than shipped |
| undercutLocks | 20261129 | 3,024 → 0 | 0.476806 → 0.000000 | 9.631 → 0.000 | 39.025 → 81.609 | Bishop step worse than shipped; pushed share above 1.25x shipped → Bishop step worse than shipped |
| nobleHime | 20261201 | 13,958 → 0 | 0.145892 → 0.000000 | 23.995 → 0.000 | 83.336 → 177.877 | PASS → Bishop step worse than shipped |
| nobleHime | 20261202 | 14,148 → 0 | 0.147118 → 0.000000 | 21.654 → 0.000 | 88.650 → 175.101 | PASS → Bishop step worse than shipped |
| nobleHime | 20261203 | 12,401 → 0 | 0.135629 → 0.000000 | 25.039 → 0.000 | 88.790 → 175.078 | PASS → Bishop step worse than shipped |

Bishop must be no greater than the corresponding shipped anchor: fade (and the explicit locks diagnostic) **33.694097 / 32.044650 / 34.652262°** for offsets 0/1/2; hime **83.335652 / 88.650412 / 88.789847°**. The compiler now clears the real surface but its resulting adjacent frame turns exceed those anchors. No guard or threshold was relaxed.

The fade’s middle seed already failed the front coverage floor before this change. Afterward its front coverage is 0.847181 (<0.895) and 3/4 coverage 0.892151 (<0.902). Every remaining rejection includes Bishop: worst transitions lie on fade/locks **child cards at the cranium**, and hime **child neck/nape or main-guide nape** points. Exact points, normals, roots and card indices are recorded in each audit’s `worstBishop`; collision clearance alone does not establish smooth guide/frame continuity.

Frozen aggregate: fade **0.00921860 → 0**, hime **0.28330548 → 0**. Locks diagnostic aggregate is **0 → 0**. Hime detail terms remain disabled by the evaluator’s existing reference-head pixel-size gate; they are not evidence of style acceptance.

### Per-view normalized terms

Order is outline / tips / flow / lock size. A dash is an evaluator-disabled term. Raw values, unclamped terms, proxy measurements and exact guard measurements remain in the archived JSON.

| Preset | Seed | View | Before terms | After terms | Before view score → after |
|---|---:|---|---|---|---:|
| undercutFade | 20261127 | front | 0.00856 / 0.18276 / 0.00000 / 0.00000 | 0.01036 / 0.17232 / 0.00000 / 0.00000 | 0.04869 → 0.04671 |
| undercutFade | 20261127 | 34 | 0.16480 / 0.07184 / 0.00000 / 0.00000 | 0.22160 / 0.07895 / 0.00000 / 0.00000 | 0.07564 → 0.09730 |
| undercutFade | 20261127 | side | 0.00000 / 0.00000 / 0.11080 / 0.00000 | 0.00000 / 0.00000 / 0.08901 / 0.00000 | 0.02216 → 0.01780 |
| undercutFade | 20261127 | back | 0.00000 / 0.00204 / 0.29013 / 0.00000 | 0.00000 / 0.00000 / 0.28136 / 0.00000 | 0.05854 → 0.05627 |
| undercutFade | 20261128 | front | 0.00948 / 0.00507 / 0.00000 / 0.00000 | 0.00797 / 0.11207 / 0.00000 / 0.00000 | 0.00458 → 0.03080 |
| undercutFade | 20261128 | 34 | 0.20666 / 0.02307 / 0.00000 / 0.00000 | 0.21717 / 0.03930 / 0.00000 / 0.00000 | 0.07810 → 0.08584 |
| undercutFade | 20261128 | side | 0.00000 / 0.00000 / 0.07603 / 0.00000 | 0.00000 / 0.00000 / 0.05193 / 0.00000 | 0.01521 → 0.01039 |
| undercutFade | 20261128 | back | 0.00000 / 0.01095 / 0.29804 / 0.00000 | 0.00000 / 0.00000 / 0.28880 / 0.00000 | 0.06235 → 0.05776 |
| undercutFade | 20261129 | front | 0.00000 / 0.01442 / 0.00000 / 0.00000 | 0.00322 / 0.03425 / 0.00000 / 0.00000 | 0.00360 → 0.00969 |
| undercutFade | 20261129 | 34 | 0.16327 / 0.12876 / 0.00000 / 0.00000 | 0.21943 / 0.04159 / 0.00000 / 0.00000 | 0.08933 → 0.08720 |
| undercutFade | 20261129 | side | 0.00000 / 0.00886 / 0.12458 / 0.00000 | 0.00000 / 0.00000 / 0.09899 / 0.00000 | 0.02713 → 0.01980 |
| undercutFade | 20261129 | back | 0.00000 / 0.00000 / 0.29477 / 0.00000 | 0.00000 / 0.00000 / 0.29168 / 0.00000 | 0.05895 → 0.05834 |
| undercutLocks | 20261127 | front | 0.33960 / 0.13139 / 0.00000 / 0.00000 | 0.24276 / 0.16924 / 0.00000 / 0.00000 | 0.15171 → 0.12728 |
| undercutLocks | 20261127 | 34 | 0.05173 / 0.07446 / 0.00000 / 0.00000 | 0.05026 / 0.11063 / 0.00000 / 0.00000 | 0.03672 → 0.04525 |
| undercutLocks | 20261127 | side | 0.09454 / 0.00643 / 0.31479 / 0.00000 | 0.09107 / 0.00111 / 0.24604 / 0.00000 | 0.09765 → 0.08136 |
| undercutLocks | 20261127 | back | 0.00000 / 0.00000 / 0.21102 / 0.00000 | 0.00000 / 0.01136 / 0.20378 / 0.00000 | 0.04220 → 0.04360 |
| undercutLocks | 20261128 | front | 0.22453 / 0.06693 / 0.00000 / 0.00000 | 0.12470 / 0.07041 / 0.00000 / 0.00000 | 0.09532 → 0.06125 |
| undercutLocks | 20261128 | 34 | 0.03091 / 0.00000 / 0.00000 / 0.00000 | 0.03218 / 0.00840 / 0.00000 / 0.00000 | 0.01082 → 0.01336 |
| undercutLocks | 20261128 | side | 0.08892 / 0.00812 / 0.34644 / 0.00000 | 0.08613 / 0.00458 / 0.34398 / 0.00000 | 0.10244 → 0.10009 |
| undercutLocks | 20261128 | back | 0.00000 / 0.00279 / 0.18119 / 0.00000 | 0.00000 / 0.00000 / 0.17518 / 0.00000 | 0.03694 → 0.03504 |
| undercutLocks | 20261129 | front | 0.25843 / 0.11739 / 0.00000 / 0.00000 | 0.22058 / 0.08171 / 0.00000 / 0.00000 | 0.11980 → 0.09763 |
| undercutLocks | 20261129 | 34 | 0.05305 / 0.00000 / 0.00000 / 0.00000 | 0.04639 / 0.07114 / 0.00000 / 0.00000 | 0.01857 → 0.03402 |
| undercutLocks | 20261129 | side | 0.08425 / 0.00000 / 0.34777 / 0.00000 | 0.08241 / 0.06586 / 0.29173 / 0.00000 | 0.09904 → 0.10365 |
| undercutLocks | 20261129 | back | 0.00000 / 0.00000 / 0.16281 / 0.00000 | 0.00000 / 0.00487 / 0.16442 / 0.00000 | 0.03256 → 0.03410 |
| nobleHime | 20261201 | front | 0.34872 / — / — / — | 0.34449 / — / — / — | 0.34872 → 0.34449 |
| nobleHime | 20261201 | 34 | 0.32497 / — / — / — | 0.30957 / — / — / — | 0.32497 → 0.30957 |
| nobleHime | 20261201 | side | 0.14526 / — / — / — | 0.14243 / — / — / — | 0.14526 → 0.14243 |
| nobleHime | 20261201 | back | 0.31471 / — / — / — | 0.38345 / — / — / — | 0.31471 → 0.38345 |
| nobleHime | 20261202 | front | 0.34976 / — / — / — | 0.33988 / — / — / — | 0.34976 → 0.33988 |
| nobleHime | 20261202 | 34 | 0.32875 / — / — / — | 0.30584 / — / — / — | 0.32875 → 0.30584 |
| nobleHime | 20261202 | side | 0.17417 / — / — / — | 0.16953 / — / — / — | 0.17417 → 0.16953 |
| nobleHime | 20261202 | back | 0.29513 / — / — / — | 0.34380 / — / — / — | 0.29513 → 0.34380 |
| nobleHime | 20261203 | front | 0.38900 / — / — / — | 0.35172 / — / — / — | 0.38900 → 0.35172 |
| nobleHime | 20261203 | 34 | 0.35523 / — / — / — | 0.31240 / — / — / — | 0.35523 → 0.31240 |
| nobleHime | 20261203 | side | 0.14089 / — / — / — | 0.13860 / — / — / — | 0.14089 → 0.13860 |
| nobleHime | 20261203 | back | 0.30492 / — / — / — | 0.34929 / — / — / — | 0.30492 → 0.34929 |

## Native visual check

Codex inspected all four views for all three presets before and after, including a final comparison. These are actual Unity 6000.6.5f1 renders on Jaycee’s PC, not software-raster screenshots. The sheet tool only adds labels outside unchanged 512×512 captures.

- **Locks:** front, side and 3/4 show local card shifts, but broad irregular chips and small pointed fringes remain. Crown/back patchiness remains. Baseline native binding already pushed 7,069 vertices out and reported zero remaining penetrations before rendering. Together with only 109 buried direct lock-child vertices, the comparisons do **not** establish buried children as the main cause of the visible back patchiness. It is not fixed by this milestone.
- **Fade:** the shell remains serrated and highlights remain fragmented. Real-head clearance changes local placement without delivering the intended large swept clumps.
- **Hime:** neck is clear in the compiled data; side/back still show the existing shoulder bend, detached-looking horizontal band and ragged ends. Crown and fringe structure remain visually rough. No claim of visual perfection or target likeness.

[Locks comparison](../../previews/v2-slice2/guide-m1-real-head/undercutLocks.png) · [Fade comparison](../../previews/v2-slice2/guide-m1-real-head/undercutFade.png) · [Hime comparison](../../previews/v2-slice2/guide-m1-real-head/nobleHime.png)

The three final capture results pin source snapshot `7ca427085129003314d06326b837aca32f01656b` and rig SHA-256 `bf387c96dd651de323e8381b507e3c0ee97f1460a07870d86ec189194a98f234`. Later serialization isolation and finite-band query short-circuiting are **byte-neutral for every channel of all twenty shipped LOD meshes** against that capture runtime. The final native JsonUtility check pins snapshot `bb2914743853…`. Capture and final source manifests are archived separately; these are not misrepresented as one tree.

Check A minima (hair IoU / silhouette IoU; worst landmark error): locks **0.997207 / 0.999305; 0.000364 px**, fade **0.999272 / 0.999797; 0.000309 px**, hime **0.990098 / 0.995063; 0.000139 px**. Passing Check A means render correspondence, not hairstyle quality.

Observed native compile times for all five LODs in the captured build: locks **1.077 s**, fade **1.634 s**, hime **20.308 s**. Hime remains expensive; the subsequent byte-neutral finite-band optimization has not been re-timed natively. Exact near-surface BVH queries are a real runtime/storage cost and need profiling before interactive use.

## Validation and reproducibility

- New focused tests: **9 passed**; frozen scorer tests: **12 passed**.
- Float32 TS/C# parity: **all three presets, five LODs and shared real-head fixtures pass**. C# builds without warnings/errors.
- Original inputs without a real-head block: **all nine mesh channels × five LODs × four presets byte-identical**, independently in TS and C# against the e9 runtime. TS comparison uses `--jitless` to avoid Node/V8 serialization variation.
- Native JsonUtility flag and runtime-state cases pass, including all five old LODs.
- Frozen compiler policy returns no issues. `git diff e9b37ce -- tools/scorer` is empty. Evaluator hash before and after: `2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b`.
- Same-head rebake is deterministic and deep-equal. Scorer/Unity fit equality is tested. No held-out preset was supplied, no search was run, and `searchReady` stays false.

See [diagnostic commands and input contract](../../../tools/v2-diagnostics/README.md). [Archived evidence](../reviews/real-head-collision/) includes complete before/after audit JSON, untouched scorer output, locks diagnostic, all twelve Check A results, native capture metadata, JSON test, parity/test logs, and source manifests.

## Full audit tables

For every seed, groups include kind totals, region totals and their Cartesian product, including zero-count combinations. Region labels are mutually exclusive anatomical reporting bands only; they never affect compilation or scoring. “<3 mm” follows the frozen push predicate. “Compiler clear” is tested before the scorer fit/push. Depths are min / p05 / p50 / p95 in mm, linearly interpolated among bounded inside vertices.

<details><summary>Before: all kinds and regions, all seeds</summary>

| Preset | Seed | Group | Count | <3 mm | Inside | Compiler clear | Pushed + compiler clear | Inside depths mm |
|---|---:|---|---:|---:|---:|---:|---:|---|
| undercutFade | 20261127 | all | 47586 | 13751 | 4906 | 44569 | 11355 | -9.082 / -6.867 / -2.573 / -0.186 |
| undercutFade | 20261127 | kind:main guide | 5412 | 819 | 240 | 5160 | 583 | -7.658 / -5.400 / -1.371 / -0.108 |
| undercutFade | 20261127 | main guide/cranium | 5412 | 819 | 240 | 5160 | 583 | -7.658 / -5.400 / -1.371 / -0.108 |
| undercutFade | 20261127 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | main guide/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:fade | 3564 | 1706 | 993 | 3053 | 1381 | -9.082 / -7.521 / -4.243 / -0.383 |
| undercutFade | 20261127 | fade/cranium | 3280 | 1703 | 993 | 2829 | 1381 | -9.082 / -7.521 / -4.243 / -0.383 |
| undercutFade | 20261127 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | fade/face | 284 | 3 | 0 | 224 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:child | 33396 | 7575 | 2832 | 31142 | 5740 | -8.722 / -6.863 / -2.975 / -0.215 |
| undercutFade | 20261127 | child/cranium | 33281 | 7575 | 2832 | 31046 | 5740 | -8.722 / -6.863 / -2.975 / -0.215 |
| undercutFade | 20261127 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | child/face | 115 | 0 | 0 | 96 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:inner mass | 5214 | 3651 | 841 | 5214 | 3651 | -6.275 / -4.766 / -1.287 / -0.076 |
| undercutFade | 20261127 | inner mass/cranium | 5214 | 3651 | 841 | 5214 | 3651 | -6.275 / -4.766 / -1.287 / -0.076 |
| undercutFade | 20261127 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:cranium | 47187 | 13748 | 4906 | 44249 | 11355 | -9.082 / -6.867 / -2.573 / -0.186 |
| undercutFade | 20261127 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:face | 399 | 3 | 0 | 320 | 0 | — / — / — / — |
| undercutFade | 20261127 | detail:main guide | 5412 | 819 | 240 | 5160 | 583 | -7.658 / -5.400 / -1.371 / -0.108 |
| undercutFade | 20261127 | detail:fade | 3564 | 1706 | 993 | 3053 | 1381 | -9.082 / -7.521 / -4.243 / -0.383 |
| undercutFade | 20261127 | detail:child | 33396 | 7575 | 2832 | 31142 | 5740 | -8.722 / -6.863 / -2.975 / -0.215 |
| undercutFade | 20261127 | detail:inner mass | 5214 | 3651 | 841 | 5214 | 3651 | -6.275 / -4.766 / -1.287 / -0.076 |
| undercutFade | 20261128 | all | 47894 | 13430 | 4338 | 44812 | 10989 | -9.082 / -7.010 / -2.369 / -0.151 |
| undercutFade | 20261128 | kind:main guide | 5676 | 933 | 254 | 5404 | 675 | -7.583 / -5.621 / -1.352 / -0.091 |
| undercutFade | 20261128 | main guide/cranium | 5676 | 933 | 254 | 5404 | 675 | -7.583 / -5.621 / -1.352 / -0.091 |
| undercutFade | 20261128 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | main guide/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:fade | 3256 | 1606 | 951 | 2724 | 1277 | -9.082 / -7.569 / -4.637 / -0.409 |
| undercutFade | 20261128 | fade/cranium | 2927 | 1603 | 951 | 2483 | 1277 | -9.082 / -7.569 / -4.637 / -0.409 |
| undercutFade | 20261128 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | fade/face | 329 | 3 | 0 | 241 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:child | 33616 | 7118 | 2330 | 31338 | 5264 | -9.073 / -7.039 / -2.442 / -0.151 |
| undercutFade | 20261128 | child/cranium | 33509 | 7118 | 2330 | 31253 | 5264 | -9.073 / -7.039 / -2.442 / -0.151 |
| undercutFade | 20261128 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | child/face | 107 | 0 | 0 | 85 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:inner mass | 5346 | 3773 | 803 | 5346 | 3773 | -6.347 / -4.655 / -1.203 / -0.093 |
| undercutFade | 20261128 | inner mass/cranium | 5346 | 3773 | 803 | 5346 | 3773 | -6.347 / -4.655 / -1.203 / -0.093 |
| undercutFade | 20261128 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:cranium | 47458 | 13427 | 4338 | 44486 | 10989 | -9.082 / -7.010 / -2.369 / -0.151 |
| undercutFade | 20261128 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:face | 436 | 3 | 0 | 326 | 0 | — / — / — / — |
| undercutFade | 20261128 | detail:main guide | 5676 | 933 | 254 | 5404 | 675 | -7.583 / -5.621 / -1.352 / -0.091 |
| undercutFade | 20261128 | detail:fade | 3256 | 1606 | 951 | 2724 | 1277 | -9.082 / -7.569 / -4.637 / -0.409 |
| undercutFade | 20261128 | detail:child | 33616 | 7118 | 2330 | 31338 | 5264 | -9.073 / -7.039 / -2.442 / -0.151 |
| undercutFade | 20261128 | detail:inner mass | 5346 | 3773 | 803 | 5346 | 3773 | -6.347 / -4.655 / -1.203 / -0.093 |
| undercutFade | 20261129 | all | 48422 | 13732 | 4877 | 45042 | 11289 | -9.099 / -6.982 / -2.164 / -0.138 |
| undercutFade | 20261129 | kind:main guide | 5720 | 968 | 273 | 5432 | 703 | -6.595 / -5.058 / -1.260 / -0.088 |
| undercutFade | 20261129 | main guide/cranium | 5720 | 968 | 273 | 5432 | 703 | -6.595 / -5.058 / -1.260 / -0.088 |
| undercutFade | 20261129 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | main guide/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | kind:fade | 3256 | 1422 | 929 | 2673 | 1083 | -9.099 / -7.956 / -4.620 / -0.446 |
| undercutFade | 20261129 | fade/cranium | 2960 | 1418 | 929 | 2431 | 1082 | -9.099 / -7.956 / -4.620 / -0.446 |
| undercutFade | 20261129 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | fade/face | 296 | 4 | 0 | 242 | 1 | — / — / — / — |
| undercutFade | 20261129 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | kind:child | 34012 | 7469 | 2682 | 31503 | 5630 | -8.951 / -6.804 / -2.347 / -0.142 |
| undercutFade | 20261129 | child/cranium | 33891 | 7467 | 2682 | 31402 | 5630 | -8.951 / -6.804 / -2.347 / -0.142 |
| undercutFade | 20261129 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | child/face | 121 | 2 | 0 | 101 | 0 | — / — / — / — |
| undercutFade | 20261129 | kind:inner mass | 5434 | 3873 | 993 | 5434 | 3873 | -6.238 / -4.209 / -1.182 / -0.089 |
| undercutFade | 20261129 | inner mass/cranium | 5434 | 3873 | 993 | 5434 | 3873 | -6.238 / -4.209 / -1.182 / -0.089 |
| undercutFade | 20261129 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:cranium | 48005 | 13726 | 4877 | 44699 | 11288 | -9.099 / -6.982 / -2.164 / -0.138 |
| undercutFade | 20261129 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:face | 417 | 6 | 0 | 343 | 1 | — / — / — / — |
| undercutFade | 20261129 | detail:main guide | 5720 | 968 | 273 | 5432 | 703 | -6.595 / -5.058 / -1.260 / -0.088 |
| undercutFade | 20261129 | detail:fade | 3256 | 1422 | 929 | 2673 | 1083 | -9.099 / -7.956 / -4.620 / -0.446 |
| undercutFade | 20261129 | detail:child | 34012 | 7469 | 2682 | 31503 | 5630 | -8.951 / -6.804 / -2.347 / -0.142 |
| undercutFade | 20261129 | detail:inner mass | 5434 | 3873 | 993 | 5434 | 3873 | -6.238 / -4.209 / -1.182 / -0.089 |
| undercutLocks | 20261127 | all | 15070 | 7069 | 2709 | 14537 | 6618 | -8.704 / -7.306 / -2.896 / -0.170 |
| undercutLocks | 20261127 | kind:main guide | 924 | 391 | 284 | 840 | 312 | -8.704 / -7.834 / -4.506 / -0.374 |
| undercutLocks | 20261127 | main guide/cranium | 855 | 391 | 284 | 773 | 312 | -8.704 / -7.834 / -4.506 / -0.374 |
| undercutLocks | 20261127 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | main guide/face | 69 | 0 | 0 | 67 | 0 | — / — / — / — |
| undercutLocks | 20261127 | kind:fade | 616 | 68 | 4 | 616 | 68 | -0.767 / -0.752 / -0.434 / -0.138 |
| undercutLocks | 20261127 | fade/cranium | 486 | 68 | 4 | 486 | 68 | -0.767 / -0.752 / -0.434 / -0.138 |
| undercutLocks | 20261127 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | fade/face | 130 | 0 | 0 | 130 | 0 | — / — / — / — |
| undercutLocks | 20261127 | kind:lock | 1408 | 197 | 51 | 1287 | 103 | -7.349 / -5.641 / -1.474 / -0.140 |
| undercutLocks | 20261127 | lock/cranium | 1368 | 188 | 46 | 1248 | 94 | -7.349 / -5.648 / -1.264 / -0.135 |
| undercutLocks | 20261127 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | lock/face | 40 | 9 | 5 | 39 | 9 | -3.452 / -3.276 / -2.157 / -0.849 |
| undercutLocks | 20261127 | kind:child | 4620 | 1041 | 388 | 4292 | 763 | -8.021 / -7.311 / -2.876 / -0.126 |
| undercutLocks | 20261127 | child/cranium | 4454 | 1041 | 388 | 4126 | 763 | -8.021 / -7.311 / -2.876 / -0.126 |
| undercutLocks | 20261127 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | child/face | 166 | 0 | 0 | 166 | 0 | — / — / — / — |
| undercutLocks | 20261127 | kind:inner mass | 7502 | 5372 | 1982 | 7502 | 5372 | -8.269 / -7.173 / -2.701 / -0.182 |
| undercutLocks | 20261127 | inner mass/cranium | 7502 | 5372 | 1982 | 7502 | 5372 | -8.269 / -7.173 / -2.701 / -0.182 |
| undercutLocks | 20261127 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:cranium | 14665 | 7060 | 2704 | 14135 | 6609 | -8.704 / -7.306 / -2.909 / -0.170 |
| undercutLocks | 20261127 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:face | 405 | 9 | 5 | 402 | 9 | -3.452 / -3.276 / -2.157 / -0.849 |
| undercutLocks | 20261127 | detail:lock | 1408 | 197 | 51 | 1287 | 103 | -7.349 / -5.641 / -1.474 / -0.140 |
| undercutLocks | 20261127 | detail:fade | 616 | 68 | 4 | 616 | 68 | -0.767 / -0.752 / -0.434 / -0.138 |
| undercutLocks | 20261127 | detail:main guide | 924 | 391 | 284 | 840 | 312 | -8.704 / -7.834 / -4.506 / -0.374 |
| undercutLocks | 20261127 | detail:lock child | 2420 | 504 | 109 | 2168 | 302 | -8.021 / -7.736 / -1.242 / -0.094 |
| undercutLocks | 20261127 | detail:child | 2200 | 537 | 279 | 2124 | 461 | -8.019 / -7.230 / -3.405 / -0.127 |
| undercutLocks | 20261127 | detail:inner mass | 7502 | 5372 | 1982 | 7502 | 5372 | -8.269 / -7.173 / -2.701 / -0.182 |
| undercutLocks | 20261128 | all | 16170 | 7645 | 3351 | 15616 | 7185 | -8.703 / -7.165 / -2.729 / -0.182 |
| undercutLocks | 20261128 | kind:main guide | 924 | 380 | 281 | 839 | 300 | -8.703 / -7.835 / -4.528 / -0.504 |
| undercutLocks | 20261128 | main guide/cranium | 848 | 380 | 281 | 765 | 300 | -8.703 / -7.835 / -4.528 / -0.504 |
| undercutLocks | 20261128 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | main guide/face | 76 | 0 | 0 | 74 | 0 | — / — / — / — |
| undercutLocks | 20261128 | kind:fade | 682 | 52 | 4 | 682 | 52 | -0.624 / -0.604 / -0.269 / -0.028 |
| undercutLocks | 20261128 | fade/cranium | 508 | 52 | 4 | 508 | 52 | -0.624 / -0.604 / -0.269 / -0.028 |
| undercutLocks | 20261128 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | fade/face | 174 | 0 | 0 | 174 | 0 | — / — / — / — |
| undercutLocks | 20261128 | kind:lock | 1408 | 207 | 73 | 1293 | 125 | -6.862 / -5.501 / -1.258 / -0.070 |
| undercutLocks | 20261128 | lock/cranium | 1361 | 195 | 69 | 1246 | 113 | -6.862 / -5.519 / -1.232 / -0.067 |
| undercutLocks | 20261128 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | lock/face | 47 | 12 | 4 | 47 | 12 | -2.847 / -2.766 / -1.969 / -0.990 |
| undercutLocks | 20261128 | kind:child | 5126 | 1152 | 466 | 4772 | 854 | -8.227 / -7.332 / -2.929 / -0.205 |
| undercutLocks | 20261128 | child/cranium | 4878 | 1151 | 466 | 4524 | 853 | -8.227 / -7.332 / -2.929 / -0.205 |
| undercutLocks | 20261128 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | child/face | 248 | 1 | 0 | 248 | 1 | — / — / — / — |
| undercutLocks | 20261128 | kind:inner mass | 8030 | 5854 | 2527 | 8030 | 5854 | -8.286 / -7.026 / -2.590 / -0.173 |
| undercutLocks | 20261128 | inner mass/cranium | 8030 | 5854 | 2527 | 8030 | 5854 | -8.286 / -7.026 / -2.590 / -0.173 |
| undercutLocks | 20261128 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:cranium | 15625 | 7632 | 3347 | 15073 | 7172 | -8.703 / -7.166 / -2.730 / -0.181 |
| undercutLocks | 20261128 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:face | 545 | 13 | 4 | 543 | 13 | -2.847 / -2.766 / -1.969 / -0.990 |
| undercutLocks | 20261128 | detail:lock | 1408 | 207 | 73 | 1293 | 125 | -6.862 / -5.501 / -1.258 / -0.070 |
| undercutLocks | 20261128 | detail:fade | 682 | 52 | 4 | 682 | 52 | -0.624 / -0.604 / -0.269 / -0.028 |
| undercutLocks | 20261128 | detail:main guide | 924 | 380 | 281 | 839 | 300 | -8.703 / -7.835 / -4.528 / -0.504 |
| undercutLocks | 20261128 | detail:lock child | 2640 | 585 | 169 | 2370 | 365 | -7.950 / -5.305 / -1.308 / -0.141 |
| undercutLocks | 20261128 | detail:child | 2486 | 567 | 297 | 2402 | 489 | -8.227 / -7.432 / -3.963 / -0.504 |
| undercutLocks | 20261128 | detail:inner mass | 8030 | 5854 | 2527 | 8030 | 5854 | -8.286 / -7.026 / -2.590 / -0.173 |
| undercutLocks | 20261129 | all | 15004 | 7154 | 3024 | 14453 | 6692 | -8.717 / -7.336 / -2.669 / -0.210 |
| undercutLocks | 20261129 | kind:main guide | 924 | 380 | 280 | 832 | 293 | -8.717 / -7.911 / -4.626 / -0.591 |
| undercutLocks | 20261129 | main guide/cranium | 851 | 380 | 280 | 761 | 293 | -8.717 / -7.911 / -4.626 / -0.591 |
| undercutLocks | 20261129 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | main guide/face | 73 | 0 | 0 | 71 | 0 | — / — / — / — |
| undercutLocks | 20261129 | kind:fade | 572 | 48 | 0 | 572 | 48 | — / — / — / — |
| undercutLocks | 20261129 | fade/cranium | 397 | 48 | 0 | 397 | 48 | — / — / — / — |
| undercutLocks | 20261129 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | fade/face | 175 | 0 | 0 | 175 | 0 | — / — / — / — |
| undercutLocks | 20261129 | kind:lock | 1408 | 232 | 64 | 1286 | 136 | -6.709 / -5.730 / -1.500 / -0.213 |
| undercutLocks | 20261129 | lock/cranium | 1351 | 217 | 61 | 1229 | 121 | -6.709 / -5.747 / -1.541 / -0.268 |
| undercutLocks | 20261129 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | lock/face | 57 | 15 | 3 | 57 | 15 | -1.492 / -1.383 / -0.404 / -0.224 |
| undercutLocks | 20261129 | kind:child | 4422 | 1010 | 418 | 4085 | 731 | -8.407 / -7.478 / -3.087 / -0.139 |
| undercutLocks | 20261129 | child/cranium | 4277 | 1010 | 418 | 3940 | 731 | -8.407 / -7.478 / -3.087 / -0.139 |
| undercutLocks | 20261129 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | child/face | 145 | 0 | 0 | 145 | 0 | — / — / — / — |
| undercutLocks | 20261129 | kind:inner mass | 7678 | 5484 | 2262 | 7678 | 5484 | -8.296 / -7.209 / -2.376 / -0.204 |
| undercutLocks | 20261129 | inner mass/cranium | 7678 | 5484 | 2262 | 7678 | 5484 | -8.296 / -7.209 / -2.376 / -0.204 |
| undercutLocks | 20261129 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:cranium | 14554 | 7139 | 3021 | 14005 | 6677 | -8.717 / -7.336 / -2.677 / -0.211 |
| undercutLocks | 20261129 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:face | 450 | 15 | 3 | 448 | 15 | -1.492 / -1.383 / -0.404 / -0.224 |
| undercutLocks | 20261129 | detail:lock | 1408 | 232 | 64 | 1286 | 136 | -6.709 / -5.730 / -1.500 / -0.213 |
| undercutLocks | 20261129 | detail:fade | 572 | 48 | 0 | 572 | 48 | — / — / — / — |
| undercutLocks | 20261129 | detail:main guide | 924 | 380 | 280 | 832 | 293 | -8.717 / -7.911 / -4.626 / -0.591 |
| undercutLocks | 20261129 | detail:lock child | 2508 | 560 | 178 | 2239 | 349 | -7.565 / -5.889 / -1.292 / -0.086 |
| undercutLocks | 20261129 | detail:child | 1914 | 450 | 240 | 1846 | 382 | -8.407 / -7.817 / -4.456 / -0.801 |
| undercutLocks | 20261129 | detail:inner mass | 7678 | 5484 | 2262 | 7678 | 5484 | -8.296 / -7.209 / -2.376 / -0.204 |
| nobleHime | 20261201 | all | 183300 | 26742 | 13958 | 148552 | 22975 | -85.197 / -37.722 / -3.489 / -0.242 |
| nobleHime | 20261201 | kind:main guide | 27700 | 3081 | 1665 | 21997 | 2385 | -71.836 / -7.741 / -2.657 / -0.204 |
| nobleHime | 20261201 | main guide/cranium | 5192 | 1817 | 1030 | 4398 | 1203 | -9.203 / -8.072 / -3.672 / -0.307 |
| nobleHime | 20261201 | main guide/ears | 1048 | 28 | 6 | 960 | 16 | -1.625 / -1.450 / -0.669 / -0.253 |
| nobleHime | 20261201 | main guide/nape | 9728 | 34 | 2 | 7530 | 7 | -0.830 / -0.800 / -0.530 / -0.260 |
| nobleHime | 20261201 | main guide/neck | 7930 | 1 | 1 | 5389 | 1 | -71.836 / -71.836 / -71.836 / -71.836 |
| nobleHime | 20261201 | main guide/face | 3802 | 1201 | 626 | 3720 | 1158 | -8.918 / -5.122 / -1.642 / -0.140 |
| nobleHime | 20261201 | kind:fade | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | kind:child | 131100 | 13704 | 6551 | 102922 | 10726 | -79.900 / -7.429 / -2.496 / -0.201 |
| nobleHime | 20261201 | child/cranium | 25888 | 9112 | 4622 | 22290 | 6481 | -9.298 / -7.730 / -3.041 / -0.229 |
| nobleHime | 20261201 | child/ears | 5232 | 154 | 31 | 4773 | 93 | -1.863 / -1.769 / -0.582 / -0.117 |
| nobleHime | 20261201 | child/nape | 47764 | 140 | 4 | 36836 | 39 | -0.639 / -0.601 / -0.302 / -0.096 |
| nobleHime | 20261201 | child/neck | 37995 | 17 | 17 | 25095 | 14 | -79.900 / -79.799 / -76.221 / -70.982 |
| nobleHime | 20261201 | child/face | 14221 | 4281 | 1877 | 13928 | 4099 | -9.016 / -5.555 / -1.697 / -0.152 |
| nobleHime | 20261201 | kind:inner mass | 24500 | 9957 | 5742 | 23633 | 9864 | -85.197 / -50.241 / -5.886 / -0.353 |
| nobleHime | 20261201 | inner mass/cranium | 14097 | 5931 | 3092 | 13920 | 5917 | -8.291 / -7.362 / -3.466 / -0.246 |
| nobleHime | 20261201 | inner mass/ears | 1274 | 237 | 14 | 1153 | 207 | -1.208 / -1.125 / -0.592 / -0.006 |
| nobleHime | 20261201 | inner mass/nape | 7646 | 3651 | 2500 | 7180 | 3640 | -68.403 / -51.399 / -21.891 / -0.963 |
| nobleHime | 20261201 | inner mass/neck | 152 | 136 | 136 | 110 | 98 | -85.197 / -80.512 / -66.517 / -54.636 |
| nobleHime | 20261201 | inner mass/face | 1331 | 2 | 0 | 1270 | 2 | — / — / — / — |
| nobleHime | 20261201 | region:cranium | 45177 | 16860 | 8744 | 40608 | 13601 | -9.298 / -7.646 / -3.279 / -0.242 |
| nobleHime | 20261201 | region:ears | 7554 | 419 | 51 | 6886 | 316 | -1.863 / -1.669 / -0.589 / -0.067 |
| nobleHime | 20261201 | region:nape | 65138 | 3825 | 2506 | 51546 | 3686 | -68.403 / -51.390 / -21.845 / -0.878 |
| nobleHime | 20261201 | region:neck | 46077 | 154 | 154 | 30594 | 113 | -85.197 / -80.386 / -67.207 / -54.703 |
| nobleHime | 20261201 | region:face | 19354 | 5484 | 2503 | 18918 | 5259 | -9.016 / -5.457 / -1.682 / -0.149 |
| nobleHime | 20261201 | detail:main guide | 27700 | 3081 | 1665 | 21997 | 2385 | -71.836 / -7.741 / -2.657 / -0.204 |
| nobleHime | 20261201 | detail:child | 131100 | 13704 | 6551 | 102922 | 10726 | -79.900 / -7.429 / -2.496 / -0.201 |
| nobleHime | 20261201 | detail:inner mass | 24500 | 9957 | 5742 | 23633 | 9864 | -85.197 / -50.241 / -5.886 / -0.353 |
| nobleHime | 20261202 | all | 183350 | 26974 | 14148 | 149114 | 23534 | -84.186 / -36.442 / -3.296 / -0.238 |
| nobleHime | 20261202 | kind:main guide | 27700 | 3053 | 1596 | 22088 | 2408 | -76.217 / -7.556 / -2.652 / -0.221 |
| nobleHime | 20261202 | main guide/cranium | 5231 | 1817 | 1007 | 4448 | 1221 | -9.239 / -8.002 / -3.588 / -0.260 |
| nobleHime | 20261202 | main guide/ears | 1114 | 44 | 8 | 1015 | 25 | -1.604 / -1.593 / -0.295 / -0.084 |
| nobleHime | 20261202 | main guide/nape | 9363 | 28 | 0 | 7320 | 6 | — / — / — / — |
| nobleHime | 20261202 | main guide/neck | 8162 | 4 | 4 | 5515 | 4 | -76.217 / -76.183 / -75.301 / -72.479 |
| nobleHime | 20261202 | main guide/face | 3830 | 1160 | 577 | 3790 | 1152 | -5.592 / -4.312 / -1.832 / -0.175 |
| nobleHime | 20261202 | kind:fade | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | kind:child | 131200 | 13773 | 6796 | 103543 | 11085 | -82.121 / -7.278 / -2.356 / -0.184 |
| nobleHime | 20261202 | child/cranium | 25929 | 9022 | 4669 | 22406 | 6497 | -9.166 / -7.510 / -2.971 / -0.221 |
| nobleHime | 20261202 | child/ears | 5463 | 135 | 26 | 5006 | 89 | -1.611 / -1.518 / -0.519 / -0.092 |
| nobleHime | 20261202 | child/nape | 45849 | 117 | 4 | 35449 | 21 | -0.596 / -0.544 / -0.177 / -0.087 |
| nobleHime | 20261202 | child/neck | 38765 | 35 | 35 | 25619 | 22 | -82.121 / -81.584 / -70.659 / -63.921 |
| nobleHime | 20261202 | child/face | 15194 | 4464 | 2062 | 15063 | 4456 | -7.062 / -4.683 / -1.530 / -0.135 |
| nobleHime | 20261202 | kind:inner mass | 24450 | 10148 | 5756 | 23483 | 10041 | -84.186 / -49.199 / -5.671 / -0.405 |
| nobleHime | 20261202 | inner mass/cranium | 14359 | 6307 | 3263 | 14138 | 6295 | -8.249 / -7.460 / -3.673 / -0.307 |
| nobleHime | 20261202 | inner mass/ears | 1303 | 241 | 11 | 1140 | 198 | -1.255 / -1.080 / -0.691 / -0.309 |
| nobleHime | 20261202 | inner mass/nape | 7340 | 3475 | 2358 | 6861 | 3453 | -68.536 / -51.788 / -21.037 / -0.824 |
| nobleHime | 20261202 | inner mass/neck | 124 | 124 | 124 | 94 | 94 | -84.186 / -81.493 / -66.244 / -56.852 |
| nobleHime | 20261202 | inner mass/face | 1324 | 1 | 0 | 1250 | 1 | — / — / — / — |
| nobleHime | 20261202 | region:cranium | 45519 | 17146 | 8939 | 40992 | 14013 | -9.239 / -7.519 / -3.266 / -0.243 |
| nobleHime | 20261202 | region:ears | 7880 | 420 | 45 | 7161 | 312 | -1.611 / -1.577 / -0.538 / -0.085 |
| nobleHime | 20261202 | region:nape | 62552 | 3620 | 2362 | 49630 | 3480 | -68.536 / -51.780 / -21.009 / -0.798 |
| nobleHime | 20261202 | region:neck | 47051 | 163 | 163 | 31228 | 120 | -84.186 / -81.538 / -67.876 / -57.209 |
| nobleHime | 20261202 | region:face | 20348 | 5625 | 2639 | 20103 | 5609 | -7.062 / -4.598 / -1.590 / -0.141 |
| nobleHime | 20261202 | detail:main guide | 27700 | 3053 | 1596 | 22088 | 2408 | -76.217 / -7.556 / -2.652 / -0.221 |
| nobleHime | 20261202 | detail:child | 131200 | 13773 | 6796 | 103543 | 11085 | -82.121 / -7.278 / -2.356 / -0.184 |
| nobleHime | 20261202 | detail:inner mass | 24450 | 10148 | 5756 | 23483 | 10041 | -84.186 / -49.199 / -5.671 / -0.405 |
| nobleHime | 20261203 | all | 184150 | 24976 | 12401 | 149882 | 21658 | -83.929 / -39.163 / -3.305 / -0.210 |
| nobleHime | 20261203 | kind:main guide | 27700 | 2699 | 1304 | 22154 | 2091 | -73.576 / -7.670 / -2.303 / -0.181 |
| nobleHime | 20261203 | main guide/cranium | 4998 | 1735 | 923 | 4292 | 1176 | -9.247 / -7.928 / -3.260 / -0.239 |
| nobleHime | 20261203 | main guide/ears | 1134 | 29 | 3 | 1047 | 16 | -1.456 / -1.366 / -0.558 / -0.098 |
| nobleHime | 20261203 | main guide/nape | 9522 | 33 | 2 | 7429 | 6 | -0.170 / -0.167 / -0.139 / -0.110 |
| nobleHime | 20261203 | main guide/neck | 8323 | 4 | 4 | 5704 | 4 | -73.576 / -73.526 / -72.521 / -69.640 |
| nobleHime | 20261203 | main guide/face | 3723 | 898 | 372 | 3682 | 889 | -4.416 / -3.301 / -1.178 / -0.123 |
| nobleHime | 20261203 | kind:fade | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | kind:child | 131700 | 12264 | 5614 | 103954 | 9637 | -82.342 / -7.424 / -2.266 / -0.155 |
| nobleHime | 20261203 | child/cranium | 24936 | 8531 | 4256 | 21748 | 6100 | -9.278 / -7.533 / -2.774 / -0.187 |
| nobleHime | 20261203 | child/ears | 5575 | 135 | 21 | 5122 | 88 | -1.690 / -1.458 / -0.562 / -0.012 |
| nobleHime | 20261203 | child/nape | 46798 | 152 | 5 | 36128 | 37 | -0.521 / -0.489 / -0.229 / -0.141 |
| nobleHime | 20261203 | child/neck | 39558 | 35 | 35 | 26262 | 20 | -82.342 / -80.872 / -70.934 / -23.263 |
| nobleHime | 20261203 | child/face | 14833 | 3411 | 1297 | 14694 | 3392 | -6.256 / -3.773 / -1.332 / -0.106 |
| nobleHime | 20261203 | kind:inner mass | 24750 | 10013 | 5483 | 23774 | 9930 | -83.929 / -50.479 / -5.925 / -0.393 |
| nobleHime | 20261203 | inner mass/cranium | 14249 | 6046 | 2931 | 14064 | 6039 | -8.283 / -7.453 / -3.440 / -0.270 |
| nobleHime | 20261203 | inner mass/ears | 1290 | 236 | 9 | 1141 | 210 | -1.139 / -1.081 / -0.311 / -0.109 |
| nobleHime | 20261203 | inner mass/nape | 7518 | 3588 | 2406 | 7044 | 3574 | -65.903 / -51.126 / -21.654 / -0.981 |
| nobleHime | 20261203 | inner mass/neck | 155 | 137 | 137 | 117 | 101 | -83.929 / -80.376 / -67.332 / -55.420 |
| nobleHime | 20261203 | inner mass/face | 1538 | 6 | 0 | 1408 | 6 | — / — / — / — |
| nobleHime | 20261203 | region:cranium | 44183 | 16312 | 8110 | 40104 | 13315 | -9.278 / -7.531 / -3.034 / -0.209 |
| nobleHime | 20261203 | region:ears | 7999 | 400 | 33 | 7310 | 314 | -1.690 / -1.457 / -0.464 / -0.033 |
| nobleHime | 20261203 | region:nape | 63838 | 3773 | 2413 | 50601 | 3617 | -65.903 / -51.121 / -21.634 / -0.898 |
| nobleHime | 20261203 | region:neck | 48036 | 176 | 176 | 32083 | 125 | -83.929 / -80.522 / -67.715 / -48.174 |
| nobleHime | 20261203 | region:face | 20094 | 4315 | 1669 | 19784 | 4287 | -6.256 / -3.682 / -1.306 / -0.107 |
| nobleHime | 20261203 | detail:main guide | 27700 | 2699 | 1304 | 22154 | 2091 | -73.576 / -7.670 / -2.303 / -0.181 |
| nobleHime | 20261203 | detail:child | 131700 | 12264 | 5614 | 103954 | 9637 | -82.342 / -7.424 / -2.266 / -0.155 |
| nobleHime | 20261203 | detail:inner mass | 24750 | 10013 | 5483 | 23774 | 9930 | -83.929 / -50.479 / -5.925 / -0.393 |

</details>

<details><summary>After: all kinds and regions, all seeds</summary>

| Preset | Seed | Group | Count | <3 mm | Inside | Compiler clear | Pushed + compiler clear | Inside depths mm |
|---|---:|---|---:|---:|---:|---:|---:|---|
| undercutFade | 20261127 | all | 47586 | 0 | 0 | 47586 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:main guide | 5412 | 0 | 0 | 5412 | 0 | — / — / — / — |
| undercutFade | 20261127 | main guide/cranium | 5412 | 0 | 0 | 5412 | 0 | — / — / — / — |
| undercutFade | 20261127 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | main guide/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:fade | 3564 | 0 | 0 | 3564 | 0 | — / — / — / — |
| undercutFade | 20261127 | fade/cranium | 3282 | 0 | 0 | 3282 | 0 | — / — / — / — |
| undercutFade | 20261127 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | fade/face | 282 | 0 | 0 | 282 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:child | 33396 | 0 | 0 | 33396 | 0 | — / — / — / — |
| undercutFade | 20261127 | child/cranium | 33277 | 0 | 0 | 33277 | 0 | — / — / — / — |
| undercutFade | 20261127 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | child/face | 119 | 0 | 0 | 119 | 0 | — / — / — / — |
| undercutFade | 20261127 | kind:inner mass | 5214 | 0 | 0 | 5214 | 0 | — / — / — / — |
| undercutFade | 20261127 | inner mass/cranium | 5214 | 0 | 0 | 5214 | 0 | — / — / — / — |
| undercutFade | 20261127 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:cranium | 47185 | 0 | 0 | 47185 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261127 | region:face | 401 | 0 | 0 | 401 | 0 | — / — / — / — |
| undercutFade | 20261127 | detail:main guide | 5412 | 0 | 0 | 5412 | 0 | — / — / — / — |
| undercutFade | 20261127 | detail:fade | 3564 | 0 | 0 | 3564 | 0 | — / — / — / — |
| undercutFade | 20261127 | detail:child | 33396 | 0 | 0 | 33396 | 0 | — / — / — / — |
| undercutFade | 20261127 | detail:inner mass | 5214 | 0 | 0 | 5214 | 0 | — / — / — / — |
| undercutFade | 20261128 | all | 47894 | 0 | 0 | 47894 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:main guide | 5676 | 0 | 0 | 5676 | 0 | — / — / — / — |
| undercutFade | 20261128 | main guide/cranium | 5676 | 0 | 0 | 5676 | 0 | — / — / — / — |
| undercutFade | 20261128 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | main guide/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:fade | 3256 | 0 | 0 | 3256 | 0 | — / — / — / — |
| undercutFade | 20261128 | fade/cranium | 2924 | 0 | 0 | 2924 | 0 | — / — / — / — |
| undercutFade | 20261128 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | fade/face | 332 | 0 | 0 | 332 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:child | 33616 | 0 | 0 | 33616 | 0 | — / — / — / — |
| undercutFade | 20261128 | child/cranium | 33508 | 0 | 0 | 33508 | 0 | — / — / — / — |
| undercutFade | 20261128 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | child/face | 108 | 0 | 0 | 108 | 0 | — / — / — / — |
| undercutFade | 20261128 | kind:inner mass | 5346 | 0 | 0 | 5346 | 0 | — / — / — / — |
| undercutFade | 20261128 | inner mass/cranium | 5346 | 0 | 0 | 5346 | 0 | — / — / — / — |
| undercutFade | 20261128 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:cranium | 47454 | 0 | 0 | 47454 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261128 | region:face | 440 | 0 | 0 | 440 | 0 | — / — / — / — |
| undercutFade | 20261128 | detail:main guide | 5676 | 0 | 0 | 5676 | 0 | — / — / — / — |
| undercutFade | 20261128 | detail:fade | 3256 | 0 | 0 | 3256 | 0 | — / — / — / — |
| undercutFade | 20261128 | detail:child | 33616 | 0 | 0 | 33616 | 0 | — / — / — / — |
| undercutFade | 20261128 | detail:inner mass | 5346 | 0 | 0 | 5346 | 0 | — / — / — / — |
| undercutFade | 20261129 | all | 48422 | 0 | 0 | 48422 | 0 | — / — / — / — |
| undercutFade | 20261129 | kind:main guide | 5720 | 0 | 0 | 5720 | 0 | — / — / — / — |
| undercutFade | 20261129 | main guide/cranium | 5720 | 0 | 0 | 5720 | 0 | — / — / — / — |
| undercutFade | 20261129 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | main guide/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | kind:fade | 3256 | 0 | 0 | 3256 | 0 | — / — / — / — |
| undercutFade | 20261129 | fade/cranium | 2959 | 0 | 0 | 2959 | 0 | — / — / — / — |
| undercutFade | 20261129 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | fade/face | 297 | 0 | 0 | 297 | 0 | — / — / — / — |
| undercutFade | 20261129 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | kind:child | 34012 | 0 | 0 | 34012 | 0 | — / — / — / — |
| undercutFade | 20261129 | child/cranium | 33891 | 0 | 0 | 33891 | 0 | — / — / — / — |
| undercutFade | 20261129 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | child/face | 121 | 0 | 0 | 121 | 0 | — / — / — / — |
| undercutFade | 20261129 | kind:inner mass | 5434 | 0 | 0 | 5434 | 0 | — / — / — / — |
| undercutFade | 20261129 | inner mass/cranium | 5434 | 0 | 0 | 5434 | 0 | — / — / — / — |
| undercutFade | 20261129 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:cranium | 48004 | 0 | 0 | 48004 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutFade | 20261129 | region:face | 418 | 0 | 0 | 418 | 0 | — / — / — / — |
| undercutFade | 20261129 | detail:main guide | 5720 | 0 | 0 | 5720 | 0 | — / — / — / — |
| undercutFade | 20261129 | detail:fade | 3256 | 0 | 0 | 3256 | 0 | — / — / — / — |
| undercutFade | 20261129 | detail:child | 34012 | 0 | 0 | 34012 | 0 | — / — / — / — |
| undercutFade | 20261129 | detail:inner mass | 5434 | 0 | 0 | 5434 | 0 | — / — / — / — |
| undercutLocks | 20261127 | all | 15092 | 0 | 0 | 15092 | 0 | — / — / — / — |
| undercutLocks | 20261127 | kind:main guide | 924 | 0 | 0 | 924 | 0 | — / — / — / — |
| undercutLocks | 20261127 | main guide/cranium | 856 | 0 | 0 | 856 | 0 | — / — / — / — |
| undercutLocks | 20261127 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | main guide/face | 68 | 0 | 0 | 68 | 0 | — / — / — / — |
| undercutLocks | 20261127 | kind:fade | 616 | 0 | 0 | 616 | 0 | — / — / — / — |
| undercutLocks | 20261127 | fade/cranium | 485 | 0 | 0 | 485 | 0 | — / — / — / — |
| undercutLocks | 20261127 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | fade/face | 131 | 0 | 0 | 131 | 0 | — / — / — / — |
| undercutLocks | 20261127 | kind:lock | 1408 | 0 | 0 | 1408 | 0 | — / — / — / — |
| undercutLocks | 20261127 | lock/cranium | 1369 | 0 | 0 | 1369 | 0 | — / — / — / — |
| undercutLocks | 20261127 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | lock/face | 39 | 0 | 0 | 39 | 0 | — / — / — / — |
| undercutLocks | 20261127 | kind:child | 4620 | 0 | 0 | 4620 | 0 | — / — / — / — |
| undercutLocks | 20261127 | child/cranium | 4458 | 0 | 0 | 4458 | 0 | — / — / — / — |
| undercutLocks | 20261127 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | child/face | 162 | 0 | 0 | 162 | 0 | — / — / — / — |
| undercutLocks | 20261127 | kind:inner mass | 7524 | 0 | 0 | 7524 | 0 | — / — / — / — |
| undercutLocks | 20261127 | inner mass/cranium | 7524 | 0 | 0 | 7524 | 0 | — / — / — / — |
| undercutLocks | 20261127 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:cranium | 14692 | 0 | 0 | 14692 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261127 | region:face | 400 | 0 | 0 | 400 | 0 | — / — / — / — |
| undercutLocks | 20261127 | detail:lock | 1408 | 0 | 0 | 1408 | 0 | — / — / — / — |
| undercutLocks | 20261127 | detail:fade | 616 | 0 | 0 | 616 | 0 | — / — / — / — |
| undercutLocks | 20261127 | detail:main guide | 924 | 0 | 0 | 924 | 0 | — / — / — / — |
| undercutLocks | 20261127 | detail:lock child | 2420 | 0 | 0 | 2420 | 0 | — / — / — / — |
| undercutLocks | 20261127 | detail:child | 2200 | 0 | 0 | 2200 | 0 | — / — / — / — |
| undercutLocks | 20261127 | detail:inner mass | 7524 | 0 | 0 | 7524 | 0 | — / — / — / — |
| undercutLocks | 20261128 | all | 16148 | 0 | 0 | 16148 | 0 | — / — / — / — |
| undercutLocks | 20261128 | kind:main guide | 924 | 0 | 0 | 924 | 0 | — / — / — / — |
| undercutLocks | 20261128 | main guide/cranium | 853 | 0 | 0 | 853 | 0 | — / — / — / — |
| undercutLocks | 20261128 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | main guide/face | 71 | 0 | 0 | 71 | 0 | — / — / — / — |
| undercutLocks | 20261128 | kind:fade | 682 | 0 | 0 | 682 | 0 | — / — / — / — |
| undercutLocks | 20261128 | fade/cranium | 507 | 0 | 0 | 507 | 0 | — / — / — / — |
| undercutLocks | 20261128 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | fade/face | 175 | 0 | 0 | 175 | 0 | — / — / — / — |
| undercutLocks | 20261128 | kind:lock | 1408 | 0 | 0 | 1408 | 0 | — / — / — / — |
| undercutLocks | 20261128 | lock/cranium | 1362 | 0 | 0 | 1362 | 0 | — / — / — / — |
| undercutLocks | 20261128 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | lock/face | 46 | 0 | 0 | 46 | 0 | — / — / — / — |
| undercutLocks | 20261128 | kind:child | 5126 | 0 | 0 | 5126 | 0 | — / — / — / — |
| undercutLocks | 20261128 | child/cranium | 4880 | 0 | 0 | 4880 | 0 | — / — / — / — |
| undercutLocks | 20261128 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | child/face | 246 | 0 | 0 | 246 | 0 | — / — / — / — |
| undercutLocks | 20261128 | kind:inner mass | 8008 | 0 | 0 | 8008 | 0 | — / — / — / — |
| undercutLocks | 20261128 | inner mass/cranium | 8008 | 0 | 0 | 8008 | 0 | — / — / — / — |
| undercutLocks | 20261128 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:cranium | 15610 | 0 | 0 | 15610 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261128 | region:face | 538 | 0 | 0 | 538 | 0 | — / — / — / — |
| undercutLocks | 20261128 | detail:lock | 1408 | 0 | 0 | 1408 | 0 | — / — / — / — |
| undercutLocks | 20261128 | detail:fade | 682 | 0 | 0 | 682 | 0 | — / — / — / — |
| undercutLocks | 20261128 | detail:main guide | 924 | 0 | 0 | 924 | 0 | — / — / — / — |
| undercutLocks | 20261128 | detail:lock child | 2640 | 0 | 0 | 2640 | 0 | — / — / — / — |
| undercutLocks | 20261128 | detail:child | 2486 | 0 | 0 | 2486 | 0 | — / — / — / — |
| undercutLocks | 20261128 | detail:inner mass | 8008 | 0 | 0 | 8008 | 0 | — / — / — / — |
| undercutLocks | 20261129 | all | 15004 | 0 | 0 | 15004 | 0 | — / — / — / — |
| undercutLocks | 20261129 | kind:main guide | 924 | 0 | 0 | 924 | 0 | — / — / — / — |
| undercutLocks | 20261129 | main guide/cranium | 854 | 0 | 0 | 854 | 0 | — / — / — / — |
| undercutLocks | 20261129 | main guide/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | main guide/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | main guide/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | main guide/face | 70 | 0 | 0 | 70 | 0 | — / — / — / — |
| undercutLocks | 20261129 | kind:fade | 572 | 0 | 0 | 572 | 0 | — / — / — / — |
| undercutLocks | 20261129 | fade/cranium | 399 | 0 | 0 | 399 | 0 | — / — / — / — |
| undercutLocks | 20261129 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | fade/face | 173 | 0 | 0 | 173 | 0 | — / — / — / — |
| undercutLocks | 20261129 | kind:lock | 1408 | 0 | 0 | 1408 | 0 | — / — / — / — |
| undercutLocks | 20261129 | lock/cranium | 1354 | 0 | 0 | 1354 | 0 | — / — / — / — |
| undercutLocks | 20261129 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | lock/face | 54 | 0 | 0 | 54 | 0 | — / — / — / — |
| undercutLocks | 20261129 | kind:child | 4422 | 0 | 0 | 4422 | 0 | — / — / — / — |
| undercutLocks | 20261129 | child/cranium | 4275 | 0 | 0 | 4275 | 0 | — / — / — / — |
| undercutLocks | 20261129 | child/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | child/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | child/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | child/face | 147 | 0 | 0 | 147 | 0 | — / — / — / — |
| undercutLocks | 20261129 | kind:inner mass | 7678 | 0 | 0 | 7678 | 0 | — / — / — / — |
| undercutLocks | 20261129 | inner mass/cranium | 7678 | 0 | 0 | 7678 | 0 | — / — / — / — |
| undercutLocks | 20261129 | inner mass/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | inner mass/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | inner mass/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | inner mass/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:cranium | 14560 | 0 | 0 | 14560 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| undercutLocks | 20261129 | region:face | 444 | 0 | 0 | 444 | 0 | — / — / — / — |
| undercutLocks | 20261129 | detail:lock | 1408 | 0 | 0 | 1408 | 0 | — / — / — / — |
| undercutLocks | 20261129 | detail:fade | 572 | 0 | 0 | 572 | 0 | — / — / — / — |
| undercutLocks | 20261129 | detail:main guide | 924 | 0 | 0 | 924 | 0 | — / — / — / — |
| undercutLocks | 20261129 | detail:lock child | 2508 | 0 | 0 | 2508 | 0 | — / — / — / — |
| undercutLocks | 20261129 | detail:child | 1914 | 0 | 0 | 1914 | 0 | — / — / — / — |
| undercutLocks | 20261129 | detail:inner mass | 7678 | 0 | 0 | 7678 | 0 | — / — / — / — |
| nobleHime | 20261201 | all | 183250 | 0 | 0 | 177102 | 0 | — / — / — / — |
| nobleHime | 20261201 | kind:main guide | 27700 | 0 | 0 | 26741 | 0 | — / — / — / — |
| nobleHime | 20261201 | main guide/cranium | 5478 | 0 | 0 | 5478 | 0 | — / — / — / — |
| nobleHime | 20261201 | main guide/ears | 1058 | 0 | 0 | 1058 | 0 | — / — / — / — |
| nobleHime | 20261201 | main guide/nape | 9738 | 0 | 0 | 9014 | 0 | — / — / — / — |
| nobleHime | 20261201 | main guide/neck | 7873 | 0 | 0 | 7638 | 0 | — / — / — / — |
| nobleHime | 20261201 | main guide/face | 3553 | 0 | 0 | 3553 | 0 | — / — / — / — |
| nobleHime | 20261201 | kind:fade | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | fade/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261201 | kind:child | 131100 | 0 | 0 | 126316 | 0 | — / — / — / — |
| nobleHime | 20261201 | child/cranium | 26913 | 0 | 0 | 26913 | 0 | — / — / — / — |
| nobleHime | 20261201 | child/ears | 5250 | 0 | 0 | 5250 | 0 | — / — / — / — |
| nobleHime | 20261201 | child/nape | 47989 | 0 | 0 | 44371 | 0 | — / — / — / — |
| nobleHime | 20261201 | child/neck | 37607 | 0 | 0 | 36441 | 0 | — / — / — / — |
| nobleHime | 20261201 | child/face | 13341 | 0 | 0 | 13341 | 0 | — / — / — / — |
| nobleHime | 20261201 | kind:inner mass | 24450 | 0 | 0 | 24045 | 0 | — / — / — / — |
| nobleHime | 20261201 | inner mass/cranium | 13979 | 0 | 0 | 13979 | 0 | — / — / — / — |
| nobleHime | 20261201 | inner mass/ears | 1300 | 0 | 0 | 1300 | 0 | — / — / — / — |
| nobleHime | 20261201 | inner mass/nape | 7694 | 0 | 0 | 7293 | 0 | — / — / — / — |
| nobleHime | 20261201 | inner mass/neck | 155 | 0 | 0 | 151 | 0 | — / — / — / — |
| nobleHime | 20261201 | inner mass/face | 1322 | 0 | 0 | 1322 | 0 | — / — / — / — |
| nobleHime | 20261201 | region:cranium | 46370 | 0 | 0 | 46370 | 0 | — / — / — / — |
| nobleHime | 20261201 | region:ears | 7608 | 0 | 0 | 7608 | 0 | — / — / — / — |
| nobleHime | 20261201 | region:nape | 65421 | 0 | 0 | 60678 | 0 | — / — / — / — |
| nobleHime | 20261201 | region:neck | 45635 | 0 | 0 | 44230 | 0 | — / — / — / — |
| nobleHime | 20261201 | region:face | 18216 | 0 | 0 | 18216 | 0 | — / — / — / — |
| nobleHime | 20261201 | detail:main guide | 27700 | 0 | 0 | 26741 | 0 | — / — / — / — |
| nobleHime | 20261201 | detail:child | 131100 | 0 | 0 | 126316 | 0 | — / — / — / — |
| nobleHime | 20261201 | detail:inner mass | 24450 | 0 | 0 | 24045 | 0 | — / — / — / — |
| nobleHime | 20261202 | all | 183400 | 0 | 0 | 177494 | 0 | — / — / — / — |
| nobleHime | 20261202 | kind:main guide | 27700 | 0 | 0 | 26780 | 0 | — / — / — / — |
| nobleHime | 20261202 | main guide/cranium | 5482 | 0 | 0 | 5482 | 0 | — / — / — / — |
| nobleHime | 20261202 | main guide/ears | 1114 | 0 | 0 | 1114 | 0 | — / — / — / — |
| nobleHime | 20261202 | main guide/nape | 9372 | 0 | 0 | 8705 | 0 | — / — / — / — |
| nobleHime | 20261202 | main guide/neck | 8112 | 0 | 0 | 7859 | 0 | — / — / — / — |
| nobleHime | 20261202 | main guide/face | 3620 | 0 | 0 | 3620 | 0 | — / — / — / — |
| nobleHime | 20261202 | kind:fade | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | fade/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261202 | kind:child | 131200 | 0 | 0 | 126607 | 0 | — / — / — / — |
| nobleHime | 20261202 | child/cranium | 27098 | 0 | 0 | 27098 | 0 | — / — / — / — |
| nobleHime | 20261202 | child/ears | 5515 | 0 | 0 | 5515 | 0 | — / — / — / — |
| nobleHime | 20261202 | child/nape | 45981 | 0 | 0 | 42559 | 0 | — / — / — / — |
| nobleHime | 20261202 | child/neck | 38427 | 0 | 0 | 37256 | 0 | — / — / — / — |
| nobleHime | 20261202 | child/face | 14179 | 0 | 0 | 14179 | 0 | — / — / — / — |
| nobleHime | 20261202 | kind:inner mass | 24500 | 0 | 0 | 24107 | 0 | — / — / — / — |
| nobleHime | 20261202 | inner mass/cranium | 14328 | 0 | 0 | 14328 | 0 | — / — / — / — |
| nobleHime | 20261202 | inner mass/ears | 1384 | 0 | 0 | 1384 | 0 | — / — / — / — |
| nobleHime | 20261202 | inner mass/nape | 7341 | 0 | 0 | 6948 | 0 | — / — / — / — |
| nobleHime | 20261202 | inner mass/neck | 112 | 0 | 0 | 112 | 0 | — / — / — / — |
| nobleHime | 20261202 | inner mass/face | 1335 | 0 | 0 | 1335 | 0 | — / — / — / — |
| nobleHime | 20261202 | region:cranium | 46908 | 0 | 0 | 46908 | 0 | — / — / — / — |
| nobleHime | 20261202 | region:ears | 8013 | 0 | 0 | 8013 | 0 | — / — / — / — |
| nobleHime | 20261202 | region:nape | 62694 | 0 | 0 | 58212 | 0 | — / — / — / — |
| nobleHime | 20261202 | region:neck | 46651 | 0 | 0 | 45227 | 0 | — / — / — / — |
| nobleHime | 20261202 | region:face | 19134 | 0 | 0 | 19134 | 0 | — / — / — / — |
| nobleHime | 20261202 | detail:main guide | 27700 | 0 | 0 | 26780 | 0 | — / — / — / — |
| nobleHime | 20261202 | detail:child | 131200 | 0 | 0 | 126607 | 0 | — / — / — / — |
| nobleHime | 20261202 | detail:inner mass | 24500 | 0 | 0 | 24107 | 0 | — / — / — / — |
| nobleHime | 20261203 | all | 184100 | 0 | 0 | 177904 | 0 | — / — / — / — |
| nobleHime | 20261203 | kind:main guide | 27700 | 0 | 0 | 26692 | 0 | — / — / — / — |
| nobleHime | 20261203 | main guide/cranium | 5240 | 0 | 0 | 5240 | 0 | — / — / — / — |
| nobleHime | 20261203 | main guide/ears | 1143 | 0 | 0 | 1143 | 0 | — / — / — / — |
| nobleHime | 20261203 | main guide/nape | 9593 | 0 | 0 | 8835 | 0 | — / — / — / — |
| nobleHime | 20261203 | main guide/neck | 8199 | 0 | 0 | 7949 | 0 | — / — / — / — |
| nobleHime | 20261203 | main guide/face | 3525 | 0 | 0 | 3525 | 0 | — / — / — / — |
| nobleHime | 20261203 | kind:fade | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | fade/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | kind:lock | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/cranium | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/ears | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/nape | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/neck | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | lock/face | 0 | 0 | 0 | 0 | 0 | — / — / — / — |
| nobleHime | 20261203 | kind:child | 131700 | 0 | 0 | 126919 | 0 | — / — / — / — |
| nobleHime | 20261203 | child/cranium | 26001 | 0 | 0 | 26001 | 0 | — / — / — / — |
| nobleHime | 20261203 | child/ears | 5600 | 0 | 0 | 5600 | 0 | — / — / — / — |
| nobleHime | 20261203 | child/nape | 47000 | 0 | 0 | 43483 | 0 | — / — / — / — |
| nobleHime | 20261203 | child/neck | 39166 | 0 | 0 | 37902 | 0 | — / — / — / — |
| nobleHime | 20261203 | child/face | 13933 | 0 | 0 | 13933 | 0 | — / — / — / — |
| nobleHime | 20261203 | kind:inner mass | 24700 | 0 | 0 | 24293 | 0 | — / — / — / — |
| nobleHime | 20261203 | inner mass/cranium | 14187 | 0 | 0 | 14187 | 0 | — / — / — / — |
| nobleHime | 20261203 | inner mass/ears | 1315 | 0 | 0 | 1315 | 0 | — / — / — / — |
| nobleHime | 20261203 | inner mass/nape | 7517 | 0 | 0 | 7118 | 0 | — / — / — / — |
| nobleHime | 20261203 | inner mass/neck | 157 | 0 | 0 | 149 | 0 | — / — / — / — |
| nobleHime | 20261203 | inner mass/face | 1524 | 0 | 0 | 1524 | 0 | — / — / — / — |
| nobleHime | 20261203 | region:cranium | 45428 | 0 | 0 | 45428 | 0 | — / — / — / — |
| nobleHime | 20261203 | region:ears | 8058 | 0 | 0 | 8058 | 0 | — / — / — / — |
| nobleHime | 20261203 | region:nape | 64110 | 0 | 0 | 59436 | 0 | — / — / — / — |
| nobleHime | 20261203 | region:neck | 47522 | 0 | 0 | 46000 | 0 | — / — / — / — |
| nobleHime | 20261203 | region:face | 18982 | 0 | 0 | 18982 | 0 | — / — / — / — |
| nobleHime | 20261203 | detail:main guide | 27700 | 0 | 0 | 26692 | 0 | — / — / — / — |
| nobleHime | 20261203 | detail:child | 131700 | 0 | 0 | 126919 | 0 | — / — / — / — |
| nobleHime | 20261203 | detail:inner mass | 24700 | 0 | 0 | 24293 | 0 | — / — / — / — |

</details>
