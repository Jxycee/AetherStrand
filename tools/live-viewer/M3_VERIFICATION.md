# M3 verification: headless captures, look calibration, PBR Fade Pack prototype

Code commit: `788bf8b` on `dev/live-viewer` (local, not pushed). contentRoot: `codex/guide-fit @ aa695a6`, no
tracked edits (two untracked swept previews, s08 and s10, which are not mine). Preset for every number below:
`V2GuideStudies/UndercutMessyQuiffMq17Wip.json` (sha256 `9f9af301…e56ed`), full compile, default atlas.

Everything here is the viewer's approximate look, not URP. No Unity run was made for M3; the Unity numbers come from
the existing `mq17b` render in guide-fit `work/unity-results/`. Style approval stays with Jaycee.

## Checks

| Check | Result |
| -- | -- |
| `tsc -p tools/live-viewer/tsconfig.json` | clean |
| `node --import tsx --test tools/live-viewer/test/*.test.ts` | 38/38 pass, 0 skipped (headless capture test included) |
| Silhouette and id passes vs the M2 baseline, same renderer (browser pane), 4 views each | 0 differing pixels in all 8 images |
| Procedural look vs M2-era calibration build after the `scalpFadeTerms` refactor | 5 px off by 1 level |
| Headless legend tips vs Unity `mq16b_id_legend.json` (mq16, M1 frame, clumped-sparse) | 753/753 cards in the same order; tip error mean 0.0004 px, max 0.0014 px; worldToClip max diff 0.0005 |
| Headless id-mask IoU vs Unity mq16b | front 0.974, 3/4 0.966, side 0.959, back 0.962 |
| `id_overlay.py sheet4` and `silhouette_sheet.py` on viewer output | run unchanged, exit 0 |
| Drive context sync | `VERIFY PASS: 27 files, each exactly once, all current`; `plan` afterwards: `actions: []` |

Headless (SwiftShader) id images differ from the pane's GPU ones by about 0.25% of pixels, all on card edges. That is
the rasteriser, not the code: the same code in the pane matches the baseline exactly.

## A. Look brightness calibration

The cards and the clay now share `LOOK_AMBIENT = 0.6` and `LOOK_DIFFUSE = 0.55`. The broad secondary highlight is tinted
by the albedo, as Unity's `AS_HairKKApprox` does (`spec2 * albedo * specColor2`). Before, it was an untinted `0.35`
grey wash, and that was most of the "light taupe" look.

Median hair luminance (linear, hair pixels only, 4 views):

| Build | Viewer hair L | Unity mq17b hair L |
| -- | -- | -- |
| M2 | 0.082–0.100 | 0.024–0.035 |
| shared ambient/diffuse scale only | 0.045–0.059 | |
| final (also albedo-tinted secondary) | 0.032–0.041 | |

Scalp fade L is 0.010–0.022. With specular switched off, the viewer hair matches Unity front/3/4 at 0.025. The rest of
the gap is the approximate specular. The badge stays.

## B. PBR Fade Pack (opt-in, look pass only)

- **Route.** `/api/fade-pack/<file>` serves only `hair_fade_{alpha,normal,ao,roughness}.png` from the gitignored
  `work/fade-pack/`. Albedo, rgba, traversal, case variants and blocked names all get 403 (test). With no pack, the
  route returns `available: false` / 404, and the panel option reads "PBR Fade Pack (not installed)".
- **Sampling.** As briefed: `(scalpU * tilingU, mix(0.14, 0.62, progress))`. U is Repeat, V is ClampToEdge, all maps
  are linear. Tiling defaults to 2.5 (slider 1.5–4.0).
  - Opacity = alpha × hairline edge × on-scalp. The ear arch and nape taper still come from the AetherStrand fields.
  - The normal map (OpenGL Y+) is mixed in by opacity. AO multiplies the tint, and roughness drives a normalised
    Blinn-Phong term.
  - `textureGrad` with unwrapped U derivatives avoids the mip seam where scalp U wraps.
- **Silhouette and id** never use the pack. The 0-pixel proof above covers this.
- **Seam.** The maps tile seamlessly only at whole-number repeats. At 2.5 the jump at the half-width is about 2× the
  difference between neighbouring columns. No seam is visible in the back close-up.

### Pixel critique, close-ups (`lv-close-ab.png`: top row Procedural, bottom row PBR)

1. **Nape, below the hairline (back): long vertical streaks.** This is the main flaw. V depends only on the fade
   progress, so wherever progress is flat (about 0 below the nape line) every pixel samples one texture row, and the pack
   smears into straight lines down to the neck. Proposed fix, not made without Neon: add a small scalp-V detail term,
   for example `v = mix(0.14, 0.62, progress) + k * (scalpV - scalpV0)`, so flat-progress regions still move through the
   texture.
2. **Side and 3/4: grey-blue cast with bright specular streak lines** on the dense band under the crest. Roughness-driven
   specular on near-black reads metallic. Likely fix: a lower specular weight, or AO on the specular too.
3. **Side, above the ear:** the PBR band has a hard, grainy lower edge where the pack alpha falls off. The procedural
   fade there is a soft gradient. Which reads better against the photo is Jaycee's call.
4. **Front:** both modes are identical, because the fade sits behind the temples from this camera. Nothing to judge.
5. **Procedural (top row):** a smooth dark gradient, but flat. There is no strand relief, and the side view has a
   mottled lighter patch at the fade-to-skin transition above the ear.

## C. Headless capture CLI (`cli/capture.ts`)

`node --import tsx tools/live-viewer/cli/capture.ts --preset <path> [--close] [--fade-mode pbr] [--ab <png>] [--frame ..] [--atlas ..]`

- Starts its own viewer on 127.0.0.1 (from port 5190) and drives headless Chromium. It waits for `live.mode === 'full'`
  and never captures a draft.
- Writes `44-lv-6view.png` (front, 3/4, side, back, top, under on `#e8e2d8`), `45-lv-idsheet4.png`,
  `46-lv-silhouette-light.png`, `47-lv-ab-diff.png` and `48-lv-manifest.json` into `work/live-viewer/captures/`.
  `--close` adds `lv-close-<mode>-<view>.png` plus `lv-close-ab.png`.
- Writes raw id, family and look PNGs, plus a legend in the `V2LookRender` format (cards, worldToClip, tips), to
  `work/live-viewer/results/<tag>/`.
- The manifest holds repo-relative paths only, with no timestamps: preset and sha256, contentRoot HEAD and
  `dirtyTracked`, viewer commit, cameras, atlas, fade mode and tiling, renderer, sheet hashes and the A/B stats.
- Refusals happen before any file is written. A private or outside preset gets 403 (exit 3), a missing one 404, and an
  output folder outside the viewer's `work/` or a private `--ab` also get 403 (test).
- **Under view:** from straight below, Tobin's neck and jaw hide all the hair, so that one panel draws without Tobin.
  It is labelled "under (Tobin hidden)", and the manifest records `tobin: hidden`. Clipping the torso with a near plane
  was tried and left a hollow body shell, so I dropped it.
- **Final run (from `788bf8b`, no tracked edits):** procedural 44–48 plus close-ups. 47 compares procedural against a
  PBR 6-view run of the same commit: mean 1.47 levels, 3.25% of pixels changed (only the fade regions).

### Playwright (decision for Jaycee)

No install and no `package.json` change. `viewer.local.json` (gitignored) points `"playwrightCore"` at an existing
`playwright-core` 1.63.0 in another local checkout. Its Chromium 1243 is already in the Playwright cache, launched with
`--use-angle=swiftshader`. Without that key the CLI tries `import('playwright-core')`, and the capture test skips with
a reason. Adding `playwright-core` as a root devDependency would make this self-contained, but it is an install, so
that is your call.

## D. Drive context sync (`context/buildPack.ts`, `SYNC.md`)

1. `02-state.json` → `contentRoot.dirtyTracked` (tracked edits only), `untrackedFiles` (sorted, at most 50) and
   `untrackedCount`. The two untracked guide-fit previews show up by name and no longer mark the tree dirty.
2. Telemetry for the 107 authored guides (of 179):
   - `tipElevDeg`: the last guide segment's elevation in Unity world space;
   - `maxBishopDeg`: the guide's own card; `maxBishopDegWithChildren` also covers its child cards;
   - `rootWorld` and `tipWorld`, to 4 decimals.
   `familyBounds` gives a world AABB per id-legend family. The definitions are in `telemetryNotes` and SYNC.md. The
   compile now goes through `contract.ts` + `prepareWithFrames`: no direct scorer import (spec §3.1), and byte-equal
   to `prepareHair`.
3. Optional fixed slots 44–48 (`liveRenders` in `pack.config.json`) come from the viewer's captures folder, with the
   same blocklist refusal. A missing slot is skipped.
4. `--renders-only` rebuilds 00, 02, 03/04 and 40–48. Everything else is carried over from the previous
   `pack-manifest.json` without being read or hashed, and the flag refuses to run with no previous pack.

**Live sync on "AetherStrand Neon context (live)":**
- Two replacements (00, 02), each trashed first, and five new files (44–48).
- `VERIFY PASS: 27 files, each exactly once, all current`, and `plan` afterwards shows `actions: []`.
- Private-path scan: the 7 synced files hold no user paths or private-reference paths. 01 and 10, unchanged since M2,
  still carry their rule text.
- Not in Drive: fade-pack maps and reference photos.

## Open items for Neon

- The PBR nape streak fix (critique 1) and the specular cast (critique 2) need a decision before PBR is more than a
  prototype.
- Playwright devDependency (above).
- Pushing `dev/live-viewer` with `788bf8b` and this doc commit needs Jaycee's approval.
