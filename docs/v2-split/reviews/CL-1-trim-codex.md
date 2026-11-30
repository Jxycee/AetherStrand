The patch fixes the zero-clump, zero-jitter case, but moves the trim cutoff to a point where the two compilers can produce materially different geometry for a supported preset variation.

Review comment:

- [P2] Skip trimming only for rigid, unshortened child copies — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:884-884
  With the shipped undercut preset set to `tipClump: 0.88` and `lengthJitter: 0.62`, the new cutoff makes TypeScript keep guide 36’s first child unchanged while C# resamples it. The child’s ribbon vertices differ by up to `0.00256` preset units between compilers, versus `0.00000057` when both trim. Bypass trimming when both settings are zero instead of applying the tolerance to all children, and add this preset variation to the [CX-3 parity check](docs/v2-split/PLAN.md#L52).
