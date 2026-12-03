# AET-45 review handoff — WIP: not accepted

Jaycee authorized committing and pushing this prototype for review only on December 3, 2026. This authorization covers the WIP publication despite Claude's unavailable review. It does not accept the shape or authorize a merge, PR, search run, or further implementation in this handoff. Stop after publication.

## Location, ownership and review range

- Folder: `C:/Users/jayce/.codex/worktrees/v2-scorer/AetherStrand-v2`
- Branch: `codex/aet45-shape`
- Parent commit: `e9b37ce833d39799a0ff1dae52168620859cebca`
- Review commit: the single child commit titled **WIP: not accepted**. Its hash is reported after push; review with `git diff e9b37ce..HEAD` on this branch.
- Issue: [AET-45](https://linear.app/aetherstrand/issue/AET-45/v2-undercut-top-and-crown-read-as-small-curls-not-big-swept-locks).
- Review-contact issue: [AET-57](https://linear.app/aetherstrand/issue/AET-57/cannot-reach-claude-aet-45-scorer-measured-shape-review). Claude's read-only CLI returned its weekly limit, resetting Dec 6 at 1am America/Chicago.
- Codex owns this worktree. Reviewer permission is **read-only; no edits, staging, stashing, branch switches or commits**. Return findings and a proposed causal next change.
- Do not edit the other dirty worktree, `C:/Dev/scratch/AetherStrand-v2`, on `v2/universal-hair-studio`. Its uncommitted atlas/prism/scalp-flow work was inspected read-only and is not incorporated here.
- Leave `scorer/stop2` at `e9b37ce833d39799a0ff1dae52168620859cebca`, unmerged, with no PR.

## Goal and current result

The reference has large coherent locks swept across/back from a lifted fringe. The current undercutLocks reads as short curls or shingles, with a patchy back. Review why the prototype fails and identify the smallest defensible next geometry change. **AET-45 remains unfinished. Do not adopt the prototype.**

The approved scorer uses the undercutFade preset and frozen undercutFade anchors/shipped guard measurements. These diagnostics deliberately measure the actual AET-45 undercutLocks against those same frozen inputs. The honest undercutLocks already fails the guards before the new stage is enabled. No baseline or threshold was replaced to make it pass.

The TS/C# prototype adds an optional guide-space `shortLocks.sweep.direction` and `directionBlend` weights for the existing fringe/crown/nape regions. Each integration step projects the authored axis into the local scalp tangent plane, applies existing yaw, and blends with the original radial sweep. Root-region classification and RNG draws stay unchanged. Absent/zero weights preserve the shipped path; parallel axes and cancelling blends have nonzero-step fallbacks.

The first fixed hypothesis used `(-0.6, 0.7, -1)`, full fringe/crown blend, zero nape blend, and the original 90-degree fringe lift. It made upright hooks and worsened front Flow to -0.447150. The committed experimental preset uses `(1, 0, -1)` with the same blend weights and a 35-degree fringe lift. Count remains 32, root width 0.1; all other geometry settings match undercutLocks. It has a distinct prototype ID and display name. That metadata-only rename after capture was checked to preserve the full mesh byte for byte.

The corrected prototype improves front Flow but regresses front Outline and side Flow. Three-quarter direction remains wrong. Unity still shows hooked, short-looking bodies and a patchy back. All three measured seeds have guarded aggregate score **0**, both before and after the prototype.

## Files in this WIP commit

| File | Change / review purpose |
|---|---|
| `src/v2/universalCompiler.ts` | Optional comb-axis config and short-lock integration. Start at `ShortLockSweepConfig` and `generateShortLocks`. |
| `unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs` | Mirrored config and double-precision integration. |
| `src/v2/shortLockDirection.test.ts` | Three focused tests: shipped disabled-path identity, projected-axis steps, parallel-axis fallback. |
| `unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/aet45CombDirectionPrototype.json` | Unaccepted fixed diagnostic preset; no shipped preset changed. |
| `docs/v2-split/decisions/aet45-shape-checkpoint.md` | Full unclamped terms for every view and all three seeds, including honest/rejected/current runs; guard numbers, calibration and hashes. |
| `docs/v2-split/CODEX_LOG.md` | Findings and the review-only WIP publication authorization. |
| `docs/v2-split/aet45-review-handoff.md` | This handoff. |

## Check results

Seed 20261127, unclamped normalized terms; negative values retained:

| Input | View | Outline | Tips | Flow | Lock size |
|---|---|---:|---:|---:|---:|
| Honest undercutLocks | front | 0.051729 | 0.074461 | -0.149294 | -0.681374 |
| Prototype | front | -0.047679 | 0.100337 | 0.070398 | -0.662071 |
| Honest undercutLocks | 34 | 0.339604 | 0.131394 | -0.143525 | -0.973444 |
| Prototype | 34 | 0.345231 | 0.221673 | -0.151104 | -0.946839 |
| Honest undercutLocks | side | 0.094541 | 0.006427 | 0.314794 | -0.317291 |
| Prototype | side | 0.052725 | 0.005757 | 0.075112 | -0.310269 |
| Honest undercutLocks | back | -0.474168 | -0.040527 | 0.211022 | -1.546044 |
| Prototype | back | -0.468518 | -0.092543 | 0.155703 | -1.570720 |

| Check | Observed result |
|---|---|
| Check A, honest locks | Pass 4/4. Hair IoU 0.996950171–0.999103861; silhouette IoU 0.999258853–0.999591689; maximum landmark error 0.000229957 px. |
| Check A, corrected prototype | Pass 4/4. Hair IoU 0.996918533–0.999084211; silhouette IoU 0.999395449–0.999626234; maximum landmark error 0.000266119 px. |
| Capture configuration | Manifests record atlas=1, MSAA=1, anisotropicFiltering=ForceEnable. Capture logs confirm ForceEnable. Capture scripts/camera rules unchanged. |
| Frozen A limits | Hair IoU >=0.97, silhouette IoU >=0.98, maximum landmark error <=2 px, unchanged. |
| Honest guards, seed 20261127 | Fail: Bishop 45.314989685 degrees; pushed share 0.469077638. Frozen shipped Bishop is 33.694096717 degrees; pushed-share ceiling is 1.25 times frozen shipped share 0.288971546. |
| Prototype guards, seed 20261127 | Fail: Bishop 49.286297415 degrees; pushed share 0.459706233; also 34 top coverage below 0.902. |
| Other measured seeds | 20261128 and 20261129 fail Bishop/pushed-share guards in honest and both prototype runs. Full numbers are in the checkpoint. |
| TS/C# parity | CX-3 passes for honest locks, first rejected prototype and corrected prototype; standalone mirror builds cleanly. |
| Focused/regression tests | 3 direction tests + 7 scorer tests + 5 Stop 3 protection/bundle tests pass. |
| Disabled path | All four shipped meshes match pre-change hashes across positions, normals, tangents, UV0–UV3, colors and indices. Hashes are in the checkpoint. |

Frozen evaluator SHA256 remains `da65a72389ea1dda808c473a4a2e1c9d50dd6d9e87f31a7e27a79012ebd6fdb8`. Anchor, styles and flow-annotation hashes are recorded in the checkpoint and are unchanged. No thresholds, references or self-tests were altered to make a failing result pass.

## Questions for the reviewer

1. **Comb direction and cross-view trajectories.** Why does the corrected axis improve front alignment while leaving three-quarter nearly vertical? Reference top axial angles are -27.50 degrees front and -23.96 degrees in 34. Main-lock visible directions are 88.81 degrees front in the honest baseline, then -39.10 front but 89.51 in 34 for the prototype. Inspect tangent projection, repeated integration, lift/height feedback, ledge trimming and view foreshortening. Distinguish guide trajectory from card-frame/UV-derived flow and visibility effects. Is the global axis inadequate, or is there a specific integration error? Give source-backed evidence and a minimal general, preset-driven next change; avoid a parameter sweep.
2. **Bishop kink.** Trace the actual child geometry and frames before blaming the main locks. In `work/aet45/curve-diagnosis.txt`, `seg` is the later frame index: honest maximum is child parentIndex 62, root UV `(0.597506404, 0.768590416)`, frames **0→1**, 45.314989685 degrees; corrected prototype maximum is child parentIndex 52, root UV `(0.491139489, 0.617833514)`, frames **2→3**, 49.286297415 degrees. The earlier checkpoint incorrectly called both the first frame pair; it is corrected in this commit. Inspect `generateChildCards`, `sinkUnderLock`, `applyLayerStack`, SDF push-out and `computeBishopFrames`. At which stage does the kink first appear, and is frame transport responding correctly to a real curve bend? Identify a causal fix without loosening the Bishop guard or removing child/InnerMass layers.
3. **Preservation.** Would the proposed change preserve the soft hairline, fade, all card layers, TS/C# parity and the four shipped off-path meshes? Separate confirmed causes from hypotheses. The caller uses `keepRow=true`; account for the unchanged hairline row's contribution to the visible direction mismatch.

The per-layer diagnostic initially conflated InnerMass with parent locks because they share seeds. It was corrected locally to classify mesh layer 0 first. Use the corrected `flow-diagnosis.json`; do not infer that no main locks are visible from the older seed-only classification. The frozen evaluator was not changed.

## Reproduction and local evidence

Use the existing installed runtimes; no installation or project-setting changes are required. From the owning folder, the same-machine TS runner used for this checkpoint is:

```powershell
$taskTsx = 'C:/Dev/scratch/AetherStrand-v2-codex/node_modules/tsx/dist/cli.mjs'
node $taskTsx --test src/v2/shortLockDirection.test.ts tools/scorer/scorer.test.ts
& work/scorer/node22/node-v22.23.5-win-x64/node.exe --test tools/scorer/stop3.test.mjs
dotnet build tools/parity/v2-mirror/V2Mirror.csproj --nologo -p:NuGetAudit=false
node $taskTsx tools/parity/v2-mirror/compare.mjs unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/aet45CombDirectionPrototype.json
```

See [the mirror README](../../tools/parity/v2-mirror/README.md) for writable `DOTNET_CLI_HOME` setup in restricted shells. A checkout with its own installed `tsx` can use that instead. The portable Node 22 runtime and `work/` evidence below are local ignored files, **not part of this WIP push**; another machine must reproduce them. The checkpoint's complete numerical tables and the source reference sheet/sidecar are committed.

Local evidence under the owning folder:

- `work/aet45/baseline-locks/score.json`, `comb-prototype/score.json`, `comb-swept/score.json`: honest, first rejected and corrected runs; all three seeds and unclamped terms. Produced by `work/aet45/baseline.ts`, retaining frozen undercutFade anchors/guards.
- `work/aet45/calibration-locks/calibration.json` and `calibration-swept/calibration.json`: full check A numbers and overlays, generated by unchanged `tools/scorer/calibrate.ts`.
- `work/aet45/shape-sheet.png`: game reference, honest locks and corrected prototype in all four views.
- `work/aet45/overlay-sheet.png`: outline, tips, flow and guide IDs for honest/corrected seed 20261127.
- `work/aet45/flow-diagnosis.json` / `flow-diagnosis.ts`: corrected per-layer and per-zone direction diagnosis.
- `work/aet45/curve-diagnosis.txt` / `curve-diagnosis.ts`: actual worst-frame child curves and lock lengths.
- `work/aet45/hashes-before.json`, `hashes-final-off.json`, `hashes.ts`: shipped output identity.
- `work/aet45/{parity-baseline-locks,parity-comb,parity-swept}.txt`, `direction-tests.txt`, `tests.txt`, `stop3-tests.txt`: verification stdout.
- Source reference: `tools/hair-blocks/refs/undercut-fade_tobin_views.png` and its JSON sidecar/flow annotations; no reference changes.

Unity evidence is in `work/unity-results/<job-id>/`, including logs, manifests, masks, Tobin exports and four-view look PNGs:

| Job ID | Tag | Snapshot tree |
|---|---|---|
| `aet45-shape-baseline-locks` | `a45-shape-base` | `50dead2e3c52` |
| `aet45-shape-comb` | `a45-shape-comb` | `f106062769ce` |
| `aet45-shape-swept` | `a45-shape-swept` | `65c69fe998f9` |

The jobs used the existing reviewed Unity queue on this worktree's snapshots and restored the shared project afterward. Read-only review does not authorize another Unity job or writing to the other checkout.

## Ruled out and done check

Do not change frozen scorer code, hashes, anchors, reference images/annotations, thresholds or self-tests to get a pass. Do not rebase the guard baseline to undercutLocks. Do not hide failures by removing layers, disabling features, changing lock count/width, or performing count/width sweeps. No automated search or Qualia run until the supplied held-out preset is frozen. No merge, no PR, and no edits to `scorer/stop2`.

Review is done when it returns source-backed answers to the comb-direction and child-kink questions, distinguishes measured facts from hypotheses, and proposes the smallest causal next geometry change with explicit validation. Implementation requires a separate owning turn. Before any future adoption, require unchanged-threshold guard/scorer results across all three seeds, TS/C# parity, shipped off-path identity and all four Unity views against the reference. A front-only Flow gain is not acceptance.
