# AetherStrand — Active Development Status

**Active unified branch:** `dev/aetherstrand-v3` (canonical standalone repo: `C:/Dev/AetherStrand`)
**Primary developer:** Antigravity (Claude Code is backup only)

## Branch Consolidation Summary

`dev/aetherstrand-v3` unifies all completed Track 1a, Track 1b, and Track 2 work into one branch:

- **`agy/urp-v3-shaders` (`76bc411`, pushed to origin):** Track 1b (`AET-68`, **Done**) — opt-in Unity 6 URP V3 card shader (`_AS_HAIR_V3`) and PBR stubble scalp-fade shader (`_AS_SCALPFADE_V3`), calibrated brightness/sheen, 0 compile errors/warnings, `SRPBatcherCompatibilityCode = 0`, 1080p standalone player `0.24–0.31 ms` GPU on RTX 5070.
- **`claude/mesh-to-guides` (`69eb596`, pushed to origin):** Track 2 (`AET-69`, **In Progress**) — Phase 2 importer polish (M1–M5), promoted triangle budget (`140,774` natural / `69,768` fade), and opt-in `--skin-fade` continuous barber taper.
- **`dev/live-viewer` (`b5ed302`, merged into `dev/aetherstrand-v3` at `095bc2a`):** Live Viewer, Track 1a `tools/card-atlas3/` (`atlas3-hybrid`), and seamless PBR stubble fade GLSL. `THIRD_PARTY_NOTICES.md` unified cleanly with all AnyHair (`cd15edd`) and HairDeck (`2f954d5`) Apache-2.0 entries.
- **`codex/guide-fit`:** Strict ancestor of `dev/aetherstrand-v3` (0 unique commits behind).
- **`codex/mullet-training-reference`:** Untouched and local-only in `C:/Dev/scratch/AetherStrand` (never pushed, not copied to `C:/Dev/AetherStrand`).

## Unity Verification Harness

- `C:/Dev/scratch/aetherstrand-test` (Unity `6000.6.5f1`, URP Forward+) is protected by a local-only Git repository (no remote) with standard Unity ignores + `Packages/com.aetherstrand.sculptedhair/` and `Assets/Track1bMaps/` ignored.

## Track 2 (`AET-69`) Phase 2 — Multi-Style Generalization & P0 Optimization Pass

- **Opt-in generalization flags** in `tools/mesh-to-guides/` (`--crown-reg`, `--yaw-override`, `--drape-long`, `--long-reach`, `--recess-scalp-fade`, `--soft-hairline`, `--fade-density-mq17`, `--fade-blend`, `--sdf-clear`, `--part-u`, smart `--mode auto`).
- **One-command importer:** `tools/mesh-to-guides/import_hair.py` (with post-registration yaw-invariant `--style auto`, auto-decimation via Blender 5.2, and exact compiled counts sourced from `validateLockGuides.ts`).
- **Promoted presets in `tools/mesh-to-guides/out/` (exact compiled `mesh.indices.length / 3` counts):**
  - `TracedMessyQuiffP1`: `265` guides, `222,440` tris (`160,266` verts, `1,253` cards), `rawInside=0`, `maxTip=4.66 mm`
  - `TracedMessyQuiffP2`: `410` guides, `140,774` tris (`105,464` verts, `1,169` cards), `rawInside=0`, `maxTip=2.21 mm`
  - `TracedMessyQuiffFadeP2`: `147` guides, `69,768` tris (`53,368` verts, `614` cards), `rawInside=0`, `maxTip=2.33 mm`
  - `Style2PartedMedium`: `352` guides (0 temple leaks), `108,564` tris (`81,498` verts, `923` cards), `rawInside=0`, `maxTip=1.35 mm`, `uncovered=0.70%`
  - `Style3LayeredBob`: `375` guides (0 temple leaks), `147,336` tris (`106,698` verts, `1,105` cards), `rawInside=0`, `maxTip=1.41 mm`, `uncovered=0.09%`
  - `Style4TexturedCrop`: `163` guides (22 feathered hairline locks), `93,906` tris (`70,728` verts, `787` cards), `rawInside=0`, `maxTip=1.60 mm`, `uncovered=3.25%`
- **Verification gates:** `validateLockGuides` 0 errors (`rawInside=0`, all 6 presets `maxTip <= 15 mm`), TS/C# `compare.mjs` PASS on all 3 promoted presets, `V2MathTests` 7/7 PASS, `authorGuides.test.ts` 10/10 PASS, Live Viewer tests 40/40 PASS (3 local `guide-fit` skips), 0-px canonical `silhouette`/`id` drift after `look.ts` V3 alignment, `TracedMessyQuiffP1.layout.json` 100% byte-identical, 24/24 `mq` layouts byte-identical.
- **Pending A/B sign-off (staged under `work/mesh-to-guides/p1/` & `work/live-viewer/captures/`):**
  - `FadeV5_flush` (`110,646` tris, `maxTip=1.29 mm`, `rawInside=0`, `uncovered=4.31%`) and `FadeV5_flush_u0_sps2` (`54,324` tris, `-50.9%`, `maxTip=1.26 mm`, `rawInside=0`, `uncovered=4.39%`) vs committed `TracedMessyQuiffFadeP2` (`69,768` tris).
  - Isolated cost ablations: `samplesPerSpan: 3 -> 2` (`-33.1%` to `-49.9%` tris, `0` inside, `~1.5` levels mean pixel diff) and `under_strands = 0` (`-13.2%` to `-26.4%` tris, `0.00%` coverage loss).
- **Blocked (pre-tool hook):** `src/v2/cardLod.test.ts` remains guarded by the `src/v2/**` frozen-zone hook (exact historical `49b8a4f` fixture patch verified ready).
- **Unity:** Not compiled, not rendered (awaiting Jaycee sign-off).

## Next Milestone

- Jaycee A/B review of Live Viewer sheets (`p1-fade-v5-flush`, `p1-fade-v5-reduced`, `p1-med-sps2`, `p1-bob-reduced`, `p1-crop-hairline-v2`, `p1-crop-reduced`), promotion sign-off, and safe cleanup of `C:/Dev/scratch/AetherStrand*` worktrees before Unity 6 URP V3 sign-off pass.
