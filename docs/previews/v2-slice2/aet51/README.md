# AET-51 strand alpha + MSAA sheets (Nov 30)

Studio harness, shipped undercutFadeV2 preset on Tobin, same light as AET-46 t11. Raw renders stay in the PC's `work/` folder.

Harness switches (V2LookRender.cs): `SC_V2_ALPHA=1` binds the package `Textures/AetherStrand_AlphaCard.png` as `_AlphaMap` on core and tips; `SC_V2_MSAA` (1/2/4/8, default 4) sets the colour target's MSAA; `SC_V2_ALPHA_TILE` (diagnostic) scales `_AlphaMap` across the card. Pixel coverage now renders into its own single-sample target, so it stays a hard 0.5 cutout whatever the MSAA.

| Tag | Setup |
|---|---|
| a51b | before: no alpha, no MSAA |
| a51c | strand alpha, no MSAA (hard alpha-to-coverage) |
| a51a | strand alpha + 4x MSAA |
| a51d1 | a51a with `_MipCoverageScale` 0 |
| a51d2 | a51d1 with alpha tiled 0.12 across the card |

| Sheet | What it shows |
|---|---|
| `aet51_views.png` | game ref crop, a51b, a51c, a51a at front / 3/4 / side / back. The three renders are nearly identical. |
| `aet51_cl6.png` | CL-6 close-ups (hairline, temple, ear, nape, crown) for a51b / a51c / a51a. Card outlines stay the mesh's leaf and heart shapes. |
| `aet51_back_zoom.png` | back view zoom, before vs after. |
| `aet51_diag.png` | temple close-up and back for a51b / a51a / a51d1 / a51d2. Only d2 shows fine tip serration, which proves the alpha reaches the shader. |

Top-zone pixel coverage (front / 3/4 / side / back): a51b 0.932 / 0.965 / 0.986 / 0.994; a51a and a51c 0.929 / 0.965 / 0.986 / 0.994; a51d2 0.925 / 0.962 / 0.983 / 0.993. All above the floors.

Finding: the package alpha is a whole-card strand sheet (512x1024). The body is opaque (row means 0.83-0.89), gaps sit only in the top ~15% (tip rows 0.25-0.68), and the side columns are opaque (~0.95). V2 maps it across the full card width (AtlasURange is always 0..1), so on narrow cards it mip-averages above the 0.5 cutoff and cannot change silhouettes. 4x MSAA softens edges but does not fix the leaf look. A per-card clump alpha with side-edge falloff and tip breakup (the AET-32 atlas baker) is needed; that is Jaycee's call.
