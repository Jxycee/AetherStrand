# Third-party notices

Open-source code that AetherStrand ports or bundles, one entry per source. Ported Apache-2.0 files keep the upstream
copyright line and carry a "Modified by AetherStrand" line (Apache-2.0 §4). The full text is in
[LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt).

`dev/live-viewer` has its own copy of this file with more entries: when the branches meet, keep both sets.

## AnyHair — DSH Studio — Apache-2.0

- Source: https://github.com/baitouwuya/any-hair @ `cd15edd88e174b45b95415b825800dbc7daa8569` (2026-12-10).
- Copyright 2026 DSH Studio. Licence: Apache-2.0. The repository has no NOTICE file.
- Taken and where it went:
  - `flow_and_features.cpp` (`make_tensor`, `sample_tensor`, `projected_line`, `curvature_line`, `blend_lines`,
    `hinge_transport`, the three smoothing passes of `initialize_flow`) and `highpoly_h35_solver.py`
    (`_coherent_directed_face_field`, `taubin_fair_curve`, the cavity test of `_exterior`, `_proximal_roots`,
    `_edge_graph` / `_geodesic`), to [tools/mesh-to-guides/anyhair_flow.py](tools/mesh-to-guides/anyhair_flow.py).
  - The face-opening search of `highpoly_h35_solver.py` `_front`, to
    [tools/mesh-to-guides/shell_register.py](tools/mesh-to-guides/shell_register.py).
  - Track 1b per-strand Marschner-inspired R/TRT/TT shading conventions (`atlas3_color`/`atlas3_normal`/`atlas3_data`
    channel layout, OpenGL Y+ normal blending, per-strand shift jitter & sparkle hash), ported into the opt-in
    `_AS_HAIR_V3` URP shader path in
    [AetherStrandHairV2Common.hlsl](unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrandHairV2Common.hlsl),
    [AetherStrand_HairV2_URP.shader](unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrand_HairV2_URP.shader),
    and [AetherStrand_HairV2Tips_URP.shader](unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrand_HairV2Tips_URP.shader).
- Changes: rewritten as vectorised numpy over our own mesh arrays; y-up preset units instead of z-up metres; glTF V;
  curvature from smoothed normals, so the evidence is at lock scale; pass counts are parameters; base colour only (no
  normal map); the face opening may be at any yaw instead of four; URP HLSL card shading adapted to AetherStrand's
  `CardAtlasLayout`, Bishop tangent frames, 7:3 toon style dial, L1 SH self-shadow, and URP Forward+ cluster light loop
  inside a single SRP-Batcher-compatible `UnityPerMaterial` CBUFFER. AnyHair's strand and Alembic stages are not taken.

## HairDeck — Apache-2.0

- Source: https://github.com/hannah-chen/HairDeck @ `2f954d5` (Apache-2.0).
- Taken and where it went:
  - Per-strand random ID (`data.R`) and root-to-tip gradient (`data.G`) card conventions used by `atlas3-hybrid` and
    consumed by `_AS_HAIR_V3` in
    [AetherStrandHairV2Common.hlsl](unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrandHairV2Common.hlsl).
- Changes: adapted to AetherStrand's 3-map `CardAtlasLayout` tile grid and URP Forward+ shading path.
