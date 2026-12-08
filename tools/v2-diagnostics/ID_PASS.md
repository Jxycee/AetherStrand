# Guide/card ID debug pass (`SC_V2_ID_PASS=1`)

This pass shows which authored guide, child card or InnerMass card owns every hair pixel in the pinned look-shot
views. It is debug only: the look shots, coverage, outline masks and `<tag>_look.json` come out byte-identical with it
on or off (checked on `UndercutMessyQuiffMq10Wip`). It touches no UV channel, main shader or parity-hashed buffer.

## Run it

Add `"SC_V2_ID_PASS": "1"` to the `env` of a `V2LookRender.Run` Unity job (`tools/v2-split/run-unity-jobs.ps1`,
`-List` then `-Only <id> -Approve <hash>`). The pass runs after everything else in `tools/parity/V2LookRender.cs`.

## Outputs (in the job's result folder)

| file | what |
|---|---|
| `<tag>_id_<view>.png` | 1024 px, view = front, 34, side, back. RGB = card index + 1 (R low byte, then G, then B); black = no hair. Unlit, no MSAA, hair alpha as a hard cutout at `_A2CCutoff` (same atlas tile and lock core as the hair shader); head and body drawn black as occluders. |
| `<tag>_family_<view>.png` | Same frames, one colour per family (fringe red, base yellow, under orange, crest cyan, mid blue, flare purple, crown green, top light green, InnerMass gray; other families get their own hue, listed in the legend). |
| `<tag>_id_legend.json` | `families` (name to RGB), `views` (each camera's world-to-clip matrix), `cards` (card, rgb, guideId, family, kind = guide / child / inner, parent guide index, childIndex, layer), `tips` (each card's projected tip per view: png x, png y with y down, depth). |

Guides without an authored id are written `guide#<index>`. In the messy-quiff presets these are the rows that
`lockGuides.interpolateHairline` adds: family `FadeCaps` (layer 4) or `MainLocks` (layer 1).

## Read it

```
python tools/v2-diagnostics/id_overlay.py sheet <results-dir> <tag> [out.png]
python tools/v2-diagnostics/id_overlay.py sheet4 <results-dir> <tag> [out.png]
python tools/v2-diagnostics/id_overlay.py query <results-dir> <tag> <view> x0 y0 x1 y1 [--by card|guide|family]
```

- `sheet`: family colours for front and 3/4, with each authored guide labelled at its tip (f0 = fringe_0, b3 =
  base_3, u = under, c = crest, m = mid, fl = flare, cr = crown, t = top). A white label means the guide or one of its
  children owns a pixel within 12 px of the tip; a gray label means the tip is hidden.
- `sheet4`: all four views, each cropped to the hair and shown at 2x on the light background. The top row has family
  colours and larger tip labels (black = visible, gray = hidden); the bottom row has the look shot in the same crop.
  Use this one to share with others.
- `query`: who owns the pixels in a box, largest first. For example:
  `query work/unity-results/mq10-id2 mq10-id2 front 0 0 1024 230 --by guide` lists the crest guides that make the top
  spikes.

To decode one pixel by hand: `card = R + 256*G + 65536*B - 1`, then look up `cards[card]` in the legend.
