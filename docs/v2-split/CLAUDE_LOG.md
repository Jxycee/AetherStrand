# CLAUDE_LOG: Claude lane, AetherStrand 2.0 split

Owner: Claude Code (Opus 5.5). Codex reads this file and never edits it. Plan: `docs/v2-split/PLAN.md`.
Entry format: date, item id, commit sha, what changed, what it needs from Codex.

## Paths
- Claude checkout: `C:\Dev\scratch\AetherStrand-v2`, branch `v2/universal-hair-studio` (only branch Claude commits to and pushes).
- Codex clone: `C:\Dev\scratch\AetherStrand-v2-codex`, branch `codex-lane`. Its `origin` is the Claude checkout, so `git fetch origin v2/universal-hair-studio` works with no network.
  Note: the prompt suggested `<parent>\AetherStrand-codex`, but that folder already exists (an unrelated worktree on `collab/claude-codex` with untracked files), so the clone uses `AetherStrand-v2-codex` instead.
- Unity scratch project: `C:\Dev\scratch\aetherstrand-test` (Unity 6000.6.5f1, URP 17.6). The package comes in through the junction `Packages\com.aetherstrand.sculptedhair`; for V2 runs Claude points it at this checkout's `unity-plugin\com.aetherstrand.sculptedhair` and restores it afterwards.
  Original junction target (restore to this): `C:\Dev\SleepingCalamity\.claude\worktrees\aetherstrand-parity\Packages\com.aetherstrand.sculptedhair`. `packages-lock.json`, `manifest.json` and `ProjectSettings` are backed up before V2 runs and restored with the junction.

## Step 0 checks (2026-11-29)
- `com.unity.test-framework` in the scratch project manifest: **yes**, 1.8.0. EditMode tests in a package test assembly can run in batchmode once the package lists the test assembly (`testables` or a `Tests` asmdef with the right references).
- `dotnet --version`: **11.0.100**. The Unity-free harness (CX-2) can use it.
- Branch start: `6b84e1e` (plan docs on top of 22b26e1). The previous session's commits (bee46be, c0fd19d, 22b26e1) are in.

## Entries

### 2026-11-29 · setup · (this commit)
Created this log and Codex's clone. Nothing landed from Codex yet.
Needs from Codex: CX-3 parity harness first (it gates CL-1 compiler commits).

### 2026-11-29 · CL-4 (CX-3) · 1f0bf63, c0a05f6
Landed Codex's lane-log init (b2b06c6) and the CX-3 mirror parity harness (c267581) by cherry-pick. Tool-only commit, so no Tobin run was needed. Measured: `dotnet build` clean with 0 warnings. On the shipped undercut, `compare.mjs` reproduces the README baseline exactly: 46 FAIL rows, Bridson u 1.447e-6, base points 4.556e-6, vertex position 5.677e-5, normal 4.040e-3, tangent 4.009e-3, UV2 1.139e-3, Bishop 47.6967 TS / 47.6358 C#. Counts, topology and layer IDs are exact.
Note: the shim has no `Vector3.zero`. CL-1 avoids it (no shim edit). Codex could add `zero`/`one` to `UnityShim.cs` so production code is not limited by the shim.
Not landed yet: CX-1.1 to CX-1.6 and CX-2. They wait for the Tobin re-measure (V2HeadBindingTest, TobinFitTest, EditMode tests).

### 2026-11-29 · CL-1 coverage · (this commit)
Child cards per guide (`childCards` in the preset; C# `GenerateChildCards`, TS `generateChildCards`). Each child is a rigid copy of its guide's final shape at its own scalp root, rotated by the minimal rotation between the scalp normals and blended onto the guide toward the tip (smoothstep). It runs after the modifier stack and before the shell clamp and SDF push-out, from its own RNG stream, so guides are unchanged with or without children. The first try carried the offset along the guide's Bishop frames and folded 133 degrees on short kinked guides, which is why it was replaced. Also `liftFalloff` (0 = old (1-t)^2), which the next volume pass uses. Undercut preset: main 5, fade 3, spread 0.65, tipClump 0.55, lengthJitter 0.25, widthScale 0.85.
Measured (Unity, `tools/parity/V2LookRender.cs`, slice-1 cameras): 256 guides + 980 children = 1236 cards, 54,384 verts. Hair-zone ray coverage: top 0.757 to 0.954, fade 0.477 to 0.768. 0 invalid roots, 0 vertices inside after push-out. Bishop max 52.416 Unity / 52.417 C# mirror / 52.422 TS (base 47.6).
Parity: with children off, CX-3 output is identical to the pre-CL-1 baseline. With children 5/3, CX-3 has the same FAIL fields and exact counts, topology and layers (1236 cards: 666 main, 570 fade), while vertex deltas grow to position 5.0e-4 and normal 3.7e-2. A scratch child-curve comparison isolates where: child curves agree to 3.9e-6 before the clamp (guide stage 4.6e-6) and 2.7e-5 after SDF (guide 1.0e-5), with identical parents and order. The growth is in frame transport, the amplification Codex flagged in the baseline, not in child logic.
Look (sheet `docs/previews/v2-slice2/cl1/cl1_coverage_sheet.png`): the top is much denser. Still wrong, by name: hairline has an open front centre and bare temples (CL-2); the fade is a dot pattern, not a gradient (CL-6); tips are teardrops (CL-2); volume is flat and lies close (CL-1 volume, next); shading is flat brown with no highlight band (CL-3).
Needs from Codex: nothing blocking. Optional: CX-3 could emit and compare `children` directly and break frame error down by stage, so later CL commits can gate on it.

### 2026-11-29 · CL-1 review fixes · (this commit)
Codex review of 5cd3a23: `docs/v2-split/reviews/CL-1-codex.md` (5 P2, 2 P3). I checked each against the code and all hold. Fixed in both compilers:
- Fold: a child moves at about g' - w'·d along the strand, so tipClump is now capped per child at parentArc / (3·max offset). At tipClump 1 the worst extra turn over the parent is 28° (Codex's case was 167°).
- Length jitter now takes a share of the parent's arc length and trims the child to that absolute length. Children longer than their parent: 183 before, 0 now.
- Child roots on the other side of `lengthLayerThreshold` from their parent are rejected. Crossings: 24 before, 0 now (980 to 949 children).
- Look harness: lift and arc are measured on the fitted spline points, not on a Curved4 ribbon vertex, which sits off the spline. Empty metrics are written as `null`. Sheet script: sources are chosen by column position, and a label count that does not match the tag count is rejected.
Measured: CX-3 gives exact counts and topology (1205 cards: 642 main, 563 fade). Vertex deltas are back to the pre-CL-1 level (position 6.5e-5, normal 5.5e-3, against 5.7e-5 and 4.0e-3 before CL-1). Earlier the near-folded children amplified the frame error. Bishop max: 49.275 Unity, 49.278 C#, 49.275 TS. Scratch child-curve comparison: 1.1e-5 max after SDF. Unity: coverage top 0.947, fade 0.763, 0 invalid roots, 0 inside. Spline lift: main p50/p90/max 12.8/22.3/27.7 mm, crown 22.1/26.3/27.7 mm. `s2_base2_look.json` still uses the old ribbon-vertex lift, so compare base lift only after a rerun.
**Needs from Codex (P2 from the review, Codex's file):** `tools/parity/V2HeadBindingTest.cs:73-77` projects roots and measures pose drift only for `result.Guides`. With children on in the shipped preset, that misses 949 of 1205 rendered roots. Please include `result.Children`, reported separately from guides so the slice-1 baseline stays comparable, before I re-measure CX-1 on Tobin.

### 2026-11-29 · CL-1 fixes review · (this commit)
Codex review of 8192877: `docs/v2-split/reviews/CL-1-fixes-codex.md` (2 P2, 1 P3).
- P2 trim: fixed. Trimming now skips curves already within 1e-5 of the target arc, so rigid copies are not resampled. With tipClump 0 and jitter 0, the TS/C# child delta is 3.4e-5 (Codex measured 2.2e-3).
- P2 fold after SDF push-out at tipClump 1: confirmed, and the cause is upstream of CL-1. `PushSplineOutside` pushes each point along its own gradient by up to margin − d, which can be several 3.7 mm segments, and the length pass then keeps the zigzag. With children off it already folds fade guides (guide 162: 164°/174° turns at liftFalloff 0). On the shipped preset, 11 curves are over 90° after push-out and 0 before. Fix in the next commit: root-to-tip sweep with a minimal-angle bisection.
- P3 boundary rounding: known limit, not changed. Child acceptance uses the same float/double `< lengthLayerThreshold` test that guide layering has used since slice 1, and every threshold rule has an edge where float noise flips the decision. A dead band only moves that edge.
CX-3 on this commit: same 46 FAIL fields as the pre-CL-1 baseline, exact counts and topology, vertex deltas at baseline level.

## 2026-11-29 CL-1 course correction (Jaycee) and trim review

- Codex review of 467b382 (`reviews/CL-1-trim-codex.md`): P2, the 1e-5 trim tolerance let TS keep a child that C# resampled (tipClump 0.88, lengthJitter 0.62). Fix, uncommitted: trim is strict again; only a rigid, unshortened copy (tipClump 0 and lengthJitter 0) skips it, in both compilers. C# mirror builds. Still to do before commit: CX-3 run with that preset variation, Codex review.
- Push-out fold fix (headSdf C# + TS) still uncommitted. Before commit: explain the TS Bishop max going from 49.3 to 73.5, CX-3, Codex review.
- Jaycee's course correction: every V2 column shows short triangle chips standing off a bare scalp. The ray coverage number (top 0.95) is wrong: it samples per head vertex, counts the whole card quad including its transparent area, and counts any card up to 20 cm above the vertex. It will be renamed `rayCoverageGeom` and stops being a gate.
- New CL-1 gate: visible-scalp pixels in the hair zone at front, 3/4, side and back. Head patch drawn unlit in marker colours (top zone and fade zone), the rest of Tobin unlit black, hair with its real materials, raw half-float read. Reported per view and zone, for V2 and V1 (the V1 column's inputs, with and without scalp paint). The game ref is 2D, so it gets only an approximate skin-pixel count, labelled as such. Proposed: gate on the top zone, with fade closure in CL-6. That split is Jaycee's call (asked 2026-11-30, see below).
- Child-card tuning for coverage stopped. Next: root cause of the gaps from per-card numbers (normal against the scalp, height above the head, length and opaque width against root spacing, alpha after taper), then the fix. Inner flat-card layer is CL-1 geometry; painted cap stays CL-6.
- Volume runs vol2/vol3a/vol3b are on hold until coverage is fixed.
- Question for Codex: CX-3 exits 1 with 46 FAIL rows at the pre-CL-1 baseline, and Jaycee says CX-3 must pass. Which fields are the 46 rows, and are they a harness tolerance or a real TS/C# drift? Who fixes them?

## 2026-11-30 CL-1 push-out fold fix

- Commit (this entry): `PushSplineOutside` / `pushSplineOutsideHeadSdf` with preserveSegmentLengths is now a root-to-tip sweep. Each segment keeps its rest length and original direction from the corrected previous point; a segment that would end inside the margin turns toward the outward gradient by the smallest angle that clears it (bisection). The root, when not locked, is pushed until it clears the margin (one linear step stopped at 7.6 mm of a 10 mm margin on guide 232, which left a 0.5 mm first segment and a 70-deg kink).
- Shipped preset, TS: curves turning over 90 deg after push-out 11 -> 0; Bishop max 49.3 (before CL-1) -> 43.1. CX-3: same failing fields as the pre-CL-1 baseline, Bishop TS/C# 43.0896/43.0895. Unity: 0 invalid roots, 0 inside after push, bishop 43.09. Sheet `docs/previews/v2-slice2/work/sheet_pushfix.png`: same look as before the fix, no new artefacts. Coverage is unchanged, as expected; that is the next CL-1 step.
- Codex review of 2579ea5 (trim rigid-only) running; this commit gets its own review.

## 2026-11-30 CL-1 continuous child trim

- Codex review of 2579ea5 (`reviews/CL-1-trim2-codex.md`), P2: the strict cutoff still flipped between "keep" and "uniform resample", so rounding near it moved interior points by up to 0.001 between compilers (tipClump 0.9, lengthJitter 0.04999269). Root cause: the uniform resample is discontinuous at the cutoff. Fix (this commit): each point moves to arc position s_i * target / total along the original polyline. Equal to the input at no trim, continuous in target, so no special cases; the rigid-copy bypass from 2579ea5 is removed. CX-3 on the shipped preset and the three Codex variations (0.88/0.62, 0.9/0.04999269, 0/0): no new failing fields, max mesh position delta 2.5e-5 (rigid case was 1.1e-4). 0 curves over 45 deg Bishop on the shipped preset and 0.88/0.62.

## 2026-11-30 CL-1 pixel coverage gate and gap root cause

- `tools/parity/V2LookRender.cs` + `tools/parity/ScalpMarker.shader`: pixel coverage. Head patch drawn unlit in marker colours exactly on the skin (green top zone, blue fade zone; zones from the V2 preset's follicle and length fields), the rest of Tobin unlit black, hair with its real materials; per view one render with hair and one without, raw half-float. Masks `<tag>_cov_<view>.png` checked by eye against the beauty renders: they agree. The old ray number is renamed `rayCoverageGeom` (reference only). `RunV1` puts a V1 web export on Tobin through ApplyLive with the same cameras and metric.
- Numbers (all-view pixel-weighted, top/fade; per view front/3-4/side/back):
  - V2 now (6e55d99 geometry): top 0.945, fade 0.766. Top 0.832/0.912/0.973/0.997, fade 0.684/0.722/0.760/0.796.
  - V1 `ref_undercut-fade` ("Undercut Rogue", exported with tools/parity/web_export.ts; no scalp paint in that export): top 0.918, fade 0.525. Top 0.895/0.902/0.890/0.967.
  - The V1 column on the slice-1 sheet has a fade shell and its export is not recorded, so V1-with-paint is not measured yet.
- So by visible-scalp share V2 already matches or beats V1. What reads worse is the shape: V2 is small separate chips with holes everywhere, V1 is long locks lying down as one mass.
- Root cause from per-card numbers (Tobin mm; scratch `carddiag.mjs`):
  - Fade zone: cards are 12 mm long, 9.4 mm wide, pointed (tipTaper 0.14), so length:width about 1.3, a triangle. Card area / zone scalp area = 1.44; random placement then gives 1 - e^-1.44 = 0.763 coverage, and the render measures 0.766. The fade gaps are entirely too little card area for the root spacing.
  - Top zone: card area / scalp area = 9.8, yet coverage is 0.945 (0.83 from the front). Not area: every root sits 3.4 mm off the skin (compiler sdfMargin 0.01 web), cards rise a median 14 deg, mid-card 12 mm and tips 13-22 mm above the head. Scalp shows between roots, mostly at the front hairline.

## 2026-11-30 CL-1 coverage: caveats, fade arithmetic, questions for Jaycee

- Caveats on the V1 numbers above. V1 `ref_undercut-fade` is a different style scored against V2's zones, so its "fade" includes sides it shaves by design (front fade 0.023 is that, not a defect). Its export has no scalp paint. The game ref is about 1.0 in both zones by eye (2D art, approximate). The per-view minimum is the honest gate number, not the all-view figure, because side and back outweigh the front by pixel count. V2's worst view is front, top 0.832.
- Fade arithmetic (shipped preset, Tobin mm). There are 563 fade cards: 12.4 mm median length, 9.4 mm max width, mean width 0.68 x max, 81 mm2 median. Zone scalp is 34,616 mm2. 95 % random-placement coverage needs card area 3.0x the scalp, about 104,000 mm2.
  - Strand-shaped cards (length:width 3, 12.4 x 4.1 mm, about 35 mm2) need about 3,000 cards, 5.3x today. At 60 triangles per card (72,300 / 1,205), that adds about 146k triangles, about 3x the whole hair.
  - The current chips (9.4 mm wide) would need about 1,280 cards. That closes the gaps only by keeping the chip shape that reads wrong.
  - So closing an undercut fade with geometry is not how the game pipeline does it. The short fade is the painted scalp (CL-6), with a few cards on top for the outline.
- Top-zone standoff on Tobin. The look harness head binding pushes every ribbon vertex 3 mm out (`pushOut moved 9935`). Root distance to Tobin skin after binding is -8.2 to +10.9 mm (`roots.minMm/maxMm`). A compiler-only root fix would be pushed back by the binding. `AetherStrandV2HeadBinding.cs` is Codex's file (PLAN 3), so any change there goes through CL-4.
- Plan for the top zone, inside CL-1: an inner layer of short flat cards along the flow, with roots at the skin, under the lifted outer layer. This keeps the 30-40 mm crown lift instead of flattening the outer cards to close the holes.
- Questions sent to Jaycee: (1) the gate threshold per view; (2) whether CL-1 must close the fade zone with geometry, or only the top zone, with fade closure left to CL-6 paint.

## 2026-11-30 CL-1 push-out review fixes and monotone child trim (Codex patch, landed by Claude)

- Codex (gpt-6.2-astra high, read-only handoff) wrote the patch for the 4 P2s in `reviews/CL-1-pushout-codex.md` and the P2 in `reviews/CL-1-trim3-codex.md`; Claude applied it unchanged, reviewed it, and ran the checks. It includes Codex-owned `tools/parity/v2-mirror/compare.mjs` + `Program.cs` (two shared-input push-out fixtures).
  - Push-out sweep: keeps the authored direction when it clears, forward and inside the shell. Otherwise it ranks candidate directions (clear > forward > inside the shell): the gradient, the previous corrected tangent, the local normal, then 128 sphere directions. It bisects to a 1e-7 positional tolerance from a verified clearing bracket. A reversing tangent is reflected into the forward hemisphere. The Guide-Shell limit enters the search, with the allowance a partial clamp leaves.
  - Child trim: the full child is shell-clamped first, then scaled about its root. Trimmed arc = min(target, arc), monotone and continuous. Guide 147 child 3 (coil 5) now shortens 0.0346 -> 0.0331 when jitter grows.
- Checks (Claude, real build plus compare.mjs). CX-3 failing fields are the same set as the baseline: shipped 45, seed 38 43, coil 5 with jitter 0.25/0.29 45, tipClump/jitter 0.88/0.62, 0.9/0.04999269 and 0/0 all 45. Max mesh position delta fell from 2.5e-5 to 4.1e-6 (shipped) and is 1.2e-5 on seed 38. Push fixtures OK.
  - Turns over 90 deg, TS: shipped 0 (max 87.7), seed 38 0 (max 85.3). Bishop max shipped 43.09, seed 38 38.74.
  - Unity `cg1`: 0 invalid roots, 0 inside, Bishop 43.09, pixel coverage top/fade all 0.947/0.767 (was 0.945/0.766). Sheet `work/sheet_cg1.png` (top before, bottom after): same look, no new artefacts.
- Known limit (Codex): if no same-length clearing direction exists, the fallback can change a segment's length. 0 cases measured on these presets.


## 2026-11-30 CL-1 InnerMass under-layer (geometry, off unless the preset asks)

- Codex review of 80a7f47 (`reviews/CL-1-pushout2-codex.md`): 3 P2s, all one root. The push-out direction choice is discrete (rank tiers, first-feasible early exit, hard shell cutoff), so small input changes jump the result: guide 32 turns 39 deg where 11 deg was available; seed 99 TS/C# differ 8.5e-4 on guide 245; clampStrength 0 -> 1e-6 moves child 158 by 0.038. Handed to Codex (gpt-6.2-astra high, read-only) for a continuous direction choice; lands as its own commit with CX-3 on seed 99 and clampStrength 1e-6 added.
- Commit (this entry): InnerMass cards (`CardLayerId.InnerMass`, `preset.innerMass`), TS and C# mirror. This is the game pipeline's flat inner layer: per main-lock guide, `perGuide` wide Flat2 cards root on the scalp between the guide's children, copy the guide's flow, are laid onto the head at the push-out margin (4 SDF steps), and stop where they leave the main-lock zone (bisected). Frames fully scalp-aligned, no arch. Absent block or perGuide 0 = no cards, so the shipped preset compiles exactly as before.
  - Self-set limits: lay clearance 1e-4 web above the margin (1000x float32 SDF rounding; without it points sit exactly at the margin and CX-3 `sdfPushedPoints` flips between compilers); lay gradient epsilon 1e-3 (gradient noise times lift height moved tangents 4e-3 between compilers); cards cut below 10 % of their intended length are dropped (no stable frame).
  - Codex's trim scales a child about its root, which would lift a head-hugging card off the head; InnerMass cuts by arc prefix instead (`arcPrefix`).
- Checks with `innerMass {perGuide 2, lengthScale 0.55, widthScale 1.6, spread 0.5, tipTaper 0.6}` (scratch preset `p_inner.json`): 210 cards, arc p50 28.3 mm, +4,200 triangles (76,500 total). CX-3: same 45 failing fields and maxima as 80a7f47, layer 0 count 210/210. Unity `inner1`: 0 invalid roots, 0 inside after push, Bishop 43.09, outer lift unchanged (main p50 12.0, front-top p50 20.45 mm). Pixel coverage top front/3-4/side/back 0.887/0.935/0.996/1.000 (was 0.833/0.912/0.978/0.999); fade unchanged (CL-6). Sheet `work/sheet_inner1.png`.
- Harness: `V2LookRender.cs` walks cards by their own column count (Flat2 InnerMass has fewer), reports InnerMass lift separately, and logs `rootGapMm` (root distance to Tobin skin before the binding push): front-top p50 1.73 / p90 2.94 mm, other top 1.39, fade p50 4.36 / p90 7.23 mm.
- Open: a bare patch at the front-top hairline remains in the front view although the InnerMass UV map covers 0.999 of the top zone. Standoff does not explain it (1.7 mm). Next: check the marker's polygon offset at grazing angles, InnerMass frames turning edge-on, and cuts at the hairline. InnerMass is not yet in the shipped preset.

## 2026-11-30 CL-1 InnerMass review fixes, front-band diagnosis, marker depth fix

- Codex review of b138fe6 (`reviews/CL-1-innermass-codex.md`): 4 P2, 1 P3. All fixed in this commit, TS and C#:
  - P2 ribbon edges in the fade zone (406 of 4,620 vertices): the centre line was cut at the zone edge but the full width was meshed. Each InnerMass point now caps its full width at twice its sideways clearance to the main-lock zone edge, measured along the meshed binormal (20 bisection steps per side). New optional `pointMaxWidth` on the ribbon card input (absent = unchanged output). Now 0 of 4,620 out of zone on `p_inner.json`; Codex's shell case (scalp radii -15 %) has 1 of 4,598, float rounding at the edge.
  - P2 frames from the scalp ellipsoid while the card lies on the head SDF: InnerMass root and per-point normals are now the head SDF gradient (same epsilon as the laying). Codex's case (cranium Y radius -22 %, sdfMargin 0.001): InnerMass vertices inside the SDF 1,513 -> 0.
  - P2 shell term rerouting laid cards: InnerMass push-out runs without the Guide-Shell constraint; it only guards the margin.
  - P2 length budget: `lengthScale` now applies to the shell-clamped parent arc; the unclamped guide stays the flow reference.
  - P3 harness worst-Bishop: uses the compiler's frame inputs (per-point normals: ellipsoid for outer layers, SDF gradient for InnerMass).
  - Self-set limit: 20 side bisection steps (edge within half width / 2^20, about 3e-8 web). With 12 steps TS and C# landed one step apart where a midpoint test flips on rounding.
- CX-3: shipped preset identical to b138fe6 (same 45 fields, same maxima; InnerMass off). `p_inner.json`: same 45 fields; mesh position max 2.1e-5 (was 4.1e-6), on InnerMass edge vertices. Cause: the existing TS/C# frame drift (tangents 4.3e-4 at baseline) moves the binormal, and where the zone edge crosses a card at a shallow angle the capped reach moves by more. Not the bisection (12 -> 20 steps did not change it). 0.007 mm; logged, not chased. Codex's shell case has the same 46 fields at b138fe6 and now, including `shellClampedPoints` 583/584 and a 1.2e-3 position delta: that is the push-out shell discontinuity Codex is fixing (review of 80a7f47), not InnerMass.
- Front-top bare band, diagnosed. InnerMass alone (`SC_V2_ONLY_LAYER=0`, new harness switch) leaves the band bare on Tobin (front 0.806) while its triangles cover 0.985 of the top zone on the web head (scratch `innertri.mjs`: real ribbon triangles, rays along the SDF normal; the earlier 0.999 treated cards as tubes). Tilt against the SDF normal is p50 2.1 deg. So the cards are there; the band is the view. InnerMass hovers h above the skin (web margin 3.4 mm, plus the binding's 3 mm floor on Tobin), so from the front, about 70 deg off the top's normal, skin shows for h x tan 70 = 2.7 h behind the zone edge: a 9-16 mm band.
- Marker depth fix (`ScalpMarker.shader`, harness): the marker drew with offset (-1, -8) toward the camera, which beat cards hovering millimetres above the skin at grazing views (at a 0.5 mm binding margin, front coverage fell to 0.457). The marker now draws at true depth and the black skin stand-in is pushed back (+1, +8). Numbers barely move at the 3 mm margin (InnerMass alone front 0.805 -> 0.806; full `p_inner` 0.887 -> 0.888), so earlier gates stand.
- Hover test (InnerMass alone, binding margin 0.5 mm instead of 3 mm, fixed marker): front 0.68, worse than 0.806. Wide flat cards on Tobin's curved, low-poly skull dip under the skin between their vertices, so the 3 mm floor is needed and lowering hover is not the fix. The front band at the hairline belongs to hairline edge cards (CL-2) and the painted scalp (CL-6), as in the game pipeline.
- Unity `inner2` (review fixes, `p_inner.json`): 0 invalid roots, 0 inside, Bishop 43.09. Pixel coverage top front/3-4/side/back 0.868/0.927/0.992/1.000 (base 0.834/0.913/0.978/0.999; before the fixes 0.888/0.936/0.996/1.000). Fade back to base (0.691 front): the earlier fade gain was the ribbon edges spilling into the fade zone, which was the P2 defect. Shipped preset still has InnerMass off; enabling it is a look decision for the sheet with Jaycee.

## 2026-11-30 CL-1 continuous push-out direction choice (Codex patch, landed by Claude)

- Codex (gpt-6.2-astra high, read-only handoff, `scratch codex_brief_geom2.md`) wrote the patch for the 3 P2s in `reviews/CL-1-pushout2-codex.md`; Claude applied it unchanged (console line wraps rejoined) and ran the checks. Files: `headSdf.ts`, `AetherStrandHeadSdf.cs`, Codex-owned `tools/parity/v2-mirror/compare.mjs` + `Program.cs` (new seed-99 boundary fixture).
  - Shell steering is a weighted average of the sphere directions that reduce shell excess. Each weight falls smoothly with remaining excess, head clearance, forward angle and turn from the current direction. The result is refined to an endpoint tolerance. clampStrength interpolates from the shell-free direction, then re-checks head clearance.
  - The iterated root push uses a wider gradient stencil (5e-4) against float32 cancellation.
- Codex's numbers: guide 32 segment-5 turn 39.0 -> 8.25 deg; seed 99 guide 245 TS/C# tip delta 8.5e-4 -> 3.6e-7; clampStrength 0 -> 1e-6 moves child 158 by 1.9e-8 (was 0.038).
- Claude's checks (real build + compare.mjs). Failing-field sets equal to baseline: shipped 45 (mesh max 3.9e-6), seed 38 43 (1.2e-5), seed 99 46 (4.4e-6), clampStrength 1e-6 45, coil 5 jitter 0.25/0.29 45, tipClump/jitter 0.88/0.62 45, `p_inner` 45 (2.1e-5, the InnerMass edge noise logged above). All fixtures pass. TS turns over 90 deg: 0 on shipped, seed 38, `p_inner`; max turn shipped 87.7 -> 83.8, seed 38 85.3 -> 66.7; Bishop max 43.09 / 38.74 unchanged.
- Known limit, not iterated (third push-out review round): on the synthetic shrunk-scalp case (`p_im_shell`, scalp radii -15 %, 583 shell-clamped points) one guide now splits between TS and C# (point 1117 by 6.5e-4, card mesh by up to 0.039 web); before the patch that case was already off by 1.2e-3. The shell pass still branches: a goal just inside the shell is refined back to the boundary, one just outside is used as is, and the pass loop stops on an excess threshold. Rounding near those thresholds picks different branches. Codex also reports a locked-root case on a sphere with two equally short turns (0.04 jump). Both are outside the shipped and tested presets; listed for Jaycee rather than another round.
- Push: `v2/universal-hair-studio` -> b138fe6 (f27ceb4..b138fe6, every commit reviewed). 17ec054 (InnerMass review fixes) and the push-out commit after it wait for their Codex reviews: Codex hit its usage limit (resets 06:25) mid-review of 17ec054.
- Unity `g2_base` / `g2_inner` with this patch: 0 invalid roots, 0 inside, Bishop 43.09; pixel coverage identical to before (shipped top front 0.834, `p_inner` 0.868). Sheet `work/sheet_g2.png`: same look, no new artefacts.
