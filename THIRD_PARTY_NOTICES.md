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
- Taken: the procedural strand painter in `native/src/card_geometry.cpp`, about lines 1381–1545:
  - `make_strands`, `rasterize_tile`, `dilate_tile`;
  - their helpers `hash`, `random`, `ramp`, `srgb`.
- Ported to: [tools/card-atlas3/bake.py](tools/card-atlas3/bake.py), variant `anyhair`.
- Changes:
  - Rewritten in Python/numpy, vectorised per strand. Each strand's subsample writes keep the upstream painter's order.
  - Laid out on AetherStrand's `CardAtlasLayout` grid (8 × 4 tiles of 256 × 512, 16 px padding) instead of
    AnyHair's 6-tile strip. Each AetherStrand tile group uses one of AnyHair's six tile styles.
  - The strand count per tile is calibrated by bisection, so the tile's coverage (alpha ≥ 0.5) matches the canonical
    atlas tile's within about 1%.
  - AetherStrand's pixel rules are added:
    - strand radius at least 1.3 px;
    - the canonical solid root band;
    - a resolve step that widens any 1 px run at the 0.5 cutoff into its stronger neighbour.
  - Dilation runs over 4-neighbour rings (breadth-first by layers) instead of a single queue.
  - Dilation sources are pixels with strand shading, not alpha ≥ 12, so root-band pixels don't donate black.
  - Variant `hybrid` (AET-68 option 3) keeps the ported rasterizer unchanged and replaces the strand generator
    (`make_hybrid_strands`): strands are placed by AetherStrand's canonical clump structure (sub-clumps, Gaussian
    roots, a tapering clump body, staggered lengths) with a shorter tip fade and a hybrid-only shade gain.

## HairDeck — hyz317 — Apache-2.0

- Source: https://github.com/hyz317/HairDeck @ `2f954d5cc13185709af45dfa0940d4b9310b838c` (2026-11-13).
- Licence: Apache-2.0 ([LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt)). The repository has no NOTICE file.
  The integration plan first listed HairDeck as MIT. Its LICENSE file at this commit is Apache-2.0.
- Taken: **no code.** The `hairdeck` atlas3 variant follows HairDeck's card UV conventions:
  - u across the card;
  - v from root to tip;
  - one random value per strand (its `uv1.x`).

  Those conventions are applied to AetherStrand's own clump painter, mirrored from `src/v2/cardAtlas.ts`. This entry
  is kept for the record.
