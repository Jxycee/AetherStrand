---
name: mesh-to-guides
description: >-
  Run, debug, and iterate on AetherStrand's Track 2 (AET-69) mesh-to-V2-guides importer
  in tools/mesh-to-guides/ on branch claude/mesh-to-guides. Use when converting Tripo H3.5
  or Blender hair meshes into V2 lock-guide layouts and presets, tuning Phase 2 polish flags,
  or diagnosing traced lock flaws.
---

# Mesh-to-V2-Guides Pipeline (Track 2, AET-69)

Converts a hair-only `.glb`/`.obj` (or bust fallback) in `work/tripo-inputs/` (gitignored) into a native AetherStrand V2 lock-guide layout consumed by `tools/guide-authoring/authorGuides.ts`.

## 1. Pipeline Stages & Module Map

Located in `tools/mesh-to-guides/`:
- `headFit.ts` — exports Tobin's fitted head mesh + scalp ellipsoid to `work/mesh-to-guides/head.json`.
- `mesh_io.py` / `decompressGlb.mjs` — reads `.glb`/`.obj`, welds vertices, samples base-colour texture.
- `shell_register.py` — primary registration for hollow hair-only shells (AnyHair `_front` face-opening port, Apache-2.0).
- `head_align.py` — bust fallback registration + scalp-UV / head-height queries.
- `anyhair_flow.py` — texture-groove structure tensor, curvature lines, opposite-layer-safe smoothing, crown geodesic root-to-tip sign, Taubin curve fairing (AnyHair Apache-2.0 port).
- `trace_guides.py` — outer-shell visibility (`build_shell`), streamline walking (`trace_all`), greedy area cover (`cover`).
- `head_size.py` — per-zone `--volume`, `--lay-sides`, fade transition (`lay_into_fade`), height clamps.
- `polish.py` — Phase 2 opt-in cleanup: `tucked_root`, `orient`, `prune`, `unroll`, `fill_gaps`, `temple_rows`, `feather_nape`.
- `mesh_to_guides.py` — orchestrator CLI emitting `*.layout.json`.

## 2. Standard Commands (Run from Worktree Root)

### Step A: Export Tobin Head Fit (Once per Head/Preset Update)
```powershell
node --import tsx tools/mesh-to-guides/headFit.ts unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutMessyQuiffMq20Wip.json work/mesh-to-guides/head.json
```

### Step B: Trace Layout (P2 Full Sides vs. P2 Fade Cut)

Phase 2 full sides (`TracedMessyQuiffP2`):
```powershell
python tools/mesh-to-guides/mesh_to_guides.py work/tripo-inputs/pack2/models/tobin_hair_01_messy_quiff.glb --head work/mesh-to-guides/head.json --fade-from tools/guide-authoring/layouts/undercut-messy-quiff-mq20.json --out tools/mesh-to-guides/out/TracedMessyQuiffP2.layout.json --preset-id TracedMessyQuiffP2 --name "Traced messy quiff P2" --guides 150 --fit 0.9 --fill-every 2 --smooth 140 --flip-hairline --hairline 18 --volume 1 1 .75 .9 --tuck --coherent --prune --lay-sides --gaps --feather
```

Phase 2 barber fade (`TracedMessyQuiffFadeP2` — swaps `--lay-sides --gaps --feather` for `--fade-cut`):
```powershell
python tools/mesh-to-guides/mesh_to_guides.py work/tripo-inputs/pack2/models/tobin_hair_01_messy_quiff.glb --head work/mesh-to-guides/head.json --fade-from tools/guide-authoring/layouts/undercut-messy-quiff-mq20.json --out tools/mesh-to-guides/out/TracedMessyQuiffFadeP2.layout.json --preset-id TracedMessyQuiffFadeP2 --name "Traced messy quiff fade P2" --guides 150 --fit 0.9 --fill-every 2 --smooth 140 --flip-hairline --hairline 18 --volume 1 1 .75 .9 --tuck --coherent --prune --fade-cut
```

### Step C: Author Preset JSON
```powershell
node --import tsx tools/guide-authoring/authorGuides.ts tools/mesh-to-guides/out/<Preset>.layout.json
```

### Step D: Capture & Verify
Run `live-viewer-capture` (`capture.ts`) and `aetherstrand-verify` (`validateLockGuides`, `compare.mjs`, `authorGuides.test.ts`).

## 3. Critical Invariants
- **Root seating:** The V2 compiler seats each root at `sdfMargin + layer * layerThickness` and shifts the entire lock by the difference. High layers (3–4) float roots off the scalp and expose dark square root chips; `--tuck` caps layers to `0..1` and runs roots along the scalp under upstream hair. Note: `validateLockGuides`'s `maxDisplacement` hides whole-lock root shifts—use `work/mesh-to-guides/t_seat.ts` to measure real root-anchor shifts (and remember `--fade-cut` uses `sdfMargin = 0.010`, while `--lay-sides` without `--fade-cut` uses `0.006`).
- **Opt-in flags only:** Every new CLI flag or polish stage must default off so `TracedMessyQuiffP1.layout.json` and all 24 existing layouts regenerate byte-for-byte identically.
- **Opt-in `authorGuides.ts` patches:** `tracedLocks`, `headSdfPatch`, `guideGenerationPatch`, `ribbonStylePatch` validate against known base-preset keys and must remain opt-in.
- **Over-ear collision:** `headSdfPatch` shrinks stand-in ear capsules and lowers `sdfMargin` to `0.006` ONLY when `lay_sides and not fade_cut`; fade cuts keep the template's collision and thin fade-cap cards via `ribbonStylePatch`.
- **Attribution & binaries:** Never commit `.glb` files in `work/tripo-inputs/`. Any new ported stage from AnyHair/open source must update `THIRD_PARTY_NOTICES.md` and keep Apache-2.0 §4b headers in the same commit.
