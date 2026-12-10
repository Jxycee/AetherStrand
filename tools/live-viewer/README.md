# AetherStrand live hair viewer (M1: static viewer)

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
| `view` | `look:front\|34\|side\|back` (sheet camera, r 0.68 m), `proof:front\|34` (r 0.408 m), `orbit:yaw=..:pitch=..:dist=..` |
| `pass` | `look`, `id`, `family`, `layer`, `silhouette` |
| `atlas` | `default` or a key of `atlasOverrides` |
| `head` | `0` hides Tobin |
| `w` | fixed square canvas size in px |
| `frame` | `cx,cy,cz,sx,sy,sz`: look views back off like Unity's `V2OutlineCapture.Frame` for these pinned bounds |

## API

`GET /api/presets`, `/api/head`, `/api/mesh?preset=`, `/api/state?preset=`, `/api/atlas[?name=]`, `/api/rig`;
`POST /api/capture?name=x.png` saves the page's PNG to `work/live-viewer/captures/` (gitignored).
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
