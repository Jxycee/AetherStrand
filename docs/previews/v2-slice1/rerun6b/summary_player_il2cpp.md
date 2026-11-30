# Hybrid proof, 2026-11-29 20:10 (standalone player, release build)

GPU: NVIDIA GeForce RTX 5070 (Direct3D11), Unity 6000.6.5f1. Locks baseline 160746 tris, hybrid 160962 tris + mass 7865 tris. Hybrid mass conformed to skull: 3755/3997 vertices moved over 0.2 web-mm; largest push out 26.2 web-mm, in 30.9 web-mm.

## Depth prepass

Hybrid at rest, 1080p close. Changed = hair pixels whose linear luminance moved over 0.02 against the matrix render; holes = hair pixels that now show what is behind the hair. Priming restored to Disabled afterwards.

| alpha | variant | hair px | changed % | holes % | mean abs diff (linear lum) |
|---|---|---|---|---|---|
| MSAA 4x + A2C | matrix render | 678013 | 0 | 0 | 0 |
| MSAA 4x + A2C | depth texture | 678013 | 0.00 | 0.00 | 0.0000 |
| MSAA 4x + A2C | priming forced | 678013 | 0.00 | 0.00 | 0.0000 |
| clip | matrix render | 673636 | 0 | 0 | 0 |
| clip | depth texture | 673636 | 0.00 | 0.00 | 0.0000 |
| clip | priming forced | 673636 | 0.00 | 0.00 | 0.0000 |

Images: depth_<alpha>.png = matrix render | depth texture | priming forced (tone mapped); depth_<alpha>_diff_x8.png = |last variant - matrix| x 8. Where priming made no difference at all, URP may have turned it off for this camera (it does with some MSAA set-ups), which this check cannot see.

| res | alpha | camera | hair | GPU ms/frame (median / p95, FTM) | burst ms/render | hair GPU cost ms | overdraw mean/p95/max | shimmer (hair only) | pops | NaN/inf px (none) | solver+mesh CPU ms (solver / mesh) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1080p | MSAA 4x + A2C | close | Baseline | 1.34 / 1.55 (none 0.15 / 0.16) | 1.46 (none 0.28) | 1.19 | see TAA row | 0.0203 (raw 0.0305, peak 0.0467) | 0 | 0 (0) | 7.70 (4.36 / 3.38) |
| 1080p | MSAA 4x + A2C | close | Hybrid | 1.23 / 1.37 (none 0.15 / 0.16) | 1.35 (none 0.28) | 1.08 | see TAA row | 0.0223 (raw 0.0326, peak 0.0485) | 0 | 0 (0) | 8.18 (4.29 / 3.92) |
| 1080p | MSAA 4x + A2C | close | HybridLocks | 1.24 / 1.39 (none 0.15 / 0.16) | 1.32 (none 0.28) | 1.09 | see TAA row | 0.0223 (raw 0.0326, peak 0.0466) | 0 | 0 (0) | 8.38 (4.31 / 4.05) |
| 1080p | MSAA 4x + A2C | close | HybridMass | 0.18 / 0.19 (none 0.15 / 0.16) | 0.31 (none 0.28) | 0.03 | see TAA row | 0.0025 (raw 0.0127, peak 0.0238) | 0 | 0 (0) | 8.22 (4.27 / 3.94) |
| 1080p | MSAA 4x + A2C | mid | Baseline | 0.78 / 0.93 (none 0.12 / 0.14) | 0.94 (none 0.31) | 0.66 | see TAA row | 0.0028 (raw 0.0066, peak 0.0085) | 0 | 0 (0) | 7.68 (4.33 / 3.35) |
| 1080p | MSAA 4x + A2C | mid | Hybrid | 0.80 / 0.96 (none 0.12 / 0.14) | 1.03 (none 0.31) | 0.67 | see TAA row | 0.0031 (raw 0.0069, peak 0.0091) | 0 | 0 (0) | 8.22 (4.27 / 3.97) |
| 1080p | clip + dither + TAA | close | Baseline | 1.29 / 1.48 (none 0.08 / 0.09) | 1.19 (none 0.15) | 1.21 | 13.2 / 32.0 / 68 | 0.0213 (raw 0.0326, peak 0.0480) | 0 | 0 (0) | 7.67 (4.34 / 3.31) |
| 1080p | clip + dither + TAA | close | Hybrid | 1.24 / 1.42 (none 0.08 / 0.09) | 1.20 (none 0.15) | 1.16 | 12.0 / 32.0 / 60 | 0.0244 (raw 0.0357, peak 0.0511) | 0 | 0 (0) | 8.26 (4.30 / 3.97) |
| 1080p | clip + dither + TAA | mid | Baseline | 0.74 / 0.88 (none 0.06 / 0.07) | 0.77 (none 0.16) | 0.68 | 16.9 / 44.0 / 86 | 0.0030 (raw 0.0081, peak 0.0106) | 0 | 0 (0) | 7.80 (4.35 / 3.46) |
| 1080p | clip + dither + TAA | mid | Hybrid | 0.79 / 1.01 (none 0.06 / 0.07) | 0.82 (none 0.16) | 0.73 | 15.2 / 42.0 / 94 | 0.0033 (raw 0.0084, peak 0.0112) | 0 | 0 (0) | 8.35 (4.29 / 4.00) |
| 1440p | MSAA 4x + A2C | close | Baseline | 1.88 / 2.21 (none 0.23 / 0.30) | 1.99 (none 0.39) | 1.66 | see TAA row | 0.0204 (raw 0.0308, peak 0.0468) | 0 | 0 (0) | 7.84 (4.39 / 3.46) |
| 1440p | MSAA 4x + A2C | close | Hybrid | 1.72 / 1.91 (none 0.23 / 0.30) | 1.94 (none 0.39) | 1.49 | see TAA row | 0.0230 (raw 0.0334, peak 0.0489) | 0 | 0 (0) | 8.29 (4.29 / 4.00) |
| 1440p | MSAA 4x + A2C | mid | Baseline | 1.01 / 1.17 (none 0.18 / 0.20) | 1.23 (none 0.33) | 0.82 | see TAA row | 0.0029 (raw 0.0069, peak 0.0086) | 0 | 0 (0) | 7.77 (4.35 / 3.42) |
| 1440p | MSAA 4x + A2C | mid | Hybrid | 0.98 / 1.19 (none 0.18 / 0.20) | 1.27 (none 0.33) | 0.80 | see TAA row | 0.0032 (raw 0.0072, peak 0.0092) | 0 | 0 (0) | 8.30 (4.29 / 4.04) |
| 1440p | clip + dither + TAA | close | Baseline | 1.65 / 1.91 (none 0.11 / 0.12) | 1.52 (none 0.16) | 1.54 | 13.2 / 32.0 / 68 | 0.0218 (raw 0.0329, peak 0.0484) | 0 | 0 (0) | 7.77 (4.38 / 3.37) |
| 1440p | clip + dither + TAA | close | Hybrid | 1.54 / 1.88 (none 0.11 / 0.12) | 1.43 (none 0.16) | 1.44 | 12.0 / 32.0 / 62 | 0.0247 (raw 0.0359, peak 0.0503) | 0 | 0 (0) | 8.27 (4.30 / 3.97) |
| 1440p | clip + dither + TAA | mid | Baseline | 0.92 / 1.23 (none 0.08 / 0.09) | 0.98 (none 0.17) | 0.85 | 16.9 / 44.0 / 86 | 0.0031 (raw 0.0079, peak 0.0101) | 0 | 0 (0) | 7.78 (4.39 / 3.36) |
| 1440p | clip + dither + TAA | mid | Hybrid | 0.89 / 1.35 (none 0.08 / 0.09) | 0.96 (none 0.17) | 0.81 | 15.2 / 42.0 / 92 | 0.0035 (raw 0.0083, peak 0.0107) | 0 | 0 (0) | 8.27 (4.29 / 3.95) |

Notes: hair GPU cost = median GPU frame time with hair minus without (FrameTimingManager), or the burst figure when FTM is off. Burst = wall time of 16 back-to-back renders of one frame, then a GPU sync, divided by 16. Overdraw = rasterised hair layers per covered pixel, clipped fragments included (an upper bound). Shimmer = mean |f(t+1) - 2 f(t) + f(t-1)| of linear luminance over the frame, minus the no-hair run: smooth motion scores low, flicker and pops score high. Pops = frames whose shimmer is over 3x the run's median. NaN/inf px = sampled pixels (every 2nd row and column) that were not finite, over the run, with the first frame; they count as black in the shimmer. TAA here has camera motion vectors only (the hair mesh is written on the CPU), so hair that moves with the head can ghost.
