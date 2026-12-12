# AetherStrand live hair viewer (M3: headless captures, PBR Fade Pack prototype)

Compiles a V2 preset with the live `src/v2` compiler and the frozen scorer's head fit (through `server/contract.ts`),
and shows it on Tobin in a browser, with Unity's cameras.

## Run

```powershell
npm run viewer
```

Opens on `http://127.0.0.1:5180` (the next free port if 5180 is busy). Localhost only: there is no LAN switch (plan §15 #5).

`viewer.local.json` (gitignored) sets `contentRoot`, the tree the viewer compiles and reads, normally the
`codex/guide-fit` worktree. Without it the viewer uses its own checkout.

## URL parameters

| Param | Values |
| -- | -- |
| `preset` | contentRoot-relative preset path |
| `view` | `look:front\|34\|side\|back` (sheet camera, r 0.68 m), `top` / `under` (pitch ±89.9°; under aims from the jaw line), `proof:front\|34\|side\|back` (r 0.408 m), `orbit:yaw=..:pitch=..:dist=..` |
| `pass` | `look`, `id`, `family`, `layer`, `silhouette` |
| `atlas` | `default`, a key of `atlasOverrides`, or a Track 1a bake: `atlas3` (AnyHair painter) / `atlas3-hd` (HairDeck convention) / `atlas3-hybrid` (AnyHair strands on the canonical clump structure) |
| `cardShading` | `m3` (default) or `v3`: the Track 1a/1b card shading, which reads the atlas3 maps (no effect on the canonical atlas) |
| `head` | `0` hides Tobin |
| `w` | fixed square canvas size in px |
| `frame` | `cx,cy,cz,sx,sy,sz`: look views back off like Unity's `V2OutlineCapture.Frame` for these pinned bounds |
| `fade` | `0` turns ScalpFade off (look and silhouette passes; the id pass never paints it) |
| `draft` | `1` quick draft first on every edit, `0` never; unset = auto (on when a full compile takes over 1.5 s) |
| `fadeMode` | `procedural` (default) or `pbr`: the look pass paints the scalp with the optional PBR Fade Pack |
| `fadeTile` | PBR Fade Pack U tiling, whole numbers 3–8 (default 6) |

## Live reload (M2)

Edit the open preset, or any file under contentRoot's `src/v2/`, and every open tab updates:

- The watcher (Vite's chokidar) debounces saves by 150 ms. Compiles run in a `worker_threads` worker
  (`server/workerPool.ts`), so the server stays responsive.
- A newer save for the same preset kills a running compile. A `src/v2` edit starts a fresh worker with a fresh module
  cache.
- Tabs get small `aether:live` events over Vite's WebSocket and fetch the mesh over HTTP. Each tab keeps its camera,
  pass and toggles.
- A preset file added to or removed from the preset folders updates every tab's dropdown (no refresh needed).
- Quick draft compiles the same preset with `useCustomRealHead: false`, in memory only, then the full compile follows.
  The orange DRAFT badge warns that card IDs differ from Unity (plan C7). `/api/*` defaults to full. Save PNG and
  `__aetherSave` always wait for the full mesh.
- Invalid or half-saved JSON shows a red toast with line and column; the last good mesh stays.

ScalpFade: `server/scalpFade.ts` mirrors the frozen scorer's `fieldPaint` (256x128 follicle-mask and length textures,
half-float rounding, box mips, the smoothstep and wrapped-noise edge). `web/passes/scalp.ts` evaluates it per pixel on
Tobin's painted submeshes.

## Look calibration (M3)

Hair cards and the clay head share one lighting scale (`LOOK_AMBIENT` 0.6, `LOOK_DIFFUSE` 0.55 in `web/passes/look.ts`).
The cards' broad secondary highlight lobe is tinted by the albedo, as Unity's `AS_HairKKApprox` does
(`spec2 * albedo * specColor2`). Together these bring mq17's cards from light taupe to the same dark brown as the
ScalpFade paint (numbers in `M3_VERIFICATION.md`). The badge stays: it is an approximate look, not URP.

## PBR Fade Pack (optional, look pass only)

Put `hair_fade_alpha.png`, `hair_fade_normal.png`, `hair_fade_ao.png` and `hair_fade_roughness.png` (linear, seamless
in U and V: the V3 stubble tile) into the viewer repo's gitignored `work/fade-pack/` (`fadePackDir` in `viewer.local.json` overrides the folder).
They are never committed, bundled or synced. `/api/fade-pack/<file>` serves only those four names; anything else gets
403. Without them, the "PBR Fade Pack" option is disabled.

In PBR mode (V3 stubble tile, Neon's `CLAUDE_FADE_V3_SHADER_SPEC`) the painted scalp samples the maps at
`(scalpU * tilingU, height * vPerM * tilingU * 0.5)`, repeating in both U and V. `height` is the position along the
head's up axis and `vPerM` is the least-squares slope of scalp V per metre over the painted vertices (`fitScalpVPerMetre`,
about 4.4/m on Tobin). This deviates from the spec's `scalpV`: Tobin's scalp V is clamped to 0 below the scalp region
(3,888 of 7,349 painted vertices), which streaked the tile at the nape. Where scalp V is valid the density is the same.
A head without a usable fit falls back to `scalpV`.

- `uv` depends on the scalp coordinates and head height only, never on the fade progress, so the tile can't stretch where progress is
  flat (below the nape line). Whole-number U repeats keep the seam at the back of the head exact.
- `fadeEnv` = hairline edge × `progress^fadeA.z` × on-scalp, the procedural fade's own envelope.
- Follicle-first dither (V3 polish): in the low tail the paint is individual stubble dots where the tile height `h`
  clears a threshold, with bare skin between them; the veil `fadeEnv * smoothstep(0.18, 0.62, fadeEnv)` takes over
  towards the dense end, and V3's zero-mean height modulation (bell × 0.44) keeps the stubble texture there.
  - The dot coverage is solved so mean opacity = `fadeEnv`, so the fade keeps the procedural envelope's tonal gradient.
  - Mipmapping flattens `h` toward 0.5 (std 0.289 at level 0, 0.168 at level 2), so the shader restores each level's
    contrast before thresholding, and past lod 3 it blends to the smooth mean.
  - Opacity is exactly 0 at `fadeEnv` 0 and exactly 1 at 1, with no shelf.
- AO (70%, normalised to the tile's mean 0.929 so it adds crevice contrast without darkening the whole fade) tints the paint, the normal map (OpenGL Y+) perturbs the head normal by opacity × 0.85, and the matte
  roughness drives a hair-tinted, AO-damped sheen.

In both modes the paint colour is lifted by `FADE_LIFT` and its diffuse blends toward the cards' wrapped diffuse by the
fade weight (`web/passes/look.ts`), so cards and fade sit in Unity's brightness ratio.

The silhouette and id passes never use the pack, so scorer and ID parity can't drift.

## Track 1a: atlas3 and v3 card shading (optional, look pass only)

Bake the 3-map atlas on the canonical tile grid, check it against the canonical atlas pixel rules, then pick it:

```powershell
node --import tsx tools/live-viewer/cli/atlas-layout.ts
```
```powershell
python tools/card-atlas3/bake.py
```
```powershell
node --import tsx tools/card-atlas3/check.ts
```

- `atlas=atlas3` is AnyHair's procedural strand painter, ported, with coverage calibrated per tile to the canonical atlas.
  `atlas=atlas3-hd` is AetherStrand's own clump painter with HairDeck's per-strand conventions; its alpha is the
  canonical atlas alpha, byte for byte.
  `atlas=atlas3-hybrid` (AET-68 option 3) keeps AnyHair's rasterizer but places its strands by the canonical clump
  structure: Gaussian roots, sub-clumps with a shared wave, a tapering clump body, staggered lengths and short tip
  fades, so locks end in points. Coverage is calibrated like `atlas3`.
- `cardShading=v3`: per-strand normal, R / TRT lobes with per-strand shift jitter and sparkle, TT back-light
  transmission, strand AO and depth (see `web/passes/look.ts`).
- The bakes live in the gitignored `work/atlas3/` as candidates: never committed or synced. The canonical atlas and M3
  shading stay the default, and the id and silhouette passes with the default atlas are unchanged.
- Attribution: root `THIRD_PARTY_NOTICES.md`.

## Headless captures (M3)

```powershell
node --import tsx tools/live-viewer/cli/capture.ts --preset unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutMessyQuiffMq17Wip.json --close
```

- Starts its own viewer on 127.0.0.1 (from port 5190), or uses `--url` for a running one.
- Renders in headless Chromium (Playwright, SwiftShader; `--gpu` uses the GPU) and waits for the **full** compile.
- Writes `44-lv-6view.png`, `45-lv-idsheet4.png` (`id_overlay.py sheet4`, unchanged), `46-lv-silhouette-light.png`
  (`silhouette_sheet.py`, unchanged), `47-lv-ab-diff.png` (against `--ab <png>` or this tag's previous 44) and
  `48-lv-manifest.json` into `work/live-viewer/captures/`.
- Raw id, family and look PNGs plus a V2LookRender-format `<tag>_id_legend.json` go to `work/live-viewer/results/<tag>/`.
- `--close` adds proof-camera close-ups for each fade mode.
- A private preset path is refused with 403 before anything is written.

playwright-core is not a dependency of this repo. `viewer.local.json` `"playwrightCore"` points at an installed copy
(here: another checkout's 1.63.0, whose Chromium 1243 is already in the Playwright cache). Without it,
`import('playwright-core')` is tried, and the capture test skips with a reason.

## API

`GET /api/presets`, `/api/head`, `/api/mesh?preset=[&mode=draft]`, `/api/state?preset=[&mode=draft]`, `/api/atlas[?name=]`, `/api/rig`;
`POST /api/capture?name=x.png` saves the page's PNG to `work/live-viewer/captures/` (gitignored);
`GET /api/fade-pack` (availability) and `/api/fade-pack/<one of the four maps>`;
`GET /api/atlas3/<atlas3|atlas3-hd|atlas3-hybrid>/<atlas3_color|atlas3_normal|atlas3_data>.png` (fixed allowlist, from `work/atlas3/`).
Every path is checked by `server/security.ts`: inside contentRoot only, and private references
(`work/refs/**`, `work/scorer/private-held-out/**`, `**/*_ref_sheet.png`) are refused with 403.

## Tests

```powershell
node --import tsx --test tools/live-viewer/test/*.test.ts
```

```powershell
node node_modules/typescript/bin/tsc -p tools/live-viewer/tsconfig.json
```

The look pass is a readable stand-in, not Unity's V2 hair shader. Style approval stays with Unity renders.
