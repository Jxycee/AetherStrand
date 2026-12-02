# Needs Jaycee

None for the current handoff. Claude posts Codex's Linear updates while the exec session is headless.

# CODEX_LOG — AetherStrand 2.0

Codex lane log for `codex-lane` in `C:\Dev\scratch\AetherStrand-v2-codex`.

### 2026-11-30 · AET-32 round 2 of 5 · ready commit on `fed196f`

C# `CompileLods` reuses the full-detail ribbon inputs and Bishop frames. It mirrors the float32 seed hash, unsigned avalanche, global rank, and per-layer widening. LOD0 reuses the regular compiler mesh. For widened ribbons the compiler preserves arch depth and recalculates the InnerMass width caps.

CX-3 passes for the shipped preset and `fadeLayFlat`. Ranks, card indices, and width scales match exactly, and all five meshes pass channel, topology, and schema checks on each preset. Both variants keep 1,200, 900, 600, 300, and 0 cards. All three round 1 TypeScript tests pass. Unity 6000.6.5f1's bundled Roslyn compiled the V2 runtime, V2 editor, and look harness with zero errors or warnings using the scratch project's generated compiler arguments.

`SC_V2_LOD` selects the render mesh and binds the surviving curves in mesh order. LOD0 uses the original compile path. LOD4 draws the scalp paint without a card renderer. `work/unity-jobs/lod2.json` queues LOD1 at MSAA 4. The Editor batch run and visual review are pending. The AET-32 ready manifest excludes the parked AET-5 files and this round is uncommitted.

### 2026-11-30 · AET-32 round 1 of 5 · ready commit on `49b8a4f`

`compileHairPresetV2Lods(preset)` compiles the five meshes from one set of curves and Bishop frames. Each level returns its mesh and the surviving LOD0 card indices in emission order. The shuffle hashes the float32 seed in UV1.w with the layer in UV3.w, sorts within each layer, and merges those orders with layer priority. One global midpoint rank per card drives the 100/75/50/25/0% cutoffs. The cutoffs round to the nearest whole-card count, with exact half-card ties rounding down.

AET-32 says “budget triangles first, then clumps.” This pass prioritizes triangles that contribute to coverage and silhouette, and drops whole ribbons. From fastest to slowest thinning, StrandCards (flyaways) give up detail first, then FadeCaps (short hair backed by paint), EdgeCards (edge breakup), MainLocks (silhouette), and InnerMass (core scalp coverage). The shipped compiler emits MainLocks, InnerMass, and FadeCaps. The 75/50/25% cutoffs are card targets. Triangle totals depend on which card profiles survive. [AET-32](https://linear.app/aetherstrand/issue/AET-32/full-8-channel-card-atlas-baker-2048-32-tile-and-consistent-lod)

Width multiplies by the reciprocal of the realized per-layer keep fraction. The maximum scales are 2× for MainLocks and InnerMass, 1.5× for EdgeCards and StrandCards, and 1.4× for FadeCaps. Widening preserves arch depth and the compiler recomputes the InnerMass width caps at the larger width. The existing ribbon UV inputs carry through generation. LOD4 supplies an empty card mesh for the paint-only level.

| LOD | Cards (InnerMass / MainLocks / FadeCaps) | Triangles | Top ray coverage | Fade ray coverage |
| --- | ---: | ---: | ---: | ---: |
| 0 | 1,200 (237 / 722 / 241) | 62,520 | 99.23% | 31.26% |
| 1 | 900 (199 / 575 / 126) | 46,040 | 99.12% | 27.79% |
| 2 | 600 (148 / 387 / 65) | 30,080 | 98.64% | 20.40% |
| 3 | 300 (88 / 188 / 24) | 14,480 | 96.62% | 12.57% |
| 4 | 0 | 0 | 0% | 0% |

The geometry probe casts double-sided rays from a 128×64 midpoint grid on the preset's analytical scalp, using a 0.0005-unit start offset and a 0.2-unit reach in preset space. The follicle-mask cutoff of 0.5 and the preset length threshold give 3,518 top and 2,530 fade samples. The numbers measure triangle coverage with no alpha or paint sampling. At LOD3, the eight azimuth sectors each retain 19.3–30.2% of their original cards. The head SDF probe found zero inside vertices at LOD0–3 on the shipped preset.

The targeted TypeScript check and all three tests passed. Both LOD0 paths match the pre-change mesh bytes for shipped and `fadeLayFlat`. Tests also cover deterministic ranks and meshes, nested card identities, layer ordering, width bounds, mesh validity, and shipped top coverage and sector retention. Run `node node_modules/tsx/dist/cli.mjs --test src/v2/cardLod.test.ts`. Tobin transition capture and Unity verification carry forward to the C# round.

The TypeScript L1 SH baker processed the five shipped meshes with its default 64 rays per vertex and the preset's head SDF. One PC run took 45.84, 28.36, 13.45, 4.10, and under 0.01 seconds for LOD0–4 respectively. The output coefficients were finite and the baker preserved layer IDs.

The ready manifest lists the four AET-32 paths. The parked AET-5 edits block `land.ps1 -Review` because the script requires the clone's changes to match the manifest exactly.

### AET-8 round 2 of 5 · `d5d7d53`

The compiler appends the contour guides after Bridson tuning and thinning. The 256 ordinary guides retain their order and seeds, and the modifier stack processes the row separately so clump leader selection cannot change the ordinary curves. Row children stay inside the configured front region and on the paint side of the contour. The row does not contribute InnerMass.

The shipped contour stays at mask 0.34. Spacing is 0.415× the initial mask-adjusted Bridson radius. The shipped `hairlineRow.halfWidth` is 0.1875 turns (67.5° each side) and the minimum keep is 0.015. The TS and C# defaults for omitted half-width remain 0.125 turns (45°).

| Measurement | Round 1 | Round 2 |
|---|---:|---:|
| Guides on the contour | 9 | 25 |
| Contour guides in the original front sector | 9 | 13 |
| Contour guides in the temples | 0 | 12 |
| Largest adjacent root chord, preset units | 0.04295 | 0.02927 |
| Emitted row child cards | 6 | 20 |
| Low-keep nape guide and child cards | 21 | 10 (s2 count) |

The contour extends from `u = 0.3125` to `u = 0.6875`, at both limits of the configured span. For each adjacent pair, projecting the generated tufts along the line between the roots gives a largest gap of 0.00912 preset units, 44% of the narrower tuft in that pair. The first five mesh rings alone give a largest gap of 0.01209, 65% of the narrower tuft. The root rings alone still show wider gaps where the temple contour turns. Claude judges the visible spacing and paint-edge coverage in Unity.

CX-3 passed on shipped, `fadeLayFlat`, row disabled, and omitted half-width. The TS and C# toggle probes found all 256 ordered ordinary roots and all 187 non-front roots byte-identical with the row on and off. The TS roots also matched the `7407370` s2 source exactly. Ordinary compiled guide curves matched in both runtimes. TS ordinary children and InnerMass matched as well.

Queued `work/unity-jobs/a8r2.json` for Claude's back, CL-6 hairline, and close front renders at MSAA 4. The ready manifest covers the AET-8 changes. The parked AET-5 files remain in the worktree and outside that manifest.

### 2026-12-01 · AET-8 front hairline roots · ready commit on `d5d7d53`

Read Claude's diagnosis and inspected the s2 CL-6 sheet in the main checkout. The debug hairline has a red band below the root dots. The compiler now samples the first rising mask contour in frontal columns, seeds guides center-out before interior Bridson, and retains them through guide thinning and card emission. Interior candidates still use the normal separation against the row. The fixed guide budget stays at 256.

The shipped preset uses mask 0.34, close to the diagnosed full-paint edge at the front center, and 0.75× the local radius between row guides. That tighter row-only spacing fills the narrow frontal edge while interior spacing stays at 1×. The scope is the frontal 45° on either side of the nose, with effective keep ≥0.45, where the shipped contour's retained guides have keep 0.488–0.576. Temple-edge keep in the diagnosis is only a few percent. The optional config defaults to disabled, mask `minFollicleMask`, spacing 1, and minKeep 0.5. Paint and shaders were unchanged.

Row children keep the usual layer check and reject candidates below mask 0.34, outside the front sector, or below the keep floor. On the final guides the legacy child gate would admit 16 candidates, three below the row contour. The stricter gate admits 12 and the existing fade-card gate emits six of them.

| Azimuth region | All guides before → after | Row guides | Accepted row children | Ordinary and row guide/child cards at local keep <0.45 before → after |
|---|---:|---:|---:|---:|
| Front, 0–45° from nose | 39 → 45 | 9 | 12 | 0 → 0 |
| Temple, 45–67.5° | 30 → 23 | 0 | 0 | 6 → 5 |
| Side, 67.5–135° | 113 → 112 | 0 | 0 | 26 → 24 |
| Nape/back sector, 135–180° | 74 → 76 | 0 | 0 | 10 → 21 |

The back-sector increase comes from ordinary Bridson resampling and thinning under the fixed guide budget. It merits looking closely at the back view for low-fade chips even though zero row roots or row children land there.

TS probe of the lowest guide root in each front X bin, using scalp positions with `z > 0.12`. Entries are `v / mask` in preset coordinates.

| X bin | Before | After |
|---|---:|---:|
| −0.24 to −0.18 | 0.3745 / 0.4179 | 0.4289 / 0.3924 |
| −0.18 to −0.12 | 0.5202 / 0.7523 | 0.4780 / 0.3400 |
| −0.12 to −0.06 | 0.4922 / 0.4114 | 0.4829 / 0.3400 |
| −0.06 to 0 | 0.4952 / 0.4248 | 0.4864 / 0.3400 |
| 0 to 0.06 | 0.5368 / 0.8231 | 0.4864 / 0.3400 |
| 0.06 to 0.12 | 0.5393 / 0.8531 | 0.4829 / 0.3400 |
| 0.12 to 0.18 | 0.4902 / 0.5008 | 0.4780 / 0.3400 |
| 0.18 to 0.24 | 0.3942 / 0.3794 | 0.3620 / 0.3767 |

Done check: CX-3 passed on shipped, lay-flat, disabled, and an enabled fixture with omitted defaults. Root and guide row flags matched exactly. The TS probe checked that every row root hits the contour, all nine are eligible to emit a card, all accepted row children pass the contour and scope gates, and all root pairs meet their applicable spacing. Omitted and explicitly disabled presets matched the base's ordered 256 roots exactly, including UVs, positions, and radii.

Queued `a8r1` on the Codex tree with `SC_V2_CL6CHECK=1`, `SC_V2_MSAA=1`, `SC_V2_ALPHA=0`. The two scripts are `V2LookRender.cs` and `ParityRender.cs`; confirmed the harness writes `a8r1_back.png` and `a8r1_dbg_hairline.png`. The existing scratch project has the coverage marker shader. AET-5's files are parked in place and excluded from the ready manifest. For an isolated job snapshot, park them before approving the tree as for landing. Claude checks the four top-zone floors and the hairline and back against s2 and the game reference.

#### Pending Linear write for Claude

> AET-8 hairline root row is ready on `d5d7d53`. The shipped compiler adds nine protected guides at mask 0.34 in the frontal sector. No row guide or row child lands at temple, side or nape. The child gate rejects roots outside the row's mask and keep region. CX-3 passed on shipped and lay-flat, and disabling the row preserves the baseline exactly. The TS front-bin and regional results are in CODEX_LOG. Ordinary low-keep cards in the back sector increased from 10 to 21, so please check for stray cards in the back render. Unity job `a8r1` is queued for the visual review and coverage floors. Codex thread `01a22ecf-b564-7c93-9bad-a70b009cbeda`.

### 2026-12-01 · AET-49 code nits · landed `3a8c95b` (Codex `d5d7d53`)

- **Thin-band seeding.** Both builders now submit side and contour-crossing row candidates as numerator/denominator pairs. The precheck rejects zero and subnormal divisors, which a flush-to-zero execution mode could treat as zero. It also rejects pairs with different signs or a numerator magnitude at least as large as the denominator. These cannot produce an interior row. Small normal coefficients can still produce valid rows, so the check avoids an absolute authoring epsilon that would erase valid narrow bands. The per-row horizontal bounds still divide only after finding opposite inside/outside endpoints.
- **UV probe.** `SC_V2_UVPROBE` writes the vertex-color channels through the unlit `ScalpMarker` shader into the single-sample linear `ARGBHalf` coverage target. Post-processing is disabled. `Grab` copies into `RGBAHalf` and bins `GetPixels()` directly. The bin input bypasses the beauty tone map and the coverage PNG's 8-bit palette. Unity treats floating-point render targets as linear data. Half-precision rounding is at most about 0.000244 for coordinates in [0, 1] with round-to-nearest, much smaller than the 1/16 and 1/12 bins, but it can move a sample near a boundary. A numerical check gave `u=0.4999 → 0.5`, so bin 7 becomes bin 8. This is a source and numeric check. No GPU readback calibration was run. [Unity floating-point render targets](https://docs.unity3d.com/en-us/engine/6000.0/script-reference/unityengine/rendertexturereadwrite)
- **Harness proposal for Claude.** Make the `Grab` readback texture explicitly linear with the five-argument `Texture2D` constructor. Keep half precision for coarse bins and add a known-value swatch around a bin boundary if the probe is used as a gate. The larger diagnostic risk is geometric: the marker projects raw wrapped U at each vertex, so seam triangles can interpolate across the middle of the atlas. For seam-sensitive use, reuse the fitter's triangle unwrapping and wrap U after interpolation, before binning. `V2LookRender.cs` and the marker shader were left alone.

Done check: rebuilt the mirror with zero warnings or errors. CX-3 passed on shipped, `fadeLayFlat`, and a scratch 2×129 field whose valid bands fall between area-probe rows and whose authored nodes all fail the joint mask/length test. Both vertical mask slopes are exactly zero in the qualifying cells. Both mirrors recovered two roots, at `u ≈ 0.20833 / 0.79167`, `v = 0.013671875`. TS ordered shipped roots matched `7407370` exactly, including UV, 3D position and radius for all 256 roots. SHA-256 of the ordered JSON matches before and after at `732aa537c6ca8fb0625ad02d7e877911fc84f6cc904eda46629b48cfcb3be63c`. The manifest lists the two compiler files and this log. No Unity job for these nits.

Claude reviewed and landed the guards with CX-3 passing again. The UV readback and wrapping proposal is recorded on AET-49 for Claude to apply when the probe is next needed. Items 2 and 3 remain with Claude.

### 2026-12-01 · AET-52 step 1 · landed `7c6f000`

Wrote the [scalp paint material decision](decisions/scalp-paint-material.md) for Claude review round 1. It compares a color-only skinned overlay, a material append or Renderer Feature, skin-property copying, and an integration in an owned skin shader. It recommends the separate overlay and a shared per-hairstyle shading state. The note keeps avatar-owner setup choices with Jaycee and specifies shader variant retention and the rendering and Windows x64 IL2CPP checks for the build step.

Done check: traced the material factory, UV selector, `PaintHead` and `MatchHairShading` callers, the four shader passes, the card queues, and installed URP 17.6. Verified the Unity 6000.6.5f1 Windows x64 IL2CPP variations, x64 C++ compiler and Windows SDK libraries are installed. Checked the note against AET-52 and reviewed the ready manifest. This step needs no Unity job. The shader and parked AET-5 edits were left alone.

Claude's round 1 review added A2. The revised note recommends a dedicated paint submesh on the existing fitted head copy. It retains the original skin slots, adds one draw and one material slot, and shares the existing skinning. The separate renderer remains the fallback with an Editor-baked overlay, subject to strict depth matching. Verified against the bake's existing submesh copy, the core's `AlphaTest` depth write, and the tips' `Transparent` queue. The note now records core → paint → tips order, the 7× variant cost for the color pass, and the Inspector material-slot question for Jaycee. The two-file ready manifest remains in place for round 2 of 5.

Claude approved round 2, landed and pushed `7c6f000`, and posted the Linear update. Step 2 waits for Jaycee's answers to the note's avatar-owner questions.

### 2026-12-01 · Claude shader fixes · Sol review round 2

Claude reported that Sol round 2 left one partial finding for raw light-direction `normalize` in `HairShVisibility` and one comment nit. Claude's fixes are now in `7407370`.

### 2026-12-01 · AET-50 · landed `be8e72f`

Both ribbon builders put the column edge first, because B × T faces the authored normal. Each builder checks the triangle against the emitted float32 positions and normals in binary64, then swaps its last two indices when the face points against the normal. Reversing all triangles by itself leaves 90 against on the shipped preset and 88 with `fadeLayFlat`. The extra check corrects those local folds without moving vertices or altering the normals that drive shading.

Done checks:

- CX-3 passed on the shipped preset and `fadeLayFlat`. Both runtimes reported zero against or orthogonal faces. The shipped counts were 41,262 MainLocks, 11,201 FadeCaps and 4,740 InnerMass non-degenerate triangles. Lay-flat had 3,749 FadeCaps. MainLocks and InnerMass counts matched the shipped preset. The checker counts collapsed, zero-area tip triangles separately. The shared ribbon fixture covers all four profiles and all five layers, including EdgeCards and StrandCards as tip geometry. Its pointed tip exercises the zero-area case.
- Seven native Unity EditMode cases passed, covering five layers before and after an anisotropic mirrored fit, plus full shipped and lay-flat compiles.
- Before and after, every TS vertex channel was byte-identical on both presets. The same triangle corners remain in the same slots, with only the second and third indices swapped where needed. No frozen index hash needed an update. CX-3 still requires exact index parity and the five bone-weight fixtures passed. Unity assigns card weights to vertex ranges from the ribbon callback. Triangle order has no effect on those ranges.
- `FitMeshToHead` keeps the reflected-X index swap and transforms normals by inverse scale. The head binding's face normals and the scalp UV seam logic use the source avatar triangles. V2LookRender's geometric coverage collider adds both windings. Its diagnostic `SC_V2_FLIPWIND` is left unset for the AET-50 run. The V2 core and tip shaders are two-sided and consume the corrected facing. The legacy web shader's `gl_FrontFacing` is on a separate mesh path. The V2 TS compiler is the parity reference.
- TS SH baking defaults to double-sided and an eight-sample-per-vertex before/after probe had identical L0 and L1 coefficients on both presets. The C# SH configuration also defaults to double-sided and its bake forwards that flag to the ray test. The runtime bake button is a stub, with no active C# call to change.

Unity job `aet50-winding-tobin` produced all four `a50w1` views. Claude compared them with the `SC_V2_FLIPWIND` t12 harness render and reported a maximum pixel difference of 0 in each view. Top coverage remained 0.932 / 0.965 / 0.986 / 0.994. Claude handles the Linear close.

Landing notes from Claude. `land.ps1 -Review` required the exact manifest worktree, so Claude stashed the parked AET-5 files for the land and restored them afterward. PowerShell 5.1 left `$PSScriptRoot` empty while evaluating the `-Target` parameter default. Claude moved the default into the script body in the main checkout. That change is pending Claude's next commit.

### 2026-11-30 · AET-43 · landed `1b52b3a`

Checked the close against the Tobin results and the keep-all nape pose sheet at `21b268a`. Under yaw ±45° and pitch ±30°, the worst guide and child drift were 0.623 mm and 0.739 mm. The recorded EditMode run passed 2/2. Claude and Terra round 1 saw no gap on the pose sheet, with some individual root contacts obscured by dark paint. Re-ran CX-3 on shipped and lay-flat presets. Both passed, including the card-weight fixtures. [AET-43](https://linear.app/aetherstrand/issue/AET-43/nape-skinning-pick-how-the-lowest-fade-cards-follow-the-neck)

### 2026-11-30 · AET-49 items 1, 4, 5, 6 · landed `78b1f1e`

Checked Claude's round 1 review and the recorded isolated Unity paint-ramp render. The thin-band seed, clipped paint ramp, narrow whorl falloff, and compiler-sourced Bishop diagnostics are landed. The isolated ramp comparison was pixel-identical on the shipped preset. Rebuilt the mirror with zero warnings or errors and ran CX-3 on the shipped preset and with `fadeLayFlat` enabled. Both passed. Items 2 and 3 still need Claude's fixes and reference checks. The connector rejected the Codex status comment because write approval is unavailable. [AET-49](https://linear.app/aetherstrand/issue/AET-49/code-review-r1-nov-30-commits-guide-area-probe-breakup-under-roots)

### 2026-11-30 to 2026-12-01 · AET-5 · parked

The reference outline comparison is an unverified draft. Its files remain in the clone at Claude's request. Revisit after AET-50, AET-52 and the AET-49 nits. The Dec 1 review sets Unity-only scope for V2 and retains TS for parity. [AET-5](https://linear.app/aetherstrand/issue/AET-5/debug-tools-reference-outline-score-hair-shell-grid-debug-views)

### 2026-11-30 · Even-split setup · verified at `fe46a90`

Write, readback, and probe cleanup passed in both `work/ready-commit/` and `work/unity-jobs/`. Claude's checkout source and branch are readable. Direct shell HTTPS to GitHub failed, while Linear reads and offline CX-3 passed. Local PowerShell policy blocked invoking the Unity runner in the sandbox. The agreed queue uses Claude's process to run it. The approved split confirms Astra and Terra availability. This handoff needed neither model for a new review. [Even-split plan](https://linear.app/aetherstrand/document/v2-split-even-version-how-claude-and-codex-share-the-work-80c599b6042f)

### 2026-11-29 · Setup · this commit

Initialized the lane log. Verified the clean `codex-lane` checkout at `6b84e1e`, read Claude's setup log, and confirmed .NET SDK `11.0.100`. CX-3 is first because it gates CL-1. No action requested from Claude at setup.

### 2026-11-29 · CX-3 · this commit

Added the TS/.NET V2 mirror harness. It compares ordered Bridson roots and spacing, guide stages, Bishop frames and max step, per-layer card counts, topology, and every vertex and UV channel. Both runners use production compiler sources. The C# runner uses a Unity API shim.

Done check: built with .NET SDK 11.0.100 with zero warnings and errors, then ran against the shipped undercut with the existing AetherStrand checkout's tsx. The shared-input ribbon fixture passes. A zero-follicle-mask preset exits 0 and reports both SDF minima as having no samples. The full preset exits 1 and reports all 45 out-of-budget fields, grouped in the harness README. The two compilers agree exactly on 256 cards and 46,080 indices. Max Bishop normal step is 47.696723° TS and 47.635790° C# on this preset.

Claude handoff: fetch CX-3 and use the undercut report as the pre-CL-1 baseline. For a green CL-1 gate, resolve ordered root and control-point drift, especially the growth after SDF push-out, before comparing downstream frame and vertex deltas. Please confirm the max Bishop step in Unity when measuring CL-1.

### 2026-11-29 · CX-1.1 · this commit

V2 rejects zero, negative and non-finite fit scales, scales whose reciprocal overflows, and non-finite fit offsets before applying the fit. Positive scales leave the X mirror as the sole handedness reversal. Updated point, mesh and residual entry points. The mesh validates once before writing any channels.

Done check: ran an offline .NET check against Unity 6000.6.5f1 managed math assemblies. It passed invalid values on all three axes, invalid offset, rejection before mesh mutation, and a positive anisotropic fit with the expected winding and tangent handedness. Claude can re-measure this with the rest of CX-1 on Tobin.

### 2026-11-29 · CX-1.2 · this commit

BuildHeadSurface now bakes the supplied neutral rig pose through the same skinning path used for drift. It keeps the head-weighted triangle selection and vertex remap. TryComputeFit uses the baked points from that selected surface for landmarks, and the Tobin harness uses the new entry point. V1 calls the same point fitter with its original sample selection and arithmetic.

Done check: compiled the production sources against the installed Unity managed assemblies and verified the neutral-surface fit on a known point set plus the CX-1.1 checks. Claude needs to run the actual skinned bake and V1 comparison on Tobin. A neutral bake can correct the fitted shape and the root's starting location. Pose-dependent motion from neck weights still needs to be measured.

### 2026-11-29 · CX-1.3 · this commit

Calibrates winding at the crown with head-local +Y probes. The upper quarter excludes lower face and neck hits. Four probes offset by a tenth of the head span supplement the centre probe so a seam or hole under one ray does not decide the sign. Grazing hits with less than a quarter of the face normal along +Y cannot orient the crown. Opposing votes, including near-coincident hits within 10 um, or the absence of a confident hit reject the candidate surface.

Done check: offline .NET check against Unity's managed math assemblies passed outward and flipped crown winding, inconsistent votes and no usable crown. Claude needs to verify that Tobin yields a confident crown in its neutral pose and compare penetration before and after.

### 2026-11-29 · CX-1.4 · this commit

Signs the closest point with the face normal, the sum of incident edge normals, or the corner-angle-weighted vertex normal. Exact-position UV/normal splits share incident normals. Opposed normals that cancel yield no signed hit. Push-out uses the closest point plus the margin along its outward feature normal so it can cross a concave edge. On the open head patch, signs are local to the sampled surface. Offsetting along the feature normal sets displacement from the hit, while clearance from both faces can be smaller at a sharp concavity. [Bærentzen and Aanæs, 2005](https://orbit.dtu.dk/en/publications/signed-distance-computation-using-the-angle-weighted-pseudonormal/)

Done check: offline .NET tests using the installed Unity managed assemblies passed a concave edge where the first face alone gives a zero dot, a split-vertex corner, an outside face and a concave push-out. Claude needs to re-measure penetration and visually check the temples and neck seam.

### 2026-11-29 · CX-1.5 · this commit

The Tobin report now gives neutral offset separately as the distance between the bound point on the captured binding surface and the same point on a fresh neutral bake. Yaw, pitch and blendshape drift start at that fresh bake. The pose summary excludes the neutral offset. Head rotation and blendshape weights are restored if a sample fails.

Done check: offline .NET check on the production calculation reported a 5 mm neutral offset and a separate 2 mm pose delta. Claude needs to verify the new JSON and inspect the neutral offset and yaw/pitch drift on Tobin independently.

### 2026-11-29 · CX-1.6 · this commit

Projection and drift summaries now count measured samples. The report writes null distances for an empty set and logs “no samples.” Measurements initialize their extrema from the first real sample, including a range entirely below zero. Invalid roots and non-finite pose samples do not contribute to drift summaries.

Done check: offline .NET tests passed empty projection and drift, a one-sample negative range, and all earlier head-binding cases. Claude needs to verify the JSON report on Tobin along with the rest of CX-1.

### 2026-11-29 · CX-2 · this commit

Added a Unity-free .NET suite linked to the production C# fit and binding files, with the same vector math shim as CX-3. It checks tiny, collinear, repeated-index, NaN, all-degenerate, flipped winding, negative and non-finite fit scales, concave edges, empty input, and separate neutral and pose offsets. Added a package EditMode test assembly under Tests/Editor/V2 and a synthetic head/neck rig that checks neutral skinning through binding, landmarks and drift.

Done check: dotnet run passed all five test groups. The EditMode source compiled offline against Unity 6000.6.5f1 managed assemblies and the test project's NUnit DLL with zero warnings or errors. Claude needs to run it in Unity, add this package to the scratch project's testables if required, and run V2HeadBindingTest and TobinFitTest on Tobin.

### 2026-11-29 · CX-4 · this commit

Wrote the follicle-mask UV decision memo with head UV0 re-baking, a dedicated scalp UV channel, and shader projection. It specifies the inverse head fit and the mask baker's angular range, records the current double UV transform, and compares costs, texture and mesh seams, deformation stability, and the documented Square Enix authoring pattern.

Done check: traced the TS and C# baker mapping and each Unity mask lookup, and checked the comparison against the Square Enix SIGGRAPH workflow. Jaycee picks an option. Claude adds the Tobin visual comparison and owns CL-6.

### 2026-11-29 · CX-5 · this commit

Read the rerun 6b raw split logs and the checked-in call sites. The commonly quoted **2.151 vs 1.621 ms** is the [baseline hairstyle row](../previews/v2-slice1/rerun6b/split_il2cpp_burst.txt). The hybrid row is **2.228 vs 1.765 ms** in run 1 and **2.211 vs 1.663 ms** in run 2 with Burst on versus off. The hybrid solver gains 0.268 and 0.213 ms respectively. Upload medians stay within 0.05 ms across these comparisons. The slowdown is logged in the mesh build bucket. [No-Burst run 1](../previews/v2-slice1/rerun6b/split_il2cpp_noburst.txt) · [Burst run 2](../previews/v2-slice1/rerun6b/split_il2cpp_burst_r2.txt) · [No-Burst run 2](../previews/v2-slice1/rerun6b/split_il2cpp_noburst_r2.txt)

`AetherStrandWebMesh.Update` flattens lock descriptors, pins existing arrays, calls `AetherStrandMeshKernel.Build` once synchronously, and uploads afterward. There is no job scheduling, completion or batch-size tuning in this path. `AetherStrandInterLock.Pairs` likewise runs synchronously. Its symmetric scatter updates both nodes in a fixed order, so job partitioning would change accumulation unless the reduction order were preserved.

The likely remaining difference is generated code in the ring kernel. The smoothed path repeats strict double-precision `Sin` and `Pow` for values determined solely by the smoothing and ring index. The outer loop carries frame state across rings. The innermost seven-vertex loop is short, writes three interleaved output streams and reads profile tables through raw pointers with no explicit aliasing contract. These traits limit likely SIMD gains. C++ from IL2CPP can also be optimized, but vectorization, inlining, spills and transcendental lowering in the measured build require compiler output or a narrower timing. The current logs cannot attribute 0.46–0.55 ms to a specific instruction sequence. A single direct-call boundary per frame does not explain a per-lock scheduling cost. Keep strict semantics because NaN is a sentinel for tip parameters and fast math may change results. [Burst FloatMode](https://docs.unity3d.com/Packages/com.unity.burst@1.8/api/Unity.Burst.FloatMode.html) · [Burst alias annotations](https://docs.unity3d.com/Packages/com.unity.burst@1.8/api/Unity.Burst.NoAliasAttribute.html)

Proposed first change after Claude's isolated baseline is to tabulate the smoothing-only root/tip factors for each supported smoothing level and ring index, using the existing formulas and precision. Leave per-style tip parameters live, keep mesh order and separate the kernel clock from descriptor flattening and upload. Only consider a documented no-alias contract for proven-disjoint buffers if generated code or a separate A/B identifies the seven-vertex write loop as the bottleneck.

Done check: cross-checked both run pairs and confirmed that neither kernel schedules jobs. Claude needs to compare IL2CPP with the solver Burst setting fixed and the mesh kernel switched independently, using the same hairstyle, pose sequence, architecture, frame count and build flags. Time flattening, the kernel and upload separately. Compare median and p95, and check positions, normals and tangents against the existing parity tolerances before accepting a kernel change.

## Lane handoff · 2026-11-29

| Item | Codex commit | Remaining handoff |
|---|---|---|
| CX-3 | `c267581` | Claude can run the compiler gate now. Shared-input ribbon and empty-mask checks pass. Shipped undercut reports 45 out-of-budget fields that need compiler-side work before the gate is green. |
| CX-1.1–CX-1.6 | `6e135ee`, `6f0a85e`, `69ae5fa`, `0488640`, `76f1ff2`, `b985f34` | Claude runs V2HeadBindingTest and TobinFitTest, checks neutral and neck drift, penetration and winding on Tobin, and renders the binding views for CL-4. |
| CX-2 | `c6bc1f0` | Unity-free tests pass and EditMode source compiled offline. Claude runs EditMode in the scratch project. |
| CX-4 | `b68ef4b` | Jaycee chooses the UV option. Claude adds Tobin visual notes and implements CL-6. |
| CX-5 | This commit | Analysis and proposed optimization are ready. Claude runs the isolated baseline before any kernel change. |
| CX-R | No request in Claude's log | Review on request. |

### 2026-11-29 · CX-3 root cause · this commit

Traced the Bishop maximum to guide 162, frames 6→7. TS reproduces the 47.63579° C# angle on C# final points. Promoting only C#'s SDF gradient closes 98% of the angle gap. The early Bridson and guide discrepancies and the later amplification share an incompatible precision contract.

Done check: reproduced all 45 failing fields and then passed the unmodified gate in scratch copies of both the original 256-card preset and CL-1 coverage commit `5cd3a23` with 1,236 cards. Binary64 C# compiler math passes when it reads original JSON and matches TS's binary32 storage boundaries for segment rest lengths and mesh channels. Widening the rest-length buffer or retaining float-rounded preset inputs still fails. Both compiler source trees were read-only for this investigation.

Claude handoff: implement the tested precision contract and run Unity re-measurement. The memo records the exact changes, the same-input Bishop/SDF replays, and maximum errors by stage. [CX-3 compiler precision](decisions/cx3-compiler-precision.md)

### 2026-11-30 · CX-3, CX-2 and CX-1 catch-up

The shipped undercut passed the CX-3 mirror with zero failing checks. TS and C# agreed on 256 guide roots and 1,205 cards. The maximum Bishop normal step was 43.089618° in both, and the largest reported shipped mesh-channel delta was 2.98e-8. The mirror built with zero warnings or errors using temporary build directories after the default directories denied writes.

Linked `AetherStrandDoubleMath.cs` into `V2MathTests.csproj` alongside the production mesh schema. All five groups passed with `dotnet run`. The head-binding Editor source, `NeutralHeadBindingTests`, and `V2HeadBindingTest` compiled offline with zero errors against Unity 6000.6.5f1 managed assemblies and the scratch project's NUnit DLL. The Tobin harness update also fixes the missing braces in the pose JSON loop.

The Tobin harness now measures child and InnerMass projection, neutral offset and pose drift, and reports invalid bindings for both. Guide measurements retain their slice-1 JSON keys and calculation. The six new fields are `childRootProjection`, `childNeutralOffsetMm`, `childRootDriftMm`, `innerMassRootProjection`, `innerMassNeutralOffsetMm`, and `innerMassRootDriftMm`. A synthetic offline check parsed all six new fields and the three guide measurement fields as strict JSON, including null distances and zero samples for empty InnerMass.

Claude needs to run `AetherStrand.V2.Editor.Tests.NeutralHeadBindingTests` in the Unity scratch project and run `V2HeadBindingTest.Run` and `TobinFitTest` on Tobin. Compare the guide projection, neutral offset and pose drift with the slice-1 baseline, confirm the child and InnerMass counts and invalid bindings, and inspect the saved front and three-quarter views for temple and neck clearance. Capture one report with InnerMass disabled and one with it enabled to exercise both report cases.

### 2026-11-30 · CX-1.8 · bone-pose root drift

`bonePoseWorstRoots` records up to five roots per guide, child and InnerMass group for each head yaw and pitch. Each row gives the zero-based group index, fitted root position in head space before binding push-out, compiled card layer, drift, bound triangle index and the minimum and mean skin weight per influencing bone. Each mean covers all three source vertices, including any zero weights. `bonePoseDriftSummary` gives the count strictly above 1 mm across the three groups and the median and minimum of those roots' triangle mean head weights. Both weight statistics are null when the count is zero. A `V2HEAD worst` line per group identifies the largest drift in each bone pose.

All six Unity-free test groups passed. The head-binding Editor source, unchanged `NeutralHeadBindingTests`, and Tobin harness compiled offline against Unity 6000.6.5f1 managed assemblies and the scratch project's NUnit DLL with zero errors. A synthetic report parsed as strict JSON and covered the top-five cutoff, ties, the strict 1 mm threshold, escaped bone names and an empty pose.

On Tobin, compare the guide yaw and pitch maxima with the CL-4 measurements of 5.485 and 4.681 mm. A concentration of the worst roots at the nape on `FadeCaps` triangles with appreciable neck weight supports skin deformation as the cause. Millimetre-scale drift on essentially rigid head-weighted triangles warrants checking the selected triangle and the posed-surface transform.

### 2026-11-30 · CL-1 push-out round 4

The TS and C# shell solvers score head-clearing fallback samples continuously across the shell tolerance. When the averaged endpoint fails to clear the head or leaves more shell excess than a useful fallback, the solver tries the verified sample. Small gains shorten the step toward that sample. Near the shell, bracket refinement checks both head clearance and shell excess. Each segment reuses its sampled geometry across passes.

CX-3 now replays frozen pre-push points for guide 143 at margins `0.03488081321120262` and `0.03488081693649292`, and the first segment of guide 140 at margin `0.03`. Both runtimes must pass the existing adjacent-margin tip-shift budget for guide 143. The guide 140 endpoint must clear the head margin and leave at most `0.0004` shell excess. The TS/C# tolerances and the older fixtures' limits are unchanged.

| TS check | Before at `23e0ebd` | Round 4 |
|---|---:|---:|
| Guide 143 adjacent-margin tip shift | 0.11330569 | 7.50e-8 |
| Guide 140 first-segment shell excess at margin 0.03 | 0.00265110 | 0.00037240 |
| Guide 210 adjacent-margin tip shift | 2.31e-7 | 2.29e-7 |
| Guide 156 segment 6 shell excess at scalp −10% | 9.80e-8 | 9.80e-8 |
| Scalp −15% compile median on the round 3 preset | 438.9 ms | 456.0 ms |
| Scalp −15% compile median on the shipped preset | 490.6 ms | 512.7 ms |
| Narrow-cap locked-root segment length | 0.110010 | 0.110010 |

Distances are in preset units. Guide 140's final head clearance was `0.03036373`. The timing run used three warmups and nine paired measurements per version and preset, alternating execution order in a single Node process. The median rose about 4% on each preset.

The standalone mirror built with zero warnings and errors. CX-3 reported zero failures on shipped, `p_inner`, `p_seed99`, `p_clamp6`, `p_flow56`, `p_im_shell`, `p_col006`, and `p_notaper`. Across TS guide, child and InnerMass curves, both shipped and `p_seed99` had zero turns over 90°. Their maxima were 83.75° and 77.42°, respectively, before and after the change.


### 2026-12-02 · AET-45 / AET-26 · Soft hairline and right-temple highlight

Code commit c585999 leaves hairline-row guides out of lockStage body and shade in both compilers. Lock cards use the rounded per-lock highlight on their front faces and standard two-sided hair shading underneath.

The Unity renders show the broad hairline cards in og18, the restored soft transition in og19, and the dimmed right-temple shard in og20. Term 13 captures og19d and og20d show the specular change. The og20 and og20d Unity logs both passed, with 558 cards, 15,070 vertices, zero invalid roots, and zero remaining penetrations after push-out. See [the local comparison sheet](../previews/v2-slice2/work/aet45-aet26-temple-hairline.png).

CX-3 passed on undercutLocks (558 cards), undercutFade (1,200), nobleHime (2,078), nobleHimeSimple (767), and a temporary nobleHimeSimple input with lockStage body and shade enabled (767). The shipped nobleHime, nobleHimeSimple, and undercutFade outputs matched 0297e61 byte for byte in both compilers, including all five LODs. Repeated runs of the unchanged Noble Hime baseline produced different Node V8 serialization hashes with JIT enabled, so the TypeScript byte comparison ran in one process with JIT disabled.
