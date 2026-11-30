# AetherStrand 2.0 slice 1: PC notes (2026-11-29)

Companion to `summary.md`. Everything here was run on the PC: Unity 6000.6.5f1, URP 17.6, RTX 5070, in a scratch test project that links the package. Nothing was installed and no Unity Hub or Visual Studio settings changed. Nothing was merged and no PR was opened. The first pass committed only this folder; the plugin fixes followed with the user's OK (section 2c).

## 1. Compile fixes (local only, `compile_fixes.patch`)

The branch did not compile as pushed. Three small fixes made it compile with 0 errors and 0 warnings from the package:

| File | Problem | Fix |
|---|---|---|
| `Editor/V2/AetherStrandStudioOverlay.cs` | `FindObjectsByType<T>(FindObjectsSortMode)` is obsolete in 6000.6 (obsolete-API warning; the slice needs 0 warnings) | `FindObjectsByType<MonoBehaviour>()` |
| `Shaders/V2/AetherStrandHairV2Common.hlsl` | `ShiftTangent` clashes with the URP function of the same name (redefinition error) | renamed to `AS_ShiftTangent`, 4 call sites |
| `Shaders/V2/AetherStrand_ScalpFadeV2_URP.shader` | `_FORWARD_PLUS` keyword is gone in URP 17.6 | `_CLUSTER_LIGHT_LOOP`, as HairV2 already uses |

All V2 shaders compile every pass afterwards (HairV2_URP, HairV2Tips_URP, FringeShadowAndBrows, ScalpFadeV2_URP).

## 2. The "flat shelf" bug in head binding (`headbinding_nan_fix.patch`)

User report: strands stick out sideways as a flat shelf and most roots are hidden.

**Cause.** `AetherStrandV2HeadBinding.Closest` (line 157) skipped a triangle with `if (d2 >= bestD2) continue;`. The Tobin head has zero-area triangles. For those, `ClosestPointOnTriangle` returns NaN, so `d2` is NaN, and `NaN >= x` is false. A NaN triangle is never skipped and always replaces the current best. Every query ended on the *last* degenerate triangle in the list, for every root and every push-out vertex.

That triangle's normal is (-1, 0, 0). Push-out then moved 4948 vertices up to 185 mm (median 147 mm) along -X. The result is the sideways shelf and roots buried inside the head. The as-shipped stats were also false: drift read 0 because every root bound to the same triangle.

**Fix (one line):**

```csharp
if (!(d2 < bestD2)) continue; // also rejects NaN from zero-area triangles
```

After the fix: 2509 vertices pushed, p50 1.5 mm, max 12.5 mm. Bounds centred. Root-to-scalp -7.9 / +10.9 mm. See the table in `summary.md` and `v2_shelf_before_after.png`. `push_vs_nopush.png` compares the fixed binding with and without the push-out pass.

The patch is **not committed** to the plugin, per the session rules. Apply it with `git apply docs/previews/v2-slice1/headbinding_nan_fix.patch`.

## 2b. Second-opinion review of head binding (Codex, read-only)

A read-only review of `AetherStrandV2HeadBinding.cs` after the NaN fix. Not acted on; listed for the next code pass, most relevant first:

1. **Done (2026-11-29, see 2c).** **Line 155-159:** a zero-area triangle can still return a *finite* closest point, win the query and give a zero normal. The root then binds to a degenerate triangle and push-out counts a move without moving. Fix: skip triangles whose cross product is near zero or non-finite before querying (a stronger version of the one-line fix).
2. **Line 102 (and HeadFit line 231):** only the head bindpose is applied, so vertices that also carry neck weights do not sit where the skinned mesh puts them. This matches the drift max of 5.5 mm at the neck seam. Fix: bake the neutral pose into head space for both fit and binding, or require rigid head weights.
3. **Line 116:** winding is chosen by a centre vote over an open head patch. A wrong or near-zero vote would flip every signed distance and push direction. Fix: take orientation from a known outward landmark and reject ambiguous votes.
4. **Line 168:** sign from the nearest face normal can be wrong at edges and concave spots (already listed in CLOUD_PASS).
5. **Line 439:** drift uses the current baked pose as its baseline, so an offset already present in the neutral pose is hidden. Report the neutral offset separately.
6. **Lines 228-235, HeadFit line 60:** a zero or negative fit scale makes normals non-finite or flips handedness against the assumed X-only mirror. Require finite, positive scales, or flip by the transform's determinant.
7. **Line 370:** with no valid roots, the stats stay at plus and minus infinity. Report "no samples" instead.

## 2c. Stronger degenerate-triangle guard (committed)

With the user's OK the plugin fixes were committed to `v2/universal-hair-studio`: c0fd19d (the three compile fixes plus the one-line NaN guard), then a second commit with Codex's stronger guard:

- `Closest` skips any triangle whose squared cross product is not above `MinTriangleArea2` (1e-20, i.e. edges around 10 um) or is infinite, before the closest-point query. The normal is `cross / sqrt(area2)`, so a winning triangle always has a finite unit normal.
- `PushOutOfHead(..., out int skipped)` leaves a vertex in place and counts it as skipped when it has no valid triangle or a zero/non-finite normal. The old signature still works.
- `tools/parity/V2HeadBindingTest.cs` now reports push-out skipped / p50 / max, the number of degenerate head triangles, and a synthetic self-check of `Closest` (tiny, collinear, repeated-index, NaN-vertex and all-degenerate meshes). The run fails if the self-check fails.

PC re-measure (same scratch project, package linked from this worktree): every number in `v2_headbinding_undercut.json` is unchanged; push-out 2509 moved, 0 skipped, p50 1.5 mm, max 12.5 mm; the Tobin head has 2 degenerate triangles; self-check pass (5 cases).

Correction to the first pass: the blendshape drift line only covered expression shapes. Head-shape morphs move roots much more (Head_Vol 17.5 mm max, mean 11.3), which is the scalp itself moving and the root following it. The `ALL` row in the JSON (max 17.5) therefore mixes real error (yaw/pitch) with intended movement; a drift pass line should use the yaw/pitch rows only.

Remaining Codex items, in its order: fit-scale validation (6), neutral-pose skinning for neck-weighted vertices (2), winding from a landmark with ambiguity rejection (3), edge/concavity sign (4), neutral-offset and empty-stat reporting (5, 7). Proper EditMode tests need a test assembly in the package; the harness self-check stands in for now.

## 3. Camera framing

"Framing too tight" was checked against the proof camera math. The step 8 renders used exactly the proof's close camera:

- FOV 33 degrees, distance r = 1.2 x 0.34 = 0.408 m
- target = head bone + head up x 0.06 m
- yaw 0 and 35 degrees, pitch 8 degrees

At 0.408 m with FOV 33, the vertical view covers about 0.24 m, which is the hair mass plus a little forehead. The tight framing is the proof's close camera by design, not a math bug. For judging the look, the comparison sheet and `renders/` use a wider camera: r 0.68 m, target up 0.08 m, four views (front, 3/4, side, back).

## 4. Step 8 critique (V2 against the game reference and V1)

See `summary.md`. Short version, most important first:

1. **Coverage.** 256 sparse teardrop cards with bare scalp between them. No scalp fade renders in the scene. V1's fade shell reads correctly on the sides; V2 needs ScalpFadeV2 on the head (blocked by step 9) and more cards per guide.
2. **Volume.** The top is flat. The reference lifts 30-40 mm up and forward.
3. **Hairline.** A row of separate drops on the forehead instead of a squared, higher line.
4. **Tips.** Round ends, no taper, no spikes.
5. **Shading.** Flat red-brown, weak anisotropic highlight, no occlusion between cards.

Binding `AetherStrand_AlphaCard` versus the saved white `_AlphaMap` barely changes the image (`asSaved` vs `alphaCard`). The card shape comes from the geometry and the tips material.

Y offset: crown roots sit 3.2 mm (p10) to 4.8 mm (median) above the skin, which is the 3 mm push-out margin plus card thickness. The p90 of 169 mm is a measuring artefact. About 10% of the downward crown rays miss the skull collider and hit the shoulders. Not a binding error.

## 5. Skipped steps and why

| Step | Why skipped | What would unblock it |
|---|---|---|
| 3. Frame Debugger | The Frame Debugger is an interactive editor window. Batch mode cannot capture it. | A GUI session with the editor open (Unity MCP or by hand). |
| 4. MSAA+A2C vs TAA on V2 | Only V1 hybrid was compared (rerun 6b). The V2 head-turn ghosting check needs motion vectors watched live. | Same GUI session. |
| 5. Overlay one draw per pass | Needs the Frame Debugger to count draws. | Same GUI session. |
| 6. Hat on/off | Needs the hat volume placed and moved by hand while watching. | Same GUI session. |
| 9. Follicle mask on UV0 | Known mismatch (CLOUD_PASS): the mask is baked in spherical scalp UV but sampled with mesh UV0. Fixing it is a code change, not a check. | A decision on which UV the mask uses, then a re-bake. |

Step 11 (unpark adapters) was not in scope: slices 1 and 2 have not passed.

## 6. Rerun 6b notes

- IL2CPP release Windows player, same proof scene and cameras as rerun 6.
- Burst under IL2CPP makes the lock mesh build slower (2.15 vs 1.62 ms, two runs agree). Worth checking whether that job is scheduled with too small a batch, or whether IL2CPP already vectorises the plain loop.
- Depth priming forced on made no pixel difference for A2C or clip (`rerun6b/depth_*.png`).

## 7. Performance gate notes

- The gate frame time is locked to the display's 144 Hz refresh (6.94 ms median in every config). The CPU-side frame is the limit, not the hair.
- V2 hair GPU cost is 0.040 ms at 15k triangles. This does not say V2 is cheaper than V1 per strand: V1 has about 10x the triangles and the gate camera is farther out than the proof's.

## 8. Cleanup

- This session's scratch scripts (V2 checks, renders, perf gate, diagnostics, CPU split timer) and the V2 Parity scenes, materials and asset were removed from the scratch test project. The rerun 6 proof assets (`HP_*`, `HybridProof.unity`) were regenerated in place by rerun 6b and left there. The package link, ProjectSettings and packages-lock were restored to their state before the session.
- Plugin source edits are now committed (2c). The re-measure's harness copy and generated scene/mesh/materials were removed from the scratch project again, the package link points back at the parity worktree, and packages-lock.json was restored.
