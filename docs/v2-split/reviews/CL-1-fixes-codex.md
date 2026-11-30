The clump cap introduces a fold in a supported preset variation after SDF push-out. The new trim and layer comparisons also turn small floating-point differences into geometry or card-count mismatches between the compilers.

Full review comments:

- [P2] Check child clumping after SDF push-out — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1007-1007
  With the shipped undercut preset and only `tipClump` set to `1`, a child of guide 224 now turns 149° after SDF push-out, versus 48° for the same child before this commit. It turns only 28° before push-out, so checking the blend alone misses the fold that reaches the ribbon mesh. Validate the final curve and retry or reject candidates that reverse in both compilers, as part of the [CL-1 geometry check](docs/v2-split/PLAN.md#L60).

- [P2] Skip resampling when the arc excess is rounding noise — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:882-882
  With `tipClump` and `lengthJitter` both set to `0`, a child is a rigid copy and has the same arc length as its parent. The strict comparison sends some copies through uniform resampling anyway: an arc difference of about `3e-17` moved an interior point by `0.0006` preset units in the undercut fixture, and the TS/C# child vertex delta reached `0.0022`. Preserve the original points when the excess is within a shared tolerance and cover this no-op case in [CX-3](docs/v2-split/PLAN.md#L52).

- [P3] Make child-root acceptance agree near the layer boundary — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:957-958
  When a child’s sampled length is close to the layer threshold, the new comparison can turn float rounding into a missing card. Changing only the shipped preset’s `lengthLayerThreshold` to `0.08546614` produces 948 children in TS and 947 in the C# mirror; the TS-only child belongs to guide 152. Use a shared boundary rule for ambiguous samples and add this case to the [CX-3 card-count check](docs/v2-split/PLAN.md#L52).
