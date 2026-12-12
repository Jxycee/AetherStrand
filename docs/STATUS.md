# AetherStrand — Active Development Status

**Active unified branch:** `dev/aetherstrand-v3` (canonical standalone repo: `C:/Dev/AetherStrand`)
**Primary developer:** Antigravity (Claude Code is backup only)

## Branch & Workspace Consolidation Summary

`dev/aetherstrand-v3` unifies all completed Track 1a, Track 1b, Track 2, P0/P1 optimization, and packed-v1 highlight stability work in a single self-contained Git repository at `C:/Dev/AetherStrand` (zero cross-worktree junctions; self-contained `node_modules/` and local-only gitignored `work/`):

- **`agy/urp-v3-shaders` (`76bc411`, pushed to origin):** Track 1b (`AET-68`, **Done**) — opt-in Unity 6 URP V3 card shader (`_AS_HAIR_V3`) and PBR stubble scalp-fade shader (`_AS_SCALPFADE_V3`), calibrated brightness/sheen, 0 compile errors/warnings, `SRPBatcherCompatibilityCode = 0`, 1080p standalone player `0.24–0.31 ms` GPU on RTX 5070.
- **`claude/mesh-to-guides` (`69eb596`, pushed to origin):** Track 2 (`AET-69`, **In Progress**) — Phase 2 importer polish (M1–M5) and opt-in `--skin-fade` continuous barber taper.
- **`dev/live-viewer` (`b5ed302`, merged into `dev/aetherstrand-v3` at `095bc2a`):** Live Viewer, Track 1a `tools/card-atlas3/` (`atlas3-hybrid`), and seamless PBR stubble fade GLSL. `THIRD_PARTY_NOTICES.md` unified cleanly with all AnyHair (`cd15edd`) and HairDeck (`2f954d5`) Apache-2.0 entries.
- **`codex/guide-fit`:** Strict ancestor of `dev/aetherstrand-v3` (0 unique commits behind).
- **`codex/mullet-training-reference`:** Untouched and local-only in `C:/Dev/scratch/AetherStrand` (never pushed, not copied to `C:/Dev/AetherStrand`).
- **Scratch cleanup:** Removed `C:/Dev/scratch/AetherStrand-hp2` and `C:/Dev/scratch/AetherStrand-live-viewer`. Held `C:/Dev/scratch/AetherStrand`, `AetherStrand-v2*`, `AetherStrand-codex`, `aetherstrand-physics-test`, and `aetherstrand-test` intact. `C:/Dev/scratch/AetherStrand-mesh-to-guides` is safe to remove once the IDE switches workspace root to `C:/Dev/AetherStrand`.

## Unity Verification Harness

- `C:/Dev/scratch/aetherstrand-test` (Unity `6000.6.5f1`, URP Forward+, 4× MSAA + A2C + Tips) is protected by a local-only Git repository (no remote) with `Packages/com.aetherstrand.sculptedhair` junctioned directly to `C:/Dev/AetherStrand/unity-plugin/com.aetherstrand.sculptedhair`.

## Track 2 (`AET-69`) Phase 2 — Promoted P1 Cost-Optimized Presets

- **Opt-in generalization flags** in `tools/mesh-to-guides/` (`--crown-reg`, `--yaw-override`, `--drape-long`, `--long-reach`, `--recess-scalp-fade`, `--soft-hairline`, `--fade-density-mq17`, `--fade-blend`, `--sdf-clear`, `--part-u`, smart `--mode auto`).
- **One-command importer:** `tools/mesh-to-guides/import_hair.py` (post-registration 16/16 yaw-invariant `--style auto`, auto-decimation via Blender 5.2, exact compiled counts sourced from `validateLockGuides.ts`, `M5_BUDGET_ARGS` with `--samples-per-span 2`).
- **Promoted presets in `tools/mesh-to-guides/out/` (exact compiled `mesh.indices.length / 3` counts, verified 100% identical between TS and Unity C#):**
  - `TracedMessyQuiffP1` (frozen baseline): `265` guides, `222,440` tris (`160,266` verts, `1,253` cards), `rawInside=0`, `maxTip=4.66 mm`
  - `TracedMessyQuiffP2`: `410` guides, `140,774` tris (`105,464` verts, `1,169` cards), `rawInside=0`, `maxTip=2.21 mm`
  - `TracedMessyQuiffFadeP2` (promoted flush `FadeV5_flush_u0_sps2`): `197` guides, `54,324` tris (`42,788` verts, `743` cards, `-22.1%` vs prior `69,768`), `rawInside=0`, `maxTip=1.26 mm`, `uncovered=4.39%`
  - `Style2PartedMedium`: `352` guides (0 temple leaks), `72,636` tris (`55,578` verts, `923` cards, `-33.1%` vs `108,564`), `rawInside=0`, `maxTip=1.26 mm`, `uncovered=0.70%`
  - `Style3LayeredBob`: `375` guides (0 temple leaks), `85,524` tris (`63,558` verts, `985` cards, `-42.0%` vs `147,336`), `rawInside=0`, `maxTip=1.47 mm`, `uncovered=0.09%`
  - `Style4TexturedCrop`: `163` guides (22 feathered hairline locks), `46,404` tris (`36,594` verts, `637` cards, `-50.6%` vs `93,906`), `rawInside=0`, `maxTip=1.81 mm`, `uncovered=3.25%`

## Opt-In V3 Packed Highlight Controls (`packed-v1`)

- **Baker (`tools/card-atlas3/bake.py`):** Default-off `--variant hybrid-packed` / `--pack-highlights` writes `work/atlas3/hybrid-packed/` using the frozen 256×4 LUT (SHA-256 `db99f350411b689db840271b13b9e6bbe61c913da79b329c0757758da70d309a`). Preserves `Color.RA`, `Data.GBA`, and `Normal.RGBA` byte-identically across all 4,194,304 pixels while packing `Data.R` (linear primary jitter), `Color.G` (sRGB secondary jitter), and `Color.B` (binary sparkle source, GPU-filtered continuously).
- **Live Viewer (`tools/live-viewer/`):** Added `atlas3-hybrid-packed` allowlist + fail-closed `report.json` version validation (`validateAtlas3Variant`) and opt-in `cardShading` modes `v3` (A: legacy raw + hash), `v3-srgb` (B: sRGB color control + hash), and `v3-packed` (C: sRGB + `packed-v1`, zero hash, same 3 fetches). Mismatched atlas/shader pairs fail closed (`rc=4`).
- **Live Viewer GPU A/B/C verification (RTX 5070 WebGL2, 1024px, 9× aniso, `work/live-viewer/captures/abc-motion/`):**
  - 0 differing `id`/`silhouette` pixels between B (`v3-srgb`) and C (`v3-packed`) across all 10 cases.
  - Static A→B (sRGB color pipeline shift alone): `+0.17` to `+0.55` levels/255.
  - Static B→C mean brightness shift: `-0.056` to `+0.079` levels/255 (well within `<= 1.0`).
  - Subpixel `1/16 px` interior motion change (B → C): X `-52.6%` to `-77.0%`, Y **`-66.1%` to `-88.4%`** (p95 dropped from `5.86–7.35` to `1.21–1.93`).
  - 4× vs 9× anisotropy on C: static delta `0.042–0.082` levels/255 (practically identical; 4× recommended for lower cost).
- **Unity 6 URP V3 sign-off pass (`6000.6.5f1`, URP Forward+, 4× MSAA + A2C + Tips, Aniso 4×, `work/unity-v3-signoff/`):**
  - `AetherStrand/HairV2_URP`, `AetherStrand/HairV2Tips_URP`, and `AetherStrand/ScalpFadeV2_URP`: **0 errors, 0 warnings, `SRPBatcherCompatibilityCode = 0`** (`_AS_HAIR_V3_PACKED` opt-in keyword added to `HairCore` and `HairTips`, default OFF, same 3 texture reads, zero CBUFFER changes).
  - P0-4 component test (`AetherStrandV3PackedVerificationTests`): **PASS** (`TriangleCount` exact via `GetIndexCount(subMesh)`, `SupportsLiveRecompile=false`, `SupportsL1ShBake=false`; note 2 Unity 6.6 CS0618 deprecation warnings on `FindFirstObjectByType`/`FindObjectsSortMode` in `AetherStrandStudioOverlay.cs`, zero errors).
  - Real Unity URP `1/16 px` subpixel motion (legacy vs packed, 2×2 downsampled): Parted Medium `p95 2.0 -> 1.0` (`-50%`), Layered Bob `p95 2.28 -> 1.21` X / `2.0 -> 1.0` Y (`-47%` / `-50%`).

## Verification Gates & Known Items

- **Passed:** `validateLockGuides` (0 errors, `rawInside=0`, all 6 presets `maxTip <= 15 mm`), `compare.mjs` TS/C# parity PASS on all 4 promoted presets, `V2MathTests` 7/7 PASS, `authorGuides.test.ts` 10/10 PASS, Live Viewer `tsc` 0 errors & tests 41/41 PASS (3 local `guide-fit` skips), `TracedMessyQuiffP1.layout.json` 100% byte-identical, Unity 6 URP sign-off PASS (1 single Unity run).
- **Visual note from Unity renders (`work/unity-v3-signoff/sheet_all_promoted_urp.png`):** `Style2PartedMedium`, `Style4TexturedCrop`, `TracedMessyQuiffFadeP2`, `TracedMessyQuiffP2`, and `MQ17` look clean across all views (including pale Parted Medium & pale Bob). `Style3LayeredBob` (`85.5k` tris, `under_strands=0`) shows minor narrow vertical crown gaps on the side/back silhouette — candidate for restoring `--under-strands 1` (~102k tris) if Jaycee prefers fuller back/side coverage over the extra 17k savings.
- **Blocked (pre-tool hook):** `src/v2/cardLod.test.ts` remains guarded by the `src/v2/**` frozen-zone hook (exact `49b8a4f` fixture patch verified ready if Jaycee lifts the hook).
- **Git push:** Local commits only on `C:/Dev/AetherStrand` (`dev/aetherstrand-v3`); no `git push` executed (awaiting Jaycee sign-off).

## Next Milestone

- Jaycee review of Live Viewer A/B/C sheets (`work/live-viewer/captures/abc-motion/`) and Unity 6 URP V3 sign-off sheets (`work/unity-v3-signoff/sheet_*.png`), decision on Bob's `--under-strands 0` vs `1`, and explicit `git push` sign-off for `dev/aetherstrand-v3`.
