# AetherStrand — Active Development Status

**Active unified branch:** `dev/aetherstrand-v3` (worktree: `C:/Dev/scratch/AetherStrand-mesh-to-guides`)
**Primary developer:** Antigravity (Claude Code is backup only)

## Branch Consolidation Summary

`dev/aetherstrand-v3` unifies all completed Track 1a, Track 1b, and Track 2 work into one branch:

- **`agy/urp-v3-shaders` (`76bc411`, pushed to origin):** Track 1b (`AET-68`, **Done**) — opt-in Unity 6 URP V3 card shader (`_AS_HAIR_V3`) and PBR stubble scalp-fade shader (`_AS_SCALPFADE_V3`), calibrated brightness/sheen, 0 compile errors/warnings, `SRPBatcherCompatibilityCode = 0`, 1080p standalone player `0.24–0.31 ms` GPU on RTX 5070.
- **`claude/mesh-to-guides` (`69eb596`, pushed to origin):** Track 2 (`AET-69`, **In Progress**) — Phase 2 importer polish (M1–M5), promoted triangle budget (`140.8k` natural / `69.8k` fade), and opt-in `--skin-fade` continuous barber taper.
- **`dev/live-viewer` (`b5ed302`, merged into `dev/aetherstrand-v3` at `095bc2a`):** Live Viewer, Track 1a `tools/card-atlas3/` (`atlas3-hybrid`), and seamless PBR stubble fade GLSL. `THIRD_PARTY_NOTICES.md` unified cleanly with all AnyHair (`cd15edd`) and HairDeck (`2f954d5`) Apache-2.0 entries.
- **`codex/guide-fit`:** Strict ancestor of `dev/aetherstrand-v3` (0 unique commits behind).
- **`codex/mullet-training-reference`:** Untouched and local-only (never pushed).

## Unity Verification Harness

- `C:/Dev/scratch/aetherstrand-test` (Unity `6000.6.5f1`, URP Forward+) is protected by a local-only Git repository (no remote) with standard Unity ignores + `Packages/com.aetherstrand.sculptedhair/` (junction to this worktree) and `Assets/Track1bMaps/` ignored.

## Next Milestone

- **Track 2 (`AET-69`) Phase 2 — Multi-Style Generalization:** Validate and generalize `tools/mesh-to-guides/` across 3 new hairstyles (swept-back medium cut, chin/shoulder bob exercising `HairV2Tips_URP`, and tight textured crop with `--fade-cut`).
