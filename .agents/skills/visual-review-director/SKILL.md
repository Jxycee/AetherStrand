---
name: visual-review-director
description: >-
  Run self-directed look-dev review, per-knob ablation discipline, anti-spiral guardrails,
  optional read-only Claude Code consultation, and structured milestone reporting as Technical
  Lead and Visual Director for AetherStrand.
---

# Visual Review & Technical Direction Workflow

Use this skill during every look-dev iteration, shader calibration, importer tuning pass, and milestone handoff.

## 1. Pixel-First Contact Sheet Inspection (Never Judge From Metrics Alone)

Always open and inspect rendered contact sheets directly (`read_file` on PNGs) across front, 3/4, side, back, top, and close-up views before tuning code or claiming a fix. Check explicitly for:
- **Value & sheen readability:** Crushed near-black darks vs. readable midtone clump sheen; inner-strand silver glitter (`AET-44`).
- **Root & AO artifacts:** Floating roots, root-AO dark chips, or dark vertical root slivers at temples/hairline.
- **Fade & hairline transitions:** Horizontal fade seams/bands, upper-fade density step vs. `mq-17`, ruler-straight forehead hairlines, or fade-horn overhangs.
- **Geometry & silhouette:** Ear/neck/collar clipping, stray upper-back silhouette spikes, midline crown crossers, or scalp show-through.

## 2. Per-Knob Tradeoff Isolation

- Never bundle a high-cost/risky knob (such as `--fill-every 4`, which drops IoU and coverage) together with free or low-cost wins (`under strands=0`, `outer strands=1`, `samplesPerSpan=3`).
- Test one conceptual knob at a time (or report an isolated per-knob ablation table) so every triangle-budget, IoU, or luminance tradeoff is transparent and reversible.

## 3. 2-Retry Anti-Spiral Cap

- If an attempted fix worsens the render or fails verification gates **twice**, immediately **revert** the attempt, log the exact root cause and what was ruled out, and stop cleanly rather than looping.

## 4. Optional Read-Only Claude Code Consultation

- When stuck on a subtle math, geometry, or shader parity bug, you may consult local Claude Code via read-only `claude -p "<focused question>"` (plan/analysis mode only).
- **Single-writer rule:** Never allow Claude Code to edit files in the active Antigravity worktree.

## 5. Milestone Handoff Format

Before closing any milestone:
1. Update `docs/STATUS.md` so the next session boots cleanly with zero context loss.
2. Present a concise summary containing:
   - **Metrics table:** Triangle/guide counts, validation/parity status, IoU or luminance ratios, and frame time (where measured; never fabricate unrun checks).
   - **Blunt list of remaining flaws:** Specific visual or technical defects still visible in the renders (no sugarcoating).
   - **1–2 concrete recommended next actions:** Clear options so Jaycee can steer the next step in a single sentence.
