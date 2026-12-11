# Claude handoff notes (2026-12-11)

State of this PC when primary development moved from Claude Code to Antigravity. This repo is public: no secrets here.

## Repos and worktrees

One git repo, `C:/Dev/scratch/AetherStrand`, with 12 linked worktrees. All share one stash list.

| Path | Branch | SHA | Uncommitted |
|---|---|---|---|
| `C:/Dev/scratch/AetherStrand-mesh-to-guides` | `claude/mesh-to-guides` | `b41c217` + this file | none |
| `C:/Users/jayce/.codex/worktrees/guide-fit/AetherStrand-v2` | `codex/guide-fit` | `07f3d82` | 2 untracked preview PNGs |
| `C:/Dev/scratch/AetherStrand-live-viewer` | `dev/live-viewer` | `b5ed302` | `package-lock.json` untracked |
| `C:/Dev/scratch/AetherStrand-v2` | `main` (72 behind, on purpose) | `bcc16d3` | `CLAUDE.md`, `.claude/`, `docs/`, `tools/`, `work/` untracked |
| `C:/Dev/scratch/AetherStrand` | `claude/hair-shading-cards` | `799e461` | `package-lock.json`, `public/` untracked |
| `C:/Dev/scratch/AetherStrand-codex` | `collab/claude-codex` | `b040df0` | agent docs and tools untracked |
| `C:/Dev/scratch/AetherStrand-hp2` | `claude/hybrid-phase2-unity` | `ff72f74` | none |
| `C:/Dev/scratch/AetherStrand-v2-cx3` | `codex/cx3-precision` | `89fe5bb` | none |
| `C:/Dev/scratch/AetherStrand-v2-cxledge` | `codex/aet45-ledge` | `0c9e2c6` | **3 modified source files** (+55 lines, compiler TS/C#) |
| `C:/Users/jayce/.codex/worktrees/guide-authoring/AetherStrand-v2` | `codex/guide-authoring` | `88f15a0` | none |
| `C:/Users/jayce/.codex/worktrees/guide-m1/AetherStrand-v2` | `codex/guide-m1-real-head` | `429e8da` | none |
| `C:/Users/jayce/.codex/worktrees/guide-m1-baseline/AetherStrand-v2` | detached (= `scorer/stop2`) | `e9b37ce` | none |
| `C:/Users/jayce/.codex/worktrees/v2-scorer/AetherStrand-v2` | `codex/aet45-shape` | `19253bc` | none |

Separate clone: `C:/Dev/scratch/AetherStrand-v2-codex`, `codex-lane` @ `6b8d50f`, `.codex-wip-verify/` untracked. Its
`origin` is a local folder, not GitHub, and it holds two commits the main repo lacks.

Not in git at all: the Unity projects `C:/Dev/scratch/aetherstrand-test` and `aetherstrand-physics-test`.

**Stash:** one, `16fa4a0` `aet5-body-slide-refit-shelved-20261201` (on `v2/universal-hair-studio`). Leave it.

**Commits not on GitHub:** `codex/cx3-precision` `89fe5bb`; `v2/universal-hair-studio` `8a10165` (its content is already in
guide-fit as `97ea868`, except the prism seam mark below); `wip/v2-stale-index-47ac34d` `e628011`;
`codex/mullet-training-reference` `75dd777` (reference images: check before any push).
`codex/guide-fit` stays local by agreement, but its five newest commits are public as ancestors of `claude/mesh-to-guides`.

The fetch refspec covers only `main`, so `git branch -vv` hides ahead/behind. Compare with `git ls-remote --heads origin`.

## Gotchas not in CLAUDE.md

- Jaycee's rules are in `C:/Dev/scratch/AetherStrand-v2/CLAUDE.md`. That file stays local; never commit it.
- Every look render and sheet uses background `#e8e2d8`, not just the silhouette crop. `V2LookRender` defaults to it
  (`SC_V2_LOOK_BG=rig` gives the old charcoal). Don't edit `rig_studio.json`: parity tests use it.
- Messy-quiff layouts: use one control count (`ctl`) for every lock. Mixed counts kink children, because the clump
  modifier pairs points by index (AET-64). If a lock needs more points, raise `ctl`; don't reshape the layout to dodge it.
- A Bishop-step guard failure can just mean a tight curl with too few control points, not a frame flip.
- The prism-base seam mark (negative `UV0.w`) is held: the frozen `tools/scorer/raster.ts` interpolates `UV0.w`.
  Jaycee chose a separate channel, to do when lock highlights reach guide presets. Candidate: vertex colour RGB.
- The messy-quiff photo leads only for `UndercutMessyQuiffWip`. Other presets use the game-style reference.
- Commits inside a task's own worktree need no extra approval. Pushes, merges and PRs do.
- Drive: one file per name (trash the old one first). Titles lose a trailing `.txt` when converted to a Doc, and PNGs
  become empty Docs unless conversion is off.
- Live viewer: keep it on 127.0.0.1. Its `buildPack.ts` "dirty" flag counts untracked files on purpose.
- The viewer's `contentRoot` and `aetherstrand-test`'s package junction both point at the guide-fit worktree. Removing
  that worktree breaks both. `aetherstrand-physics-test`'s junction points into a `C:/Dev/SleepingCalamity` agent worktree.
- The guide-fit worktree has a `work/.unity-runner.lock` from 6 Dec.
- Two `src/v2/cardLod.test.ts` LOD0-hash tests fail on `claude/mesh-to-guides`. It changes nothing they read.

## Local-only files and runtimes

- Fade pack: `C:/Dev/scratch/AetherStrand-live-viewer/work/fade-pack/`
- Atlas3 maps: `C:/Dev/scratch/AetherStrand-live-viewer/work/atlas3/`
- Tripo meshes: `C:/Dev/scratch/AetherStrand-mesh-to-guides/work/tripo-inputs/` (phase 2 mesh:
  `pack2/models/tobin_hair_01_messy_quiff.glb`)
- Viewer config: `C:/Dev/scratch/AetherStrand-live-viewer/tools/live-viewer/viewer.local.json`
- Captures: `C:/Dev/scratch/AetherStrand-live-viewer/work/live-viewer/captures/<tag>/`
- Python: `C:/Python314/python.exe` (3.14.6, numpy 2.5.4, Pillow 13.0.0)
- Node: `C:/Program Files/nodejs/node.exe` is v26.3.0. **Node 22 is not installed**; the frozen scorer needs it.

## MCP servers used for AetherStrand

| Server | Transport | Shape |
|---|---|---|
| `tripo` | HTTP, OAuth | `https://msapi.tripo3d.ai/mcp` (generation spends credits: ask Jaycee first) |
| Linear, Google Drive, GitHub | claude.ai connectors | signed in through the Claude account; no local config to copy |

Antigravity's own config, `C:/Users/jayce/.gemini/config/`, already lists `tripo`, `github`, `linear` and `context7`.
No Google Drive server was found there. These connections were not tested.

## Merging `claude/mesh-to-guides` and `dev/live-viewer`

Tested with `git merge-tree` (`b41c217` + `b5ed302`): exactly one conflict, add/add in `THIRD_PARTY_NOTICES.md`.
`LICENSES/Apache-2.0.txt` is identical on both. To resolve:

1. Start from `dev/live-viewer`'s whole file. It has the fuller intro, the AnyHair painter entry and the HairDeck entry.
2. Keep one AnyHair section (same commit `cd15edd`). Add mesh-to-guides' "Taken" and "Changes" bullets to it as a
   second port, covering `anyhair_flow.py` and `shell_register.py`.
3. Drop mesh-to-guides' intro, including its "`dev/live-viewer` has its own copy" line.
