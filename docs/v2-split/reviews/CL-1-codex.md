The shipped preset produces child cards that exceed their parent lengths and cross the authored fade boundary, and a supported clump setting can fold short cards back on themselves. The validation tools also omit child pose drift and measure lift from an off-center ribbon vertex.

Full review comments:

- [P2] Prevent tip clumping from folding short child cards — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:987-993
  The rigid copy preserves the guide's bends, but the subsequent blend can reverse the child's direction when a short guide's child starts ahead of it. With the shipped undercut preset and only `tipClump` changed to its documented maximum of `1`, the TypeScript compiler produces a child with a 167° turn where its parent turns only 21°. Make convergence depend on root offset relative to strand length, and apply the same fold prevention in C#.

- [P2] Base child length jitter on the parent guide's arc length — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1001-1005
  `lengthJitter` is documented as a fraction of the guide's length, but the compiler takes that fraction of the already-blended child curve, which can be longer than the guide. In the shipped undercut, 183 of 980 children are longer than their parents; one child is 57.5 mm against a 44.1 mm parent in preset space. Compute the target arc length from the parent and trim the blended child to that target in both compilers.

- [P2] Keep child roots in their parent's length zone — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:946-947
  Near the main-lock/fade boundary, the child-root check accepts any location above the follicle and minimum-length cutoffs, then the child inherits its parent's layer and width. The shipped preset produces 24 main-lock children rooted where the length field specifies fade hair, so full-width locks can start below the authored fade boundary. Reject roots on the opposite side of `lengthLayerThreshold` in both compilers to preserve parent-layer inheritance without crossing the boundary.

- [P2] Include child roots in the existing pose-drift check — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutFadeV2Preset.json:1536-1538
  Enabling children in the default preset makes `V2HeadBindingTest` render 1,236 cards but project and measure pose drift for only the 256 entries in `result.Guides` (`tools/parity/V2HeadBindingTest.cs:73–77`). The new look harness projects the child roots in the rest pose but does not measure their drift, so the [head-binding regression check](docs/v2-split/PLAN.md#L63) silently misses most rendered roots. Include `result.Children` in the existing check and report guide and child results separately if needed to preserve the baseline.

- [P2] Measure lift on the spline, not a ribbon vertex — C:/Dev/scratch/AetherStrand-v2/tools/parity/V2LookRender.cs:90-97
  For the shipped `Curved4` profile, `cols / 2` selects a vertex off to one side and above the spline (`AetherStrandRibbonGeometry.cs:134–137`). The reported lift therefore changes when card width or arch changes even if the underlying spline does not. Measure fitted guide and child spline points for the [CL-1 crown-lift target](docs/v2-split/PLAN.md#L60), or label this explicitly as a ribbon-surface measurement.

- [P3] Emit valid JSON when a preset has only one hair layer — C:/Dev/scratch/AetherStrand-v2/tools/parity/V2LookRender.cs:208-210
  A main-only or fade-only preset leaves one lift list empty, so `P` returns `NaN` and the report writes a bare `NaN` token that strict JSON parsers reject. Coverage can do the same when a zone has no samples. Serialize unavailable metrics as `null` while retaining their zero sample counts.

- [P3] Keep comparison labels from changing image sources — C:/Dev/scratch/AetherStrand-v2/tools/parity/v2_look_sheet.py:39-47
  A run labeled `V1`, `V2 slice 1`, or `game reference` silently shows the matching historical crop instead of loading the requested run's PNGs. The sheet still saves successfully, so it can appear to validate a run it never displayed. Select the image source by column position or tag, use labels only for display, and reject a label count that does not match the tag count.
