# CL-6 scalp UV channel + paint: Codex review

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit 25e0400` (2026-11-30). Raw output, unedited except console encoding repaired.

The seam remapping can make adjacent triangles sample different parts of the mask, and the new paint material replaces the head albedo with gray at distance. Paint-only runs also report card coverage for views rendered without cards.

Full review comments:

- [P2] Choose the scalp UV seam per triangle — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpUvChannel.cs:160-165
  On coarse triangles near the crown, shifting every U below `0.5` can make interpolation worse. For example, `(0.48, 0.52, 0.99)` expands from a span of `0.51` to `0.96`; the shared edge from `0.48` to `0.52` then samples U=`0` at its midpoint while a neighboring unshifted triangle samples U=`0.5` at the same point. That can create a visible paint discontinuity. Choose the cut from the triangle's circular gaps and check shared-edge continuity around the pole, as called for by the [option B seam guidance](docs/v2-split/decisions/follicle-mask-uv.md#L29).

- [P2] Disable scalp LOD fallback when no texture is baked — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpUvChannel.cs:379-381
  `CreatePaintMaterial` never assigns `_BakedScalpFallbackTex`, but the shader automatically blends the entire head toward that texture's default gray starting at 6 m. By 14 m, it has replaced both the scalp paint and the face albedo. Keep using the painted albedo unless a real fallback texture is bound, and cover that case in the [CL-6 distance check](docs/v2-split/decisions/follicle-mask-uv.md#L46).

- [P2] Preserve the head's skin shading outside the painted scalp — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpUvChannel.cs:379-386
  When an avatar's URP/Lit head uses a normal map, alpha clipping, or other skin inputs beyond base color and texture, replacing its material with ScalpFadeV2 drops those inputs over the entire head, even where scalp weight is zero. Tobin's simple material doesn't exercise this case. Keep the original skin material and layer the paint over it, or preserve the original material's skin inputs and render state in the replacement.

- [P2] Retain scalp UV variants selected at runtime — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrand_ScalpFadeV2_URP.shader:232-232
  A player that creates the paint material at runtime can select UV2–UV7 when UV1 is occupied, but `shader_feature_local` variants can be stripped if no build-time material uses those keywords. The Editor can render the correct channel while the player samples the wrong one. Retain the selectable variants in all four passes so the [per-avatar channel selection](docs/v2-split/decisions/follicle-mask-uv.md#L26) works in player builds.

- [P2] Keep hair disabled in paint-only coverage reports — C:/Dev/scratch/AetherStrand-v2/tools/parity/V2LookRender.cs:270-271
  With `SC_V2_HAIR=0`, the beauty shots hide the cards, but the same renderer is still passed to `PixelCoverage`. That helper enables it unconditionally after the first comparison, so the front view measures no cards while the 3/4, side, and back views measure cards that are absent from the saved shots. Exclude disabled renderers from the comparison and preserve their original enabled state.

- [P3] Size the mask length range to the configured fade — C:/Dev/scratch/AetherStrand-v2/tools/parity/V2LookRender.cs:407-411
  For a custom preset or fit with a fade threshold above 120 mm, the mask clamps every longer strand to 120 mm while the material keeps the original threshold. Full paint is then unreachable, and if the start threshold exceeds 120 mm, no paint appears at all. Derive one length range that covers the resolved fade thresholds and use it for both the mask and the material.

- [P3] Correct for the sign of the scalp derivative frame — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrand_ScalpFadeV2_URP.shader:391-395
  `upScalp` is the V gradient multiplied by the signed screen-to-surface Jacobian. Normalization removes its magnitude but not its sign, so when the derivative frame has the opposite handedness, the shader points the strand uphill instead of downhill. The normal-based anisotropy shift makes that reversal visible in the sheen. Apply the Jacobian sign before normalizing and use the fallback for degenerate frames.
