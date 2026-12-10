# M2 verification: live reload, compile worker, quick draft, plus the M1 fixes

Branch `dev/live-viewer` (local commit, not pushed). contentRoot: `codex/guide-fit` @ aa695a6. Node 26.3.0, three 0.187.0,
Vite 8.4.2. Nothing under `src/v2/**`, `tools/scorer/**`, `unity-plugin/**` or any preset was edited. All new code is
in `tools/live-viewer/`.

The look pass is still an approximation, not URP (badge on screen). The only Unity image used is the committed
`docs/previews/.../mq17_4view.png`; no Unity run was made for M2 ("not rendered").

## Checks

| Check | Result |
| -- | -- |
| `node --import tsx --test tools/live-viewer/test/*.test.ts` | **34/34 pass**: 25 M1 tests + 4 ScalpFade + 5 live/worker/draft |
| `tsc -p tools/live-viewer/tsconfig.json` | clean |
| ScalpFade mirror vs scorer `prepareHair().paint` (mip 0) | max difference **< 1e-9** on 4,224 sampled (u, v, w) per preset: undercutLocks (edge breakup 0.15), CenterClump, mq17. Samples cross the U wrap seam, include w below and above 0.5, and include partly faded points |
| Worker compile vs in-process compile | every geometry block **byte-identical** (undercutLocks) |
| M1 "viewer compile equals scorer prepareHair byte for byte" | still passes |
| Edit to new mesh on screen (end to end, real Vite + WebSocket) | **compile + 194 ms** (150 ms of that is the debounce), undercutLocks copy |
| Four saves within 120 ms | **1** compile |
| Mid-save JSON | error event with line/column; `/api/state` keeps serving the last good mesh with `live.error` set |
| `src/v2` edit (on a throwaway contentRoot copy in OS temp) | fresh worker (spawn count +1), loaded in **~0.26–0.28 s**, recompile pushed |
| Stale job | a newer save for the same preset kills the busy worker; the old request is rejected as superseded |
| Narrow window 500 px and 375 px | `scrollWidth == innerWidth`, no element past the right edge; panel stacks under the canvas |
| Wide 1100 px | canvas + 300 px side panel, no horizontal scroll |
| ID pass vs Unity mq16b (M1 protocol: same URL, `frame=`, `clumped-sparse`, 1024 px) | **pixel-identical to the M1 captures** (0 differing pixels in all 4 views), so IoU stays 0.974 / 0.966 / 0.959 / 0.962 (front/34/side/back) and same-card agreement 88.2 / 86.2 / 86.9 / 89.1 % |
| White body edge pixels (look pass, 4 views, outside the eye band) | **0** (before: hundreds per view); background exactly `#e8e2d8` |

### Compile times (warm worker, ms)

| Preset | draft | full | draft cards | full cards |
| -- | -- | -- | -- | -- |
| UndercutMessyQuiffMq17Wip | 572 | 2,894 | 754 | 753 |
| UndercutCenterClumpWip | 138 | 556 | 293 | 293 |
| undercutLocksV2Preset | 300 | 1,325 | 558 | 559 |
| nobleHimeV2Preset | **1,300** | 11,889 | 2,078 | 2,077 |

The undercut presets meet the "< 1 s draft" target. **Hime does not (1.3 s).** I did not reduce the draft further: the
draft is defined as the same preset with `useCustomRealHead: false` (plan §6.3), and any further cut would change what
the draft shows. Card counts differ by one between draft and full on mq17, undercutLocks and Hime (plan C7). The DRAFT
badge says card IDs don't match Unity.

## A. ScalpFade

- `server/contract.ts` now also loads `src/v2/scalpFields.ts` (`sampleScalpFields`).
- `server/scalpFade.ts` mirrors `fieldPaint` from frozen `tools/scorer/raster.ts` without editing it:
  - parameters: start, full (falls back to `lengthLayerThreshold`), curve, edge = `minFollicleMask`, outward, softness,
    fade-edge softness, breakup, maxLengthMm, with `webToMm` from `prepareHair`;
  - textures: the 256×128 follicle-mask and length textures, half-float rounded, with the scorer's 2×2 box mip chain;
  - edge: smoothstep plus wrapped noise.
- The compile message carries `scalpMask` and `scalpLength`. `/api/state` adds `scalpFade` (parameters + `baseColor`).
- The head message carries per-vertex `scalp` (u, v, onScalpWeight) and puts the `group.paint` submeshes last. The browser
  gives them their own material through a geometry group, so the paint flag never bleeds across shared vertices.
- `web/passes/scalp.ts` holds the shader side:
  - one RG half-float texture with the uploaded mip chain, U repeat and V clamp;
  - the same fade math in GLSL;
  - look pass: clay blends toward the preset base colour by the weight;
  - silhouette pass: weight ≥ 0.5 counts as hair (the scorer's paint threshold);
  - id pass: never painted (black occluder).
- UI toggle "ScalpFade (look, silhouette)", default on; URL `fade=0`.
- `src/v2/scalpFadeV2.glsl.ts` exists in contentRoot, but it is a different shader: the URP stubble/shell look, unused
  by anything. It is not what the scorer paints, so the viewer does not use it.

Pixel check against the committed Unity `mq17_4view.png`:
- **Matches Unity:**
  - the fade shape: the diagonal from temple to back above the ear, the scalloped hairline with breakup at the temples
    and in front of the ear, a soft vertical ramp to skin at the sides and nape;
  - CenterClump: the same type of ramp, painted under the cards.
- **Differs from Unity:** the temple edge in Unity is equally crisp, so it is the preset's authored edge and not a
  viewer flaw.

## B. M1 polish

- **White body slivers: fixed.** The root cause was alpha, not winding. The look pass rendered over a transparent clear
  and the page composited the canvas, so partly covered MSAA edge pixels came out white. A new final pass
  (`lookOutputPass`) unpremultiplies, applies ACES, and mixes over the exact lookBg in display-linear space. Also:
  - The convex-centre winding guess is gone. The head/body materials are `DoubleSide`.
  - Normals are welded by position (no shading seam down the back of the head at the scalp UV wrap) and oriented
    outward once for the whole mesh.
  - The look shader picks inside or outside per pixel from the screen-space triangle normal, not by flipping the
    interpolated normal (which lit grazing silhouette pixels with the rim light).
  - I tried centroid interpolation first. It made no difference, so I reverted it.
- **Narrow panel: fixed.** Changes: `box-sizing: border-box`, `min-width: 0`, an auto-fill grid for the view buttons,
  wrapping stats and warnings, `overflow-x: hidden`, and a stacked layout under 760 px.
- **Look AO and root darkening.** bakedAO (`uv0.z`) now also dims direct light (0.55–1.0), not only ambient. Root-to-tip
  darkening is 0.5 at the root rising to 1.0 by 45 % along the card, and spec is scaled with it.
- **"approx look, not URP" badge.** It did not exist in M1 (the M2 brief assumed it did); it is added now, top left.

## C. M2 core

- `server/compileWorker.ts` + `server/workerPool.ts`:
  - one warm `worker_threads` worker, started with tsx's loader;
  - it loads the contract and Tobin once;
  - meshes come back as transferred ArrayBuffers;
  - newest job per preset wins.
- `server/live.ts` keeps, per preset: the version, the newest draft and full results, and the last error.
  - Debounce 150 ms.
  - Draft then full.
  - Only current-version results are announced.
  - Broken JSON keeps the last good mesh.
- `server/plugin.ts`:
  - **Watcher.** Uses Vite's chokidar: contentRoot `src/v2/` plus every preset a tab subscribed to. `add` events count
    too (editors that save by rename).
  - **Events.** Custom `aether:live` events go to every tab over Vite's WebSocket.
  - **Subscriptions.** Tabs subscribe with `aether:subscribe`; disconnects unsubscribe.
  - **HTTP.** Meshes travel over HTTP (`/api/mesh?mode=`); the socket carries only small JSON.
- **Deviation from the brief, for Neon to accept or reject.** The brief says to push the AESV mesh over the WebSocket.
  The socket carries only small JSON events (`compiling`, `mesh` with version/mode/counts, `error` with line/column),
  and each tab then fetches the mesh over HTTP. Reasons:
  - the mq17 mesh is about 11 MB;
  - Vite's HMR channel is JSON-only;
  - one HTTP route (`/api/mesh`) keeps serving agents, captures and tabs the same bytes.
  The extra latency is inside the 194 ms measured above.
- Page:
  - refetches on events and keeps camera/orbit, pass and toggles;
  - the state and the mesh come from two requests; the page checks the mesh's `X-Aether-Version` header against the
    state's version and refetches on a mismatch, so the card list always matches the mesh on screen;
  - DRAFT badge;
  - "Quick draft first" toggle (URL `draft=`; auto-on when a full compile takes over 1.5 s);
  - red toast for parse/compile errors with line and column;
  - Save PNG and `__aetherSave` wait for the full compile.
- Live check in the browser on an ignored scratch copy of mq17 (guide-fit `work/live-viewer/scratch/`, deleted
  afterwards):
  - after orbiting to yaw 79°, a save showed the DRAFT mesh at 0.87 s (754 cards) and the full mesh at 3.6 s (753);
  - the orbit stayed;
  - truncating the file mid-save showed "Preset JSON is invalid at line 31, column 12" and kept the mesh.

Multi-tab: the server broadcasts to every connected client. The automated end-to-end test uses one socket; a second tab
was not separately tested.

## Pixel critique (flaws I see in the M2 renders)

1. **Hair cards are much lighter than Unity.** The viewer shows light taupe; Unity mq17 is dark brown. The painted fade
   uses the true `#28211d`, so cards and scalp read as two colours. Cause: M1's approximate lighting (full-strength wrap
   diffuse + spec on hair, ×0.55 on the clay). Not changed here, because it is outside the M2 brief.
2. **CenterClump crown shows background through gaps between ribbons** (front, 3/4, back). Not compared against a Unity
   CenterClump render in this pass.
3. **Tobin's arm-stump openings and the inside of the body's lower edge show as dark wedges.** They appear at the bottom
   corners of the front view and bottom right of the 3/4 view. This is real open geometry seen from inside, not slivers.
4. **Eyes are still blank white** (M1 carry-over).
5. **The fade's temple edge is crisp and scalloped.** Unity shows the same edge, so this is noted, not a viewer bug.

## Files in the Drive bundle `lv-m2 (<sha>)`

Renders only (no photos, no photo-row sheets):

| File | Shows |
| -- | -- |
| `m2_mq17_scalpfade_before_after.png` | mq17 side and back, ScalpFade off/on |
| `m2_mq17_scalpfade_34_silhouette.png` | 3/4 off/on, silhouette off/on |
| `m2_mq17_4view.png` | mq17, four views |
| `m2_centerclump_4view.png` | CenterClump, four views |
| `m2_id_and_silhouette.png` | id pass (fade off), CenterClump silhouette |
| `m2_body_edges_zoom_front.png` | shoulders/collar, 2× zoom |
| `m2_ui_narrow_500px.jpg`, `m2_ui_narrow_375px.jpg` | narrow-window UI |
| `m2_live_draft_badge_orbit_kept.jpg` | live edit: DRAFT badge, orbit kept |
| `m2_live_error_toast_last_mesh_kept.jpg` | live edit: mid-save JSON toast, last mesh kept |
