# Mesh to V2 guides (Track 2, AET-69)

Turns a hair mesh (`.glb` / `.obj`, e.g. Tripo H3.5) into a lock-guide layout for `tools/guide-authoring/authorGuides.ts`.
Needs Python with numpy and Pillow, and the repo's `node_modules`.

```powershell
node --import tsx tools/mesh-to-guides/headFit.ts unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutMessyQuiffMq20Wip.json work/mesh-to-guides/head.json
python tools/mesh-to-guides/mesh_to_guides.py work/tripo-inputs/pack2/models/tobin_hair_01_messy_quiff.glb --head work/mesh-to-guides/head.json --fade-from tools/guide-authoring/layouts/undercut-messy-quiff-mq20.json --out tools/mesh-to-guides/out/TracedMessyQuiffP1.layout.json --preset-id TracedMessyQuiffP1 --name "Traced messy quiff P1" --guides 130 --fit 0.9 --fill-every 2 --smooth 30 --lay-sides --flip-hairline --hairline 18 --volume 1 1 .75 .9
node --import tsx tools/guide-authoring/authorGuides.ts tools/mesh-to-guides/out/TracedMessyQuiffP1.layout.json
# P2 (full sides) uses these flags in place of P1's, and P2 fade swaps "--lay-sides --gaps --feather" for "--fade-cut --skin-fade":
#   --guides 150 --fit .9 --fill-every 2 --smooth 140 --flip-hairline --hairline 18 --volume 1 1 .75 .9 --tuck --coherent --prune --strands 1 --under-strands 0 --samples-per-span 3 --lay-sides --gaps --feather
node --import tsx tools/mesh-to-guides/capture.ts <live viewer checkout> tools/mesh-to-guides/out/TracedMessyQuiffP1.json <tag> --close --gpu
```

## Input

Best: hair only, hollow, face opening clear, textured with visible strand grooves. Any size and facing. A mesh that
includes a head also works (`--mode bust`, chosen by itself), with less care taken over the crown. Meshes stay in the
ignored `work/tripo-inputs/`.

## One-Command Import (`import_hair.py`)

For new `.glb` / `.obj` hair meshes, `import_hair.py` auto-decimates meshes above 300k tris (via Blender when available), selects or applies an archetype preset (`--style quiff|fade-crop|parted-medium|layered-bob|auto`), traces the layout, authors the V2 preset JSON, and runs `validateLockGuides.ts`:

```powershell
python tools/mesh-to-guides/import_hair.py <mesh.glb> --style auto --preset-id MyStyle
```

Key options:
- `--style <quiff|fade-crop|parted-medium|layered-bob|auto>` — archetype preset (`auto` infers from mesh aspect ratio)
- `--yaw-override <deg>` — explicit yaw override in degrees (e.g. `-90` for asymmetric side-parted styles)
- `--no-decimate` / `--decimate-threshold 300000` / `--decimate-target 150000` — control Blender auto-decimation

## Size and shape controls

All are chosen by eye from renders; none is computed.

| Option | Does |
|---|---|
| `--fit 0.9` | whole hair 10 % smaller about the skull (its guides still stay above the skin) |
| `--volume T F S B` | height above the head for top, front, side, back |
| `--lay-sides` | sideburn, over-ear and nape hair lies on the skin |
| `--fill-every 2` | inner layer under every 2nd lock: a hair mesh is a hollow shell |
| `--smooth 30` | guides follow a lock's sweep, not each bump |
| `--flip-hairline` | front locks grow from the hairline (hair combed up off the forehead) |
| `--hairline 18` | two rows along the front hairline that borrow the sweep of the front locks |
| `--fade-cut` | barber cut: ends side and back locks at the template's fade line |
| `--skin-fade` | reshapes the fade scalp field into a continuous skin-tight drop taper (hard-cuts fade-cap cards at 0.085) |
| `--tuck` | roots lie along the scalp under the hair above, narrow, seated low (no dark square root ends) |
| `--coherent` | smoother flow, so locks follow the mesh's sweep instead of crossing |
| `--prune` | trims tips and drops locks that leave the flow around them; ends the quiff at the crest of its roll |
| `--gaps` | adds locks over bare scalp, and (full sides) sideburn and over-ear hair |
| `--feather` | finer, uneven nape hem |
| `--crown-reg` | crown-anchored registration fallback + 8-way yaw disambiguation for shallow/parted caps |
| `--yaw-override <deg>` | explicit yaw override in degrees (e.g. `-90` for asymmetric side-parted styles) |
| `--drape-long` | drapes medium/long hanging hair clear of head/neck with fuller root/taper overlap |
| `--long-reach` | extends `tucked_root` scalp search for long hanging locks |
| `--recess-scalp-fade` | recesses scalp fade edge on natural full-length styles |
| `--soft-hairline` | softens/tapers front hairline row and prevents inward-hooked wisps across parts |
| `--fade-density-mq17` | matches `mq17` temple/nape fade density + recesses forehead hairline edge |

All of the above are off by default, so the P1 layout still regenerates byte for byte.

A root's height is set by its lock's `layer`, not by the traced `points[0]`: the compiler seats the root at
`sdfMargin + layer * layerThickness` and shifts the whole lock by the difference. `--tuck` therefore keeps layers at 0-1.

With `--lay-sides` and no `--fade-cut`, the layout also removes the base preset's stand-in ear capsules (`headSdfPatch`):
Tobin's real head has ears, and the capsules pushed hair up to 17 mm off them. It lowers `sdfMargin` to 0.006 too. Every
layout turns off the preset's automatic hairline row (`guideGenerationPatch`); `--fade-cut` also thins out the template's
own fade-cap cards (`ribbonStylePatch`).

Files: `mesh_io` reads, `shell_register` fits hair-only meshes, `head_align` fits busts, `anyhair_flow` finds strand
direction, `trace_guides` traces, `head_size` sizes, `polish` cleans
up, `mesh_to_guides` runs it all.
