# Local reference-guide study — unaccepted WIP, 2026-12-06

Continued locally after Qualia exhausted its credits. Owning branch `codex/guide-fit`, baseline `88f15a0e52760b749c09baf7b8816d17468cecee`. No production compiler, card-frame, comb-direction, frozen evaluator, anchor, reference or threshold changes. No count/width sweep, removed layer, held-out input, search, commit, push, merge or PR.

## Confirmed results

The new offline tools compose the frozen camera registration, fit ordered strokes, diagnose incompatible endpoint assignments, propose masked orientation streamlines, and lift explicitly assigned primary-view traces onto the known bound head. They use the existing spline and compiler. This is authoring research, not completed AET-60 or accepted AET-45 shape.

The two attempted side/back paired-view fits failed. The assigned endpoints miss their opposite-view epipolar lines by 26–36 crop pixels. Those exact paired stations are inconsistent under the frozen registration; this does not rule out other correspondences. The first image-only fit created raw path interiors (12/17 and 15/17 sampled points inside for back_3/back_4). Adding the existing clearance as a soft penalty did not make the evidence feasible. Both exhausted their fixed 55 iterations; no budget, threshold or reference was relaxed. The production head projector kept the final meshes outside, but cannot validate these paths.

The separate surface-prior study changes only point arrays on `back_3` and `back_4`, preserving their original roots, widths, layers, identities and total authored count of 32. Explicit assignments are back_boundary_6 and back_boundary_9. Their source is vertices of the existing manually traced main-lock/fade boundary, not automatically detected clump tips. Depth comes from the known head and original control clearances, not triangulation. Rootward observation gaps remain 10.694/14.220 px. Control reprojection below 9e-14 px is only ray preservation, not dense spline or style acceptance.

Authored-card footprint improves from 52/80 to 54/80: two posterior cells gained, none lost. The advance prediction of at least four gained cells was not met. Maximum compiler path correction remains 0.008033 units. Frozen back coverage and back flow improve across all three seeds, but every guarded style score remains zero.

| Case | Seed | Bishop deg | Push share | Inside vertices | Back coverage | Back flow, unclamped | Guarded score |
|---|---:|---:|---:|---:|---:|---:|---:|
| baseline | 20261127 | 68.408 | 0.000 | 0 | 0.503177 | 0.151617 | 0.000 |
| baseline | 20261128 | 63.018 | 0.000 | 0 | 0.491761 | 0.149906 | 0.000 |
| baseline | 20261129 | 58.823 | 0.000 | 0 | 0.449209 | 0.127025 | 0.000 |
| image-only | 20261127 | 68.408 | 0.000 | 0 | 0.467155 | 0.149413 | 0.000 |
| image-only | 20261128 | 63.018 | 0.000 | 0 | 0.460340 | 0.146369 | 0.000 |
| image-only | 20261129 | 58.823 | 0.000 | 0 | 0.443227 | 0.129742 | 0.000 |
| clearance-penalty | 20261127 | 68.408 | 0.000 | 0 | 0.462159 | 0.146129 | 0.000 |
| clearance-penalty | 20261128 | 63.018 | 0.000 | 0 | 0.452057 | 0.141802 | 0.000 |
| clearance-penalty | 20261129 | 58.823 | 0.000 | 0 | 0.424887 | 0.119645 | 0.000 |
| surface-lift | 20261127 | 68.408 | 0.000 | 0 | 0.623954 | 0.222960 | 0.000 |
| surface-lift | 20261128 | 63.018 | 0.000 | 0 | 0.620470 | 0.228810 | 0.000 |
| surface-lift | 20261129 | 58.823 | 0.000 | 0 | 0.590407 | 0.212411 | 0.000 |

Full front/3/4/side/back normalized **unclamped** terms, raw per-zone flow, coverage and guard reasons are retained in [original cases](../reviews/guide-fit-20261206/score-01/comparison.json) and [surface case](../reviews/guide-fit-20261206/score-02/comparison.json). The frozen zones are top/sides/back/fade/nape; no unsupported fringe/crown split was fabricated. Fade and nape flow weights remain zero.

## Validation

- 25/25 focused tests pass under portable Node 22: unchanged guide tests plus camera, fitting, epipolar, masked field, streamlines and ray lift tests.
- Strict core TypeScript checking passes. CLI entry-point checking retains the single pre-existing `tools/scorer/evaluate.ts:45` TS7053 error; checking that frozen file alone produces byte-identical diagnostics. No suppression or frozen-source fix.
- TS/C# float32 parity passes all comparisons/five LODs for the first fitted study and final surface study. Mirror build passes with zero warnings/errors.
- All 12 native Check A views pass across three WIP candidates. Final surface hair IoU front/3/4/side/back: 0.997161/0.997745/0.998893/0.999009; silhouette IoU 0.999417/0.999424/0.999575/0.999519. Maximum landmark error per view: 0.000316/0.000143/0.000237/0.000245 px. Thresholds remain 0.97/0.98/2 px.
- Native captures use atlas 1 / MSAA 1 / ForceEnable. Existing licensed local snapshot runner was used; no remote Unity/license claim. Scratch package junction restored to `C:/Dev/scratch/AetherStrand-v2` after jobs.
- Replayed authoring streamlines are numerically identical after metadata correction. Front/side/back each report zero excluded-weight pixels and zero trace points in excluded fade/nape zones. Hime's 61x78 game crop remains below the frozen detail floor; proposals explicitly mark detailSupported false and no Hime fit was claimed.
- Evaluator inventory remains `2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b`. `scorer/stop2` remains e9b37ce833d39799a0ff1dae52168620859cebca.

## Native visual review and framing limitation

Inspected front, 3/4, side and back against the previous explicit-guide study, including a final reinspection of the surface sheet. Two longer curved rear ribbons are visible. Crown holes, rough fringe and incomplete back mass remain; the overall style is unaccepted. The inherited Bishop failure is unchanged by these two rear guides.

The unchanged native capture harness automatically frames hair bounds. The longer surface paths cause roughly 0.040584 m camera retreat; the 3/4 head is visibly smaller in the raw sheet. These are raw native views, **not matched-framing proof**. Frozen scorer comparisons use unchanged fixed cameras and are the basis of the numerical coverage comparison. Camera code was not changed to conceal this limitation.

[Image-only comparison](../../previews/v2-slice2/guide-fit/stroke-01/undercutLocks.png) · [clearance comparison](../../previews/v2-slice2/guide-fit/stroke-02/undercutLocks.png) · [surface-prior four-view comparison](../../previews/v2-slice2/guide-fit/surface-01/undercutLocks.png).

## Remaining hypotheses and next work

Explicit surface-supported traces can recover useful posterior card footprints without width/count tuning. Two guides are insufficient to fix the crown or establish global flow. Further work needs independently reviewed view-local clump observations and visible intervals, more complete crown/back path authoring at fixed counts, a diagnostic locating the inherited maximum Bishop bend, and dense cross-view spline/card validation. No unsupported paired endpoints should be retried with stronger priors or more iterations. The small Hime crop cannot support detailed cross-style curve acceptance.

WIP source and candidate JSONs remain local and uncommitted. Reports retain failed experiments as well as improvements. Frozen thresholds and hashes, the held-out shag and scorer/stop2 are untouched.
