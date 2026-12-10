# Neon context: Drive sync runbook

Neon web (Gemini in the browser) cannot reach Jaycee's PC. It reads one Google Drive folder,
**"AetherStrand Neon context (live)"**, which mirrors the pack built by `buildPack.ts`.

**The one rule: one Drive file per pack name, always the current one.** No `v2`, `final` or dated copies.
The Drive tools agents have can upload and trash, but not overwrite content. So an edited file is synced by
trashing the old Drive file **first**, then uploading the new one under the same name. Trashed files don't appear in
Drive search or in Gemini, so only the current copy is visible.

## Files

| File | Where | Tracked? |
| -- | -- | -- |
| `pack.config.json` | this folder | yes: what goes in the pack |
| `buildPack.ts` | this folder | yes: builds the pack |
| `driveState.ts` | this folder | yes: plan / record / verify |
| pack output | `viewer.local.json` `contextPack.out` (on Jaycee's PC: `C:/Dev/scratch/AetherStrand-v2/work/drive-upload/neon-context/`) | no |
| Drive state | `contextPack.driveState` (`…/work/drive-upload/neon-context-drive.json`): Drive folder id plus `name -> {fileId, sha256}` | no |

The pack output sits in the Claude session folder because the Drive upload tool only accepts file references from there.

## Sync (Claude, or any agent with the Google Drive tools)

1. **Plan copy.** Export the Linear doc "Live hair viewer: build plan for Neon (Dec 9)" to `work/live-viewer/plan.md`,
   turning `<issue … label="AET-n" … />` tags into plain `AET-n`.
2. **Build.** `node --import tsx tools/live-viewer/context/buildPack.ts` (optional `--preset <path> --tag <tag>`;
   for a lasting change, edit `pack.config.json` instead).
   * **Live viewer renders (slots 44–48).** Run `node --import tsx tools/live-viewer/cli/capture.ts` first (full compile
     only). It writes `44-lv-6view.png`, `45-lv-idsheet4.png`, `46-lv-silhouette-light.png`, `47-lv-ab-diff.png` and
     `48-lv-manifest.json` into the viewer repo's `work/live-viewer/captures/`. `buildPack.ts` picks them up under the
     same names (`liveRenders` in `pack.config.json`) and skips any that are missing.
   * **Fast look-dev loop: `--renders-only`.** Rebuilds only `00-README-START-HERE.md`, `02-state.json`, `03`/`04` and
     the renders `40`–`48`. Every other file (the plan copy and the static sources `10`–`37`) is carried over from the
     previous `pack-manifest.json` without being read or hashed. It needs a previous full build and refuses to run
     without one. Steps 3–6 are unchanged.
3. **Plan.** `node --import tsx tools/live-viewer/context/driveState.ts plan` prints the actions, in order:
   * `remove`: trash `trashFileId`, then `driveState.ts forget <name>`.
   * `replace`: trash `trashFileId` **first**, then upload, then `record`.
   * `create`: upload, then `driveState.ts record <name> <newFileId>`.
   * Unchanged files are not touched.
4. **Upload.** Use `create_file` with `parentId` = the state's `folderId`, `title` = `name`, and
   `base64Content` = `fileRef` (the `sha256:<hex>:<path>` file reference, never typed base64).
   * PNG: `contentMimeType: image/png`, `disableConversionToGoogleType: true`.
   * Text (`convertToDoc: true`): `contentMimeType: text/plain`, conversion **on**, so Gemini reads it as a Google Doc.
5. **Verify.** List the folder's live files (`search_files` with `parentId = '<folderId>' and trashed = false`),
   save the result as `[{title, id}]`, then run `driveState.ts verify <listing.json>`. It must print `VERIFY PASS`.
   It fails on a duplicate name, a missing file, a stale file, an id mismatch, or any extra file.
   * Extra or duplicate files: trash every copy that isn't the recorded `fileId`. Never keep two.
6. **Re-run `plan`.** It must show `actions: []` (nothing left to do).

**When to sync:** after a new preset pass lands (renders committed), after changes to the plan doc, and whenever
Jaycee asks. Neon may automate steps 1–6, for example through a Drive API client with Jaycee's approval, but must keep
the trash-first, single-name rule and the `verify` gate.

## What `02-state.json` holds

* `contentRoot`: branch, short HEAD, `dirtyTracked` (edits to tracked files only), and `untrackedFiles` (sorted, at most
  50) with `untrackedCount`. A stray untracked preview PNG no longer reads as a code change, and a loose file under
  `Textures/` shows up by name.
* `compile`: counts, `CompilerStats`, and the largest Bishop step over all cards.
* `guides[]`: every guide with zone, layer, length and card count. Authored guides also carry `tipElevDeg`,
  `maxBishopDeg` (own card) and `maxBishopDegWithChildren`, plus `rootWorld`/`tipWorld` (Unity world, metres,
  4 decimals). `telemetryNotes` defines each field.
* `familyBounds`: the world-space box of every card vertex per id-legend family (`min`, `max`, `extent`, `cards`).
* The compile runs through the viewer's `contract.ts` + `prepareWithFrames`, which is byte-equal to the frozen scorer's
  `prepareHair` (`contract.test.ts`). No timestamps or timings, so an unchanged preset gives unchanged bytes.

## Never in this folder

Reference photos (`work/refs/**`), held-out shag sheets, any `*_ref_sheet.png`, the photo half of
`undercut-fade_views.png`, or the PBR Fade Pack maps (`work/fade-pack/`). `buildPack.ts` refuses blocked paths, every PNG
must come from a render folder or the live viewer's captures folder, and live slots must be the fixed names 44–48.
