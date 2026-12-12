# V3 verification: seamless U+V stubble fade + card/fade brightness calibration

Implements Neon's `CLAUDE_FADE_V3_SHADER_SPEC.md` sections 2A–2C on `dev/live-viewer` (local commit, not pushed), on
top of M3 `6327af3` (pushed).
- contentRoot: `codex/guide-fit @ aa695a6`, with no tracked edits.
- Preset: `V2GuideStudies/UndercutMessyQuiffMq17Wip.json`, full compile, default atlas.
- Renders are the viewer's approximate look, not URP. No Unity run was made. Style approval stays with Jaycee.

The V3 maps (`hair_fade_{alpha,normal,ao,roughness}.png`, 1024², linear) were extracted from
`hair_fade_stubble_tile_v3.zip` into the gitignored `work/fade-pack/`. Their stats match Neon's QA:
- AO 0.82–1.00, mean 0.929;
- roughness 0.741–0.890, mean 0.815;
- alpha mean 0.500.

The V2 maps were moved to `work/fade-pack/_v2/`. They aren't served there, because the route serves only the four
names at the top level. None of the maps are committed or synced.

## Checks

| Check | Result |
| -- | -- |
| `tsc` | clean |
| Test suite | 41/41 pass: 38 before, plus 3 new in `fadePack.test.ts` (whole-number tiling, V-slope fit on synthetic data and on Tobin) |
| Silhouette and id passes vs the M2 baseline, browser pane, 4 views × 2 passes × both fade modes | 0 differing pixels in all 16 images |
| Sheet 47 (procedural 6-view vs PBR V3 6-view, same commit) | mean 0.36 levels, 0.47% of pixels changed |

## Luminance: hair cards vs ScalpFade

Median linear luminance on the same fade pixels in both modes: non-hair, not background, darker than L 0.06 in the
procedural render, eroded by 2 px. Unity numbers are from `mq17b` with the same method.

| View | Hair cards | Procedural fade | PBR V3 fade | Ratio, procedural | Ratio, PBR V3 | Unity ratio |
| -- | -- | -- | -- | -- | -- | -- |
| front | 0.0318 | 0.0269 | 0.0280 | 1.18 | 1.14 | 1.25 |
| 3/4 | 0.0411 | 0.0298 | 0.0309 | 1.38 | 1.33 | 0.90 |
| side | 0.0396 | 0.0289 | 0.0301 | 1.37 | 1.32 | 1.12 |
| back | 0.0380 | 0.0240 | 0.0243 | 1.58 | 1.56 | 1.57 |

M3 was 2.8–4.2×. Both modes are now inside Unity's 1.0–1.6× band in every view, and the fade paint's L (0.024–0.031)
matches Unity's 0.019–0.034. `FADE_LIFT = 1.55`, the top of Neon's 1.35–1.55 range: 1.45 left the back at 1.70.

## Two deviations from the spec, both measured

1. **V coordinate (2B).** The spec samples `vScalp.y * tilingU * 0.5`. Tobin's scalp V is clamped to 0 below the scalp
   region: 3,888 of the 7,349 painted vertices have v = 0. The fade's low-density tail reaches that band at the nape,
   and with the spec's formula the first V3 capture still showed vertical streaks there.
   - The fix: V = height along head-up × the fitted slope of scalp V per metre.
   - The slope is a least-squares fit over painted vertices with 0.01 < v < 0.4. It comes out at 4.42/m for Tobin,
     fitted at load (`fitScalpVPerMetre`), not hard-coded.
   - The tile density is the same as the spec's where scalp V is valid, and it keeps going below.
   - A head with no usable fit falls back to `vScalp.y`.
   - Result: zero streaks in the back close-up.
2. **AO normalisation (2B/2C).** `mix(1, ao, 0.7)` is divided by its mean, `mix(1, 0.929, 0.7)`. The crevice contrast
   stays, but the pack no longer darkens the whole fade by about 5%. Without this, the PBR back ratio was 1.70; with it,
   1.56.

Everything else follows the spec as written:
- Tiling is 6 (range 3–8, step 1), so the seam is exact.
- Both maps use Repeat in U and V.
- The bell and tip-pop opacity formula is as given.
- The normal map is mixed in by opacity × 0.85.
- The diffuse blends toward the cards' wrap, and `FADE_LIFT` applies to the paint colour only.
- The highlight is a hair-tinted, AO-damped matte sheen.

## Pixel critique (`lv-close-ab.png`: top row Procedural, bottom row PBR V3)

1. **Nape (back):** no streaks. The stubble thins smoothly from dense under the cards down into the neck. *Remaining:*
   both modes end the low-density tail with a soft horizontal edge across the neck. That is the fade field's own
   boundary (on-scalp weight), not the pack.
2. **Above the ear (side):** the fade edge is a soft, grainy stubble edge, with no hard shelf. *Remaining:* behind the
   ear the band's lower contour is uneven in both modes, again the fade field's shape.
3. **Specular:** no grey-blue or metallic cast. The stubble reads warm brown-grey under the key light.
4. **Into the cards:** dense fade and card roots meet as one dark brown, with no step (backed by the ratios above).
   *Remaining:* on the side view the procedural fade still shows a mottled, lighter patch at the fade-to-skin
   transition above the ear, as in M3.
5. **Front:** identical in both modes, because the fade sits behind the temples.
6. **Tile scale:** at ×6 the stubble grain is fine and regular at proof distance, with no visible repeat or seam at the
   back.

## Files

- Code:
  - `server/fadePack.ts`: tiling 6, range 3–8.
  - `web/ui/panel.ts`: slider step 1.
  - `web/passes/scalp.ts`: V3 `fadePackSample`, wrap in U and V, `fitScalpVPerMetre`, `packVPerM`, AO normalisation.
  - `web/passes/look.ts`: `FADE_LIFT`, wrap blend, sheen.
  - `web/scene.ts`: refits the slope when the head or its up axis changes.
  - `cli/capture.ts` and `web/main.ts`: tiling comments.
- `test/fadePack.test.ts` (new).
- `README.md`: the PBR section is rewritten for V3.
- `OPEN_SOURCE_INTEGRATION_PLAN.md` (new): Step 2, Tracks 1 and 2, linked from AET-68 and AET-69.
