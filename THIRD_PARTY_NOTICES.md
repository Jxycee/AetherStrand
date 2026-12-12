# Third-party notices

Open-source code that AetherStrand ports or bundles, one entry per source. Each entry gives:
- the source repository and the exact commit;
- the licence;
- the files taken;
- what changed.

Ported Apache-2.0 files keep the upstream copyright line and carry a "Modified by AetherStrand" line (Apache-2.0 §4).
The full Apache-2.0 text is in [LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt).

## AnyHair — DSH Studio — Apache-2.0

- Source: https://github.com/baitouwuya/any-hair @ `cd15edd88e174b45b95415b825800dbc7daa8569` (2026-12-10).
- Copyright 2026 DSH Studio. Licence: Apache-2.0 ([LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt)). The repository
  has no NOTICE file.
- Taken and where it went:
  - **Track 1a card atlas3 painter:** the procedural strand painter in `native/src/card_geometry.cpp`, about lines
    1381–1545 (`make_strands`, `rasterize_tile`, `dilate_tile`, and their helpers `hash`, `random`, `ramp`, `srgb`),
    ported to [tools/card-atlas3/bake.py](tools/card-atlas3/bake.py) (variant `anyhair`).
  - **Track 1b URP V3 card shading (`_AS_HAIR_V3`):** per-strand Marschner-inspired R/TRT/TT shading conventions
    (`atlas3_color`/`atlas3_normal`/`atlas3_data` channel layout, OpenGL Y+ normal blending, per-strand shift jitter
    and sparkle hash), ported into the opt-in `_AS_HAIR_V3` URP shader path in
    [AetherStrandHairV2Common.hlsl](unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrandHairV2Common.hlsl),
    [AetherStrand_HairV2_URP.shader](unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrand_HairV2_URP.shader),
    and [AetherStrand_HairV2Tips_URP.shader](unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrand_HairV2Tips_URP.shader).
  - **Track 2 mesh-to-guides importer:** `flow_and_features.cpp` (`make_tensor`, `sample_tensor`, `projected_line`,
    `curvature_line`, `blend_lines`, `hinge_transport`, the three smoothing passes of `initialize_flow`) and
    `highpoly_h35_solver.py` (`_coherent_directed_face_field`, `taubin_fair_curve`, the cavity test of `_exterior`,
    `_proximal_roots`, `_edge_graph` / `_geodesic`), ported to
    [tools/mesh-to-guides/anyhair_flow.py](tools/mesh-to-guides/anyhair_flow.py); the face-opening search of
    `highpoly_h35_solver.py` `_front`, ported to
    [tools/mesh-to-guides/shell_register.py](tools/mesh-to-guides/shell_register.py).
- Changes:
  - **Card atlas3 (`bake.py`):** rewritten in Python/numpy, vectorised per strand while preserving upstream subsample
    write order; laid out on AetherStrand's `CardAtlasLayout` grid (8 × 4 tiles of 256 × 512, 16 px padding) instead of
    AnyHair's 6-tile strip; strand count per tile calibrated by bisection to match canonical atlas coverage within ~1%;
    added AetherStrand pixel rules (minimum 1.3 px strand radius, canonical solid root band, 1 px cutoff resolve);
    4-neighbour breadth-first ring dilation seeded from shaded strand pixels; variant `hybrid` (AET-68 option 3) keeps
    the ported rasterizer unchanged and replaces the strand generator (`make_hybrid_strands`) with AetherStrand's
    canonical clump structure.
  - **URP V3 card shading (`_AS_HAIR_V3`):** adapted in HLSL to AetherStrand's `CardAtlasLayout`, Bishop tangent frames,
    7:3 toon style dial, L1 SH self-shadow, and URP Forward+ cluster light loop inside a single SRP-Batcher-compatible
    `UnityPerMaterial` CBUFFER.
  - **Mesh-to-guides (`anyhair_flow.py`, `shell_register.py`):** rewritten as vectorised numpy over AetherStrand mesh
    arrays; y-up preset units instead of z-up metres; glTF V; curvature from smoothed normals at lock scale; pass counts
    parameterised; base colour only (no normal map); face opening searched at any yaw instead of four. AnyHair's strand
    and Alembic stages are not taken.

## HairDeck — hyz317 — Apache-2.0

- Source: https://github.com/hyz317/HairDeck @ `2f954d5cc13185709af45dfa0940d4b9310b838c` (2026-11-13).
- Licence: Apache-2.0 ([LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt)). The repository has no NOTICE file.
  The integration plan first listed HairDeck as MIT. Its LICENSE file at this commit is Apache-2.0.
- Taken: **no code.** The `hairdeck` atlas3 variant and the opt-in `_AS_HAIR_V3` URP shader path
  ([AetherStrandHairV2Common.hlsl](unity-plugin/com.aetherstrand.sculptedhair/Shaders/V2/AetherStrandHairV2Common.hlsl))
  follow HairDeck's card UV and per-strand data conventions:
  - u across the card;
  - v from root to tip (`data.G`);
  - one random value per strand (`uv1.x` / `data.R`).

  Those conventions are applied to AetherStrand's own clump painter (mirrored from `src/v2/cardAtlas.ts`) and URP
  Forward+ card shader. This entry is kept for the record.
