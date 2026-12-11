---
name: live-viewer-capture
description: >-
  Capture and inspect AetherStrand V2 hair renders, ID passes, light-background silhouettes,
  and close-ups in the Live Viewer (dev/live-viewer) without running Unity. Use when running
  headless look-dev captures, A/B comparisons, ID-pass pixel queries, or starting the local viewer.
---

# Live Viewer Capture & Pixel-First Critique

Use the Live Viewer (`C:/Dev/scratch/AetherStrand-live-viewer`, branch `dev/live-viewer`) for all zero-Unity look-dev. Never edit `tools/live-viewer/viewer.local.json` or expose `work/refs/**`.

## 1. Headless Capture (Track 2 / Cross-Worktree Preset)

If Playwright Chromium is still in Claude Desktop's MSIX cache (not yet in `%LOCALAPPDATA%\ms-playwright`), set `PLAYWRIGHT_BROWSERS_PATH` in the shell first:
```powershell
$env:PLAYWRIGHT_BROWSERS_PATH='C:\Users\jayce\AppData\Local\Packages\Claude_pzs8sxrjxfjjc\LocalCache\Local\ms-playwright'
```

From `C:/Dev/scratch/AetherStrand-mesh-to-guides`, use the bridge wrapper so `viewer.local.json` stays untouched while `contentRoot` points at this worktree:

```powershell
node --import tsx tools/mesh-to-guides/capture.ts C:/Dev/scratch/AetherStrand-live-viewer tools/mesh-to-guides/out/<Preset>.json <tag> --close --gpu
```

Defaults in `capture.ts`: `atlas=atlas3-hybrid`, `cardShading=v3`, `fadeMode=pbr`, full compile (never draft), served on `127.0.0.1` (ephemeral port from 5190/5290).

## 2. Headless Capture (Direct from Live Viewer Checkout)

From `C:/Dev/scratch/AetherStrand-live-viewer` (reads `contentRoot` from `viewer.local.json`, normally `codex/guide-fit`):

```powershell
node --import tsx tools/live-viewer/cli/capture.ts --preset <contentRoot-relative-preset.json> --tag <tag> --close --gpu
```

Optional flags:
- `--atlas default|atlas3|atlas3-hd|atlas3-hybrid` (default: canonical atlas)
- `--card-shading m3|v3` (`v3` requires an `atlas3*` atlas)
- `--fade-mode procedural|pbr`
- `--ab <baseline-44-lv-6view.png>` to generate `47-lv-ab-diff.png`

## 3. Interactive Viewer (Localhost Only)

From `C:/Dev/scratch/AetherStrand-live-viewer`:

```powershell
npm run viewer
```

Opens on `http://127.0.0.1:5180` (localhost only; no LAN switch). Useful query params: `preset`, `view=look:front|34|side|back|top|under|proof:front`, `pass=look|id|family|layer|silhouette`, `atlas`, `cardShading`, `fadeMode`, `fadeTile=3..8`.

## 4. Outputs & ID-Pass Culprit Queries

Captures write under `C:/Dev/scratch/AetherStrand-live-viewer/work/live-viewer/`:
- `captures/<tag>/44-lv-6view.png` — 6-view look sheet (`#e8e2d8` background)
- `captures/<tag>/45-lv-idsheet4.png` — 4-view family/guide ID sheet (`id_overlay.py sheet4`)
- `captures/<tag>/46-lv-silhouette-light.png` — tight 1:1 front+side light silhouette crop (`silhouette_sheet.py`)
- `captures/<tag>/47-lv-ab-diff.png` — A/B diff (when `--ab` or prior tag exists)
- `captures/<tag>/48-lv-manifest.json` — commit SHAs, triangle/card counts, camera/atlas metadata
- `captures/<tag>/lv-close-{pbr,procedural}-{front,34,side,back}.png` and `lv-close-ab.png` (with `--close`)
- `results/<tag>/` — raw look/id/family PNGs + `<tag>_id_legend.json`

To pinpoint exact offending guides or cards in any pixel box `(x0, y0)-(x1, y1)` on a 1024 px view:

```powershell
python tools/v2-diagnostics/id_overlay.py query C:/Dev/scratch/AetherStrand-live-viewer/work/live-viewer/results/<tag> <tag> <front|34|side|back> x0 y0 x1 y1 --by guide
```

Use `--by card` or `--by family` as needed. Never guess guide IDs.

## 5. Mandatory Pixel-First Critique Gate

Before editing code or claiming a visual fix:
1. Open and inspect `44-lv-6view.png`, `46-lv-silhouette-light.png`, `45-lv-idsheet4.png`, and relevant `lv-close-pbr-*.png` images directly.
2. Critique by name and location: **hairline, temples, fade, tips, volume, crown, shading**.
3. List every concrete visual flaw seen in the pixels (never judge from parameter intent or counts; if fewer than two flaws exist, state what was checked without padding).
4. Confirm `silhouette` and `id` passes on the canonical atlas have **0 differing pixels** when testing shading/atlas changes.
5. Keep `work/refs/**`, `work/fade-pack/**`, `work/atlas3/**`, and `*_ref_sheet.png` out of git and review uploads.
