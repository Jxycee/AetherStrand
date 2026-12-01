# AET-46 deep visual review, round 1 (gpt-6.2-astra via Codex, read-only), 2026-11-30 — PARTIAL

Astra hit the Codex 5-hour usage limit before writing a final report. Its last progress note, verbatim:

> I found a winding error in the fitted mesh. More than 99.9% of the measured fade-cap triangles wind opposite their authored normals. At both sampled chips, that makes the two-sided shader turn the visible normal inward. I’m checking how much that costs under the studio fill and rim lights before I post the fix.

Its per-term luminance samples (sRGB value / inverse-tonemapped linear luminance) at pixels side (249,236), side (243,236), back (263,243), back (270,243) of the 512 px views; in dt15 (card SH visibility) the second point of each view is a card and the first is paint:

```
t8  20.4/0.01718  27.6/0.02281  17.4/0.01491  24.8/0.02057
t9  63.0/0.05710  27.6/0.02281  77.7/0.07466  24.8/0.02057
ikk0  20.6/0.01735  27.6/0.02281  43.8/0.03729  24.8/0.02057
iring0  62.0/0.05599  27.6/0.02281  57.4/0.05100  24.8/0.02057
ishvis0  63.0/0.05710  27.6/0.02281  77.7/0.07466  24.8/0.02057
qh5  63.0/0.05710  27.4/0.02263  77.7/0.07466  26.6/0.02199
qh6  63.0/0.05710  27.4/0.02263  77.7/0.07466  27.8/0.02299
qh7  63.0/0.05710  27.4/0.02263  77.7/0.07466  27.8/0.02299
t10 109.4/0.12125  62.8/0.05688 103.9/0.11228  26.8/0.02218
dt11  16.4/0.01425  17.4/0.01496  16.4/0.01425  17.4/0.01496
dt12   4.2/0.00580   6.4/0.00750   3.2/0.00495   3.2/0.00495
dt13   0.0/0.00168   0.0/0.00168   0.0/0.00168   0.0/0.00168
dt14   0.0/0.00168   0.0/0.00168   0.0/0.00168   0.0/0.00168
dt15   0.0/0.00168 231.0/1.01235   0.0/0.00168 231.0/1.01235
dt11 249 236 median RGB [18. 16. 16.] | dt11 243 236 median RGB [19. 17. 17.] | 
dt12 249 236 median RGB [5. 4. 4.] | dt12 243 236 median RGB [8. 6. 6.] | 
dt13 249 236 median RGB [0. 0. 0.] | dt13 243 236 median RGB [0. 0. 0.] | 
dt14 249 236 median RGB [0. 0. 0.] | dt14 243 236 median RGB [0. 0. 0.] | 
dt15 249 236 median RGB [0. 0. 0.] | dt15 243 236 median RGB [231. 231. 231.] | 
dt11 263 243 median RGB [18. 16. 16.] | dt11 270 243 median RGB [19. 17. 17.] | 
dt12 263 243 median RGB [4. 3. 3.] | dt12 270 243 median RGB [4. 3. 3.] | 
dt13 263 243 median RGB [0. 0. 0.] | dt13 270 243 median RGB [0. 0. 0.] | 
dt14 263 243 median RGB [0. 0. 0.] | dt14 270 243 median RGB [0. 0. 0.] | 
dt15 263 243 median RGB [0. 0. 0.] | dt15 270 243 median RGB [231. 231. 231.] | 
```

Claude's follow-up: confirmed from mesh data (TS compile of the shipped preset) that every non-degenerate card triangle on every layer winds against its authored normal, and from the N_smooth/N_geo debug renders (aet46_nrm.png) that N_geo faces into the head on visible cards. Filed as AET-50 (Lead: Codex), blocking AET-46.
