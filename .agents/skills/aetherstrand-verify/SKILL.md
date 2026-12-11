---
name: aetherstrand-verify
description: >-
  Run AetherStrand's verification, parity, lock-guide validation, layout regression, and
  viewer test checks before committing or handing off changes. Use after modifying any
  layout, preset, generator, mesh-to-guides code, or viewer code.
---

# AetherStrand Verification Suite

Run these checks from the active worktree root (`C:/Dev/scratch/AetherStrand-mesh-to-guides` unless noted). Never fabricate a check you did not execute.

## 1. TypeScript Lint & Authoring Tests

```powershell
npm run lint
node --import tsx --test tools/guide-authoring/authorGuides.test.ts
```

## 2. Lock-Guide Validation & Collision Audit

Run on every new or modified preset JSON (must report `0` errors; inspect `maxGuidePathTurn`, `maxGuideFrameTurn`, `rawInside`, `pushShare`):

```powershell
node --import tsx tools/v2-diagnostics/validateLockGuides.ts <preset.json> work/mesh-to-guides/<tag>-validate.json
```

For messy-quiff layouts, verify uniform control-point counts (`ctl`) across locks (`AET-64`).

## 3. TS / C# Parity (`compare.mjs`) & Unity-Free Math Tests

Build the C# mirror once per compiler/mirror change, then run parity on the target preset:

```powershell
dotnet build tools/parity/v2-mirror/V2Mirror.csproj --nologo -p:NuGetAudit=false
node node_modules/tsx/dist/cli.mjs tools/parity/v2-mirror/compare.mjs <preset.json>
dotnet run --project tools/v2-math-tests/V2MathTests.csproj -p:NuGetAudit=false
```

Expect `PASS` on `compare.mjs` and all `V2MathTests` green.

## 4. Byte-Identical Regeneration of Frozen Presets

Whenever `tools/guide-authoring/authorGuides.ts` or `tools/mesh-to-guides/` changes:
1. Re-run `authorGuides.ts` against frozen layouts (`mq02..mq20`, `TracedMessyQuiffP1.layout.json`) and confirm `git diff` is empty (0 bytes changed).
2. Re-run `mesh_to_guides.py` with P1 flags (all Phase 2 flags off) to verify `TracedMessyQuiffP1.layout.json` stays unchanged.

## 5. Live Viewer Verification (from `C:/Dev/scratch/AetherStrand-live-viewer`)

When touching viewer or atlas3 code:

```powershell
node --import tsx --test tools/live-viewer/test/*.test.ts
node node_modules/typescript/bin/tsc -p tools/live-viewer/tsconfig.json
```

For Track 1 / shading / atlas changes, confirm **0 differing pixels** on `silhouette` and `id` passes with the canonical atlas.

## 6. Known Baseline Quirks & Gated Checks

- **Node 22 / Frozen Scorer (`tools/scorer/run.mjs`):** Requires Node 22.15+ (22/24 line). This machine currently has Node `v26.3.0` only — do NOT install/switch Node without Jaycee's approval. Report `"frozen scorer guards not run (needs Node 22)"` unless run on Node 22.
- **Unity:** Do not compile or render in Unity unless explicitly signed off. Always state `"Unity: not compiled, not rendered"` when skipped.
- **Known unrelated failures on `claude/mesh-to-guides`:** Two `src/v2/cardLod.test.ts` LOD0-hash tests fail on this branch (`AET-66`; `claude/mesh-to-guides` does not modify the files they read); note this explicitly if running full `src/v2` unit tests.
