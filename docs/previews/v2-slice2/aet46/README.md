# AET-46 shading sheets (Nov 30)

Studio harness: ACES exposure 1.16, no shadow maps. Shipped undercutFadeV2 preset on Tobin. Raw renders stay in the PC's `work/` folder (not committed).

| Sheet | What it shows |
|---|---|
| `aet46_t89_cmp.png` | t8 (before: paint with its own sheen) vs t9 (paint shares the card highlight). t9 shows a pale stripe and dark chips. |
| `aet46_qcmp.png` | qh5–qh7 variants (paint KK/ring off, card SH self-shadow off). |
| `aet46_dbgcmp.png`, `aet46_t9_zoom.png` | flow and normal debug views; t9 close-up. |
| `aet46_dtcmp.png` | t10 (ring on T, sin falloff) and per-term debug renders: 11 albedo, 12 main-light diffuse, 13 highlights, 14 SH ambient, 15 card SH visibility. Paint KK is most of the paint brightening. |
| `aet46_t11cmp.png` | t8 / t10 / t11 (ring `(1-|T·H|)^power`). Ring stripe gone; chips still darker than the paint. |
| `aet46_nrm.png` | debug 16 (N_smooth) vs 17 (N_geo): N_geo faces into the head on visible cards (AET-50). |
| `aet46_t12cmp.png` | t11 vs t12 (harness-only winding flip, `SC_V2_FLIPWIND=1`) and their highlight terms (dt13, dt13f). Correct winding brings the hem cards up to the paint; the opaque-card outline (AET-51) is what remains. |

Top-zone pixel coverage at t11: front 0.932, 3/4 0.965, side 0.986, back 0.994 (unchanged from t8).
