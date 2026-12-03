# AET-45 review follow-up: arc ramp and shared whorl

Branch `codex/aet45-shape`, parent `fa0da74`. This implements Claude's two specified corrections; it does not finish or accept the undercut style. The current changes remain uncommitted while the enabled-Hime “nothing gets worse” condition and remaining visual defects are unresolved. No merge or PR. `scorer/stop2` remains at `e9b37ce833d39799a0ff1dae52168620859cebca`.

## Confirmed implementation and results

`layerStack.rampArc > 0` multiplies the original sink by `smoothstep(0,rampArc,arc)` for every processed point. At arc 0 the root stays fixed; the old point-index jump is avoided. Absent/nonpositive rampArc follows the original branch exactly. Only undercutLocks and the AET-45 prototype opt in at **max/perArc = 0.05/0.4 = 0.125**, so the ramp ends where the un-ramped sink reaches zero. This is preset-driven, not avatar/camera-fitted. The maximum positive sink slope is analytically **11/16 × perArc** (0.275 here); return out of the stack can approach perArc. No new production cap or scorer cutoff was added. The unit test's 1e-12 allowance only covers double arithmetic in that analytic slope assertion.

Short-lock sweep centre and turn inherit `guideGeneration.crownWhorl` one omitted field at a time, falling back to 0 if there is no whorl. Explicit zero stays an override. TS resolves this during guide generation; the C# JSON loader resolves missing keys because JsonUtility cannot distinguish omission from zero in a struct. It inspects direct sweep keys only. Both undercut presets now leave the sweep fields empty and inherit existing centre (u=0,v=0.84) and **turnDeg=20**. The global axis/blend is removed from the AET-45 preset; the optional code path remains off with tests. Its previous 35-degree fringe lift is retained; the current locks retain 90 degrees. No further direction/lift tuning was done.

The new absent-ramp regression replays all four original shipped inputs at fa0da74 and matches their complete mesh-channel SHA256 values exactly. To replay the original undercutLocks input, it restores that input's original explicit zero turn; the edited artist preset intentionally adopts inherited rotation as a separate change. The existing compiler axis fixture now explicitly sets its intended zero turn instead of inheriting artist data; **none of its assertions changed**. No frozen scorer self-test was edited.

The standalone C# mirror builds with zero warnings/errors. Ten parity cases pass: both presets with each fix alone and together, Hime off/on, omitted sweep block and partial sweep with explicit zero turn. Fourteen compiler/scorer regression tests plus five protection/bundle tests pass (19 total). `ribbonGeometry.ts` and the C# ribbon/frame implementation have no diff.

## Frozen scorer: all three seeds

All terms, anchor hashes, references, coherence/exclusions and guards remain unchanged. These undercutLocks/prototype diagnostics use the same frozen **undercutFade** anchors/guard baselines; no new baseline is created. Every undercut case still has guarded score **0**. With both fixes, Bishop and all top-coverage floors pass, while pushShare alone fails.

| Case | Seed | Bishop deg | Push share | Front coverage | 34 coverage | Side coverage | Back coverage | Guard failures |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| ramp-current | 20261127 | 21.763976 | 0.608626410 | 0.978982 | 0.971545 | 0.984716 | 0.987598 | pushed share above 1.25x shipped |
| ramp-current | 20261128 | 21.394391 | 0.603586889 | 0.998882 | 0.999364 | 0.984333 | 0.985736 | pushed share above 1.25x shipped |
| ramp-current | 20261129 | 22.445840 | 0.611903492 | 0.996678 | 0.994558 | 0.979238 | 0.982427 | pushed share above 1.25x shipped |
| ramp-prototype | 20261127 | 16.776536 | 0.597591637 | 0.941057 | 0.878703 | 0.928069 | 0.990118 | pushed share above 1.25x shipped; 34 top coverage below 0.902 |
| ramp-prototype | 20261128 | 17.501061 | 0.602057157 | 0.988126 | 0.978512 | 0.971224 | 0.989570 | pushed share above 1.25x shipped |
| ramp-prototype | 20261129 | 16.715221 | 0.598840309 | 0.992500 | 0.980852 | 0.971989 | 0.992944 | pushed share above 1.25x shipped |
| whorl-current | 20261127 | 45.591165 | 0.471424774 | 0.981481 | 0.980928 | 0.989790 | 0.985889 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| whorl-current | 20261128 | 40.766609 | 0.477766798 | 0.997632 | 0.995245 | 0.984474 | 0.990447 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| whorl-current | 20261129 | 40.583814 | 0.479036337 | 0.994573 | 0.982886 | 0.979782 | 0.986853 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| whorl-prototype | 20261127 | 52.203645 | 0.480528974 | 0.980955 | 0.980903 | 0.989871 | 0.985889 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| whorl-prototype | 20261128 | 47.351593 | 0.487154150 | 0.997632 | 0.995245 | 0.984474 | 0.990447 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| whorl-prototype | 20261129 | 46.501189 | 0.487954213 | 0.994573 | 0.983166 | 0.979923 | 0.986853 | Bishop step worse than shipped; pushed share above 1.25x shipped |
| both-current | 20261127 | 21.877159 | 0.611908559 | 0.982205 | 0.978462 | 0.985984 | 0.986064 | pushed share above 1.25x shipped |
| both-current | 20261128 | 21.444133 | 0.607336957 | 0.997698 | 0.993439 | 0.980970 | 0.989417 | pushed share above 1.25x shipped |
| both-current | 20261129 | 22.483902 | 0.612005857 | 0.995132 | 0.983878 | 0.970459 | 0.984311 | pushed share above 1.25x shipped |
| both-prototype | 20261127 | 16.651290 | 0.624667730 | 0.983883 | 0.979224 | 0.986125 | 0.986064 | pushed share above 1.25x shipped |
| both-prototype | 20261128 | 17.847068 | 0.620800395 | 0.998059 | 0.993439 | 0.980970 | 0.989417 | pushed share above 1.25x shipped |
| both-prototype | 20261129 | 16.076329 | 0.624051644 | 0.994935 | 0.984158 | 0.970579 | 0.984311 | pushed share above 1.25x shipped |

### Unclamped normalized terms, final combined fixes

| Case | Seed | View | Outline | Tips | Flow | Lock size |
|---|---:|---|---:|---:|---:|---:|
| both-current | 20261127 | front | -0.032555604 | 0.058278176 | -0.081962581 | -0.678274701 |
| both-current | 20261127 | 34 | 0.350282480 | 0.156234097 | -0.007017714 | -0.967402291 |
| both-current | 20261127 | side | 0.106878769 | 0.011646463 | 0.324349979 | -0.314402579 |
| both-current | 20261127 | back | -0.519648207 | -0.094561246 | 0.193695094 | -1.560753443 |
| both-current | 20261128 | front | -0.021144723 | 0.058412601 | -0.065715722 | -0.681067293 |
| both-current | 20261128 | 34 | 0.303062361 | 0.100334656 | -0.018685671 | -0.964643834 |
| both-current | 20261128 | side | 0.104737597 | 0.069958937 | 0.351083136 | -0.313047923 |
| both-current | 20261128 | back | -0.519346515 | -0.065046161 | 0.183995429 | -1.555515092 |
| both-current | 20261129 | front | -0.006301258 | -0.009907569 | -0.108551923 | -0.681457381 |
| both-current | 20261129 | 34 | 0.305761836 | 0.112443884 | -0.081794658 | -0.962401502 |
| both-current | 20261129 | side | 0.094644293 | 0.015238444 | 0.354178878 | -0.311775417 |
| both-current | 20261129 | back | -0.517327933 | -0.091166638 | 0.196242437 | -1.556801415 |
| both-prototype | 20261127 | front | -0.307115214 | -0.033471188 | -0.141241848 | -0.671550079 |
| both-prototype | 20261127 | 34 | 0.502898857 | 0.166874948 | -0.028091943 | -0.964830076 |
| both-prototype | 20261127 | side | 0.102746090 | 0.019767666 | 0.291562846 | -0.314528025 |
| both-prototype | 20261127 | back | -0.538425505 | -0.094218605 | 0.195105634 | -1.560860207 |
| both-prototype | 20261128 | front | -0.062776755 | 0.074435274 | -0.170452137 | -0.673215498 |
| both-prototype | 20261128 | 34 | 0.364628905 | 0.111275384 | -0.070308383 | -0.956809766 |
| both-prototype | 20261128 | side | 0.107518487 | 0.014881126 | 0.308404561 | -0.313026875 |
| both-prototype | 20261128 | back | -0.539584001 | -0.068554351 | 0.191953648 | -1.556557807 |
| both-prototype | 20261129 | front | -0.073129315 | -0.074872320 | -0.183437008 | -0.662383635 |
| both-prototype | 20261129 | 34 | 0.343472858 | 0.104286059 | -0.074701895 | -0.953153503 |
| both-prototype | 20261129 | side | 0.103478221 | 0.017428251 | 0.325476228 | -0.313427195 |
| both-prototype | 20261129 | back | -0.539644339 | -0.097319100 | 0.201515040 | -1.558513945 |

The complete unchanged scorer output for every measured case, including the before inputs and Hime, is in [the results JSON](aet45-followup-results.json). It retains negative normalized terms and the guard failures; there is no clamp used to hide a regression.

## Flow diagnosis: confirmed attribution, hypothesis about the next fix

The frozen scorer's existing per-reference-zone values (top/sides/back/fade/nape, weights and agreements) are preserved in each view's `raw.flowByZone` in the results JSON. Fade and excluded nape reference pixels still have zero flow weight.

The additional **fringe/crown/sides/nape root attribution** below is a read-only diagnostic around those same pixels. Each visible card pixel is assigned to its parent guide's dominant canonical scalp-normal axis: front = fringe, up = crown, lateral = sides, posterior = nape. The equal-component boundaries are geometric, not tuned to Tobin or the reference. All layers participate. Values are conditional axial agreements within the root group, with uncovered reference weight reported separately in JSON. They are not new scorer regions, weights or acceptance limits. “Nape root” can project into included upper reference regions; it does not mean excluded nape pixels were re-enabled.

| Case | Seed | View | Fringe | Crown | Sides | Nape root | Uncovered reference weight share |
|---|---:|---|---:|---:|---:|---:|---:|
| both-current | 20261127 | front | -0.223260 | -0.107369 | 0.517388 | N/A | 0.207366 |
| both-current | 20261127 | 34 | -0.323001 | -0.012897 | 0.583497 | N/A | 0.208912 |
| both-current | 20261127 | side | 0.131775 | 0.459700 | 0.482190 | 0.581675 | 0.243090 |
| both-current | 20261127 | back | N/A | 0.418573 | 0.322871 | 0.154732 | 0.452966 |
| both-current | 20261128 | front | -0.241854 | -0.054397 | 0.744039 | N/A | 0.201704 |
| both-current | 20261128 | 34 | -0.240535 | -0.033041 | 0.594778 | 0.833074 | 0.230108 |
| both-current | 20261128 | side | 0.245758 | 0.482199 | 0.639519 | 0.786936 | 0.284028 |
| both-current | 20261128 | back | N/A | 0.300980 | 0.767621 | 0.342276 | 0.446005 |
| both-current | 20261129 | front | -0.288944 | -0.118764 | 0.437167 | N/A | 0.191244 |
| both-current | 20261129 | 34 | -0.315659 | -0.115667 | 0.284996 | 0.993131 | 0.234856 |
| both-current | 20261129 | side | 0.328753 | 0.517287 | 0.479092 | 0.605354 | 0.281809 |
| both-current | 20261129 | back | N/A | 0.406252 | 0.516581 | 0.164924 | 0.452715 |
| both-prototype | 20261127 | front | -0.335831 | -0.186054 | 0.565549 | N/A | 0.212787 |
| both-prototype | 20261127 | 34 | -0.337910 | -0.048280 | 0.583497 | N/A | 0.177474 |
| both-prototype | 20261127 | side | -0.155951 | 0.445929 | 0.482190 | 0.581675 | 0.275144 |
| both-prototype | 20261127 | back | N/A | 0.444238 | 0.322871 | 0.154732 | 0.471226 |
| both-prototype | 20261128 | front | -0.417370 | -0.210687 | 0.743938 | N/A | 0.202444 |
| both-prototype | 20261128 | 34 | -0.291334 | -0.125245 | 0.596726 | 0.833074 | 0.199567 |
| both-prototype | 20261128 | side | -0.024678 | 0.418116 | 0.640653 | 0.786936 | 0.284073 |
| both-prototype | 20261128 | back | N/A | 0.339189 | 0.767635 | 0.342276 | 0.469328 |
| both-prototype | 20261129 | front | -0.423593 | -0.245803 | 0.447783 | N/A | 0.211037 |
| both-prototype | 20261129 | 34 | -0.151684 | -0.163627 | 0.283741 | 0.993131 | 0.196467 |
| both-prototype | 20261129 | side | 0.142544 | 0.475631 | 0.478158 | 0.605354 | 0.290430 |
| both-prototype | 20261129 | back | N/A | 0.457112 | 0.516581 | 0.164924 | 0.480839 |

**Confirmed:** in seed-0 current locks, front fringe/crown are negative (-0.223/-0.107), while sides are positive (0.517). In 34, fringe is -0.323, crown is near zero (-0.013), and sides are 0.583. The prototype follows the same pattern, with more negative front fringe/crown. These are visible-pixel/root-group measurements, not proof of a specific authoring remedy.

**Hypothesis:** the remaining front mismatch needs local fringe/crown direction design rather than a uniform global spin. Root attribution supports that localization, but card visibility/layer interactions and the existing lift still contribute; no new per-zone flow rule is established. No -20-degree or other turn sweep was run, and no parameters were tuned to Tobin. The team's [Square Enix pipeline notes](https://linear.app/aetherstrand/document/hair-research-square-enix-pipelines-0160b95470f6) keep the intended reference, authored curves and full card layers as the guide for subsequent work.

## Separate pushShare issue

The original baseline independently reproduces 7,069/15,070 pushes (0.469077638), above the unchanged seed-0 ceiling 0.361214433. Ramp-only current locks rise to 9,172/15,070 (0.608626410); final combined current locks are 9,208/15,048 (0.611908559).

The review's 5,876 total reproduces, but emitted-card identity shows **5,372 InnerMass + 504 direct lock-child vertices**, not 5,876 direct children. InnerMass bypasses `sinkUnderLock`; attributing all of this total to childSink is not confirmed. The full class breakdown is in JSON and [the draft issue for Jaycee](../drafts/aet45-push-share-guard.md). Nothing was filed in Linear and no guard/childSink/InnerMass workaround was implemented.

No card layer was removed. At seed 20261127, both undercuts keep 32 main locks and all 207 generated children (136 meshed), and the same count/width settings. The whorl change makes the existing InnerMass edge/length clipping emit 340 copies instead of 341 current/343 old axis prototype; that incidental geometric result is reported rather than concealed. The InnerMass layer remains fully enabled.

## Second style: noble hime, ramp off/on

The enabled probe uses Hime's own **max/perArc=0.04/0.4=0.1**, not the undercut's 0.125. The shipped Hime file is restored byte-for-byte and remains off. Enabling the ramp does **not** pass a strict “nothing gets worse” check: all three seeds newly fail the unchanged pushShare guard, and some Outline terms decrease. The independent maximum Bishop is identical in each pair.

| Ramp | Seed | Bishop deg | Push share | Guarded score | Failures |
|---|---:|---:|---:|---:|---|
| hime-off | 20261201 | 83.335651996 | 0.145891980 | 0.283416279 | none |
| hime-off | 20261202 | 88.650412263 | 0.147117535 | 0.286952467 | none |
| hime-off | 20261203 | 88.789847256 | 0.135628564 | 0.297513390 | none |
| hime-on | 20261201 | 83.335651996 | 0.195280960 | 0.000000000 | pushed share above 1.25x shipped |
| hime-on | 20261202 | 88.650412263 | 0.198374693 | 0.000000000 | pushed share above 1.25x shipped |
| hime-on | 20261203 | 88.789847256 | 0.188770024 | 0.000000000 | pushed share above 1.25x shipped |

Seed-0 Hime Outline changes front 0.348724686→0.347321269, 34 0.324970923→0.319258697, side 0.145263964→0.143622011 and back 0.314705543→0.316245204. Coverage remains above every original floor, with small mixed changes; all per-view numbers are retained in JSON. No new tolerance is introduced to call these equal. The four-view native off/on comparison is in the preview folder. Shipped Hime is unchanged when the opt-in field is absent, which is a separate confirmed compatibility result.

## Unity visual observations

The unchanged capture harness ran both fixed inputs after each fix separately, both together, and a final repeat. Manifests retain atlas=1, MSAA=1 and ForceEnable, with runtime filtering logs. The studio rig is unchanged. All four views were compared with the existing game-style reference.

**Observed:** the layer-stack numerical kink is reduced and the combined 34 top lies more continuously toward the front. **Not established:** the hairstyle now matches the reference, or every hook is gone. The prototype's broad right-forehead flap remains visible even with both fixes, and crown/lower-back coverage remains patchy. The root-cause fixes do not justify claiming those style defects are solved.

Whole-view native-reference overlay counts show the tradeoff (these do not localize the entire coral region to the front-top puff):

| Input | View | Coral before→both | Blue before→both |
|---|---|---|---|
| Current | front | 1603→1045 | 5740→8876 |
| Current | 34 | 5642→3250 | 5724→6184 |
| Current | side | 10455→9450 | 9051→8511 |
| Current | back | 68→0 | 20680→24501 |
| Prototype | front | 6582→4904 | 5537→8892 |
| Prototype | 34 | 7659→3112 | 3912→4958 |
| Prototype | side | 12069→7997 | 10059→10003 |
| Prototype | back | 322→0 | 20015→26057 |

The coral excess generally decreases, while front and back blue deficits grow. The native renders still show an incomplete crown/back silhouette, so **the outline overlays are not declared fixed**.

Preview artifacts in `docs/previews/v2-slice2/aet45-review-followup/` include the final four current renders, final four prototype renders, six-stage reference comparison sheets, before/after outline sheets and Hime off/on.

## Final native capture and calibration

The final current/prototype captures independently rerun unchanged check A: hair IoU >= 0.97, silhouette IoU >= 0.98, maximum landmark error <= 2 pixels. All eight views pass. Landmarks use the same Tobin avatar mesh in both runtimes; this is TS/Unity calibration, not a claim that the illustrated face matches Tobin.

| Input | View | Hair IoU | Silhouette IoU | Max landmark error px | Result |
|---|---|---:|---:|---:|---|
| current | front | 0.997035005 | 0.999656760 | 0.000270801 | pass |
| current | 34 | 0.997764685 | 0.999652182 | 0.000400653 | pass |
| current | side | 0.998638822 | 0.999583962 | 0.000244901 | pass |
| current | back | 0.999603625 | 0.999822699 | 0.000187103 | pass |
| prototype | front | 0.997474208 | 0.999856044 | 0.000296409 | pass |
| prototype | 34 | 0.997772531 | 0.999722424 | 0.000157250 | pass |
| prototype | side | 0.999029555 | 0.999767173 | 0.000231465 | pass |
| prototype | back | 0.999758374 | 0.999894205 | 0.000242428 | pass |

Both final captures record atlas=1 / MSAA=1 / anisotropicFiltering=ForceEnable in their outline manifests; both runtime logs state `QualitySettings.anisotropicFiltering=ForceEnable`. The repeated capture has **zero changed RGB channels and zero maximum channel delta in every one of the eight renders**, compared with the first combined-fix capture. No camera, filtering, mask or capture source change was made for this follow-up.

Native job provenance (each row includes both current and prototype unless noted):

| Stage | Job prefix | Exported source tree |
|---|---|---|
| Ramp alone | aet45-ramp | bc8f04b079d2 |
| Whorl alone | aet45-whorl | 7097944615a6 |
| Both fixes | aet45-both | 28bf26aba8b5 |
| Hime off | aet45-hime-off | 28bf26aba8b5 |
| Hime on, temporary diagnostic input | aet45-hime-on | 59bd9eeaabf3 |
| Final repeated capture | aet45-final | cd64a1f5cba8 |

These tree IDs identify the runner's exported uncommitted snapshots, not accepted branch commits. The Hime production file was restored after its temporary diagnostic capture. Calibration results, repeat comparisons, final manifests and native job result records are also included in the accompanying results JSON.

[Current six-stage comparison](../../previews/v2-slice2/aet45-review-followup/current-stages.png), [prototype six-stage comparison](../../previews/v2-slice2/aet45-review-followup/prototype-stages.png), [outline before/after](../../previews/v2-slice2/aet45-review-followup/outline-before-after.png), [Hime off/on](../../previews/v2-slice2/aet45-review-followup/hime-off-on.png).

## Scope, reproduction and disposition

Frozen evaluator hash: `da65a72389ea1dda808c473a4a2e1c9d50dd6d9e87f31a7e27a79012ebd6fdb8`. Protected scorer code, thresholds, hashes, anchors, images/annotations and self-tests have no diff from the approved branch. Held-out data and the mullet branch are untouched. No count/width sweep, layer removal, new reference baseline, camera-fit tweak or added score limit was used.

Reproduce the final fixed measurements with `tools/aet45/score-preset.ts <preset> undercutFade work/<output>`; for the Hime pair use frozen baseline name `nobleHime` and the recorded JSON inputs. `tools/aet45/flow-and-push.ts <preset> work/<diagnosis.json>` reproduces parent-root attribution and verifies its push counts against the unchanged binding routine. Both scripts run with existing tsx. `tools/aet45/make-review-sheets.ps1` composes the recorded Unity/native overlays without changing them.

The enabled-Hime regression and visible remaining shape defects mean the request's strict verification conditions are not all met. No commit or push is made solely because the undercut Bishop checks pass. Await Jaycee's disposition of the enabled-probe failure; do not change the guard, references, tests or style parameters to force a pass.
