# AET-45: first scorer-measured shape checkpoint

December 3, 2026. Experimental work on `codex/aet45-shape`, based on `e9b37ce`. AET-45 is **not complete**. The optional comb stage is off by default; no shipped preset is changed. Jaycee subsequently authorized packaging this checkpoint and prototype as **WIP: not accepted**, for commit and push on this branch only. No merge or PR is authorized. See [the full review handoff](../aet45-review-handoff.md).

## Scope and frozen inputs

Measure the actual `undercutLocksV2Preset.json` against the Tobin game reference before changing its shape. The approved scorer is configured around `undercutFadeV2Preset.json`; its anchors and shipped guard measurements remain frozen. The tables below explicitly apply those same anchors/guards to undercutLocks. This does not create a new calibration baseline or relax a guard.

The work uses manual, fixed hypotheses about guide direction and fringe lift. Lock count stays 32, root width stays 0.1, and child/InnerMass counts and widths stay unchanged. There is no automated search, Qualia run or count/width sweep. Search remains blocked until a supplied held-out preset is frozen. The other dirty worktree at `C:/Dev/scratch/AetherStrand-v2` remains read-only.

Frozen evaluator SHA256: `da65a72389ea1dda808c473a4a2e1c9d50dd6d9e87f31a7e27a79012ebd6fdb8`.

| Input | SHA256 |
|---|---|
| anchors | ABFA57ABC938937AD8A2444BAFA3146FD1D4E3A446A82BB88CFAC71BBB5FAA86 |
| styles | CDAF8AB3126B48F170207F431192C095A3B1D1A7082219E5F9DE1624DC02F44D |
| undercut flow annotations | EA360E507D53CAF15BC7DD2F73230B4645D31A0EF14E1EB555DB7C36B587C47E |

## Prototype and visual finding

The TS/C# short-lock sweep accepts an optional canonical guide-space `direction` vector and `directionBlend` weights for the existing fringe/crown/nape regions. At each step it projects the axis into the scalp tangent plane and blends it with the existing radial sweep. Region classification and random draws are unchanged. Zero/absent direction or weights retain the old output. A parallel axis retains the existing radial fallback; opposite blended tangents fall back to the directed tangent instead of producing a zero-length step.

The first prototype used direction `(-0.6, 0.7, -1)`, fringe/crown weights 1, nape 0 and the original 90-degree fringe lift. It made upright hooks and worsened front Flow. It is preserved locally as `work/aet45/rejected-comb-up-left.json`.

The corrected prototype uses `(1, 0, -1)` with the same weights and a 35-degree fringe root lift. All other geometry data match undercutLocks. Front Flow improves, but front Outline and side Flow regress; the 3/4 flow mismatch and patchy back remain. The four Unity views still show hooked, short-looking bodies instead of the reference's coherent swept locks. This is **not an accepted shape improvement**. Its preset has a distinct experimental ID/display name; that metadata-only rename after capture was checked to leave the complete mesh byte-identical.

[Visual comparison sheet](../../../work/aet45/shape-sheet.png) · [Scorer overlay sheet](../../../work/aet45/overlay-sheet.png)

## Check A

The capture scripts, camera selection and filtering code are unchanged from the approved scorer. Both the actual locks baseline and corrected prototype ran through the existing Unity queue on this worktree's snapshot, with the shared project restored afterward. Each manifest records atlas 1, MSAA 1 and ForceEnable; capture logs confirm `QualitySettings.anisotropicFiltering=ForceEnable`.

The original thresholds remain hair IoU >= 0.97, silhouette IoU >= 0.98, maximum landmark error <= 2 px.

| Capture | View | Hair IoU | Silhouette IoU | Max landmark error px | Pass |
|---|---|---:|---:|---:|---|
| Baseline | front | 0.996950171 | 0.999491453 | 0.000221401 | True |
| Baseline | 34 | 0.997122610 | 0.999331387 | 0.000098431 | True |
| Baseline | side | 0.997854679 | 0.999258853 | 0.000229957 | True |
| Baseline | back | 0.999103861 | 0.999591689 | 0.000151089 | True |
| Corrected comb | front | 0.996918533 | 0.999395449 | 0.000248849 | True |
| Corrected comb | 34 | 0.997881585 | 0.999477891 | 0.000173878 | True |
| Corrected comb | side | 0.998876549 | 0.999626234 | 0.000266119 | True |
| Corrected comb | back | 0.999084211 | 0.999557426 | 0.000236582 | True |

## Unclamped normalized terms

Negative values are retained. Values are **not** the clamped presentation scores. Every measured term for all three seeds is reported, including the honest unchanged preset. Guarded aggregate score is 0 for each seed in every run.

### Unchanged undercutLocks

| Seed | View | Outline | Tips | Flow | Lock size |
|---:|---|---:|---:|---:|---:|
| 20261127 | front | 0.051728957 | 0.074460613 | -0.149293793 | -0.681374241 |
| 20261127 | 34 | 0.339603877 | 0.131393665 | -0.143525362 | -0.973443859 |
| 20261127 | side | 0.094540513 | 0.006427330 | 0.314794053 | -0.317291029 |
| 20261127 | back | -0.474167958 | -0.040526510 | 0.211021580 | -1.546043869 |
| 20261128 | front | 0.030908224 | -0.021855763 | -0.068931949 | -0.675466131 |
| 20261128 | 34 | 0.224533218 | 0.066927994 | -0.115559905 | -0.967664085 |
| 20261128 | side | 0.088917526 | 0.008121871 | 0.346444836 | -0.314969049 |
| 20261128 | back | -0.473247574 | 0.002788278 | 0.181191590 | -1.531736147 |
| 20261129 | front | 0.053049335 | -0.053415825 | -0.135249559 | -0.683817197 |
| 20261129 | 34 | 0.258434949 | 0.117390211 | -0.193230678 | -0.972824902 |
| 20261129 | side | 0.084254193 | -0.009170268 | 0.347772755 | -0.315579997 |
| 20261129 | back | -0.463591551 | -0.008367378 | 0.162805891 | -1.529916514 |

| Seed | Bishop step deg | Pushed vertex share | Push p95 | Guard failures |
|---:|---:|---:|---:|---|
| 20261127 | 45.314989685 | 0.469077638 | 0.009463738 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| 20261128 | 40.640300925 | 0.472789116 | 0.009428506 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| 20261129 | 39.025158989 | 0.476806185 | 0.009627033 | Bishop step worse than shipped; pushed share above 1.25x shipped |

### Rejected up-left comb

| Seed | View | Outline | Tips | Flow | Lock size |
|---:|---|---:|---:|---:|---:|
| 20261127 | front | -0.051669956 | 0.043655917 | -0.447149690 | -0.619226108 |
| 20261127 | 34 | 0.123247151 | 0.212609831 | -0.105605963 | -0.948089511 |
| 20261127 | side | 0.066899809 | 0.000741371 | 0.260844761 | -0.310236579 |
| 20261127 | back | -0.474890930 | -0.097041004 | 0.120273688 | -1.566084116 |
| 20261128 | front | -0.091962534 | 0.068048121 | -0.372831446 | -0.652384950 |
| 20261128 | 34 | 0.177079734 | 0.125382935 | -0.209349617 | -0.955300754 |
| 20261128 | side | 0.051297718 | -0.009274405 | 0.221389769 | -0.316915721 |
| 20261128 | back | -0.463827828 | -0.025992653 | 0.073292302 | -1.560846202 |
| 20261129 | front | -0.140419576 | 0.161365532 | -0.326301729 | -0.648306775 |
| 20261129 | 34 | 0.097470774 | 0.039763893 | -0.206882211 | -0.954632012 |
| 20261129 | side | 0.059368577 | -0.017559097 | 0.266651164 | -0.313714079 |
| 20261129 | back | -0.477524214 | -0.058482025 | 0.043284450 | -1.562176532 |

| Seed | Bishop step deg | Pushed vertex share | Push p95 | Guard failures |
|---:|---:|---:|---:|---|
| 20261127 | 39.058351083 | 0.425343552 | 0.008333685 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| 20261128 | 40.802702501 | 0.445454545 | 0.008295192 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| 20261129 | 41.213120398 | 0.449088247 | 0.008354824 | Bishop step worse than shipped; pushed share above 1.25x shipped |

### Corrected comb (still rejected)

| Seed | View | Outline | Tips | Flow | Lock size |
|---:|---|---:|---:|---:|---:|
| 20261127 | front | -0.047679036 | 0.100336806 | 0.070398089 | -0.662070969 |
| 20261127 | 34 | 0.345231402 | 0.221672577 | -0.151103535 | -0.946839064 |
| 20261127 | side | 0.052725033 | 0.005757093 | 0.075111799 | -0.310268760 |
| 20261127 | back | -0.468517758 | -0.092542888 | 0.155703015 | -1.570720110 |
| 20261128 | front | -0.015389234 | -0.000735204 | 0.084474811 | -0.673089157 |
| 20261128 | 34 | 0.324420177 | 0.095496123 | -0.170266968 | -0.958109971 |
| 20261128 | side | 0.044929330 | -0.030319761 | -0.023060390 | -0.314116531 |
| 20261128 | back | -0.466676991 | -0.075288770 | 0.200795738 | -1.563160125 |
| 20261129 | front | 0.008062530 | 0.010867821 | 0.089101500 | -0.669711745 |
| 20261129 | 34 | 0.306445908 | 0.150165532 | -0.226420132 | -0.949411724 |
| 20261129 | side | 0.047505137 | 0.014926220 | 0.024306601 | -0.311032082 |
| 20261129 | back | -0.475732398 | -0.055369599 | 0.155861597 | -1.567507852 |

| Seed | Bishop step deg | Pushed vertex share | Push p95 | Guard failures |
|---:|---:|---:|---:|---|
| 20261127 | 49.286297415 | 0.459706233 | 0.008397654 | Bishop step worse than shipped; pushed share above 1.25x shipped; 34 top coverage below 0.902 |
| 20261128 | 43.888000541 | 0.471606307 | 0.008368306 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| 20261129 | 47.618763358 | 0.467475340 | 0.008426291 | Bishop step worse than shipped; pushed share above 1.25x shipped |

## Diagnosis and next causal work

The per-layer diagnostic originally conflated InnerMass with its parent because those cards share seeds. It now classifies layer 0 explicitly before resolving parent seeds. No evaluator code was changed. Main-lock geometry itself contributes the incorrect vertical front directions: the unchanged main locks' dominant axial front angle is 88.81 degrees versus the reference top's -27.50 degrees. The corrected main locks reach -39.10 degrees in front, but 89.51 degrees in 3/4 versus the reference top's -23.96 degrees. These summaries diagnose direction; they are not additional acceptance thresholds.

The worst seed-20261127 Bishop step belongs to a child card in both the unchanged preset (45.31499 degrees, frames 0→1, parentIndex 62) and corrected prototype (49.28630 degrees, frames 2→3, parentIndex 52). The earlier description calling both the first frame pair was incorrect. The compiler and binding guards therefore already reject the honest locks preset before this experiment. The prototype additionally loses the 3/4 top-coverage floor on seed 20261127. Those failures remain failures.

Next causal work must address the projected 3D lock trajectories and the child root/first-segment kink while preserving the soft hairline and full card layers. A global axis plus reduced lift is insufficient. Do not adopt this prototype, mask the problem with layer removal, or tune the scorer to it.

## Verification and artifacts

The standalone mirror builds without errors. CX-3 passes on unchanged locks and both prototype presets. Three direction tests pass: disabled-path byte identity across all four shipped meshes; finite, nonzero tangent steps following the authored axis; and a parallel-axis fallback. Seven existing scorer tests and five Stop 3 protection/bundle tests also pass. All four shipped mesh hashes match the pre-change measurements exactly across positions, normals, tangents, UV0-UV3, colors and indices.

| Shipped preset | SHA256 of mesh channels |
|---|---|
| undercutFade | b01cccca757ad7af586c5311197794a34ecb7364ae87d17f853c34fa9a72639a |
| undercutLocks | 7f0bfb4e4448466faf3728687dcd772cd9dc4fd431410e6b99429df157e71b5e |
| nobleHime | a250cc6b9a09fd99e213ee6d07c7ea9585995a6ef06c6858dc5bb583479c613d |
| nobleHimeSimple | 1b1e6a0434e96465e29be2776df29f83489b19bb0f0aa81439af9994591fd9f9 |

The approved `scorer/stop2` branch remains at `e9b37ce`, unmerged with no PR. No frozen evaluator, reference, anchor or threshold has changed.

Local raw reports are in `work/aet45/{baseline-locks,comb-prototype,comb-swept}/score.json`; calibration JSON and overlays are in `work/aet45/{calibration-locks,calibration-swept}/`. The per-zone/per-layer data are `work/aet45/flow-diagnosis.json`; child-curve/frame details are `work/aet45/curve-diagnosis.txt`. Reproduction scripts, rejected preset, tests and parity stdout are alongside them.

Unity job IDs and snapshot trees: `aet45-shape-baseline-locks` / `50dead2e3c52`; rejected `aet45-shape-comb` / `f106062769ce`; corrected `aet45-shape-swept` / `65c69fe998f9`. Raw manifests, PNGs, logs and restored-project results are in the corresponding `work/unity-results/` folders.

## Claude review handoff

Claude's read-only CLI returned its weekly usage limit, resetting Dec 6 at 1am America/Chicago. [AET-57](https://linear.app/aetherstrand/issue/AET-57/cannot-reach-claude-aet-45-scorer-measured-shape-review) records the failed contact and review request. Jaycee has now explicitly authorized this WIP commit and push for review only despite Claude's unavailable review. Shape acceptance remains withheld; no merge or PR is authorized.

Goal: review the global-axis failure and child-geometry guards. Folder/branch: `C:/Users/jayce/.codex/worktrees/v2-scorer/AetherStrand-v2`, `codex/aet45-shape`, parent `e9b37ce`. Files: the TS/C# universal compilers, `src/v2/shortLockDirection.test.ts`, and `Presets/V2/aet45CombDirectionPrototype.json`. Read-only review; no edits allowed. Rule out count/width sweeps, evaluator/reference/threshold changes, and edits in the other dirty worktree. Done check: an actionable source-backed diagnosis and a minimal next causal geometry change, with TS/C# parity and all-view visual/scorer validation required before adoption.
