# AetherStrand live hair viewer (M2: live reload, worker, quick draft)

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
| `fade` | `0` turns ScalpFade off (look and silhouette passes; the id pass never paints it) |
| `draft` | `1` quick draft first on every edit, `0` never; unset = auto (on when a full compile takes over 1.5 s) |

## Live reload (M2)

Edit the open preset, or any file under contentRoot's `src/v2/`, and every open tab updates:

- The watcher (Vite's chokidar) debounces saves by 150 ms. Compiles run in a `worker_threads` worker
  (`server/workerPool.ts`), so the server stays responsive.
- A newer save for the same preset kills a running compile. A `src/v2` edit starts a fresh worker with a fresh module
  cache.
- Tabs get small `aether:live` events over Vite's WebSocket and fetch the mesh over HTTP. Each tab keeps its camera,
  pass and toggles.
- Quick draft compiles the same preset with `useCustomRealHead: false`, in memory only, then the full compile follows.
  The orange DRAFT badge warns that card IDs differ from Unity (plan C7). `/api/*` defaults to full. Save PNG and
  `__aetherSave` always wait for the full mesh.
- Invalid or half-saved JSON shows a red toast with line and column; the last good mesh stays.

ScalpFade: `server/scalpFade.ts` mirrors the frozen scorer's `fieldPaint` (256x128 follicle-mask and length textures,
half-float rounding, box mips, the smoothstep and wrapped-noise edge). `web/passes/scalp.ts` evaluates it per pixel on
Tobin's painted submeshes.

## API

`GET /api/presets`, `/api/head`, `/api/mesh?preset=[&mode=draft]`, `/api/state?preset=[&mode=draft]`, `/api/atlas[?name=]`, `/api/rig`;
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
