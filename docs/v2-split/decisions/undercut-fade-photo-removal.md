# Undercut-fade photo column removed (Dec 9, 2026)

**Decision (Jaycee, Dec 9):** remove the realistic photo column from the undercut-fade reference. Approved as a
surgical scorer re-freeze, applied going forward on `codex/guide-fit` and `dev/live-viewer` only. No history rewrite,
no force-push, the other branches are untouched.

## Change

- `tools/hair-blocks/refs/undercut-fade_game_views.png` (new, 97 x 830): the illustrated game column, cut from
  x 97..194 of the old sheet. Pixels are byte-identical to that half (checked with PIL).
- `undercut-fade_game_views.json` points at it; the four crops move from x 97 to x 0. Landmarks, mirror flags,
  `hairLumMax` and `hairRowsBelowLobe` are unchanged.
- Removed: `undercut-fade_views.png` (photo + game sheet) and `undercut-fade_views.json` (photo-column crops).
- Updated: `docs/SHARED_TOOLS.md`, comments in `tools/preview/outline.ts` and `tools/preview/shell_fit.ts`.
- No change to `tools/scorer` (`git diff e9b37ce -- tools/scorer` is empty): no threshold, anchor, camera, math or
  self-test change. The scorer's styles use `undercut-fade_tobin_views.json` and `noble-hime_game_views.json`, which are
  untouched.

## Evaluator hash

`tools/hair-blocks/refs` and `tools/preview/outline.ts` are in the protection inventory, so the hash changes:

- before: `2aa5b2ab79f57f6bfdde98099f6e6be6127566be46752f2b34390015826e557b`
- after: `5d6a8367f237dc461901d07bf832f4c3c863221af3b0f86fe5cf710413a0f0dd`

Pin the new value for `--expected-hash`.

The hash covers working-copy bytes, so text files must be checked out normally (CRLF on this Windows setup, as `core.autocrlf` gives). A first attempt hashed a JSON rewritten with LF endings and gave `9637f9a9...`; that value is wrong, do not pin it.

## Verification (portable Node 22.23.5, `tools/scorer/run.mjs`)

- `score`: the payload is identical before and after apart from `evaluatorHash`. `score.json` is identical apart from the hash, and all 96 overlay PNGs are byte-identical.
- `test`: same results before and after, 11 pass and 1 fail. The failure is test 11, which needs the private held-out references that this worktree intentionally lacks. It failed identically before the change.
- `check`: identical apart from the hash.
- Game reference (`undercut-fade_game_views.json` through `tools/preview/outline.ts`): for all four views, the panel pixels, `refHairMask`, `refSilhouetteMask` and landmarks hash identically before and after.
