# CX-3 omitted ribbon-style tapers

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit 8bb869f` (2026-11-30). Raw output, unedited except console encoding repaired.

The patch resolves omitted values in flat ribbon-style objects, but it can silently overwrite authored values when the object contains nested metadata, breaking TS/C# parity.

Review comment:

- [P2] Detect omitted ribbon fields using JSON structure — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandPresetV2Json.cs:21-21
  If a preset adds a nested `metadata` object inside `ribbonStyle`, the regex fails to match the entire style block. The loader then treats all three fields as missing and overwrites explicitly authored tapers and scalp alignment, including zeroes. The TS compiler ignores the extra metadata and keeps the authored values, so the two compilers can produce different ribbon geometry. Check for direct keys on the top-level `ribbonStyle` object and add this case to the [CX-3 parity harness](docs/v2-split/PLAN.md#L52).
