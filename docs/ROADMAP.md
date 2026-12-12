# AetherStrand — Project Roadmap

Single source of strategic truth for all AetherStrand sessions on `dev/aetherstrand-v3`.

---

## Phase 1 — Unified V3 Core & URP Shaders (Done)

- **Branch consolidation:** Unified `dev/aetherstrand-v3` combining `agy/urp-v3-shaders` (`76bc411`), `claude/mesh-to-guides` (`69eb596`), `dev/live-viewer` (`b5ed302`), and `codex/guide-fit`, with a single clean `THIRD_PARTY_NOTICES.md` (AnyHair `cd15edd` + HairDeck `2f954d5`).
- **Track 1b (`AET-68`, Done):** Unity 6 URP V3 card shader (`_AS_HAIR_V3`) and PBR stubble scalp-fade shader (`_AS_SCALPFADE_V3`) signed off:
  - **0 errors, 0 warnings**, `SRPBatcherCompatibilityCode = 0` across `HairV2_URP`, `HairV2Tips_URP`, and `ScalpFadeV2_URP`.
  - Calibrated `mq-17` control luminance parity (`ratioSide = 0.895×`, `ratioBack = 1.500×`).
  - Standalone 1080p player benchmark (RTX 5070, D3D11, SRP Batcher ON): **0.24–0.31 ms GPU** (`6.94 ms` CPU / 144 Hz compositor pacing), well inside the `<= 16.6 ms` (60 FPS) budget.
- **Track 2 (`AET-69`, Phase 1 + Quiff Polish Done):** `TracedMessyQuiffP2` (`140,774` tris, 410 guides) and `TracedMessyQuiffFadeP2` (`69,768` tris, 147 guides, opt-in `--skin-fade` continuous barber taper) pass `validateLockGuides` (0 errors), TS/C# parity (`compare.mjs`), `V2MathTests` (7/7), and 24/24 frozen `mq` byte-identity.
- **Unity harness protection:** `C:/Dev/scratch/aetherstrand-test` (Unity `6000.6.5f1`) initialized under local-only Git (`main` @ `6adae87`, no remote).

---

## Phase 2 — Multi-Style Generalization & Micro-Polish (`AET-69` — Current)

1. **Stress-test unmodified `mesh_to_guides.py` on 3 distinct Tripo archetypes:**
   - `style2_parted_medium`: swept-back / parted medium-length cut.
   - `style3_layered_bob`: chin/shoulder-length layered bob (specifically exercising hanging length, gravity drape, and `HairV2Tips_URP` soft tips).
   - `style4_textured_crop`: tight textured crop with `--fade-cut` / `--skin-fade`.
2. **Generalize shared importer bottlenecks:**
   - Fix structural bottlenecks in `tools/mesh-to-guides/` cleanly and opt-in without regressing `TracedMessyQuiffP2`, `TracedMessyQuiffFadeP2`, `TracedMessyQuiffP1`, or frozen `mq02..mq20` (all 24 layouts must remain byte-identical).
3. **Phase 1 visual micro-polish carry-overs:**
   - Soften the ruler-straight forehead hairline edge on traced presets.
   - Match `--fade-cut` upper-fade density to `mq-17`.
4. **Unity 6 URP V3 sign-off pass:**
   - Run one Unity 6 URP V3 verification & A/B render pass across all 4 styles (`TracedMessyQuiffP2/FadeP2` + `style2`–`style4`).

---

## Phase 3 — Real Game Readiness

1. **Card LODs (`AET-66`):**
   - Automatic `LOD0` (~120–140k tris) → `LOD1` (~40–50k tris) → `LOD2` (~15–20k tris) with zero scalp blow-out and verified silhouette continuity.
2. **Multi-Color & Real Forward+ Lighting:**
   - Stress-test blonde, auburn, silver/white, and jet-black hair under realistic warm/cool multi-light Forward+ game scenes (catching alpha-cutoff, rim, and specular flaws that dark brown hides).
3. **Animation & Motion:**
   - Test on an animated Tobin rig (head turns, walk/run, idle) checking skinning weights, ear/neck/collar clipping, and lightweight vertex-shader wind / secondary sway.
4. **Second Character Head Fit:**
   - Fit converted hairstyles onto a second character head (e.g., Wren/Pip or a standard Humanoid) to verify `AetherStrandHeadFit` registration and `ScalpFade` UV mapping are not hardcoded to Tobin.

---

## Phase 4 — Productization & After-Features (Parked Until Phases 2–3 Pass)

- **One-click Unity Editor workflow window:** Preset import, color/roughness/fade controls, LOD preview, and mesh-to-guides trigger inside the Unity 6 UPM package.
- **Fused-head Tripo character hair replacement:** Stripping baked hair off full character meshes + scalp rebuild — explicitly parked as an after-feature until Phases 2–3 pass.
