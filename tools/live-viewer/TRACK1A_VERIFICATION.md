# Track 1a + V3 dither polish: verification

Local commit on `dev/live-viewer`, not pushed, on top of `b8ab665` (V3, pushed).
- contentRoot: `codex/guide-fit @ aa695a6`, with no tracked edits.
- Preset: `V2GuideStudies/UndercutMessyQuiffMq17Wip.json`, full compile.
- Renders are the viewer's approximate look, not URP. No Unity run was made. Style approval stays with Jaycee.
- Nothing under `tools/scorer/**`, `src/v2/**`, `unity-plugin/**` or any preset was touched.

## Checks

| Check | Result |
| -- | -- |
| `tsc` | clean |
| Test suite | 43/43 pass: 41 before, plus 2 new in `atlas3.test.ts` (map allowlist, availability) |
| Silhouette and id passes vs M2, default atlas, browser pane, 4 views × 2 passes × both fade modes | 0 differing pixels in all 16 images |
| `check_atlas.ts` rules (contentRoot's file, unchanged) on both atlas3 alphas | PASS: padding clean, neighbour gap ≥ 32 px, narrowest run 2 px, root rows opaque, tile pick spread |
| HairDeck-convention variant's painter mirror vs the canonical atlas | max difference 0 levels on all 32 tiles |
| Last-minute rename of a GLSL local (`texture` to `grain`, it shadowed the built-in) | re-rendered PBR look: 2 / 0 / 7 / 6 px differ (front / 3/4 / side / back), SwiftShader compile noise |

## 1. Skin-tight dither + brightness (V3 polish)

Card-to-fade ratio. Method as in `V3_VERIFICATION.md`: median linear luminance, the same fade pixels for both modes,
Unity's band is 0.9–1.6×.

| View | Procedural | PBR V3 | Unity |
| -- | -- | -- | -- |
| front | 1.05 | 1.01 | 1.25 |
| 3/4 | 1.24 | 1.23 | 0.90 |
| side | 1.22 | 1.22 | 1.12 |
| back | 1.48 | 1.53 | 1.57 |

- `FADE_LIFT` is now 1.68, inside the requested 1.65–1.72. Bare clay is untouched: the skin medians are equal in both
  modes.
- The fade's opacity is exactly 0 at `fadeEnv` 0 and exactly 1 at `fadeEnv` 1, continuous between, with no shelf.

**Three deviations from the brief's formula, each measured:**

1. **The threshold is solved from coverage.**
   - What the brief's formula did: `thresh = 1 − smoothstep(0, 0.72, fadeEnv)` gives 70% dot coverage at `fadeEnv`
     0.45 and 93% at 0.6, because the V3 tile's height is uniform on 0–1. On mq17 the whole fade rendered as one
     solid dark band ending in a hard line above the ear.
   - Change: the dot coverage is solved so mean opacity = `fadeEnv`. The spec's veil is unchanged, so dots carry the
     tail and the veil carries the dense end.
2. **The contrast is restored per mip level.**
   - Why: at proof distance the alpha map is sampled at mip levels 1–3. The filtered height clusters around 0.5 (std
     0.289 / 0.244 / 0.168 / 0.094 for levels 0–3), so any threshold above 0.5 passed almost every pixel.
   - Change: the shader rescales the height by σ₀/σ(lod), from the measured table, before thresholding. Past lod 3 it
     blends to the smooth mean, so distant views don't shimmer.
3. **The dense band keeps V3's stubble texture.**
   - Why: once the veil takes over, the 0.62–1 band went flat.
   - Change: V3's own zero-mean height modulation (bell × 0.44) fades back in from 0.40 to 0.62. It is zero at
     `fadeEnv` 1.
   - Rejected alternatives: binary dots in the dense band rendered 30% darker (back ratio 2.04–2.13). The look shader
     is not linear in fade weight, because albedo and the ndl/wrap diffuse both mix by it, so binary pixels lose the
     smooth weight's cross term. Halving the veil had the same effect.

**Pixel critique (`lv-close-ab.png` and `lv-dither-zoom.png`):**
- Low tail (back neck, above and behind the ear): clean individual follicle dots on bare skin, with no grey veil.
- Dense band: stubble texture is back (normal, AO and the height modulation), and its tone matches procedural.
- *Remaining:*
  - The fade's lower contour is still jagged behind the ear, and there is a soft horizontal edge on the neck. Both come
    from mq17's inherited `scalpFields` and the on-scalp cutoff; per Neon, this is fixed in mq-18 on `codex/guide-fit`,
    not in the viewer.
  - At 3/4 the dense band reads slightly flatter than the side view.

## 2. Track 1a: 3-map atlas (AnyHair vs HairDeck) + v3 card shading

### What was added

- **`tools/card-atlas3/bake.py`** (numpy + Pillow; nothing installed). It bakes `atlas3_color.png` (shade in RGB,
  coverage in A), `atlas3_normal.png` and `atlas3_data.png` (R id, G root→tip, B depth, A AO). They land on the
  canonical `CardAtlasLayout` grid, read through the viewer contract (`cli/atlas-layout.ts`).
  - **`anyhair`:** AnyHair's painter, ported (Apache-2.0, `THIRD_PARTY_NOTICES.md`). Strand count is calibrated per tile
    to the canonical coverage. 1 px runs at the cutoff are widened into the stronger neighbour.
  - **`hairdeck`:** HairDeck's per-strand conventions on AetherStrand's own clump painter. Its alpha is the canonical
    alpha, byte for byte.
- **Licence correction.** HairDeck is **Apache-2.0**, not MIT as the plan said, per its LICENSE file at `2f954d5`.
  - So there is one `LICENSES/Apache-2.0.txt`, and no `MIT-HairDeck.txt`.
  - HairDeck has no texture painter, so no HairDeck code was taken. Its notice entry is kept for the record.
- **`tools/card-atlas3/check.ts`** runs contentRoot's `tools/cards/check_atlas.ts` unchanged on each bake's alpha.
- **Viewer:**
  - `atlas=atlas3` / `atlas=atlas3-hd`, served from the gitignored `work/atlas3/` by a fixed allowlist;
  - `cardShading=v3` in the panel and URL;
  - `--atlas atlas3 --card-shading v3` in the capture CLI.
  The alpha test reads A for atlas3 and R otherwise. The default path computes identical values: 0 px.

### Coverage

Fraction of content pixels at alpha ≥ 0.5, per group.

| Group | Canonical | AnyHair | HairDeck-conv |
| -- | -- | -- | -- |
| InnerMass | 0.610 | 0.609 | 0.610 |
| MainLocks | 0.558 | 0.559 | 0.558 |
| EdgeCards | 0.381 | 0.380 | 0.381 |
| StrandCards | 0.228 | 0.229 | 0.228 |
| FadeCaps | 0.575 | 0.576 | 0.575 |

The worst single tile is within 0.010. The A/B uses the PBR V3 fade.

### Results on mq17 (`cardShading=v3`, PBR V3 fade)

| View | Ratio, default M3 | Ratio, AnyHair v3 | Ratio, HairDeck-conv v3 | Hair IoU vs default, AnyHair | Hair IoU vs default, HairDeck-conv |
| -- | -- | -- | -- | -- | -- |
| front | 1.01 | 1.18 | 1.05 | 0.907 | 1.000 |
| 3/4 | 1.23 | 1.30 | 1.18 | 0.927 | 1.000 |
| side | 1.22 | 1.34 | 1.24 | 0.921 | 1.000 |
| back | 1.53 | 1.57 | 1.44 | 0.937 | 1.000 |

- Both variants keep the card-to-fade ratio inside Unity's band.
- Hair-mask IoU vs Unity mq17b:
  - default and HairDeck-conv, identical: front 0.904, 3/4 0.473, side 0.506, back 0.937;
  - AnyHair: front 0.894, 3/4 0.477, side 0.512, back 0.930.

  So AnyHair moves IoU vs Unity by about ±0.01. The low 3/4 and side values are the same for the default atlas,
  which makes them a property of that comparison, not of atlas3.

### Pixel critique (`t1a-hair-ab.png`: default M3 | AnyHair v3 | HairDeck-conv v3)

1. **AnyHair v3** reads as individual combed strands, with root→tip value change and clear separation at sheet
   distance. It is the bigger step toward strand readability.
   *Flaws:*
   - wide fringe curls show regular parallel striping ("corduroy"), because AnyHair strands run the full card length
     with few tip breakups;
   - its tips fade softly rather than breaking up into points;
   - the cards read slightly lighter than M3 (ratio +0.04 to +0.17).
2. **HairDeck-conv v3** keeps the canonical silhouette exactly. Strand detail shows at lock edges and tips.
   *Flaw:* card centres stay soft gradients (the clump bodies' broad normals), so separation inside a lock is weaker.
3. **Both:** the R/TRT highlights now break up per strand instead of running as one band across a card. No new
   speckle shows at sheet distance; MSAA 4 aliasing was not measured separately.
   *Remaining:* the blocky dark card ends at ear level are unchanged from M3.

### Recommendation for the decision gate

The plan's third option:
- take AnyHair's painter for the strand detail;
- add the canonical clump painter's tip stagger and convergence (`tipStagger`, `converge`, `edgeShorten`), so locks end
  in points instead of a soft comb.

Jaycee and Neon decide.

## Files

- `tools/card-atlas3/bake.py`, `tools/card-atlas3/check.ts` (new).
- `THIRD_PARTY_NOTICES.md`, `LICENSES/Apache-2.0.txt` (new, repo root).
- `tools/live-viewer/`:
  - `server/atlas3.ts`, `server/atlas3Names.ts`, `cli/atlas-layout.ts`, `test/atlas3.test.ts` (new);
  - `server/{config,contract,plugin}.ts`;
  - `web/{main,scene}.ts`, `web/passes/{shared,look,scalp}.ts`, `web/ui/panel.ts`;
  - `cli/capture.ts`;
  - `README.md`, `OPEN_SOURCE_INTEGRATION_PLAN.md` (licence correction, status).
- The bakes (`work/atlas3/`) are gitignored candidates. Promoting an atlas needs Jaycee's approval.

## 3. AET-68 option 3: `atlas3-hybrid`

Built after Neon's sign-off of `d0698e2` (pushed). Not ported to Unity: Track 1b waits for Jaycee's visual sign-off.

### What it is

`tools/card-atlas3/bake.py --variant hybrid` writes `work/atlas3/hybrid/`, served as `atlas=atlas3-hybrid`.
- **Rasterizer:** AnyHair's, unchanged: cylinder normals, depth, AO, id, subsamples, the sliver resolve and per-tile
  count calibration. Its only new input is an optional per-strand `tipFade` (default 0.18, AnyHair's value).
- **Strand generator** (`make_hybrid_strands`), driven by each group's canonical style:
  - sub-clumps (`subClumps`) with a shared wave and a small per-strand phase, amplitude, frequency and length jitter;
  - half the strands (`BODY_SHARE`) form the canonical clump body: spread across `bodyWidth`, with length set by the
    body's `(1 − t)^bodyPower` taper, so centre strands run longest and each lock ends in a point;
  - the rest are the canonical loose strands: Gaussian roots on `rootSigma`, gathering to their sub-clump's tip by
    `converge`, with lengths from `tipStagger` and `edgeShorten`;
  - tip fade 0.07 instead of 0.18.
- **Shade:** a hybrid-only bake gain `HYBRID_SHADE_GAIN = 0.85`. The v3 shader's `/0.52` gain is untouched, so the
  signed-off AnyHair and HairDeck numbers are unchanged.
- **Two attempts rejected at the tile sheet:**
  - loose strands only still read as a staggered comb with no lock point;
  - body strands pulled 85% toward the axis crossed over each other near the roots ("teepees"). Now they gather 15%
    and the length taper makes the point.

### Checks

| Check | Result |
| -- | -- |
| `check_atlas.ts` (unchanged) on all three variants | PASS. Hybrid: gap x 32 / y 35 px, narrowest run 2 px |
| Hybrid coverage per tile vs canonical | worst delta 0.0098 (all 32 tiles) |
| `anyhair` and `hairdeck` re-baked after the change | byte-identical: all six map hashes match `d0698e2`'s bakes |
| `tsc`, test suite | clean; 43/43 (the allowlist test now covers `atlas3-hybrid`) |
| Silhouette and id passes vs M2, default atlas, 4 views × 2 passes × both fade modes | 0 differing pixels in all 16 images |

### Numbers on mq17 (PBR V3 fade; same method as section 2)

Card-to-fade ratio:

| View | default M3 | AnyHair v3 | HairDeck-conv v3 | Hybrid v3 (gain 0.85) | Unity |
| -- | -- | -- | -- | -- | -- |
| front | 1.01 | 1.18 | 1.05 | 0.98 | 1.25 |
| 3/4 | 1.23 | 1.30 | 1.18 | 1.13 | 0.90 |
| side | 1.22 | 1.34 | 1.24 | 1.20 | 1.12 |
| back | 1.53 | 1.57 | 1.44 | 1.56 | 1.57 |

- Ungained, the hybrid rendered 1.23 / 1.36 / 1.41 / 1.78, lighter than AnyHair, although its bake shade mean is the
  same (about 0.50). Its body strands leave fewer dark gaps between strands.
- **The 1.05–1.50 target can't be met at both ends with one gain.** Gain 0.85 moved front by −0.25 but back by only
  −0.22 (ACES compresses the back-lit end). Reaching front 1.05 needs a gain of about 0.89, which puts back at about
  1.62. Default M3 is outside the band at both ends as well (1.01 / 1.53), so the spread comes from the rig's
  lighting, not the atlas.
- 0.85 was kept because it gives M3 parity: within 0.10 of default M3 on every view, so no drift lighter than the
  dark brown.

Hair-mask IoU, front / 3/4 / side / back:

| | vs default atlas | vs Unity mq17b |
| -- | -- | -- |
| Hybrid | 0.918 / 0.936 / 0.931 / 0.948 | 0.910 / 0.472 / 0.509 / 0.937 |
| AnyHair | 0.907 / 0.927 / 0.921 / 0.937 | 0.894 / 0.477 / 0.512 / 0.930 |
| Default | 1 | 0.904 / 0.473 / 0.506 / 0.937 |

The hybrid is closer to the default silhouette than AnyHair, and the best of the three vs Unity at the front.

### Pixel critique

Sources: `t1a-hybrid-close-3way.png` (proof cameras: default M3 | AnyHair v3 | Hybrid v3), `t1a-hybrid-zoom.png` (2×)
and `tiles_anyhair_hybrid.png`.

- **Front fringe curls (the corduroy test):** the hybrid breaks AnyHair's dense, evenly spaced stripes into fewer,
  irregularly spaced strands with staggered ends. *Flaws:*
  - inside each curl the strands still run parallel, because the curl's path is the card mesh;
  - the right-hand curl reads thin and wispy: a few isolated dark lines with wide skin gaps.
- **Back lock ends (the tips test):** hybrid locks gather into narrower, more pointed and staggered ends. There are
  fewer of AnyHair's 1 px dark vertical "barcode" lines. *Flaws:*
  - a few tips end in a soft, smeared light patch (back centre) rather than a crisp point;
  - some loose strands cross the lock bodies diagonally (back upper right).
- **Side and 3/4:** strand separation is as good as AnyHair's, at M3's tone. *Flaw:* the blocky dark card ends at ear
  level are unchanged in all three (card mesh, not atlas).
- **Tone:** the hybrid now sits at M3's dark brown. Highlights stay broken up per strand.
