The patch removes the sample jump at the no-trim cutoff, but the new spacing can make a curved child card grow when its requested length decreases.

Review comment:

- [P2] Keep curved child cards from growing as trim increases — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:894-897
  With the shipped undercut preset’s coil frequency set to `5`, raising `lengthJitter` from `0.25` to `0.29` lowers the trim target for guide 147’s third child from `0.03459` to `0.03306`, but its compiled centerline grows from `0.02843` to `0.03004`. The proportional samples change which bends the straight ribbon segments cut across; the parent commit shortened this child instead. Keep the continuous transition at the no-trim cutoff, but use bend-aware sample spacing for larger cuts and add this case to the [CX-3 mirror check](docs/v2-split/PLAN.md#L52).
