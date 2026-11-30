# CX-3 ribbon-style keys by JSON structure (2829f8d) — Codex review

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit 2829f8d` (2026-11-30). Raw output, unedited except console encoding repaired.

The patch handles nested metadata inside the real ribbon-style object, but it can now select an unrelated nested object and overwrite authored values, breaking TypeScript/C# parity.

Review comment:

- [P2] Scope the ribbon-style lookup to the preset root — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandPresetV2Json.cs:51-52
  If a preset has `metadata.ribbonStyle` before its top-level `ribbonStyle`, and the metadata copy contains a child object, the new regex selects the metadata copy where the old regex skipped it. `FromJson` then uses the metadata keys to decide which defaults to apply, so it can overwrite authored values such as `tipTaper: 0` while TypeScript preserves them. Locate `ribbonStyle` as a direct property of the preset root before scanning its keys, and cover this ordering in the [CX-3 parity harness](docs/v2-split/PLAN.md#L52).
