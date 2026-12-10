# mq-18 verification (Live Viewer only, zero Unity renders)

Preset `UndercutMessyQuiffMq18Wip.json`, layout `undercut-messy-quiff-mq18.json`, params `gen/messy-quiff-mq18-params.json`.
Everything below was checked in the Live Viewer (`C:/Dev/scratch/AetherStrand-live-viewer`, `dev/live-viewer` @ `69f1632`).
Viewer renders are an approximate look (SwiftShader, not URP). **Unity: not compiled, not rendered.** Frozen-scorer 3-seed guards: **not run** (they need Unity).

## What changed

| Area | Change | Default when omitted |
| -- | -- | -- |
| `authorGuides.ts` | `scalpFieldsPatch`: replaces whole `scalpFields` grids (sizes checked; resizing needs all six grids). `appearancePatch`: shallow merge into `appearance`. | Base preset's fields, byte-identical |
| `messy-quiff-gen.py` | `fade`: writes the layout's own barber-fade length grid as a `scalpFieldsPatch`; `ap` writes an `appearancePatch`. | No patch |
| `messy-quiff-gen.py` | `uL` / `urlL`: per-lock under length scale / release. `qprofa`: [low-u, high-u] scale of the crest edge roll-off (asymmetric). | Off |

The `ribbonStyle` fade-cap band was **not** changed (no `ribbonStylePatch`). The teeth were fixed in the length field alone.

## Fade contour (Pass 1)

* **Teeth diagnosis.** ID query of mq17 side `[500,360,800,460]`: FadeCaps 81.7 % of hair pixels, from generated guides #22/#23/#27/#36 (lengths 0.058 to 0.068). mq17's length grid jumps from 0.032 (v5) to 0.095 (v6) in one row. Bilinear interpolation leaves a band between `fadeCardKeepStart` 0.036 and `lengthLayerThreshold` 0.085 where half-length caps root, kept at random.
* **mq-18 grid.** Side/back nodes below `main` (v 0.6; at the temple corner u 0.375 / 0.625 it drops to 0.5) and outside the forehead columns (u 0.4 to 0.6):
  * skin length 0.003 up to a periodic `zero` contour (back v 0.03, ears 0.16, temple 0.23 to 0.30);
  * a smoothstep to 0.030 over a `band` (0.45 at the back, 0.22 at the ears);
  * held at 0.032 (under the 0.036 keep start, so no caps root there) up to `main`.
  * `scalpEdgeBreakup` 0.15 → 0.03. follicleMask unchanged; grid stays 16 × 12.
* **Temple staircase** (3/4 and side). Hairline-row guides #65 to #71 (0.04 to 0.09 long, tips up) rooted down the temple diagonal, where length interpolated 0.03 → 0.13. `hairlineCoverRadius` cannot reach them: it only drops rows near authored roots. Fading x = 6 / x = 10 below v 0.5 drops them via the row's `minKeep`. One corner root per side stays.
* **Side ear box, same camera:** FadeCaps pixels 4223 → 136, hair coverage 17.2 % → 1.3 % (the rest is backLow / sideLowL tips).
* **Neck line, numeric** (`scalpFade.ts` `fadeAt`, the viewer's copy of fieldPaint):
  * Max fade on the clamped v = 0 strip, where Tobin's `onScalp` crosses 0.5: mq17 **0.445**, mq18 **0.000** at every u.
  * First v with any fade: back 0.066, ears 0.133. The dither tail never reaches the cutoff.

## Telemetry (same math as `02-state.json`; Unity world metres)

| Guide | mq17 tip (x, y, z) | Bishop w/ children | mq18 tip (x, y, z) | Bishop w/ children |
| -- | -- | -- | -- | -- |
| crest_0 (+X, viewer-left) | 0.0709, **1.9368**, 0.0801 | 7.9 | 0.0766, **1.9403**, 0.1044 | 11.5 |
| crest_9 (-X) | -0.0361, **1.9384**, 0.0666 | 5.1 | unchanged | 5.1 |
| crest_4 | 0.0457, 1.9509, **0.1254** | 15.7 | 0.0527, 1.9497, **0.1345** | 17.0 |
| under_4 | 0.0350, 1.9167, **0.1496** | **18.7** | 0.0269, 1.9211, **0.1322** | **17.7** |
| fringe_3 | 0.0497, **1.8567**, 0.1285 | 5.1 | 0.0482, **1.8690**, 0.1313 | 11.2 |

* **Left crest taller:** crest_0 1.9403 > crest_9 1.9384. `qL` is dropped. `qprofa` [0.6, 1] keeps 60 % of the edge roll-off on the +X side.
* **under no longer past crest:** under_4 z 0.1322 < crest_4 0.1345 (was 2.4 cm past, now 2.3 mm behind). Changes: `uL[4]` 0.7, `uprof` ramp starts at 0.4 (was 0.3).
* **fringe_3 lifted** 12 mm (shorter `fl` 0.82, root v 0.53, monotonic profile 6° → 28°). No fringe profile dips below 0° now.
* **Bishop:** under_4 18.7° → 17.7°; largest card over the whole preset 18.7° → 17.7°.
* `validateLockGuides`: 0 errors. Compiler `validationErrors`: 0. Guides 179 → 168 (fewer fade caps).

## Regression checks

* `authorGuides` on all 21 committed layouts (20 + the base `undercut-messy-quiff.json`) into scratch: **21 / 21 byte-identical** presets, before and after the change.
* Generator on every saved params file (mq06 to mq17, 12 files): byte-identical layouts.
  * `mq02-params.json` already did not reproduce `70829dc` before this pass (same diff with the old generator): pre-existing, untouched.
* `authorGuides.test.ts`: 5 / 5 pass, including the new test: patches omitted → identical; wrong grid length throws; resize without all grids throws.
* TS / C# parity (`compare.mjs` on mq18): **PASS**.
* Dropping the dead params keys left the mq18 layout byte-identical.
  * Dropped: `fpi`, `fp`, `fpl`, `fpj` (fringe profiles override pitch), `up` (`uprof`), `qp`, `qpj`, `qjcap`, `qedge` (`qprof`), `qeL` (1.0 no-op), `fu0`, `fspan` (`fu`), `fv` (`fvl`), `frel` (`frl`).

## Sheets (render-only, no photos)

* Hybrid atlas + `cardShading=v3` + PBR V3 fade: `mq18_lv_hybrid_6view.png`, `mq18_lv_hybrid_close4_pbr.png`, `mq18_lv_hybrid_close_ab.png`, `mq18_lv_hybrid_ab_mq17.png`.
* Canonical default atlas: `mq18_lv_6view.png`, `mq18_lv_idsheet4.png`, `mq18_lv_silhouette_light.png`, `mq18_lv_ab_mq17.png`.

## Remaining flaws (seen in the pixels)

1. **Fringe coils into a band.** Front and 3/4: the six fringe locks roll into ringlets in a row across the brow, rather than choppy, separated forward locks.
   * mq17 has the same coils on viewer-right; its fringe_3 hung across them (the brow dip).
   * Lower end pitches make it worse (the locks hug the curved brow); longer locks bring the dip back. Lengths and profiles alone do not fix it.
   * Next suspects: `fturn` / `fts` turn, `fth` 0.3 and the base row under it.
2. **Dark blocky cards at the front crown edge** (3/4 close-up, top; front close-up, top right). Rectangular dark card ends near the base/fringe roots. Not yet ID-queried.
3. **Back fade lower edge.** Nearly level across the nape and fairly narrow. Smooth in PBR, but it reads as a band more than a long taper.
4. **Side hold band.** Flat dark painted band between the lowest lock tips and the fade dither (side close-up). Correct for a skin fade, but darker than the reference.
5. **crest_0 Bishop rose** 7.9° → 11.5° and fringe_3 5.1° → 11.2°. Both are below the old maximum, but they bend more.
6. **Fringe point tips** (`ftipk point`, `fwt 0`) barely differ from blunt at this size. `core` is 0 per the foundation stack; 0.28 gave slightly wider, less coiled ribbons.
