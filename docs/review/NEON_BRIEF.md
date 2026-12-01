# Review brief for a quick outside pass

You're giving a fresh-eyes review of AetherStrand V2, a hair-card generator plugin for Unity (URP). The main test style is an undercut fade on a male head called Tobin. Your report is advice, not a verdict: you won't have the whole history, and the team knows that.

## The target look

"Realistic anime" like modern Final Fantasy titles: game hair cards with clumped, tapered locks, a soft anisotropic highlight, and a short fade at the sides and back that blends into the skin. The reference is the first column of `docs/previews/v2-slice2/cl1/cl1_coverage_sheet.png` (front, 3/4, side, back). The second column is the old V1 generator. When unsure, the team follows Square Enix's published hair-card pipeline.

## Look at these renders first (newest first)

All in `docs/previews/v2-slice2/`. Plain PNGs, no Git LFS.

1. `look40b_crown_back_t7_w1_w2.png`: crown close-up (top) and back view (bottom). Columns: no whorl, whorl w1, whorl w2.
2. `look40_w1_crown_whorl.png`, `look40_w2_crown_whorl.png`: full sheets with the crown whorl.
3. `look39b_t7_vs_t4_cl6_places.png`: close-ups at hairline, temple, ear, nape and crown. Middle column is a debug view (red = painted hair mask, green/blue/yellow dots = card roots by layer).
4. `look39_t7_edge_partly_outward.png`: the current main sheet.
5. `aet43_nape_poses_v2.png`: the lowest fade cards at the nape in four neck poses.
6. `look19_ship8_final_full.png`, `look20_ship8_final_top.png`: an earlier milestone, for comparison.
7. `cl1/cl1_coverage_sheet.png`: the reference, V1 and early V2.

## Code worth reading

- Card mesh: `unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandRibbonGeometry.cs` (card width, tip taper), `AetherStrandUniversalCompiler.cs`, `AetherStrandScalpSampler.cs`, `AetherStrandScalpFields.cs` (flow field, crown whorl).
- Card shader: `Shaders/V2/AetherStrand_HairV2_URP.shader`, `AetherStrand_HairV2Tips_URP.shader`, `AetherStrandHairV2Common.hlsl`.
- Scalp fade paint: `Shaders/V2/AetherStrand_ScalpFadeV2_URP.shader`, `Runtime/V2/AetherStrandScalpUvChannel.cs`.
- Preset: `Presets/V2/undercutFadeV2Preset.json`.
- Render harness: `tools/parity/V2LookRender.cs` (how materials are set up for the sheets).
- Work log: `docs/v2-split/CLAUDE_LOG.md`, `docs/v2-split/CODEX_LOG.md`; past reviews in `docs/v2-split/reviews/`.

Not in the repo yet: a shared lighting file (`AetherStrandHairDiffuse.hlsl`) and the newest renders (t9 to t11), which are still on the developer's PC.

## Already known (so a quick pass can go past them)

- Cards draw fully opaque; the harness binds no alpha map, so card outlines are mesh outlines (leaf/petal look).
- Back hem reads as a row of points; stray cards sit alone in the fade.
- Front hairline is a flat dark paint strip with cards lifting off above it.
- Crown whorl centre has a broken patch.
- Card normals are wound inward; the angel-ring term used the wrong vector (fixed locally, not pushed).
- Highlights aren't scaled by base colour, so dark hair glitters.
- Paint is lit darker than the cards, and the paint material replaces the head material.

If you think any of these is wrong, or has a different cause, say so. That's useful too.

## What we'd like from you

1. The three to five things that most stop it reading like the reference, ranked, each with the render and the spot.
2. Anything in the list above you'd diagnose differently, and why.
3. Anything in the code that looks like a root cause of a visual flaw (file and line where you can).
4. Things that already look right and should be kept.

Keep the report short: one or two sentences per point. Say when a point is a guess.
