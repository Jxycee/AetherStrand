# CL-1 InnerMass width probe first exit

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit 2e81a02` (2026-11-30). Raw output, unedited except console encoding repaired.

The width march fixes the reported repro but introduces abrupt geometry changes for small width adjustments and unbounded compile work for wide presets. The layer diagnostic can also emit invalid JSON for inputs its parser accepts.

Full review comments:

- [P2] Keep side probes fixed as InnerMass width changes — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1149-1154
  When `ceil(half / step)` increases, every interior probe shifts. A narrow fade strip can then disappear between probes, letting a previously capped edge jump almost to full width. I reproduced this in TypeScript with the undercut preset, a follicle mask of `1`, and lengths of `0.12` except for the first column at `0.0849`: with the logged InnerMass settings, changing only `widthScale` from `1.59999` to `1.60001` moved a vertex by `0.0312` preset units, versus less than `0.000001` on the parent commit. Anchor probes at fixed distances from the center and check the remaining endpoint separately in both compilers, per the [CL-1 mirror requirement](docs/v2-split/PLAN.md#L60).

- [P2] Bound the work of InnerMass width searches — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:986-990
  When a custom preset has a wide InnerMass ribbon and no zone exit along its side, the new loop takes one sample per `0.001` preset units on both sides of every control point, with no upper bound on the requested width. With an all-main grid and `widthScale=50`, the undercut preset took about 3.1 seconds to compile in TypeScript versus 0.38 seconds on the parent; doubling the scale raised that to 5.9 seconds. Bound the search by field geometry or reject oversized widths before marching, and match that behavior in the [CL-1 compiler mirror](docs/v2-split/PLAN.md#L60).

- [P3] Serialize the parsed layer ID in the JSON report — C:/Dev/scratch/AetherStrand-v2/tools/parity/V2LookRender.cs:282-283
  `SC_V2_ONLY_LAYER=00` and `SC_V2_ONLY_LAYER=+0` both parse as layer `0` and render successfully, but writing the original string as a JSON number makes the entire `_look.json` report invalid. Parse the value once and use its invariant integer representation for both `onlyLayer` and the output tag.
