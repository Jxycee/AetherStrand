The rigid-copy bypass fixes the zero-clump, zero-jitter case, but the new strict cutoff still lets float rounding produce materially different child-card meshes in TypeScript and C#.

Review comment:

- [P2] Preserve interior samples when trimming near the cutoff — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:882-882
  With the shipped undercut preset set to `tipClump: 0.9` and `lengthJitter: 0.04999269`, the strict comparison makes TypeScript keep guide 88’s first child while C# resamples it. In a parity probe with shell and SDF adjustments disabled, that child’s ribbon vertices differed by up to `0.00107` preset units. When the cut is within the final segment, clip the tip without redistributing the interior samples in either compiler, and add this case to the [CX-3 parity check](docs/v2-split/PLAN.md#L52).
