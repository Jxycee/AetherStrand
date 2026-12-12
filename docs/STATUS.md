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

## Track 2 (`AET-69`) Phase 2 — Multi-Style Generalization & Micro-Polish

- **Opt-in generalization flags** in `tools/mesh-to-guides/` (`--crown-reg`, `--yaw-override`, `--drape-long`, `--long-reach`, `--recess-scalp-fade`, `--soft-hairline`, `--fade-density-mq17`, smart `--mode auto`).
- **One-command importer:** `tools/mesh-to-guides/import_hair.py` (with auto-decimation via Blender 5.2 + archetype presets `quiff`, `fade-crop`, `parted-medium`, `layered-bob`).
- **Promoted presets in `tools/mesh-to-guides/out/`:**
  - `Style2PartedMedium` (`361` guides, `~30,780` tris, `rawInside=0`, `uncovered=0.96%`, `mean4 IoU=0.8116`)
  - `Style3LayeredBob` (`359` guides, `~50,814` tris, `rawInside=0`, `uncovered=0.35%`, `mean4 IoU=0.7495`)
  - `Style4TexturedCrop` (`140` guides, `~11,124` tris, `rawInside=0`, `uncovered=3.91%`, `mean4 IoU=0.7252`)
- **Verification gates:** `validateLockGuides` 0 errors (`rawInside=0`), TS/C# `compare.mjs` PASS on all 3 promoted presets, `V2MathTests` 7/7 PASS, `authorGuides.test.ts` 9/9 PASS, `TracedMessyQuiffP1.layout.json` 100% byte-identical, `mq02..mq20` untouched.
- **Pending A/B sign-off:** `work/mesh-to-guides/phase2/TracedMessyQuiffFadeP2V3.json` (with `--soft-hairline --fade-density-mq17`, `147` guides, `rawInside=0`, `mean4 IoU=0.7149`) is staged awaiting Jaycee's A/B sign-off before updating the committed `TracedMessyQuiffFadeP2`.

## Next Milestone

- **Unity 6 URP V3 sign-off pass** on the promoted presets (`Style2PartedMedium`, `Style3LayeredBob`, `Style4TexturedCrop`) in `C:/Dev/scratch/aetherstrand-test`.
