# Guide profiles: retained legacy arc sink — fixed data control, Dec 6

Status: uncommitted WIP on `codex/guide-fit`, baseline `88f15a0`. This is a confirmed cause and a narrowly successful continuity control, not accepted hairstyle quality. No production compiler, card-frame/comb code, frozen scorer, anchor, reference, threshold or self-test changes. No count/width sweep or removed card layer. Historical AET-45 ramp code was not reintroduced.

## Confirmed cause

Replayed the worst retained undercut fade child at seeds 20261127/28/29. Generated path maximum turns were 9.685/2.810/6.989 degrees. After `applyLayerStack`, they became 126.800/129.879/123.165 degrees. Point 2 has signed distances -0.029529/-0.036381/-0.036311 head units, and segment 1→2 grows from 0.005086/0.004045/0.003970 to 0.044285/0.046155/0.046689. Push-out preserves those enlarged lengths and leaves path turns 72.121/86.369/65.527 degrees; final Bishop steps are 68.408/63.018/58.823.

The explicit main paths bypass this shaper, but retained procedural curves still inherited the profile's legacy `guideGeneration.layerStack`. This is the earliest confirmed source of this guard failure. The tracing tool now handles current source markers and arbitrary report nesting; disposable source copies use unique names and must reproduce production mesh channels, all curves and stats exactly. All three replays pass that equality check. One concurrent probe initially hit a shared-copy race; unique per-report filenames fixed the tool. The first two reports accidentally recorded the JSON-quoted source hash; accompanying `source-provenance.json` records the actual raw hash and retains the original reports unchanged. No production output was edited to fit the trace.

## Fixed control and invariants

`makeGuideStackControl.ts` removes only the inherited legacy sink block from a copy of each explicit-guide profile. It asserts that restoring the removed object makes every preset value equal to the input. The production guide-stage representation, layers and all authored points are unchanged. Before/after source hashes and the prediction were written before frozen evaluation.

Undercut input is the prior two-guide surface study. Hime input is the final committed `HimeCurtainGuideProfile.json`, with hairline interpolation still off. New files are `Presets/V2GuideStudies/UndercutRearNoLegacyStackWip.json` and `HimeNoLegacyStackWip.json`; neither replaces the original profile or a shipped preset.

Three-seed exact conservation verifies counts, roots/identity/seeds/non-path metadata and every authored path. Undercut: 96 emitted authored curves unchanged; MainLocks, StrandCards and InnerMass vertex positions **and all attributes** unchanged; only FadeCaps move. Hime: 174 emitted authored curves unchanged; its retained procedural hairline and children move inside MainLocks (7,012/7,108/7,104 vertices), while InnerMass remains exact. Those Hime changes require visual review and explain why the control is not assumed harmless.

## Frozen results

| Style | Seed | Bishop degrees before → control | Raw inside / pushShare | Coverage front / 3/4 / side / back | Guarded score |
|---|---:|---|---|---|---:|
| Undercut | 20261127 | 68.407694 → 20.878648 | 0 / 0 | 0.911914 / 0.836974 / 0.693248 / 0.623954 | 0 |
| Undercut | 20261128 | 63.017970 → 20.878648 | 0 / 0 | 0.904710 / 0.853706 / 0.683099 / 0.620579 | 0 |
| Undercut | 20261129 | 58.823026 → 20.878648 | 0 / 0 | 0.883922 / 0.839644 / 0.717473 / 0.590407 | 0 |
| Hime | 20261201 | 85.247828 → 30.380903 | 0 / 0 | 0.906882 / 0.849111 / 0.902335 / 0.999636 | 0 |
| Hime | 20261202 | 66.719497 → 39.846020 | 0 / 0 | 0.916496 / 0.863350 / 0.919938 / 0.999787 | 0 |
| Hime | 20261203 | 92.886361 → 32.530745 | 0 / 0 | 0.901908 / 0.876011 / 0.900316 / 0.999962 | 0 |

All six control Bishop checks pass unchanged frozen ceilings. Every guarded style score remains zero because coverage fails: undercut 3/4/side/back at all seeds, plus front on seed 20261129; Hime 3/4 at all seeds. All controls retain zero raw inside vertices, invalid roots and scorer pushes.

**Hime is not a “nothing gets worse” result.** Front coverage changes -0.002503/+0.003449/-0.000580; front unclamped outline changes -0.012385/+0.000191/-0.028590 and flow changes -0.003053/-0.003579/-0.005035. 3/4 coverage improves slightly, but all three 3/4 outline values fall. Back values are unchanged. No cutoff was weakened and no default profile is promoted.

All terms, including negative honest values, and per-zone flow are retained in [undercut JSON](../reviews/guide-stack-20261206/stack-undercut-01/comparison.json) and [Hime before/control JSON](../reviews/guide-stack-20261206/stack-hime-01/comparison.json). They preserve the same frozen weights, anchors, references and seed offsets. The undercut prior is archived with the earlier [surface study](../reviews/guide-fit-20261206/score-02/comparison.json).

## Checks and native review

- 25/25 focused tests pass; strict TS on the three changed/new stage-control diagnostics passes. The existing CLI inherited evaluate.ts diagnostic remains documented, not suppressed.
- Five-LOD TS/C# parity passes both new controls. No C# or TS runtime compiler source changed.
- Native jobs `m3-stack-undercut-01` and `m3-stack-hime-01` completed through the existing snapshot runner on tree `65dca840fc19348fe6da198ac697f8404c665b4b`, unchanged rig hash `bf387c96dd651de323e8381b507e3c0ee97f1460a07870d86ec189194a98f234`.
- All eight new Check A views pass at unchanged 0.97 hair IoU / 0.98 silhouette IoU / 2 px landmark limits. Exact per-view results are archived with the calibration JSONs. Both manifests record atlas1/MSAA1/ForceEnable; both native logs report QualitySettings.anisotropicFiltering=ForceEnable.
- The package junction is restored to Claude main and no recovery state remains. No editor/license/project-setting edits.

Inspected native front, 3/4, side and back for both controls, then reinspected the final sheets. Undercut fade cards lie more evenly below the unchanged authored mass; its open crown, frontal fence and posterior gaps remain. Hime's retained fringe changes; its flared side panels, broken fringe and excessive highlights remain. No claim that undercut forehead hooks or global outlines are fixed follows from a fade-child continuity result.

[Undercut four-view comparison](../../previews/v2-slice2/guide-fit/stack-undercut-01/undercutLocks.png) and [Hime four-view comparison](../../previews/v2-slice2/guide-fit/stack-hime-01/nobleHime.png). These are raw native sheets. Native automatic hair-bound framing remains a confound: the undercut outline matrices change by up to 0.040584 in the translation term (front chin y 929.749 → 959.437 px). No camera or capture code was edited. Frozen style scoring used its unchanged fixed cameras; exact mesh conservation gives the main-path comparison.

## Next work

Keep these as explicit WIP controls and retain the Hime regressions. The remaining shape problem is guide layout/coverage, not this maximum fade bend. Crown overlays show the four bridge paths confined to short arcs near the crown; they do not establish matched reference clumps. Next develop reviewed view-local stroke sidecars and dense compiled-card/spline projection diagnostics, then change a declared crown/back patch at fixed counts. Do not infer paired stations or hidden roots from the current unpaired streamlines. Finish AET-60 criteria and reserved 3/4 validation before any style acceptance; no held-out/search use.
