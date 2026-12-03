# Draft for Jaycee to file — AetherStrand

**Title:** Investigate undercut pushShare failures before and after the layer-stack ramp

**Status:** Draft only; not filed in Linear. Investigate separately from the AET-45 arc-ramp/whorl corrections. Do not loosen the current guard or remove card layers.

## Observations

On original undercutLocks seed 20261127, 7,069 of 15,070 vertices receive the existing neutral Tobin binding push: pushShare **0.469077638**, above the frozen ceiling **1.25 × 0.288971546 = 0.361214433**. With only `layerStack.rampArc=max/perArc=0.125`, 9,172 of 15,070 receive the push: **0.608626410**. The Bishop kink improves from 45.31499° to 21.76398° while the pushShare guard still fails.

Claude's review reported **5,876 of the 7,069** as lock-child vertices and attributed this to `childSink` placing child cards at the margin, with the old kink levering them away. The total **5,876** reproduces, but emitted-card ownership separates it into **5,372 InnerMass vertices plus 504 direct lock-child vertices**. InnerMass is a distinct layer and does not run through `sinkUnderLock`. The phrase “lock children” must therefore distinguish direct strand children from all lock-derived copies before treating `childSink` as the cause of all 5,876 pushes.

| Card class | Vertices | Pushed before | Pushed with ramp only |
|---|---:|---:|---:|
| Main short locks | 1,408 | 197 | 414 |
| Other guides | 484 | 65 | 198 |
| Hairline row | 1,056 | 394 | 776 |
| Direct lock children | 2,420 | 504 | 1,176 |
| Other children | 1,276 | 155 | 474 |
| Hairline children | 924 | 382 | 762 |
| InnerMass | 7,502 | 5,372 | 5,372 |
| **Total** | **15,070** | **7,069** | **9,172** |

The diagnostic assigns vertices by emitted curve/card identity, not by shared strand seeds. Its totals are asserted equal to the unchanged `pushOutOfHead` count. `childSink=0.006`, full child/InnerMass layers, lock count 32 and root width 0.1 were retained.

## Question and hypotheses

The guard counts every vertex below the final Tobin margin, including small deliberate clearance corrections; it does not classify why the vertex needed correction. Investigate whether it measures invalid geometry, valid near-margin layers, canonical-head versus Tobin fit differences, card width/curvature, or some combination. The direct-child change and invariant InnerMass contribution are measured; attributing all pushes to `childSink` is not confirmed by this replay.

Keep the existing guard and resulting zero score until a separate decision. Do not hide the failure with layer removal, a new baseline, a larger cutoff, or fewer/wider/narrower cards.

## Reproduce and proposed done check

- Folder: `C:/Users/jayce/.codex/worktrees/v2-scorer/AetherStrand-v2`, branch `codex/aet45-shape`, original WIP parent `fa0da74`.
- Compare the original undercutLocks input with the same input plus only `rampArc=0.125` for seeds 20261127/28/29.
- Run `tools/aet45/flow-and-push.ts <preset.json> <output.json>`. Local inputs/reports: `work/aet45-followup/before/undercutLocksV2Preset.json`, `before-current-diagnosis.json`, `ramp-current.json`, `ramp-current/diagnosis.json`.
- Relevant code: `sinkUnderLock`, `generateInnerMassCards`, compiler `ApplyLayerStack`/SDF handling; `tools/scorer/head.ts::pushOutOfHead`, `guards.ts::measureGuards/checkGuards` (read-only).
- Before proposing any policy or geometry change, classify push distances and signed distances by emitted layer/parent, separate required clearance from actual penetration, preserve every layer, and verify both undercut and noble hime across all three seeds. Any future change to the frozen evaluator requires Jaycee's separate authorization.

This AET-45 follow-up implements neither the guard change nor a childSink/InnerMass workaround.
