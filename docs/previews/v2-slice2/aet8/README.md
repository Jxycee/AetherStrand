# AET-8 hairline diagnosis sheet (Dec 1)

`aet8_s2_cl6.png`: render s2 on v2 at 7407370 (AET-50 winding in, MSAA 1, no strand alpha), the five CL-6 places. Left: beauty. Right: debug (hair hidden, the follicle-mask paint edge in red at every length, card roots as dots: green main lock, blue fade cap, yellow InnerMass).

What it shows:
- Front hairline: the lower ~2/3 of the painted band has no roots. At the front centre the length field is above full-paint length (0.042) all the way down (0.045 at v=0.40), so the paint's lower edge is set by the follicle-mask edge alone (minFollicleMask 0.25, outward 0.4 x softness 0.12, breakup 0.15): full paint by mask ~0.32, v ~0.486. Root spacing grows as 1/sqrt(mask) (Bridson), so the first roots sit at mask ~0.6-0.7, v ~0.52 (y 0.597). That is a rootless band of roughly 8-9 mm on the scalp, wider on screen at the hairline camera angle. It is not the 0.042 / 0.085 threshold gap.
- Temple: blue fade-cap roots are sparse inside full paint (fade-card keep is only a few percent at L 0.039-0.044 there). The game ref shows the sides as a smooth painted fade with no cards, so the paint is right and the lone chips are the flaw (AET-46).
- Ear, nape: mostly paint with a few lone fade tips; same reading as the temple.
- Crown: dense roots; busy per-card highlight speckle; the whorl patch is visible (AET-49 item 3 / AET-45).

Top-zone coverage: 0.932 / 0.965 / 0.986 / 0.994 (front / 3/4 / side / back).
