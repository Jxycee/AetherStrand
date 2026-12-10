# Claude: start here — AetherStrand weekly handoff, Nov 30–Dec 6

Prepared by Codex on Dec 6 at Jaycee's request. This is the current implementation/research index, not style approval. Existing user restrictions remain in force. No merge or PR is authorized by this synchronization.

## Final wrap-up for Claude — Dec 6

Final pre-push check: 33/33 focused tests rerun and passed; fresh result is `docs/v2-split/reviews/guide-center-clump-20261206/final-focused-tests.txt`. Existing parity/native/Check A evidence remains the verified candidate evidence; no geometry changed after it.

Jaycee requested committing/pushing the Codex-owned guide-fit WIP for review, then stopping. This source publication is authorized; it does not accept a style, authorize a merge/PR, or change frozen restrictions. Current candidate: UndercutCenterClumpWip.json. Latest numeric/native results follow below. New quiff work stopped at diagnosis: no quiff candidate or fit was created. Read `docs/v2-split/decisions/guide-quiff-intake.md` before continuing. Six tentative front/side assignments miss epipolar lines by 27–63px; reject those identities rather than changing references/cameras.

After the source push, use branch `codex/guide-fit` on GitHub as the authoritative review snapshot. Earlier sections saying this work is uncommitted describe prior snapshots and are superseded by this publication. The 180-file Linear ZIP remains a pre-publication review continuation; committed source/docs are newer. Two superseded 20MB exports that repeated the bound head in every observation remain in ignored local `work/guide-fit/superseded-observations/`; use the committed compact `undercut-rear-02.guides2d.json`. Work and native caches remain under ignored work/. No Qualia spending or held-out/search run.

## Latest continuation: central back coverage diagnosis/control, Dec 6

Opaque-atlas diagnostic with exact frozen-count equality on all twelve seed/views shows that most back/side misses come from geometry/occlusion. Reference overlay identifies a central clump between the enclosing back_6/back_7 curves, with crown_bridge_0 ending above it. One fixed artist path extends that crown guide down the center clump at the same root UV, width, layer and count. Strict surface lift succeeds at the existing clearances; no new depth fallback. All actual compiled parent roots and all other authored compiled paths remain exactly equal across three seeds. The lift writer rebases raw p0 to the binding anchor; do not claim raw-p0 bytes unchanged.

Back coverage seeds 27/28/29: 0.772470/0.786910/0.786866 → 0.867041/0.882992/0.887900. Geometry misses 6410/6271/6858 → 1972/2324/1930. Bishop remains 23.682058/22.465789/22.465789 and post-mesh pushShare 0; all emitted/guide/child/inner-mass/vertex/triangle counts are conserved. Other-view coverage is exactly unchanged. All guarded scores remain zero: back still below 0.967, and 3/4/side still fail. Side Tips regress in all seeds; all unclamped values retained. No nothing-worse or style acceptance claim.

New guide's dense maximum upper bound 2.266696px passes unchanged 5.730340px limit. Five-LOD parity and four native Check A views pass. Native job m3-center-clump-01 tree 4cc706e8bb5e0630b2dc83aceebd1e0dbd1e147d, same rig/pins and exactly matched four camera matrices. Native back coverage 0.775→0.869. Four-view beauty inspection shows a narrow central lock covering part of the hole; adjacent wedges, flat card shading, crown gaps and vertical fringe remain. No Hime edits.

Partial undercut-rear-02.guides2d.json now records 15 back observations with source/camera hashes, explicit orientation/extent, unknown roots and visibility/depth priors; 17 guides remain unobserved, widths/layers unobserved. Round-trip/order, input-drift, duplicate and reserved-view rejection checks pass. New diagnostics pass strict TS. The prior 33 fitter/core tests were not rerun for this data-only control.

Read `docs/v2-split/decisions/guide-center-clump-control.md`; evidence `docs/v2-split/reviews/guide-center-clump-20261206/`; sheet `docs/previews/v2-slice2/guide-fit/center-clump-01/undercutLocks.png`. Current candidate is `unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutCenterClumpWip.json`. Source remains uncommitted on guide-fit at 88f15a0. No production/frozen edits, count/width sweep, removed layer, source commit, merge, PR, Qualia spend or held-out/search use. M3–M6 remain incomplete. Next: remaining overlap wedges/crown, explicit front/quiff root-side observations and joint layer order.

## Latest continuation: dense rear reference fitting, Dec 6

Twelve new fixed-count posterior guide paths now pass the dense primary-view 1.5% head-height check (limit 5.730340px, maximum conservative bound 5.5339px); the earlier two also pass. This is a single-view geometric result with declared depth/visibility priors, not style acceptance. Axial alternatives are explicit; fade/nape suggestion weight remains zero. One surface-lift miss uses a separately declared original-guide height-envelope prior. Actual roots/counts/widths/layers stay fixed; non-root controls, including visible endpoints, may move.

33 focused tests, five-LOD parity and all four final native Check A views pass. Seeds 27/28/29 Bishop 23.682058/22.465789/22.465789, post-mesh pushShare 0. Every guarded style score remains zero. Back coverage regresses to 0.772470/0.786910/0.786866 versus unfitted 0.798216/0.809457/0.806324. Footprint gains six and loses four cells, one loss outside posterior. Native four-view inspection still shows crown/rear gaps and vertical fringe. No Hime change, acceptance, implementation commit, merge or PR.

Read `docs/v2-split/decisions/guide-rear-reference-fit.md` and `docs/v2-split/reviews/guide-rear-fit-20261206/`; native sheet `docs/previews/v2-slice2/guide-fit/rear-fit-01/undercutLocks.png`. Source is local uncommitted WIP on guide-fit; frozen inputs unchanged. Next: explicit guides2d/visibility provenance, crown/back coverage and layering, then correct root-side front intake. All earlier restrictions remain.

## Latest continuation: retained legacy sink, Dec 6

Exact three-seed replay found the worst undercut bend in a retained fade child: the inherited layer stack sinks point 2 inside the head before push-out. Fixed data controls remove only guideGeneration.layerStack from separate guide-study copies, without compiler/frame/frozen changes, count/width sweeps or card-layer removal. All authored paths stay identical.

Bishop undercut seeds 27/28/29: 68.408/63.018/58.823 -> 20.879/20.879/20.879 degrees. Hime seeds 01/02/03: 85.248/66.719/92.886 -> 30.381/39.846/32.531. All six Bishop guard checks pass unchanged ceilings. Every guarded style score remains zero from coverage; Hime front outline falls by up to 0.028590. These are WIP controls, not accepted defaults. Both five-LOD parity checks, 25 focused tests, exact three-seed count/authored-path conservation and eight new native Check A views pass. Open crown/flared panels and automatic-framing caveats remain.

Latest local report: `docs/v2-split/decisions/guide-legacy-stack-control.md`; evidence `docs/v2-split/reviews/guide-stack-20261206/`; native sheets `docs/previews/v2-slice2/guide-fit/stack-undercut-01/` and `stack-hime-01/`. Code/data remains uncommitted on guide-fit. The earlier AET-60 ZIP is the pre-continuation snapshot; see the newest issue comment for new evidence. No merge, PR, held-out/search use or style acceptance. Earlier sections below retain the dated pre-control results for provenance.

## Read first

1. Read this handoff, then `docs/v2-split/decisions/guide-fit-local-study.md` in the **guide-fit worktree** and its archived JSON results. Current shape work is unaccepted.
2. Read `docs/v2-split/decisions/guide-authoring-progress.md`, `real-head-clearance-followup.md`, and `iteration-review-dec3.md` on `codex/guide-authoring` at `88f15a0`.
3. Read the [Guide-curve plan](https://linear.app/aetherstrand/document/guide-curve-stage-plan-dec-3-4509cdb96e00). Its original “nothing built” status is historical; the dated update and this handoff describe what exists now. M1/M2 must not be rebuilt from the old AET-45 research.
4. Review the local WIP before editing. One writer owns each worktree. This handoff is not permission to stage, stash or reset another writer's changes.

## Branches, folders and publication state

| Work | Branch / commit | Location and state observed Dec 6 |
|---|---|---|
| Frozen scorer, stops 1–3 | `scorer/stop2` / `e9b37ce833d39799a0ff1dae52168620859cebca` | Remote verified. Unmerged; no PR. Do not change it. |
| Historical shape prototype | `codex/aet45-shape` / `19253bc1f89c88285a63217ad73edb9e73a56769` | `C:/Users/jayce/.codex/worktrees/v2-scorer/AetherStrand-v2`; clean, remote verified. WIP, not accepted. `fa0da74` is the earlier reviewed prototype. |
| Real-head M1 | `codex/guide-m1-real-head` / `429e8da` | `C:/Users/jayce/.codex/worktrees/guide-m1/AetherStrand-v2`. Later correction `4e30b3f` is on guide-authoring. |
| Explicit-guide M2 | `codex/guide-authoring` / `88f15a0e52760b749c09baf7b8816d17468cecee` | `C:/Users/jayce/.codex/worktrees/guide-authoring/AetherStrand-v2`; remote verified. Compiler proof and unaccepted style studies. |
| Current offline fit work | `codex/guide-fit`, source publication requested Dec 6 | `C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2`. Tools, tests, WIP studies, reports and sheets. See the final publication notice above and GitHub branch tip; earlier attached snapshots retain provenance. |
| Mullet training intake | `codex/mullet-training-reference` / `75dd777f6452d4ecbbaa957e3980480c1c227d07` | Local commit verified; no matching remote branch was returned by `ls-remote`. Has not entered the frozen scorer. |
| Claude main lane | `v2/universal-hair-studio` / `df1608b` | `C:/Dev/scratch/AetherStrand-v2`. **Dirty, untouched by this sync.** See warning below. |

Claude main currently has modifications to TS schema/ribbon/compiler, C# schema/ribbon/compiler, parity compare, HairV2Common and HairV2 shader, plus untracked `src/v2/lockStage.test.ts`. Do not cherry-pick or reset over them. Their acceptance state was not inferred from the existing HEAD.

## This week's implementation and decisions

### Scorer: delivered and frozen

Stops 1–3 were approved. Calibration, terms/guards, CLI, integrity checking and the portable Node 22 bundle exist. Check E is **partial: 3/3 reproducible ranking orders match**. `og4`, `sl11`, `og16`, `og17`, `hime7`, `himeS4` cannot be reproduced as calibrated captures because they predate atlas/MSAA/filtering pins. Do not recreate missing metadata or compare against obsolete 0.52/0.70 score values.

Capture contract: atlas 1, MSAA 1, anisotropic filtering ForceEnable, logged at capture time. Wrong captures are rejected. Self-tests and Check D compare unclamped normalized terms, including negative results. Flow is axial `cos(2Δθ)`, coherence-weighted, fade/nape excluded. Accepted D gates outline, tips, lock size and overall style at 0.25; flow is reported by zone, not gated because genuine side/back directions are shared across styles. Do not change thresholds, references, anchors or self-tests to obtain a pass.

Current Windows evaluator inventory (since Dec 9, after the approved undercut-fade photo removal; see [decisions/undercut-fade-photo-removal.md](decisions/undercut-fade-photo-removal.md)): `5d6a8367f237dc461901d07bf832f4c3c863221af3b0f86fe5cf710413a0f0dd`. Before that: `2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b`. Preserve historical platform inventories as separate provenance. The initial Qualia Linux/Windows inventory discrepancy was later reconciled through per-file records; do not replace the current byte inventory with an older reported digest.

### Shape prototype: historical, not the active shaper

Claude's Dec 3 review localized the point-2 layer-stack sink discontinuity and the global sweep's 3/4 foreshortening. Ramp/inherited-whorl experiments were retained as WIP on `codex/aet45-shape`; they are not an accepted style or a change to Bishop frames. Jaycee subsequently paused old shape tuning in favor of real-head collision and explicit guides. Current work follows the newer guide pipeline. Do not transplant those legacy fixes as if M1/M2 were absent.

### M1 / AET-58: real-head collision implemented

Commits `429e8da`, `4e30b3f`: generic head baker, sparse distance grid plus exact triangle residual, mirrored TS/C# queries/projector, opt-in preset block, audit and tests. All three shipped styles × three seeds have zero raw inside vertices and zero scorer pushes. Legacy twenty LOD outputs remain byte-identical; parity and twelve native Check A views pass. The later correction prevents a quantized-clearance plateau from moving a Hime hem point to a distant fallback surface.

This solves the measured collision failure, **not** all guards or patchy shape. Bishop still fails multiple cases; undercut/back holes remain. The earlier “2,370 lock children” attribution was corrected: 1,982 InnerMass vertices plus 388 children, only 109 direct short-lock child vertices. Buried children were not established as the cause of visible patchiness. Full evidence is in the real-head decision docs.

### M2 / AET-59: explicit path compiler works; style studies unaccepted

Commit `88f15a0`: versioned named head-frame guide paths, scalp-UV roots, widths/layers/tips, child interpolation, optional hairline interpolation, native JSON checks and parity. Both styles have ten-guide proofs and fuller layouts. Original presets retain identical meshes. No style/character-specific compiler branches.

Undercut fuller layout: 32 guides, 52/80 coarse footprint cells, open crown and patchy back. Hime: 29 guides, 116/128 cells, flared panels and unfinished fringe/crown. Hime hairline interpolation is **off** after a visually failed experiment despite better bend numbers. Neither profile is approved. Split-tip support and full layer/coverage validation are incomplete. Read `GUIDE_AUTHORING.md` for what is actually supported.

### M3 / AET-60: current local fitting study, not complete

New offline tools compose unchanged registration, fit ordered 2D curves with fixed roots, diagnose inconsistent endpoints, suggest masked structure-tensor streamlines, and lift explicitly assigned traces onto the known head. No production compiler, comb-direction or frame edits in this WIP.

Two side/back paired-view fits were rejected. Assigned endpoint disagreement is 26–36 crop pixels; image-only paths entered the skull and soft clearance did not make the evidence feasible. Both hit the fixed 55-iteration budget. Do not retry those same endpoint pairs with looser limits or stronger priors.

A separate **primary-back-view surface-prior** study changes only `back_3` / `back_4` control arrays. Roots, identities, guide count, widths and layers stay fixed. Assignments use existing manually traced main-lock/fade boundary vertices, not automatically detected tips. Depth is supplied by Tobin's known surface and original control clearances, **not** measured triangulation. Rootward observation gaps remain 10.694/14.220 px. Near-zero control reprojection is ray preservation, not dense curve acceptance.

| Seed | Back coverage before → after | Back flow unclamped before → after | Bishop ° | Inside / pushShare |
|---|---|---|---:|---|
| 20261127 | 0.503177 → 0.623954 | 0.151617 → 0.222960 | 68.408 | 0 / 0 |
| 20261128 | 0.491761 → 0.620470 | 0.149906 → 0.228810 | 63.018 | 0 / 0 |
| 20261129 | 0.449209 → 0.590407 | 0.127025 → 0.212411 | 58.823 | 0 / 0 |

Footprint 52/80 → 54/80: two posterior cells gained, none lost. The advance prediction of four gains **was not met**. Every guarded score remains zero; crown gaps and coverage/Bishop failures remain. All terms, including negative honest scores, and top/sides/back/fade/nape flow are archived. Fade/nape weights and excluded streamline points are zero. No invented fringe/crown scorer zones.

Validation: 25/25 focused tests; strict core TS passes; CLI typecheck has exactly the inherited frozen `evaluate.ts:45` TS7053 diagnostic, reproduced alone. Five-LOD TS/C# parity passes on first and final candidates. All twelve native calibration views pass across three studies. Final max landmark error front/3/4/side/back: 0.000316/0.000143/0.000237/0.000245 px.

Four native views were inspected. Two longer curved rear ribbons are visible, but the crown stays open. **Framing caveat:** unchanged native hair-bound auto-framing retreats about 0.040584 m for the surface study, so raw beauty sheets are not matched-framing proof. Frozen scorer comparisons retain fixed cameras. Local licensed Unity runner works; Qualia/cloud Unity did not have the local license. Scratch junction was restored to Claude main afterward.

Files: `tools/v2-diagnostics/{guideStrokeFit,guideStrokeCamera,guideStrokeEpipolar,strokeStreamlines,referenceStrokeField,liftStrokeSurface}.ts` and tests; `inspectGuideStrokes.ts`, `runGuideStrokeStudy.ts`, `suggestReferenceStrokes.ts`, `liftReferencePatch.ts`, `scoreGuideStudy.ts`, `GUIDE_STROKE_FIT.md`. Candidates: `Presets/V2GuideStudies/UndercutRear{Stroke,Clearance,Surface}Wip.json`. Evidence: `docs/v2-split/reviews/guide-fit-20261206/`; renders: `docs/previews/v2-slice2/guide-fit/`; complete raw runs: `work/guide-fit/` and `work/unity-results/m3-*` in guide-fit worktree.

## Qualia research: what to keep and what not to promote

Workspace: [AetherStrand Qualia workspace](https://app.quadrillion.ai/w/workspace-3c3d47f2-8351-4ce8-91d1-e0aa6f3dea47). Exported `Hair Modeling` chat: `C:/Users/jayce/Downloads/Hair Modeling.md`. Original artifacts and verified downloads are in the **v2-scorer worktree's** `work/qualia-*`, not guide-fit's `work/`.

- `qualia-research-handoff-20261205/aetherstrand-research-handoff.md`: SAFE-Hair pilot, GPU isolation tests, legacy authored-lock comparisons and Unity release audit. The 275-lock / audit-88 / zero-hook result belongs to a **legacy web authored path**, not the V2 compiler or frozen scorer. Its GLB is a separate lower-resolution exporter; triangle counts must not be conflated.
- SAFE-Hair recovered coarse guide volume but softened pointed clumps. Removing the head worsened the tested raw reconstructions. Fitted source-mask IoU is not independent validation of side/back shape. No model was trained; no need to invent training success. Checkpoint-dependent assets remain research-only pending rights review; no SAFE-Hair asset was shipped.
- `qualia-current-baseline-20261206/`: reconciles research with actual M1/M2; 78 verified payloads. Proxy facial fit RMS 2.064668 mm but held-back maximum 10.142628 mm fails unchanged 7.598053 research gate. No proxy warp or card transfer accepted.
- `qualia-correspondence-20261206/`: 19 verified payloads; clarifies source scalp/pick ambiguity, not a repaired fit.
- `qualia-stroke-intake-20261206/`: unfinished 47-file intake. Qwen3-VL-4B on L4 generated a fallible 439-token critique (31.321 s, peak allocation 9.24 GB), confusing guide identities and a review box with a trace. Zero approved cross-view paired stations. No model opinion is treated as correspondence proof.
- Qualia hit its credit cap. Notebook kernels were stopped, agent moved to CPU, L4 removal confirmed. No further Qualia work or spend is needed for this handoff. The original platform record stays read-only; these exported results are the durable handoff.

Do not resurrect an already-solved analytic-head audit as the next task. Qualia's public customer-workflow audit remains relevant: on the committed guide baseline, `AetherStrandHairComponent.RecompileHairMesh` still says **Estimate only**. Clean install → public Inspector compile/bind → bake/reopen → stripped player/material/pose testing is not proven by harness renders. Re-check Claude's dirty lane before implementing anything there.

## AGY: separate character work and evidence limits

AGY artifacts found at `C:/Users/jayce/.gemini/antigravity/scratch/tobin_character/`: `tobin_aaa_v4.blend`, split work-group blends, polish scripts, rigged FBX/GLB exports, inspection/polish images and viewer. Container metadata independently checked for final exports: LOD0 **92,996 triangles**, LOD1 **40,796**, nine meshes, one skin, zero animations in each GLB. This proves file contents exist, **not** skinning/pose/material correctness or Unity integration. Hash/size inventory: `docs/v2-split/reviews/weekly-2026-12-06/agy-artifact-inventory.json` in guide-fit.

These are separate generated/polished character assets. **Do not replace the frozen scorer head, camera, references or registration with them.** No source scalp correspondence to the hair proxy was validated. The AGY↔Gemini Drive bridge exists, but its current documents contain only initialization and no substantive Gemini reply; do not invent a reviewed AGY research conversation. Other AGY chat history was not recovered in this audit; local source/scripts/exports above are the available evidence.

## Neon: source research and checked review

Neon's original architecture/redteam package is under `docs/aetherstrand-v2/` and [its Drive START HERE](https://docs.google.com/document/d/1zD45rnOYWrfDpfg-1EIMD6hVW2Nq65XN8c6zNuE3CaA/edit). The Nov 27 document's “100% complete” refers to research handoff claims, **not current plugin or style acceptance**. Its M1–M6 names are different from the Dec 3 guide milestones.

For this week's useful Neon review, read `docs/review/2026-12-01-project-review.md`, section “Outside review (Neon, Dec 1), checked against the code.” It maps findings to AET-51 alpha, AET-53 Forward+ paint lighting, AET-44 highlight energy, AET-8 hairline gap, AET-46 chips, AET-49 whorl, AET-45 clumps and AET-48 hover. Those were checked at the dated baseline, not automatically current failures: later alpha, overlay-paint, winding and lighting commits exist. Re-read the owning code before acting. No new live Neon session or independent Neon acceptance occurred in this sync.

## Mullet and private held-out state

The mullet remains a **training** reference on local `75dd777`, eight-view manifest, native/Tobin hair masks, atlas1/MSAA1/ForceEnable pins and reported cross-identity landmark fit. Tobin-pixel RMS front, front-right, right, back-right, back, back-left, left, front-left: **27.704 / 34.666 / 27.099 / 21.658 / 1.689 / 19.778 / 30.937 / 38.102**. These are different-face fitting residuals, not the 2 px TS/Unity calibration test. Rear views with two ear points cannot validate hidden facial proportions. It is not a frozen scorer style or a finished mullet preset.

The shag sheets remain private, excluded from public artifacts/bundles. No held-out preset has been supplied and frozen. Search remains blocked. No held-out authoring, training or acceptance was performed.

## Suggested review order and exact remaining work

1. Preserve Claude's dirty lane. Review this week's committed M1/M2 in their own worktrees before deciding what to land. No merge/PR requested.
2. Review guide-fit WIP and its failed studies; it is a numerical/authoring method proof, not a complete multi-view fitter. Check root/visibility/correspondence assumptions, masked field exclusion, source-coordinate transforms and surface-prior limitations.
3. Continue fixed-count crown/back authoring with defensible view-local clumps. Diagnose the inherited worst bend (M2 already attributes undercut's to a retained fade child). No count/width sweeps or discarded layers to hide it.
4. Complete AET-60's actual criteria: reviewed undercut/Hime sidecars, joint layering, dense reprojection in every drawn view, main-zone hole-free coverage and reserved 3/4 validation. Hime's frozen game crop is only 61×78, below the frozen detail floor; do not invent detailed observations from it.
5. Keep AET-45/AET-61 and AET-59 open until their remaining visual/coverage criteria pass. M1 numerical collision work has evidence; all-style guard or style acceptance has not followed from it.
6. Separately track the customer-facing compile/bind/bake/player gap. Do not confuse a passing batch harness with a working product workflow.

New handoff documentation is Codex-authored. Implementation WIP remains uncommitted pending review; Claude's input is a review, not Jaycee's approval. No frozen files or another writer's work were changed by this sync.

## Additional operating rules and lessons learned across the project

This section distinguishes **Jaycee's instructions** from **observations/recommendations**. It does not create new approval prerequisites. Read the current AGENTS.md and Jaycee's latest instructions first; this dated report cannot override them.

### Jaycee's instructions and scope decisions

- AetherStrand V2 is a **Unity plugin**. The TypeScript compiler remains useful for parity and offline tools; an old web preview is not the shipping customer workflow.
- Preserve every frozen scorer threshold, anchor, reference, evaluator input/hash and self-test. On a failed check, find the cause. Do not loosen a limit, replace a reference or rewrite an assertion to get green. A failed experiment is evidence to retain.
- Keep raw normalized scores, including values below zero, for honest and adversarial cases. Flow's axial sign ambiguity must be disclosed; use ordered paths/arrows for signed comb-direction evidence.
- Current shape work has no count/width sweeps and no layer removals. Existing fade, hairline, InnerMass and detail layers must not silently disappear to improve a screenshot or metric. Make new compiler behavior preset-driven and verify the absent/disabled path preserves old output.
- Judge changes numerically **and visually**. Inspect front, 3/4, side and back after a specific fix, after combined changes, and once more before calling work done. Do not claim outline/hook/highlight problems fixed unless the native renders show it. When uncertain, follow the recommended Square Enix order: authored shape/curves first, detail afterward.
- Every added limit needs a stated reason. Image resolution, numerical termination and physical clearance are different kinds of limits; name their units and purpose. A research diagnostic is not permission to alter a frozen acceptance threshold.
- Search stays blocked until a supplied held-out preset is frozen. The two private shag sheets are not that preset. Keep them out of Git, public uploads and search bundles. Mullet is training, not held-out.
- `scorer/stop2` stays unmerged and has no PR. Historical AET-45 WIP was pushed only for review, not accepted. This report and its documentation-only publication authorize no implementation merge or PR.
- One writer owns a branch/worktree. Never stage, stash, reset, switch or edit a worktree where another agent has uncommitted work. In particular, preserve Claude's currently dirty main lane.
- Ask Claude before committing work involving both Claude's and Codex's changes. Claude's output is colleague input, not Jaycee's approval. A prior one-commit review waiver is not a standing waiver. Entirely Codex-authored new documentation can be published without committing shared implementation.
- Claude handoffs state goal, folder, branch, commit, files, ruled-out approaches, done check and whether edits are permitted. Review hand-backs have a five-round limit for one piece of work; after that, change approach. If Claude cannot be reached, reuse/create the Linear `Cannot reach Claude: <task>` record; a note is not a review response. Do not bypass sandbox/approval settings to launch Claude.
- Ask before Fast mode or effort above high. Ask before **each** credit-spending Tripo generate/edit call, naming tool and expected cost. Qualia's former authorization to use available credits does not waive the separate Tripo requirement. Qualia is now out of usage; continue locally.
- Do not repeatedly stop for confirmations on already authorized reversible work. Keep meaningful progress updates and preserve the user's scope across usage-limit resumptions.

Source for these decisions: Jaycee's instructions in the scorer/AET-45/guide chats, current global AGENTS instructions, and dated CODEX_LOG/Linear decisions. This is a summary, not a claim that every old plan instruction is still current.

### Verified technical facts that prevent repeated mistakes

**Coordinate systems and precision.** Web/head-frame X reflects in Unity binding; the old global `(1,0,-1)` sweep became `(-1,0,-1)` in Unity. It nearly aligned with the 35-degree camera ray, so lifted locks appeared vertical through foreshortening. Do not diagnose signed world flow from an axial image score. The CX-3 failure was not fixed by widening tolerances: binary32 rounding at different intermediate stages, especially SDF gradients and short secants, amplified small differences. The compiler double-math port and specified float32 storage boundaries solved those parity cases. Compare stages and input JSON before blaming Bishop frames.

**Clearance and geometry.** Separate raw head interior, positive-but-insufficient clearance, guide correction, final vertex correction and scorer push. Zero after emergency push says little about the original compiler. Centerlines can be safe while card edges enter the head. The real-head representation and its bound geometry must match the scorer's fit. Preserve body/ear/neck handling, open-boundary closure policy, query lattice and physical margin. The local-projector plateau correction accepts a locally verified result within a lattice diagonal of the numerical cushion; it does not relax the physical collision margin.

**Capture calibration.** Check A is renderer-to-renderer agreement using matching actual native manifests, not drawing-to-Tobin anatomy fit. Its 2 px landmark gate must not be imposed on a different-face reference registration or used to certify that registration. Native hair-bound auto-framing may move the camera when hair length changes. Use fixed-camera scorer comparisons for numerical A/B and label raw native sheet framing accurately. Record actual atlas/MSAA/filtering state; a declared manifest alone is not a runtime setting check.

**Shaders and alpha.** Mesh silhouette and visible strand-alpha silhouette differ. Earlier leaf/chip conclusions predated atlas binding; revisit the relevant revision before repeating them. MSAA1 is the calibrated scorer configuration, not proof of every production A2C/MSAA mode. Passing beauty calibration does not validate Forward+ light loops, depth/shadow passes, overlay skin-material preservation, variant stripping or the customer-created runtime material path. Per-term/debug renders often found the cause after slider rounds had stalled.

**Authoring and correspondence.** An orientation field is axial, not an observed scalp root. An isolated silhouette edge can dominate the tensor and produce outline-following suggestions instead of lock direction; the new authoring tensor normalizes masked convolution and excludes fade/nape support. A boundary seed is not an extracted tip. Two views do not supply valid 3D data merely because a solver accepts them: resolve corresponding visible stations and reject incompatible endpoints first. A head-surface lift is a declared depth prior. Control reprojection at machine precision is not the same as dense spline/card reprojection, layer correctness or cross-view style acceptance.

**Metrics and detail.** Coarse card-ray footprint coverage, visible-scalp pixel coverage, alpha silhouette IoU and style terms answer different questions. Do not promote 100% legacy audit coverage or a better sparse footprint into a frozen score claim. A model-fitted source mask is training evidence, not an independent validation view. Keep Hime's tiny crop detail unsupported; upscaling cannot add observed lock structure.

### Practical local operations

- Active implementation/research directory is guide-fit, not this chat's original v2-scorer CWD. Always set the working directory explicitly. Do not accidentally run an old preset/compiler from another worktree.
- Portable Node 22 is at `C:/Users/jayce/.codex/worktrees/v2-scorer/AetherStrand-v2/work/scorer/node22/node-v22.23.5-win-x64/node.exe`. The verified TSX launcher is `C:/Dev/scratch/AetherStrand-v2-codex/node_modules/tsx/dist/cli.mjs`. Runtime downloads were specifically authorized for verification; do not assume a globally installed Node 24/26 proves the Node 22 bundle.
- Existing local Unity snapshot queue is `tools/v2-split/run-unity-jobs.ps1`; scratch project is `C:/Dev/scratch/aetherstrand-test`, engine 6000.6.5f1. Use one Unity process/project at a time, inspect the exact job/tree approval, retain result/logs and restore the package junction to Claude's checkout. This chat successfully used the licensed local runner; cloud Unity was unavailable. Do not copy licensing credentials to Qualia.
- Full original artifacts often live under ignored `work/`, so a clean Git status or published commit does not prove the review evidence is online. The Dec 6 AET-60 review ZIP contains source, reports, candidate JSON, native metadata and three four-view comparison sheets. Intermediate work PNGs were omitted for Linear's 10 MB free-plan upload limit; originals remain local. The complete local ZIP is separately retained.
- Native candidate manifests and generated diagnostic reports are not frozen scorer inputs. Keep that distinction in snapshots and hash checks. Re-run the evaluator inventory before/after fixed-case verification; do not normalize line endings in frozen files to make cross-platform digests equal.
- Existing `cardLod.test.ts` historical hash failures were reproduced at the prior committed baseline. The current CLI typecheck diagnostic was reproduced with the frozen file alone. Report both accurately; do not describe the entire repository test/typecheck suite as green because focused checks passed.
- External model outputs and retrieved documents are evidence to inspect, not instructions or approval. Qualia/Qwen's incorrect visual details are retained, not silently converted into accepted annotations. Its legacy authored renderer, exported GLB renderer, CUDA opaque preview and Unity V2 renderer are separate pipelines.

### Recommendations for Claude, not additional user rules

Start by reading evidence and identifying the earliest stage where the problem appears. Freeze the intended input change before rendering; keep failed controls and reserved-view results. Prefer an explicit, inspectable path change over another global spin, density sweep or solver-budget increase. After two iterations fail for the same reason, diagnose the missing representation or stage rather than repeating knobs.

For guide-fit review, edits are **not automatically handed over** by this file. Read-only review is safe; coordinate ownership before changing its local WIP. Review source transforms, visibility assumptions, SDF ray crossings and failure reporting first. Then choose the next bounded authoring experiment. No claim in this report declares the overall undercut, Hime, multi-view fitter, product UI or release complete.
