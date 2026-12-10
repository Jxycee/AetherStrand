# Live viewer M1 (static viewer): verification

Date: 2026-12-09. Branch `dev/live-viewer`, built on `ec1f1dd`, committed locally (not pushed).
contentRoot: `codex/guide-fit` worktree @ `aa695a6` (clean). Node 26.3.0, tsx 4.23, Vite 8.4.2, three 0.187.0.
Nothing was installed and no blocked npm script was approved.

Checked by Claude Code (local tests and pixel checks). Visual QA and sign-off: Neon, via Drive.

## Automated tests: 25 of 25 pass, 0 skipped

`node --import tsx --test tools/live-viewer/test/*.test.ts` (about 13 s). `tsc -p tools/live-viewer/tsconfig.json`: clean.

| File | What it proves |
| -- | -- |
| `contract.test.ts` | Every contract export runs on undercutLocks. The viewer's compile equals the frozen scorer's `prepareHair` **byte for byte**: all 9 mesh arrays, card grouping, lock ids and stats. Counts equal CompilerStats for undercutLocks (15,092 / 16,260, 104 guides, 559 cards), CenterClump and mq-17 (80,076 / 108,116, 179 guides, 753 cards). The card list (guideId, family, kind, parent, childIndex, layer) equals Unity's `mq16b_id_legend.json` for all 753 cards, and all 21 family colours match. |
| `meshCodec.test.ts` | AESV round trip for every block type, 4-byte alignment, fixed mesh block order, rejects bad magic, version or trailing bytes. ID colour encoding and Unity `IdFamily` and palette. |
| `camera.test.ts` | `unityLookAt` reproduces all 4 `tobin.json` scorer matrices. The radius is solved per view (1.75082 m), the target comes from Tobin's real head matrix ((0, 1.8004, -0.0217)), and the worst element error is 7.2e-7 (the limit is 1e-5). Named views use the sheet and proof cameras. Unity's `Frame` back-off works. Legend look cameras are column-major. |
| `security.test.ts` | Traversal, encoded traversal, absolute paths, the sibling-prefix trick and NUL bytes all get 403. Private refs get 403 even inside contentRoot, including through the real HTTP handler. The preset list never shows a blocked path. The config forces 127.0.0.1 with no LAN flag, and the local blocklist can only add entries. The capture route accepts only POST, PNG bytes and safe names, and writes only into the captures folder. |

Test layout follows the goal (`tools/live-viewer/test/`, `web/camera.ts`), not the Neon spec's `shared/` and `client/` folders.

## Live viewer checks (`npm run viewer`, built-in Chromium pane)

* The server listens on `127.0.0.1:5180` only (netstat: `127.0.0.1:5180 LISTENING`).
* Panel counts equal CompilerStats (✓ in the panel) for all three presets:

| Preset | Vertices | Triangles | Guides / children / inner | Cards | Compile |
| -- | -- | -- | -- | -- | -- |
| undercutLocksV2Preset | 15,092 = stats | 16,260 = stats | 104 / 207 / 342 | 559 | 1.36 s |
| UndercutCenterClumpWip | 12,128 = stats | 15,076 = stats | 104 / 221 / 62 | 293 | 0.64 s |
| UndercutMessyQuiffMq17Wip | 80,076 = stats | 108,116 = stats | 179 / 460 / 208 | 753 | 2.77 s |

### Placement against Unity: no offset, no mirror

* **ID pass, measured against Unity** (mq-16, Unity run `mq16b`, same pinned frame bounds and clumped-sparse atlas):

| View | Hair mask IoU | Same card on overlap | Mask centroid offset |
| -- | -- | -- | -- |
| front | 0.974 | 88.2% | (0.2, -0.5) px |
| 34 | 0.966 | 86.2% | (1.1, -1.0) px |
| side | 0.959 | 86.9% | (-0.3, -1.5) px |
| back | 0.962 | 89.1% | (-0.1, -2.3) px |

  The median per-card shift is at most 0.6 px in x and 2.4 px in y. A mirrored or offset camera would put cards on the wrong side, and same-card agreement would fall near 0%. Sheet: `lv-m1_mq16_id_vs_unity.png`.
* **By eye against `docs/previews/v2-slice2/guide-fit/center-clump-01/undercutLocks.png`:** that sheet's two rows are the guide-layout presets **rear-fitted** and **center-clump**, not `undercutLocksV2Preset`. So I compared `UndercutRearFittedWip` and `UndercutCenterClumpWip` with their rows (`lv-m1_rearFitted_vs_unity.png`, `lv-m1_centerClump_vs_unity.png`):
  * Head size and framing are identical in all four views, and the ears sit in the same place.
  * Fringe: the same front cards and the same hairline shape across the forehead.
  * Fade line: the lower card edges at the temple and back follow Unity's fade edge. Unity also paints the fade onto the scalp (ScalpFade), which the viewer does not do yet (flaw 1).
  * Crown and back fringe: same arrangement.
  * `undercutLocksV2Preset` itself is in `lv-m1_undercutLocks_vs_unity.png` for reference. Its hair differs from that sheet, as it should, because the sheet shows other presets.

## Pixel critique (flaws seen in the viewer renders)

1. **No scalp paint (ScalpFade).** Unity paints the faded hair colour onto the scalp below the cards, which draws the fade line and hairline. The viewer head is bare there, so the small FadeCaps triangles at the temples and nape (CenterClump and mq-17, 34 and side views) float on bare skin. Planned with the `scalp` overlay; it needs the scorer's `fieldPaint`, which `raster.ts` does not export.
2. **The look shading is lighter and flatter than Unity:** tan-brown, little root darkening, weak strand highlights. Card gaps show more against the light head and background. This is expected: the look pass is a stand-in, not the V2 shader.
3. **Thin white slivers at the body edges** at the bottom of the front and 34 look views (shoulders and collar). Probably body faces with mixed winding: I set winding per draw from the draw's centre, which fails on non-convex body parts.
4. **Eyes are blank white:** Tobin's render bin has no eye or lash textures. Cosmetic only.
5. **The ID pass is 2–3% smaller than Unity's hair mask.** The viewer uses one trilinear alpha tap with a 0.5 cutoff; Unity uses anisotropic 9x taps and the scorer's `1 + 0.15·lod` mip boost. Card overlap order also differs on about 12% of overlap pixels, from depth ties between coplanar cards.

## Not checked

* **Phone:** not possible in M1. The server is localhost-only by decision (§15 #5), so a phone can't reach it.
* **Chrome on the PC:** checked in the desktop app's built-in Chromium pane, not Jaycee's Chrome. Neon or Jaycee should open `http://127.0.0.1:5180` in Chrome once.
* **Unity:** not compiled, not rendered in this pass. The Unity images used here are earlier runs (`mq16b`, the Dec 6 preview).

## Outside `tools/live-viewer/`

Only `package.json` (the `"viewer"` script) and `.gitignore` (`tools/live-viewer/viewer.local.json`). `package-lock.json` stays uncommitted.
No file under `src/v2`, `unity-plugin`, `tools/scorer`, `tools/parity` or `tools/v2-diagnostics`, and no preset, was changed. Vite warns that extensionless imports won't work with its future native config loader. That is harmless now; it becomes a follow-up if Vite changes the default.
