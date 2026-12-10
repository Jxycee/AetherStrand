# Open-source integration plan: AnyHair + HairDeck

Status: plan only, nothing ported yet. Jaycee approved open-source components on 2026-12-10 (Apache-2.0, MIT and
similar), with attribution in a root `THIRD_PARTY_NOTICES.md`.

Sources:
- **AnyHair** (DSH Studio, Apache-2.0). A C++20 mesh-to-groom solver with a Blender add-on and a WASM/WebGPU web studio.
  Audited 2026-12-10: the key files read, and the web studio run on Tripo H3.5 exports.
- **HairDeck** (MIT). The card generator behind Tobin's current SleepingCalamity hair. Its cards encode `uv0.y`
  root→tip, `uv0.x > 1.5` core ribbons, and `uv1.x` per-strand random.

## Guard rails (both tracks)

- **Frozen scorer stays as it is.** No change to `tools/scorer/**`: thresholds, references, cameras, the canonical atlas
  or the self-tests. Both tracks are opt-in. With them off, every frozen preset regenerates byte for byte, and
  `compare.mjs`, `V2MathTests` and the 3-seed structural guards stay green.
- **Card UVs and atlas layout stay the same.** Track 1 adds maps on the same `CardAtlasLayout` tile grid (cols, rows,
  pad, `layerFirst`/`layerCount`). The geometry and the id and silhouette passes don't change: 0 differing pixels is
  the gate, measured as in M3 and V3.
- **One commit, one notice.** Each port lands with its `THIRD_PARTY_NOTICES.md` entry in the same commit: source repo
  and commit SHA, licence, the files taken, and what changed. Ported Apache-2.0 files keep their header and get a
  "Modified by AetherStrand" line (Apache-2.0 §4b). The full Apache-2.0 text sits once in `LICENSES/Apache-2.0.txt`,
  and the MIT text with HairDeck's copyright in `LICENSES/MIT-HairDeck.txt`.
- **Approvals.** Changes to `unity-plugin/**` and `src/v2/**` each go through Jaycee: they're frozen this pass, and
  pushes and merges are approved branch by branch. Installing a new package needs Jaycee too, per CLAUDE.md.

## Track 1: glossy 3-map PBR card atlas + upgraded card shading

**Goal.** Cards keep AetherStrand's geometry and 60 FPS budget but get AnyHair's strand readability: individual glossy
strands, root-to-tip value change, and depth inside a lock.

### 1a. Atlas painter port (viewer first)

- **Source.** AnyHair `native/src/card_geometry.cpp`, about lines 1381–1545. It is a self-contained procedural painter:
  6 strand tiles painted into a 3-map atlas, not baked from a mesh.
- **Target.** `tools/card-atlas3/` (Python with `numpy` + `Pillow`, both installed, so nothing new to install). Command:
  `python tools/card-atlas3/bake.py --layout <current atlas layout> --out work/atlas3/`.
  Output is gitignored until Jaycee promotes an atlas (CLAUDE.md: promoting a candidate atlas needs approval).
- **Maps, same tile grid as `AetherStrand_V2CardAtlas.png`:**

  | Map | Channels |
  | -- | -- |
  | `atlas3_color.png` | RGB strand albedo variation (greyscale; tinted by the preset hair colour in the shader), A coverage/alpha |
  | `atlas3_normal.png` | tangent-space normal (OpenGL Y+), the per-strand cylinder bulge |
  | `atlas3_data.png` | R strand ID (random per strand), G root→tip gradient, B depth inside the card (0 front … 1 back), A AO |

- **Tile mapping.** Each AetherStrand layer keeps its tiles. The painter is driven by the current tile parameters
  (strand count, width, taper and clump per layer), so `FadeCaps`, `InnerMass` and the others keep their look. Only the
  per-strand detail is new.
- **HairDeck comparison (decision gate).**
  1. Bake the AnyHair painter's tiles and HairDeck-style tiles (HairDeck's strand-ribbon look, rebuilt from its
     `uv0`/`uv1` conventions) on the same grid.
  2. Render mq17 both ways in the viewer, A/B with the M3 capture CLI (`44`/`47` sheets plus close-ups).
  3. Port the one that reads better per Jaycee, or take AnyHair's painter with HairDeck's per-strand random
     convention, which costs nothing. The criteria are on-screen strand separation at sheet distance, no new aliasing
     at MSAA 4, and an id IoU vs Unity that stays the same.
- **Viewer toggle.** `atlas=atlas3` (an `atlasOverrides` key) plus the new shading model behind a `cardShading=v3`
  param. The default stays the canonical atlas and the M3 shading.

### 1b. Shading upgrade (viewer, then Unity URP)

A Marschner-inspired dual specular, built on the existing `AS_HairKKApprox` Kajiya-Kay path. That path already has two
lobes; this makes them physically placed and per-strand:

- **R lobe** (primary, untinted, narrow). Shifted toward the root by `shiftR = -α` (about -3°); the shift is jittered
  per strand from `data.R`.
- **TRT lobe** (secondary, albedo-tinted, broader). Shifted toward the tip by `+1.5α`, with a sparkle mask from
  `data.R` hashed per strand. This is the tinted secondary M3 already moved to.
- **TT approximation.** Back-light transmission `albedo² · smoothstep(-0.2, 0.6, -dot(L, V)) · (1 - data.B)`, so the
  rim glow comes from thin, outer strands only.
- **Per-strand shading.**
  - Normal from `atlas3_normal`, blended into the ribbon frame; AetherStrand's `onCardFrames` Bishop frames stay the
    tangent basis.
  - Root darkening from `data.G` (the existing `rootShade` uses card UV and is replaced by the painted gradient).
  - Depth and AO from `data.B` and `data.A`, multiplied into the diffuse, and squared into the specular so inner strands
    don't glitter. This also fixes AET-44.
- **Budget.** 3 atlas fetches (one more than today), 2 `pow` per light, no new passes. URP Forward+ keeps the main light
  plus additional lights (fixes the same gap as AET-53 on cards). Target: mq17 (753 cards, about 108k triangles) at
  60 FPS or better at 1080p on the reference GPU, measured in a Unity player build with the Profiler, not in the
  editor.
- **Order.**
  1. Viewer GLSL (`web/passes/look.ts`, a new `cardShadingV3`), A/B against Unity renders of the current shader.
  2. After Jaycee's look approval, a new URP shader variant `AS_HairV3` behind a material keyword in
     `unity-plugin/.../Shaders/` (approval needed). The old shader stays the default until promotion.

**Done check.**
- Viewer A/B sheets and close-ups showing strand-level gloss, with the id and silhouette passes 0 px changed.
- Unity render (2 runs at most per checkpoint) with the frozen scorer guards passing on the canonical atlas.
- A player-build frame time at or below 16.6 ms.
- `THIRD_PARTY_NOTICES.md` entry present, and Jaycee's style sign-off.

## Track 2: mesh-to-V2-guides importer (Tripo H3.5 / Blender sculpt → AetherStrand locks)

**Goal.** Take a hair-only `.glb`/`.obj` (from a Tripo export or a Blender sculpt) plus a head mesh, and emit native
AetherStrand V2 lock guides and layout JSON. Our 60 FPS cards and the V3 ScalpFade then render the shape: AnyHair's
shape reading combined with AetherStrand's runtime.

**Target.** `tools/mesh-to-guides/` on its own branch `claude/mesh-to-guides` (a new tool folder, outside the viewer).
- Python, because AnyHair's `highpoly_h35_solver.py` and our generators already are.
- `numpy` + `Pillow` (installed). `trimesh` (MIT) would load glTF/OBJ, but it isn't installed: installing it is
  Jaycee's call. Without it, a small glTF/OBJ reader on the stdlib does the job.

**Pipeline** (AnyHair source for each stage in brackets):

1. **Load and weld** the mesh. Read the base-colour texture and the UVs.
2. **Register to Tobin.** ICP of the supplied head mesh onto `tools/scorer/heads/tobin_rest.obj` (read-only use), and
   the same transform for the hair. With no head mesh, fit the hair's inner shell to Tobin's skull.
3. **Inner-shell culling** [AnyHair weld + inner-shell cull]. A ray along each face's outward normal that hits another
   hair face first marks that face inner. Keep the outer visible shell plus one under-layer, which becomes AetherStrand's
   `InnerMass` layer.
4. **Direction field.**
   - **Texture-groove flow** [`flow_and_features.cpp` `make_tensor`, `projected_line`]: the structure tensor of
     base-colour luminance in UV space, with its dominant eigenvector carried into 3D through each face's UV tangent
     frame. This is the best item from the audit: it recovers strand direction from Tripo's painted grooves.
   - **Root-to-tip sign** [`highpoly_h35_solver.py` crown geodesic]: geodesic distance on the welded mesh from the crown
     (whorl) seed, by Dijkstra on the edge graph. The flow tensor gives an axis, and the geodesic gradient picks its sign.
   - **Smoothing** [opposite-layer-safe smoothing]: sign-agnostic tensor averaging over neighbours. Neighbours whose
     normals oppose (outer vs under layer) are never averaged.
5. **Roots.** Sample the scalp (Tobin) under the hair coverage on the canonical 2D scalp-UV grid (AET-27 fields), with
   density per zone (crown, top, sides, back, fringe). The zone comes from the same scalp UV the compiler uses.
6. **Trace.** Follow streamlines over the outer shell (offset 2–3 mm outward) from each root until they reach the shell
   boundary or the length cap. Resample each to the preset's control-point count, with per-guide counts allowed after
   AET-64.
7. **Cluster into locks.** k-medoids on curve distance, targeting the style's guide budget (the 107 authored guides in
   mq17 are a good scale). Emit `authoredGuides` with `id`, `zone`, `layer`, `taperStart` and width from the local
   strip width, in `GUIDE_AUTHORING.md` layout format.
8. **Fade.** Tripo paints fades onto the skin texture; there is no hair geometry there. Sample the base colour on the
   head region under the hair and fit ScalpFade's start, full and edge parameters, which feed the V3 stubble fade.

**Validation, all in tools AetherStrand already has:**
- Compile in the live viewer (full compile) and run the id pass plus `id_overlay.py` to name bad guides.
- Silhouette IoU against the source mesh rendered from the same six capture cameras: the viewer draws the `.glb` as an
  overlay, read-only, never sent to Drive or the scorer.
- TS/C# parity on the emitted preset (`compare.mjs`).
- A 3-seed structural-guard run (canonical atlas) before any Unity render.
- Test inputs: the bundled H3.5 sample, plus one Tripo skin-fade export. Only renders, no reference photos, in review
  bundles.

**Done check.**
- One Tripo H3.5 hair converts to a preset that compiles with no guard failures, has a silhouette IoU of at least 0.90
  vs the source, and renders in the viewer at the same 753-card scale.
- `THIRD_PARTY_NOTICES.md` lists the AnyHair stages ported.
- The output is a new preset file, so no existing preset is touched.

## `THIRD_PARTY_NOTICES.md` (created with the first port)

```markdown
# Third-party notices

## AnyHair — DSH Studio — Apache-2.0
Source: <repo URL> @ <commit SHA>  ·  Licence: LICENSES/Apache-2.0.txt
| AetherStrand file | Ported from | Changes |
| -- | -- | -- |
| tools/card-atlas3/paint.py | native/src/card_geometry.cpp L1381–1545 | C++ → Python/numpy; driven by AetherStrand tile params |

## HairDeck — MIT
Source: <repo URL> @ <commit SHA>  ·  Licence: LICENSES/MIT-HairDeck.txt (copyright line kept)
| AetherStrand file | Used for | Changes |
```

## Order

1. Neon signs off V3.
2. Track 1a: atlas painter port and the HairDeck A/B in the viewer.
3. Track 1b: viewer shading.
4. Track 1b: Unity shader, after Jaycee's look approval.
5. Track 2 runs in parallel on its own branch. It needs no change to the viewer or Unity code: it only writes new
   preset JSON.
