# Explicit guide authoring: compiler proof and remaining visual work

This follows the accepted real-head collision work, `429e8da`, and its local-clearance correction, `4e30b3f`. The opt-in guide path is implemented in TS and C#, including native JsonUtility loading. **These study presets are not accepted replacements for the shipped styles.** They demonstrate control over the path and expose composition/coverage problems that the old global shaper could not describe.

## Implemented path

`useLockGuides` / `lockGuides` selects a versioned `headFrame` block. Every named guide carries its scalp-UV root, control points, full root/middle/tip widths, layer, cross-section thickness, tip kind and child density. Centripetal Catmull–Rom evaluates the controls. More than eight points and more than sixty guides are allowed; there is no style-count cap. Sampling defaults to four samples per span and can be increased for curvature. Layer thickness sets minimum clearance above the real head continuously, instead of the legacy arc-sink step.

The first control point anchors to its UV root on the bound head; the remaining head-frame path translates by that root correction. Named guide IDs stabilize detail seeds. Zones are reporting labels only. Nothing in the compiler branches on a preset name, avatar name or authoring zone.

The guide stage replaces main-lock field growth, short-lock sweep, ledge cutting and arc-based layer stacking for those paths. Fade caps, fine hairline rows and inner mass remain. Children interpolate root-relative paths from three nearby, length-compatible guides by default. Selection uses squared 3-D root distance plus squared arc-length difference in the same units, so the UV seam does not split territories and a long curtain does not inherit a short fringe merely because their roots touch. The count can be changed per profile. Interpolation supplies directions while preserving the child's physical segment-length budget. The ribbon width profile survives LOD compensation. Point and blunt geometry ends are supported; a split-tip authoring helper is not implemented and unsupported values are rejected rather than silently changed.

The optional `interpolateHairline` path retains the fine row's roots, UVs, point count and width settings, and changes its flow to follow the explicit guides. Those rows and their children bypass the old arc-sink shaper. It defaults off. The final undercut study opts in; the hime study leaves it off because its existing row roots lie outside the support of this unfitted guide layout. Better frame numbers did not make that experiment visually acceptable.

## Native studies inspected

| Study | Explicit guides | Authored path max turn | Authored frame max turn | Max compiler displacement of authored path | Geometric footprint samples covered | Raw head inside / scorer pushes |
|---|---:|---:|---:|---:|---:|---:|
| Undercut path proof | 10 | 38.41° | 21.50° | 0.000551 units (~0.19 mm) | 33 / 80 | 0 / 0 |
| Hime path proof | 10 | 17.12° | 14.91° | 0.001446 units (~0.50 mm) | 65 / 128 | 0 / 0 |
| Undercut layout | 32 | 33.59° | 25.86° | 0.008033 units (~2.75 mm) | 52 / 80 | 0 / 0 |
| Hime layout | 29 | 24.90° | 19.02° | 0.002060 units (~0.71 mm) | 116 / 128 | 0 / 0 |

These are first-seed measurements, not a claim of three-seed style acceptance. The coarse footprint test casts outward real-head rays at main-zone UV cell centres against **authored main-card geometry only**. It deliberately excludes inner mass and scalp paint. It does not test atlas alpha, visible pixels or every layer crossing; its counts are guidance for placing cards, not a replacement score or visual pass.

Native captures used the original four-view rig, atlas 1 / MSAA 1 / ForceEnable. Source snapshots: ten-guide proofs `5144eae35a75aaef8165b571c9c35d6c736722ce`; fuller layouts before hairline interpolation `916a7f488b9b…`; final undercut `67221bb34f71481f4f6ff9b84eb0fd3a9b904cf5`. All eight views of each pair were inspected. Check A passes the eight initial proof views with unchanged thresholds. Intermediate hairline experiments have separate tags and are not silently attributed to those earlier captures.

The last hime capture and native JSON check use snapshot `b2a4a9a0b00c91781fd4c9dd446d0e8449739bf1`. Check A passes all eight final profile views with unchanged thresholds. Final before/study sheets were inspected again: [undercut](../../previews/v2-slice2/guide-authoring/final/undercutLocks.png), [hime](../../previews/v2-slice2/guide-authoring/final/nobleHime.png). The hime's side panels flare away from the head, its crown is patchy, and the fringe remains rough. Its final worst Bishop turn is 85.248°, with hairline interpolation off. The undercut still has an open crown and patchy back. **Neither profile is visually accepted.**

The undercut proof makes large curved clumps where the original top was small chips. The fuller layout is still an open cage in places, with a choppy frontal band and patchy crown; increasing named paths alone did not solve the opaque footprint. The sparse hime proof was unusably gapped. The fuller hime has a continuous back curtain and removes the old horizontal shoulder-wrap geometry, but front/side composition, scalp transition, highlights and ends remain rough. Blunt mesh ends alone do not override the atlas's tapered strand alpha. These are separate issues, not reasons to claim the whole style is fixed.

The worst hime turn after the first layout (85.25°) belonged to a child of a retained hairline row. Interpolating that row's path lowered the first-seed worst turn to 38.78° initially, and about 30.38° after the two corrections below. Those inputs failed visual review and are not the final hime profile. The undercut's worst 68.41° is a different fade child, not a hairline-row child, so this option does not pretend to fix that guard. No guard or threshold changed.

## Verification and tools

- TS/C# float32 parity passes all five LODs for both ten-guide proofs, both fuller layouts and both hairline-path inputs.
- Eighteen focused compiler/head/proxy tests pass, including row identity/root/point-count, child length-budget, long-row/short-fringe selection and outer-envelope projection invariants. The C# mirror builds without warnings/errors.
- All twenty original no-guide LOD meshes are byte-identical in TS and independently in C#, including after the hairline option was added. Missing/false guide blocks keep the old path.
- Native JSON checks cover absent/false/enabled blocks, implicit flags/defaults, all five legacy LODs and nonserialized runtime provenance. The row option has an additional targeted native case.
- The frozen evaluator source and thresholds remain untouched. These experimental profiles have not been submitted to candidate search or tuned against held-out data. The required supplied held-out preset is still absent.

Committed evidence is under [guide-authoring review data](../reviews/guide-authoring/), including final validation, native JSON results, both parity reports, unchanged-preset hashes, Check A reports, intermediate capture metadata and exact input/capture digests. The evaluator hash remains `2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b`.

The broader existing `cardLod.test.ts` has two historical hash failures: it reads the now-baked shipped fade preset while expecting pre-bake `49b8a4f` bytes. Running the same test against archived `4e30b3f` source and presets reproduces both exact hashes. This is not a passing check and its assertions were not weakened. The independent before/current comparison of all twenty original preset LOD meshes, including real-head blocks and excluding guide blocks, is exact in C#; the earlier unbaked legacy comparison is exact independently in both languages.

`validateLockGuides.ts` reports per-guide path/frame turns, displacement introduced by compilation, raw head penetration, scorer push, and coarse support holes with UV locations and nearby guide IDs. `snapGuidesToProxy.ts` takes any already aligned triangular OBJ and projects an agent's existing control strokes onto it, preserving scalp anchors. It accepts canonical head-frame meshes or the same explicit head fit used by the baker. It reports control movements and compiled curve residuals; **it does not infer flow or guarantee card-edge conformance**.

The snap CLI was exercised against the actual neutral head mesh in head-metric space with the scorer's fit. The result compiles with zero raw inside vertices and zero pushes. This is a coordinate/geometry tool check, not evidence of a finished hair-only Tripo conversion. No credit-spending call was made. Local intake tools decoded the owned Tripo GLB's meshopt geometry and separated a dark connected hair region by an explicit texture/height mask. The geometry was inspected from front, side, back and top in a software diagnostic. Its clump volume is coherent, but the mask's lower boundary needs cleanup (one setting trims the nape, another includes a small neck/collar strip), and source-to-head alignment/card placement are not yet validated. It is an authoring reference, not a shipped base mesh.

The complete Unity study inputs are 1,459,123 / 1,462,018 bytes for the hime/undercut proofs and 1,480,515 / 1,484,642 bytes for their fuller layouts. The authoring serializer uses the baker's compact collision layout while leaving guide data readable. After native capture, that whitespace-only compaction was checked by deep equality of every parsed value; the evidence manifest retains the captured input digest as well as the compact file digest. These are separate reproducible studies, not new default shipping style presets.

### Hairline experiment corrections

The first optional hairline interpolation improved frame numbers but shortened the hime's fringe into spikes. A regression with unequal guide lengths reproduced the shrink; using the blended directions with the original per-segment physical lengths fixes that invariant. The resulting native view then exposed long strands following short fringe paths. A second regression shows why root distance alone is insufficient when long curtains and short bangs start near one another. Length-compatible guide selection fixes the source assignment, without introducing style names or an arbitrary family threshold. Those regressions are retained, and each intermediate native capture remains separately tagged; the bad fringe/ghost-strand renders are not described as visual successes.

The corrected hime interpolation still fails visually. Its retained fine-row roots are outside the current crown-root guide support, so the guides do not provide suitable local paths there. This is a concrete instance of the iteration loop in our own follow-up: the numbers improved through three captures while the fringe remained wrong. We stopped that route and left hime hairline interpolation off, retaining the generic regression fixes. The next experiment must change the authoring input and root coverage, rather than add another mapping adjustment.

## Change of approach after the proof

Do not turn these layouts into another endless density/lift/width loop. The path format now works, but the hand-authored meridian layouts were not fitted to the actual reference's lock boundaries. The next meaningful authoring input is a consistent 3-D hair proxy or named strokes from the multi-view reference, with actual footprints and layers fitted from that input. Keep these studies as failed/partial evidence and preserve original style profiles. A support mesh may supply intentional inner volume, as Jaycee suggested, while editable cards supply the visible clumps and strand detail.
