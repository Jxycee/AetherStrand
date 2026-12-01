# Project review, Dec 1 2026

A look over the whole V2 project while both lanes were paused at their usage limits. No code was changed. The renders were checked against the game reference (`docs/previews/v2-slice2/cl1/cl1_coverage_sheet.png`, first column) and V1.

Scope call (Jaycee, Nov 30 and Dec 1): AetherStrand V2 is Unity only, not a web version. Old web files can be reused as reference. The TS compiler stays only as the CX-3 parity reference.

## The biggest finding

**Every V2 card is drawn fully opaque** (AET-51). The look harness never binds an alpha map, so the shader's white default is used. That makes every card's outline its mesh outline, which is why the hair reads as leaves, petals and scales in almost every sheet from look04 to look40 and the AET-43 nape sheet. Most of the AET-46 chip work reshaped that mesh outline (tip taper, fade-cap chips, back-edge chips, hem points). Game cards get their strand edges and tips from an alpha atlas; geometry only sets the coarse shape. Check this before more geometry rounds.

## Recurring render issues

| Issue | Where it shows | Linear |
|---|---|---|
| Cards read as leaves, petals or scales | Nearly every sheet; aet43_nape_poses_v2 most clearly | AET-51, AET-46 |
| Back hem is a row of evenly spaced points with a hard line under it | look40b bottom row, look36, look39 | AET-46 |
| Front hairline is a flat black paint strip with cards lifting off above it | look39b hairline row, CL-6 places | AET-8 (CL-2, not started) |
| Single stray cards alone in the fade zone at the temple and ear | look39b temple and ear rows | AET-46 |
| Crown whorl centre is a blocky patch of crossing cards | look40_w1/w2, look40b top row | AET-49 item 5 |
| Top and crown read as many small flat locks, not big swept clumps | look40 crowns, look39b crown row | AET-45 |
| Paint lit much darker than the cards (dark chips) | AET-46 t9 to t11 (PC only) | AET-46, AET-50, AET-52 |
| Highlights glitter silver on dark hair; only a preset tint hides it | look11, look12, every dark preset | AET-44 |
| Nape: short hair ends high, the paint band is solid black | look35_t2, aet43 | AET-47 |

## Recurring code issues

- **Card normals wound inward** (N_geo points into the head), found by Astra. AET-50.
- **Angel ring used the wrong vector** (B instead of T), then a falloff too wide. Fixed only in the lane's PC scratch (t10, t11); not committed.
- **Highlights not scaled by base colour.** Shader unfixed; the L8 preset tint is a workaround. AET-44.
- **Paint material replaces the head material**, dropping the avatar's skin maps, and needs a ShaderVariantCollection when made at runtime. AET-52.
- **Paint doesn't copy the card shading values outside the look harness** (`MatchHairShading` has no other caller). AET-52.
- **Flow-grid flips** caused a parting and notch twice (a20baf5, L9), and now the whorl centre flips (AET-49). Worth a flow-field debug view in the harness.
- **Fade cards hover 4.4 to 7.2 mm above the skin** before the binding push, which points at the head fit. AET-48.
- **Borrowed game character names** in the old web code (AET-35 IP audit). Not in the V2 package today.

## Recurring process issues

- **Long tweak rounds before a debug view.** t1 to t11 and h2 to h5 each ran many variants; the causes (ring vector, winding, paint lighting) turned up only once per-term debug renders were made. New rule in the split doc: after two rounds that don't fix a flaw, render a debug view of the cause first.
- **Limits logged instead of fixed.** Several visible flaws went to "known limits" (AET-48), which conflicts with Jaycee's rule to fix visible flaws when seen. AET-49 item 5 and AET-52 now have their own tracking.
- **New renders stay on the PC.** t9 to t11 and the debug-term renders aren't in the repo, so reviews outside the PC can't see them. Commit each reviewed sheet.
- **Codex idle while Claude worked** (fixed by the even split, Nov 30), and **Codex can't post to Linear when run headless** (openai/codex#24135); the Claude lane posts for it then.
