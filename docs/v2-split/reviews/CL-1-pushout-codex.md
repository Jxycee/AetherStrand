The sweep improves the shipped preset's fold count, but it can leave segments inside the head, introduce folds on another seed, and push points beyond the authored silhouette. A shared-input check also shows a new TS/C# mismatch beyond the parity tolerance.

Full review comments:

- [P2] Verify the bisection bracket before rotating a segment — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:231-232
  Near the ear, the gradient at the candidate can point toward another part of the head, so `at(0)` is not necessarily outside the margin. With the default head and an 8 mm margin, the segment from `(0.29, 0.415, -0.066)` to `(0.249, 0.373, -0.021)` previously ended about 8 mm outside; the new sweep leaves it 24 mm inside and shortens it from 74 mm to 36 mm, even though a same-length endpoint clears the margin. Verify the bracket and search another direction when it fails, in both implementations.

- [P2] Check the previous corrected tangent before accepting a turn — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:218-225
  The sweep minimizes rotation from the original segment but only consults the previous corrected tangent when the segment is nearly parallel to the gradient. In the shipped undercut preset with only `seed` changed to `38`, curve 852 develops a 125° turn where the parent commit stayed below 25°, even though the bisection brackets are valid and every point clears the margin. Use the previous corrected tangent to reject foldbacks when another clearing direction is available.

- [P2] Preserve the Guide-Shell limit when choosing a clearing endpoint — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:241-245
  The sweep accepts endpoints based only on SDF clearance, undoing the compiler's preceding silhouette clamp. On the unchanged shipped undercut preset, guide 162's point 8 moves 3.9 mm past the authored shell, while the parent commit leaves it inside. A different endpoint from the same corrected pivot preserves the segment length and satisfies both constraints, so this overshoot is avoidable. Include the shell limit in the compiler's direction search where both constraints can be met.

- [P2] Avoid full bisection-step jumps between TypeScript and C# — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs:175-182
  When a trial endpoint lands close to the margin, float rounding can send the mirrors down opposite branches, and returning the last passing angle turns that difference into a full angular step. With the default head, a 10 mm margin, and the segment `(0.0485, 0.7257, -0.1268)` to `(0.0408, 0.7098, -0.1359)`, the TS and C# math-shim endpoint Y values differ by 0.152 mm after the change, versus less than 0.001 mm before it. Refine the final bracket to a positional tolerance and add this shared-input case to the [CX-3 parity gate](docs/v2-split/PLAN.md#L52).
