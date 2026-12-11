# Mesh to V2 guides (Track 2, AET-69)

Turns a hair mesh (`.glb` / `.obj`, e.g. Tripo H3.5) into a lock-guide layout for `tools/guide-authoring/authorGuides.ts`.
Needs Python with numpy and Pillow, and the repo's `node_modules`.

```powershell
node --import tsx tools/mesh-to-guides/headFit.ts unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutMessyQuiffMq20Wip.json work/mesh-to-guides/head.json
python tools/mesh-to-guides/mesh_to_guides.py work/tripo-inputs/pack2/models/tobin_hair_01_messy_quiff.glb --head work/mesh-to-guides/head.json --fade-from tools/guide-authoring/layouts/undercut-messy-quiff-mq20.json --out tools/mesh-to-guides/out/TracedMessyQuiffP1.layout.json --preset-id TracedMessyQuiffP1 --name "Traced messy quiff P1" --guides 130 --fit 0.9 --fill-every 2 --smooth 30 --lay-sides --flip-hairline --hairline 18 --volume 1 1 .75 .9
node --import tsx tools/guide-authoring/authorGuides.ts tools/mesh-to-guides/out/TracedMessyQuiffP1.layout.json
node --import tsx tools/mesh-to-guides/capture.ts <live viewer checkout> tools/mesh-to-guides/out/TracedMessyQuiffP1.json <tag> --close --gpu
```

## Input

Best: hair only, hollow, face opening clear, textured with visible strand grooves. Any size and facing. A mesh that
includes a head also works (`--mode bust`, chosen by itself), with less care taken over the crown. Meshes stay in the
ignored `work/tripo-inputs/`.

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

Every layout also removes the base preset's stand-in ear capsules (`headSdfPatch`): Tobin's real head has ears, and the
capsules pushed hair up to 17 mm off them. It also turns off the preset's automatic hairline row and lowers `sdfMargin` to
0.006 (`guideGenerationPatch`).

Files: `mesh_io` reads, `shell_register` fits hair-only meshes, `head_align` fits busts, `anyhair_flow` finds strand
direction, `trace_guides` traces, `head_size` sizes, `mesh_to_guides` runs it all.
