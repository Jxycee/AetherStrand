# mq-19 verification (Live Viewer only, zero Unity renders)

Built on mq-18 (`3eb2f92`). The code, params, layout and preset are in `12f49f1`; the Live Viewer sheets were captured from that commit (`48-lv-manifest.json`: `dirtyTracked: false`).
Viewer renders are an approximate look (SwiftShader, not URP). **Unity: not compiled, not rendered.** Frozen-scorer 3-seed guards: **not run**.

## New generator knobs (`messy-quiff-gen.py`, all opt-in, off by default)

| Knob | What it does |
| -- | -- |
| `dpeak` | Moves the dome peak from t = 0.5 to t = dpeak (t = 0 is the +X / viewer-left end). |
| `dlo2` | `[low at +X end, low at -X end]` instead of one `dlo`. |
| `uasy` | Under length and height scale with the crest asymmetry: `true` uses `asy`, a number is its own strength. |
| `uv` | Under root row v (was fixed at 0.71). |
| `fstrL` | Per-lock fringe strand count. |
| `qedgeTip` | Tip shape and tip width for the two crest locks at each edge. |
| `bw` / `btaper` | Base-row width and taper start. |

The fringe height (`froot`/`fmid`/`ftip`/`flift`) already had knobs.

## 1. Front-crown blocky cards (ID query on mq18 first)

| Box (mq18) | Owner |
| -- | -- |
| 3/4 `[462,164,502,204]` top knob | `crest_0` 98.8 % |
| 3/4 `[472,309,552,364]` dark rectangles | `base_0` 40.5 %, `fringe_5` 27.1 %, `base_1` 16.9 % |
| front `[662,189,692,229]` | `under_9` 78.5 %, `under_8` 14.6 % (under poking past crest) |
| front `[247,299,307,359]` | `fringe_5` 75.4 % (the 0.5-length stub) |

* `under_8/9` are fixed by the under tuck (section 3); `fringe_5` by the fringe rework (now `fl` 0.7).
* After the fringe rework, the hairline row in mq19 (front `[320,301,742,352]`) is fringe 35 %, base 34.5 %, MainLocks 17 %. The dark wavy bands there are the base row: `bdir` points straight up, so the cards are seen side-on, and the flatter fringe no longer hides them.
  * `bw` 0.045 / `btaper` 0.45 narrowed and tapered them but did not remove the bands.
  * Sweeping the base forward (`bdir` y 0.35 / 0.6) put more dark spikes on the brow, so it is not used.
  * **Still open.**
* The `crest_0` knob is the fold of its wide ribbon (0.074, pitched to 61°), seen end-on. A point tip (`qedgeTip`) and a 0.6× width did not change it visibly. **Still open.**

## 2. Fringe

Changes:
* Release: `frl` 0.15 to 0.28.
* Height monotonic outward: `[0.005, 0.018, 0.026]`, `flift` 0.
* Profiles forward/down: start +4° to +8°, end −6° to −20°, varied per lock.
* `fwhi` 0.058, `ftaper` 0.5, point tips.
* Irregular roots: `fu` 0.37 / 0.41 / 0.49 / 0.52 / 0.59 / 0.65.
* `fstrL` `[2,3,2,2,3,2]`, `fl` `[0.75,0.85,0.95,0.8,0.9,0.7]`; `core` stays 0.

| Lock | mq18 tip elev | mq18 tip−root y | mq19 tip (x, y, z) | mq19 tip elev | mq19 tip−root y | mq19 Bishop w/ ch |
| -- | -- | -- | -- | -- | -- | -- |
| fringe_0 | +32.6° | +4.1 mm | −0.0641, 1.8824, 0.1109 | −1.2° | +7.2 mm | 5.6 |
| fringe_1 | +14.6° | −2.8 mm | −0.0288, 1.8796, 0.1383 | −8.0° | +3.2 mm | 5.1 |
| fringe_2 | +19.0° | −10.6 mm | 0.0189, 1.8868, 0.1486 | −0.8° | +2.4 mm | 4.0 |
| fringe_3 | +22.6° | −16.3 mm | 0.0401, 1.8804, 0.1437 | −12.4° | −5.2 mm | 5.3 |
| fringe_4 | +23.3° | −9.0 mm | 0.0569, 1.8800, 0.1296 | −2.9° | −3.8 mm | 7.9 |
| fringe_5 | +27.7° | +6.6 mm | 0.0861, 1.8766, 0.0979 | +1.7° | +4.3 mm | 3.6 |

* No upward J-hook: tips exit level or downward.
* The ringlets are gone in every view.
* Fringe Bishop with children is ≤ 7.9° (mq18 up to 14.5°).

## 3. Under behind crest (all ten)

Changes: `uasy` 0.4, `uv` 0.75, `ulen` 0.16, `urel` 0.4; `uL` dropped.

| i | under tip z | crest tip z | dz | under Bishop | crest Bishop |
| -- | -- | -- | -- | -- | -- |
| 0 | 0.1089 | 0.1109 | −2.0 mm | 17.1 | 14.1 |
| 1 | 0.0999 | 0.1083 | −8.4 mm | 19.3 | 10.4 |
| 2 | 0.1279 | 0.1356 | −7.7 mm | 15.0 | 15.0 |
| 3 | 0.1112 | 0.1200 | −8.8 mm | 17.3 | 16.0 |
| 4 | 0.1295 | 0.1339 | −4.4 mm | 17.1 | 16.4 |
| 5 | 0.1059 | 0.1119 | −6.0 mm | 17.0 | 16.1 |
| 6 | 0.1079 | 0.1129 | −5.0 mm | 15.2 | 11.7 |
| 7 | 0.0833 | 0.0859 | −2.6 mm | 12.4 | 9.4 |
| 8 | 0.0866 | 0.0881 | −1.5 mm | 16.5 | 19.3 |
| 9 | 0.0638 | 0.0650 | −1.2 mm | 8.1 | 5.1 |

* `under.max.z` 0.1295 < `crest.max.z` 0.1356. In mq18, 9 of 10 were past, by up to +35 mm.
* **Bishop:** the largest card Bishop over the preset rose 17.7° → 19.3°. Lower under release or length pushed `under_4`'s children to 22° to 38°, so this was the lowest found with all ten tucked.
* Seed jitter: guide count changes move child seeds, so these numbers shift about ±2° between near-identical presets.

## 4. Crest asymmetry

Changes: `dpeak` 0.28, `dlo2` `[1.0, 0.3]`.
* `crest_0..3` mean tip y is 1.9549 vs `crest_6..9` 1.9415: **+13.4 mm** (mq18 +1.8 mm). `dpeak` alone gave +4.0 mm.
* `crest_0` tip x 0.0766 → 0.0842 (+7.6 mm outward). No temple spill is visible in front or 3/4.

## 5. Fade taper

Changes:
* `zero`: 0.03 at the nape, 0.06 at u 0.07, 0.13 to 0.15 behind the ears, 0.16 at the ears.
* `band`: 0.54 back, 0.50 at u 0.12, 0.42 / 0.40 at the ears.

Results:
* The side fade now ramps into the lowest lock tips with no flat dark belt. The back reads as a longer taper.
* v = 0 fade (`fadeAt`): **0.000** at every u. First fade: back v 0.072, ears v 0.172.
* Side ear box FadeCaps pixels: mq17 4223, mq18 136, **mq19 36**.
* Temple hairline-row roots: one per side (u 0.376 / 0.624), as in mq18. No staircase.

## Regression checks

* `authorGuides` on all 22 committed layouts, mq18 included: 22 / 22 byte-identical presets.
* Generator on every params file mq06..mq18: byte-identical layouts. mq02 does not reproduce its commit, as before this pass.
* `authorGuides.test.ts` 5 / 5. `validateLockGuides` 0 errors. TS / C# parity (`compare.mjs`) on mq19: PASS.

## Sheets (render-only, no photos)

* Hybrid + v3 + PBR V3: `mq19_lv_hybrid_6view.png`, `mq19_lv_hybrid_close4_pbr.png`, `mq19_lv_hybrid_close_ab.png`, `mq19_lv_hybrid_ab_mq18.png`.
* Default atlas: `mq19_lv_6view.png`, `mq19_lv_idsheet4.png`, `mq19_lv_silhouette_light.png`, `mq19_lv_ab_mq18.png`.

## Remaining flaws (seen in the pixels)

1. **Front hairline band.** Dark wavy base-row cards show across the hairline (front and 3/4), now that the fringe no longer hides them.
2. **`crest_0` knob.** It still reads as a flat-topped block in 3/4 (ribbon fold).
3. **Fringe does not overhang the brow.** The tips sit at hairline height and project forward (z up to 0.149). In the reference the fringe falls onto the forehead.
4. **Back fade.** The top of the dither still starts fairly abruptly under the back locks, though the taper below is long.
5. **Bishop.** The preset maximum is 19.3° (`under_1`, `crest_8`), up from 17.7°.
