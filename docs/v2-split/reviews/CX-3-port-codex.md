# Codex review of d84173b (CX-3 binary64 port, landed by Claude)

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit d84173b` (2026-11-30). Raw output, unedited.

The shipped preset passes the standalone parity harness, but `d84173b` alone breaks Unity compilation. Follow-up `1e1ff21` fixes both build blockers but leaves the omitted-taper regression.

Full review comments:

- [P1] Use a valid Unity GUID for the double-math script — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandDoubleMath.cs.meta:2-2
  `AetherStrandDoubleMath.cs.meta` has a 33-digit GUID, but Unity requires 32 hex digits. Unity ignores the script on import, leaving the V2 runtime unable to resolve `Vector2d`, `Vector3d`, and `Mathd`. Replace the GUID with a valid, unique one. Follow-up `1e1ff21` already fixes this.

- [P1] Keep the bust-landmark sampler's surface vectors as Unity types — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpFields.cs:34-37
  Even after fixing the new script's GUID, Unity cannot compile `AetherStrandScalpSampler`. It shares `ScalpSurfacePoint` and still uses its fields as `Vector3`, including `Vector3 down = -surf.TangentV`; `Vector3d` supports neither unary negation nor implicit conversion back to `Vector3`. Give the sampler its own float-based surface type so its math stays unchanged, as follow-up `1e1ff21` does.

- [P2] Preserve ribbon taper defaults when preset fields are omitted — C:/Dev/scratch/AetherStrand-v2/unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs:1223-1224
  When preset JSON omits `rootTaper` or `tipTaper`, the non-nullable style fields supply zero, which the compiler now passes as an explicit taper. The old C# mesher applied a default, and the TS mesher still does for omitted values. This collapses the root row or makes the tip effectively zero-width in Unity and breaks the [CX-3 vertex parity requirement](docs/v2-split/PLAN.md#L52). Resolve omitted values at load time while preserving explicitly authored zeroes.
