# Rear reference stroke fitting — Dec 6 WIP

This is a fixed-count undercut back-patch study on codex/guide-fit at 88f15a0, not style acceptance. Implementation remains uncommitted. No production compiler, C#, frame, frozen scorer, anchors, reference, threshold or self-test changed. No Qualia spend or held-out use.

## Intake and constraints

Axial flow has two signs. Added explicit trace alternatives rather than calling the outward anatomical-hint branch a failed hair path. All three suggestion views have zero excluded fade/nape weight and zero traced excluded points. Boundary seeds are not detected tips or hidden roots. The front boundary can be root-side; do not reverse its paths blindly.

Twelve additional posterior guides use explicitly selected view-local extents, with back_3/back_4 retained from the earlier two-path study. Actual root, UV, guide/control count, width, layer and other metadata stay fixed. All four non-root control coordinates may move, including visible endpoints; source observation endpoints stay fixed. Read report-scope-correction.json alongside the initial fit report.

The strict surface lift missed back_0 control 3 at its original clearance 0.024713618. A separate declared original-envelope-on-miss prior uses that input guide's existing maximum 0.038915975 only at this point. This is a changed depth prior, not a threshold change. No cross-view depth, station correspondence or hidden-root observation is claimed. Rootward gaps of 3.64–28.14 pixels remain unobserved.

## Dense primary-view check

Head-axis height through unchanged registration is 382.022684 px, so the unchanged 1.5% limit is 5.730340 px. Audit uses continuous target segments and an explicit source-sampling error bound. At 1px spacing, ten passes and two bounds straddled the limit. Uniform 0.25px audit refinement on the identical candidate proves all twelve; no candidate or gate changed during refinement. The preceding two paths already passed, making fourteen primary back paths in total. This does not prove multi-view or visibility acceptance.

| Guide | Compiled maximum upper bound px | Pass |
|---|---:|---|
| back_0 | 3.133366 | True |
| back_1 | 3.659496 | True |
| back_2 | 1.579632 | True |
| back_5 | 5.393890 | True |
| back_6 | 5.279234 | True |
| back_7 | 4.385082 | True |
| back_8 | 5.533919 | True |
| back_9 | 3.659567 | True |
| back_10 | 4.190013 | True |
| back_11 | 3.127569 | True |
| back_12 | 2.008233 | True |
| back_13 | 5.331342 | True |

## Frozen scoring, all terms retained

All guarded scores are zero: coverage remains below the unchanged gates. Full negative unclamped terms and per-zone flow are in score-rear-fit-02/comparison.json; do not replace them with clamped values.

| Seed | Bishop deg | pushShare | Front coverage | 3/4 | Side | Back |
|---|---:|---:|---:|---:|---:|---:|
| 20261127 | 23.682058 | 0 | 0.911914 | 0.838398 | 0.812521 | 0.772470 |
| 20261128 | 22.465789 | 0 | 0.904710 | 0.852816 | 0.814757 | 0.786910 |
| 20261129 | 22.465789 | 0 | 0.883922 | 0.839644 | 0.831873 | 0.786866 |

Closer curves trade back coverage down from 0.798–0.809 for the unfitted patch to 0.772–0.787. Footprint is 56/80 versus baseline 54/80: six gains and four losses, including one non-posterior loss. Do not claim all effects are posterior. No count/width sweep or layer removal.

## Tests and native calibration

33/33 focused tests pass; final five-LOD TS/C# parity passes. Offline strict type checks passed on the new fitter/audit modules. Existing imported evaluate.ts diagnostic remains documented separately.

| View | Hair IoU | Silhouette IoU | Landmark error px | Check A |
|---|---:|---:|---:|---|
| front | 0.996819965 | 0.999354517 | 0.000281295 | True |
| 34 | 0.997931963 | 0.999468118 | 0.000163050 | True |
| side | 0.998612422 | 0.999455820 | 0.000263915 | True |
| back | 0.998682922 | 0.999338613 | 0.000233500 | True |

Native job m3-rear-fit-01 completed on snapshot 1bbac456961c10de22d9862a033b16176a931a30 with unchanged rig bf387c96dd651de323e8381b507e3c0ee97f1460a07870d86ec189194a98f234. Runner reports junction/scripts restored and recovery state removed. Capture retains atlas1/MSAA1/ForceEnable pins. No capture, license or project-setting changes.

## Visual result and next work

Inspected front, 3/4, side and back in the native before/after sheet. Back ribbons have closer reference curvature, but open crown gaps, rear holes, coarse overlaps and vertical fringe remain. No outline/style acceptance. Native automatic framing differs; fixed-camera scorer is the numerical comparison. Hime is unchanged in this continuation; prior control regressions remain in guide-legacy-stack-control.md.

[Native four-view sheet](../../previews/v2-slice2/guide-fit/rear-fit-01/undercutLocks.png).

Next serialize reviewed guides2d with explicit source orientation/visibility and depth assumptions. Diagnose crown/back layer ordering and coverage at fixed counts before expanding the fitter to front; root-side front boundaries require different intake. Reserve 3/4 validation; no tuning to validation views or held-out shag. Full AET-60 remains incomplete.
