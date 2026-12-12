# AetherStrand — Workspace Rules

Antigravity is primary developer; Claude Code is backup only. Keep changes clean-room, opt-in, and parity-locked across web TS (`src/v2/`) and Unity C# (`unity-plugin/.../Runtime/V2/`).

## 1. Frozen Zones & Worktree Boundaries
- **Frozen (explicit Jaycee approval required before editing):**
  - `tools/scorer/**` (`scorer/stop2` @ `e9b37ce`: thresholds, references, anchors, cameras, canonical atlas, self-tests).
  - `src/v2/**` and `unity-plugin/**` (frozen this pass; Track 1b Unity shader waits for look sign-off).
  - Committed `mq02..mq20` layouts/presets and `TracedMessyQuiffP1`.
  - Un-gitted Unity projects (`C:/Dev/scratch/aetherstrand-test`, `C:/Dev/scratch/aetherstrand-physics-test`) — untouched until Track 1b.
- **Hands off other worktrees & stashes:**
  - Never touch `C:/Dev/scratch/AetherStrand-v2-cxledge` (3 uncommitted compiler files).
  - Never switch branch in `C:/Dev/scratch/AetherStrand-v2` (local `main` @ `bcc16d3`).
  - Never remove `C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2` (Live Viewer `contentRoot` & `aetherstrand-test` junction depend on it).
  - Never run bare `git stash pop` (`stash@{0}` is shared across all 12 worktrees).
- **Opt-in knobs:** New generator/importer flags must default off so `mq02..mq20` and P1 regenerate byte-identically.

## 2. Privacy, Git Push & Approvals
- **Local-only (NEVER commit, push, or upload to Drive):** `work/refs/**`, `work/fade-pack/**`, `work/atlas3/**`, `work/tripo-inputs/**`, `work/scorer/private-held-out/**`, `**/*_ref_sheet.png`, `.glb` binaries, and local `CLAUDE.md`.
- **Forbidden pushes:** **NEVER run `git push --all`** and **NEVER push `codex/mullet-training-reference`** (contains reference images).
- **Explicit Jaycee approval required before:** `git push`, merges, or PRs (branch by branch); spending Tripo/Qualia credits; installing/switching Node or packages; promoting a candidate atlas or re-freezing the scorer; unlocking frozen zones. Local commits in the active worktree need no extra approval.

## 3. Clean-Room IP & Attribution (`AET-35`)
- Exported code, shaders, presets, package IDs, and docs must be **100% IP-free** (no third-party game/character names). Never copy/bundle GPL (`BlenderGBHTool`, `Tuftwork`), Unity Companion License, or non-commercial ML assets.
- **One commit, one notice (Apache-2.0 / MIT):** Every port lands in the same commit with a `THIRD_PARTY_NOTICES.md` entry (repo, SHA, licence, files taken, changes) and `LICENSES/Apache-2.0.txt`. Ported Apache-2.0 files keep upstream copyright + `"Modified by AetherStrand"` (§4b).

## 4. Zero-Unity Look-Dev & Verification Gates
- **Live Viewer first:** Run on `127.0.0.1` with `#e8e2d8` background (never edit `rig_studio.json`). Inspect 6-view, light silhouette, close-ups, and ID sheet (`id_overlay.py query`) pixel-first before editing; never judge fixes from metrics/code alone.
- **Unity only on explicit sign-off:** Max 1 Unity process, verify package junction first, max 2 runs/checkpoint. Never fabricate Unity runs or scorer checks (state `"not compiled"` / `"not rendered"` / `"not run"`).
- **Required gates:** `validateLockGuides` (0 errors; uniform `ctl` per lock on messy-quiff layouts, `AET-64`), TS/C# parity (`compare.mjs` + `V2MathTests`), **0-px `silhouette`/`id` regression** on the canonical atlas, and keep `UV0.w` free of prism-seam flags (`tools/scorer/raster.ts` interpolates it). Jaycee owns style acceptance.

## 5. Operating Mode & Session Continuity
- **Source of truth:** Read `docs/STATUS.md` (active branch, completed gates) and `docs/ROADMAP.md` (Phases 1–4) at session start.
- **Roles:** Neon (Antigravity) is the primary autonomous Technical Lead & Visual Director; Claude Code (`claude -p`, read-only) is backup consultant only (single-writer rule).
- **Swarming:** Parallel Hydrogen workers operate only on isolated tasks in separate `work/` subfolders (zero repo/git edits, zero concurrent Live Viewer launches); Neon audits all outputs and runs sequential Live Viewer / Unity checks.
- **Handoff:** Always update `docs/STATUS.md` before closing a milestone so fresh sessions boot cleanly with zero context loss.
