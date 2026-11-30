# Codex review of 17ec054 (CL-1 InnerMass review fixes)

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit 17ec054` (2026-11-30). Raw output, unedited.

The new width cap still emits InnerMass vertices into narrow fade zones, as reproduced in the TypeScript compiler. Layer-only diagnostics can also silently overwrite full-look results.

Full review comments:

- [P2] Stop InnerMass width at the first zone exit — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1141-1149
  A width probe can cross a narrow fade strip and re-enter the main-lock zone before reaching full width. The full-width endpoint then passes, but the emitted, tapered edge can land inside the strip. In the TypeScript compiler, setting the shipped preset’s first length-grid column to `0.06` with the logged InnerMass settings left every centerline point in-zone but emitted 16 vertices in the fade zone. Bracket the first exit from the centerline along each side before bisecting, and mirror the fix in C#.

- [P3] Separate layer-only results from full-look results — C:/Dev/scratch/AetherStrand-v2/tools/parity/V2LookRender.cs:203-206
  Running with `SC_V2_ONLY_LAYER` and leaving `SC_V2_TAG` unchanged overwrites the full-look images and report with layer-only coverage, while the JSON still reports full-mesh counts and never records the selected layer. The look-sheet script loads images by tag, so the diagnostic can silently replace the [CL-1 comparison](docs/v2-split/PLAN.md#L60). Give isolated runs a layer-specific output tag and record the selected layer in the report.
