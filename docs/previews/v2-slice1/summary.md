# AetherStrand 2.0 slice 1: PC pass (2026-11-29)

Branch `v2/universal-hair-studio` at 47ac34d. Unity 6000.6.5f1, URP 17.6, RTX 5070, Windows player builds.
Preset `undercut_fade_textured_v2` (256 guides, 11264 vertices, 15360 triangles) on the Tobin MetaPerson head.
Plugin source fixes are committed on the branch (user OK, 2026-11-29): c0fd19d (compile fixes + NaN guard) and the following commit (stronger degenerate-triangle guard). The patches stay here for reference.

| Step | Result |
|---|---|
| 1. Compile | Pass after 3 plain compile fixes (`compile_fixes.patch`, see notes). 0 errors and 0 warnings from the package afterwards. |
| 2. Rerun 6b (IL2CPP) | Done. Standalone IL2CPP release player, full proof matrix plus the CPU split, 2 runs each. Results in `rerun6b/`, see below. |
| 3. Frame Debugger | Skipped. Needs an interactive editor (GUI only). |
| 4. MSAA+A2C vs TAA on V2 | Partly done. MSAA+A2C vs TAA ran for the V1 hybrid in rerun 6b (`band_*_r6_vs_r6b.png`). The V2 motion-vector ghosting check needs a GUI session. |
| 5. Overlay draw count | Skipped. Needs the Frame Debugger. |
| 6. Hat on/off | Skipped. Needs a GUI session. |
| 7. Head binding | Done, after a fix. A NaN bug in `Closest` made the shipped binding wrong. Fixed numbers are below; the bug is in notes. |
| 8. Renders vs game ref and V1 | Done: `v2_undercut_vs_game_vs_v1.png`, with the critique below. |
| 9. Follicle mask on UV0 | Skipped. Needs a GUI session. The known mismatch is listed in CLOUD_PASS (mask baked in spherical scalp UV, sampled with mesh UV0). |
| 10. 60 FPS gate | Pass. See below. |

## Step 7: head binding (with the NaN fix)

| Metric | As shipped (NaN bug) | Fixed |
|---|---|---|
| Invalid roots | 0 | 0 |
| Root to scalp, min / max | about -173 / +173 mm (all roots bound to one triangle) | -7.9 / +10.9 mm |
| Vertices pushed out (3 mm margin) | 4948, median 147 mm, max 185 mm, all along -X | 2509, p50 1.5 mm, max 12.5 mm |
| Penetration after push-out | 0 (but the hair had moved off the head) | 0 (729 vertices inside before, max 9.5 mm) |
| Temple band inside, before push-out | n/a | 86 vertices, max 3.6 mm |
| Hair bounds | offset 43 mm to one side, 0.275 x 0.268 m | centred, 0.191 x 0.209 x 0.247 m |
| Crown gap (Y offset), roots above skin | median 15.5 mm | p10 3.2, median 4.8 mm |
| Root drift, head yaw +/-45 | 0 (false: one shared triangle) | max 5.49, mean 0.04 mm |
| Root drift, head pitch +/-30 | 0 (false) | max 4.68, mean 0.035 mm |
| Root drift, expression blendshapes | 0 (false) | max 2.55 mm (CartoonishEyes), all others 1.45 mm or less |
| Root movement, head-shape blendshapes | 0 (false) | Head_Vol 17.5, Head_Height 11.8, Head_Thin/Thick 9.1, Head_Width 6.4 mm max. The scalp itself moves under these morphs, so this is the root following the surface, not error. |
| Landmark residual | | cranium width 12.1 mm, height and depth 0 |

The shelf is gone (`v2_shelf_before_after.png`). Re-measured after the stronger guard: identical numbers, 0 push-out vertices skipped, 2 degenerate head triangles now excluded up front, synthetic degenerate-mesh self-check passes (5 cases). Drift pass line suggestion for AET-36: mean below 0.1 mm and max below 6 mm under +/-45 yaw. The max comes from a few roots near the neck seam, where the skin weights blend into the neck bone.

## Step 8: look against the game reference and V1

`v2_undercut_vs_game_vs_v1.png` has one row per view (front, 3/4, side, back) and four columns: game reference, V2 with AlphaCard, V2 as saved, V1. The camera is wider than the proof's (0.68 m instead of 0.408 m).

- **Coverage:** this is the biggest gap. V2 shows 256 short teardrop cards with bare scalp between them in every view. The reference shows a solid hair mass on top and a dark, even fade on the sides. V1 got the sides right with its scalp-fade shell, but V2 renders no scalp fade at all in this scene. Fix: put ScalpFadeV2 on the head (that needs step 9) and add child cards per guide.
- **Volume:** the top lies flat. The reference lifts about 30-40 mm, swept up and forward with spiky tips. V2 clumps sit on the scalp.
- **Hairline:** the front row is separate teardrops hanging onto the forehead. The reference has a clean, squared hairline set higher.
- **Temples and fade:** the sides are spotted with cards and no gradient. V1's fade line is close to the reference; V2 has none.
- **Tips:** cards end in round blobs, with no taper and no flyaway spikes.
- **Shading:** flat red-brown. The anisotropic highlight barely shows and there is no occlusion between cards. The reference is dark charcoal with soft clumped highlights. Colour is a preset choice; occlusion is a shading gap.
- **Y offset:** roots sit 3-5 mm above the skin at the crown (the 3 mm push-out margin plus card thickness). That is fine. The p90 of 169 mm is a measuring artefact: about 10% of crown rays miss the skull collider and hit the body.
- AlphaCard bound versus the saved white `_AlphaMap`: almost no visible difference, so the teardrop shape comes from the mesh and the tips material, not the alpha map.

## Step 2: rerun 6b, IL2CPP player vs rerun 6 Mono player

1080p, close camera, median GPU ms / hair GPU cost ms / solver+mesh CPU ms:

| Alpha | Hair | Rerun 6 (Mono) | Rerun 6b (IL2CPP) |
|---|---|---|---|
| MSAA 4x + A2C | Baseline | 1.31 / 1.17 / 8.88 | 1.34 / 1.19 / 7.70 |
| MSAA 4x + A2C | Hybrid | 1.21 / 1.07 / 9.77 | 1.23 / 1.08 / 8.18 |
| clip + dither + TAA | Baseline | 1.11 / 1.06 / 8.77 | 1.29 / 1.21 / 7.67 |
| clip + dither + TAA | Hybrid | 1.20 / 1.15 / 9.64 | 1.24 / 1.16 / 8.26 |

- IL2CPP cuts solver+mesh CPU time by about 1.1-1.6 ms. Almost all of that is the solver: 5.3 ms down to 4.3 ms.
- GPU times match within noise. Shimmer, pops and NaN pixels are unchanged.
- In the CPU split (`split_il2cpp_*.txt`, 600 frames, 2 runs), Burst on IL2CPP makes the lock mesh build *slower* than without Burst: 2.15 vs 1.62 ms. The solver gains only 0.2 ms. Both runs agree.
- The depth prepass check shows no holes and no changed pixels with priming forced, for both A2C and clip.

## Step 10: 60 FPS gate (V2 hair, Windows player)

1920x1080, MSAA 4x, 900 frames per configuration (`v2_perf_gate.md`):

| Config | Frame ms median / p95 | GPU ms median |
|---|---|---|
| Hair off | 6.95 / 7.08 | 0.078 |
| Core only | 6.94 / 7.12 | 0.112 |
| Core + tips | 6.94 / 7.10 | 0.119 |

The frame time is locked to the 144 Hz display (6.94 ms), far inside the 16.7 ms budget. V2 hair costs 0.040 ms of GPU time (core 0.034, tips 0.006). That is not comparable with V1's 1.19 ms: V2 has 15k triangles against V1's 160k, and the gate camera is not the proof's close camera.
