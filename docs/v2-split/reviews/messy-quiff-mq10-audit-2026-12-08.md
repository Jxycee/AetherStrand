# Messy quiff mq-10 vs the reference photo: full issue audit (for mq-11)

Date 2026-12-08. Claude. Branch `codex/guide-fit`. Subject: `UndercutMessyQuiffMq10Wip` (7d4bfa2), foundation render
stack (MSAA 4, Step 1c on, `_LockEdgeSpecFade` 0.10, clumped-sparse candidate atlas, core 0). Reference: the
messy-quiff 4-view photo (`work/refs/messy-quiff-4view.jpg`, local only, never committed). The photo leads for this
style only (Jaycee, 2026-12-07).

Evidence: the new guide/card ID pass (`SC_V2_ID_PASS=1`, d3a2e0b), run `work/unity-results/mq10-id2`. Its look shots
are byte-identical to mq10b's, and its ID frames line up with them. Sheets in this folder's sibling:
`docs/previews/v2-slice2/guide-fit/messy-quiff/mq10_idsheet.png` (family colours, guide labels at tips, front and 3/4)
and `mq10_idsheet_sideback.png`. Shares below are of hair pixels in the 1024 px ID frame of that view;
"query" lines come from `tools/v2-diagnostics/id_overlay.py query`.

Scope note: sides, back and whorl were locked in the mq-09 and mq-10 briefs. Issues there are listed anyway, marked
**[locked]**, so Jaycee can decide whether to open them.

## Numbers that frame the audit

| view | hair px | largest families | top-edge owner | bottom-edge owner |
|---|---|---|---|---|
| front | 95 194 | fringe 34 %, crest 21 %, under 13 %, base 11 %, inner 9 % | crest 84 %, flare 10 % | fringe 67 %, base 10 %, FadeCaps 7 % |
| 3/4 | 71 469 | fringe 27 %, crest 21 %, under 10 %, inner 9 %, base 7 % | crest 70 %, sideL 17 % | fringe 55 %, FadeCaps 19 % |
| side | 79 388 | crest 21 %, fringe 15 %, sideLowL 11 %, inner 8 %, sideL 8 % | crest 52 %, sideL 26 %, crown 10 % | fringe 27 %, FadeCaps 25 % |
| back | 86 659 | back 25 %, crown 21 %, backLow 10 %, inner 8 % | crest 45 %, flare 15 % | FadeCaps 26 %, back 24 %, backLow 23 % |

806 cards: 163 guides, 421 children, 222 InnerMass. The median visible card covers only 32–45 px per view. Most of
what the eye sees is slivers.

## Issues, most important first

### 1. The quiff reads as needles, not chunky clumps (front, 3/4, side)
- Photo: the top is a few dozen thick, dark clumps with tapered ends, sweeping up and to viewer-left. A few loose
  strands break the outline.
- Ours: the top outline is a fan of thin needle spikes. In front, 84 % of the top edge is `crest`. The spikes are
  crest guides with labels at their tips: c0, c2 and c4 on the viewer-left; c5–c8 straight up; c9–c12 on the
  viewer-right. The front box y < 230 is owned by crest_4 11 %, crest_8 8 %, crest_2 7 % and crest_6 7 %.
- Cause:
  - Point tips (width 0) on 2–3-strand locks, with the clumped-sparse atlas, make every card end in a needle.
  - Crest pitch 110° with release 0.30 puts most of the length in the free arc, so the needle is long and stands
    up alone.
  - Each crest guide also spawns thin children (strandChildren on), which add more needles.
- mq-11: on crest and mid, use fewer and wider locks (mid width up to about 0.08–0.09, tip width more than 0, or
  blunt or late-taper tips). Lower the pitch on the edge crest locks (c0–c4, c9–c12). Keep the high pitch on the
  centre crest locks only, so the outline is a rounded wave with a few breakers.

### 2. Horizontal spikes at both temples in front (front)
- Photo: the front outline rounds over both temples. Nothing juts sideways.
- Ours: c0, c2 and c4 (viewer-left) and c11–c12 (viewer-right) stick out sideways past the head outline, above the
  ears. The flares also own 10 % of the front top edge (flL/flR labels at the temples).
- Cause: crest spread 1.8 plus bias gives the edge crest locks a strong sideways heading. With pitch 110° their
  free arc leaves the head sideways. Edge drop 20° is not enough.
- mq-11: narrow the crest fan at the edges (spread about 1.2–1.4, or clamp the heading x of the outer three on
  each side). Raise the edge drop (qedge) for the outer locks only.

### 3. Fringe is a curtain of wires, not a few soft clumps (front, 3/4)
- Photo: the front shows two or three chunky locks dipping onto the forehead at centre and viewer-left. Large
  areas of forehead stay clear. The viewer-right lifts away.
- Ours:
  - Fringe owns 34 % of front hair pixels and 67 % of the front bottom edge.
  - The largest cards in the whole front view are the fringe guides themselves: fringe_3 3 771 px, fringe_4 3 713,
    fringe_5 3 422, fringe_6 2 727.
  - They fan into many thin strands across the whole brow, centre to both temples. Many strands reach the
    mid-forehead (f5 tip near the brow).
- Cause:
  - 10 fringe locks with 3 strands each spread evenly over u 0.32–0.68. Even spacing reads as a comb.
  - Point tips plus the sparse atlas thin each lock to wires.
  - Length 0.19 with release 0.65–0.85 still lets the lower layer hang.
- mq-11: drop to 5–6 fringe locks, grouped unevenly (2–3 clumps). Use wider lock bodies (fringe mid width 0.07 or
  more) with blunt or late-taper tips. Keep only the centre and viewer-left ones dipping. Lift the viewer-right
  ones into the quiff. Strands 2.

### 4. Curl loops at the viewer-left temple (front)
- Photo: a soft fall of hair at the left temple.
- Ours: small round loops at the left temple, at f8 and f9.
- Cause: the sweep-end fringe locks have a high pitch (fpi 18–28 at the end, plus jitter up to ±9) and the turn
  fan. Their free arc curls back on itself.
- mq-11: cap pitch at the sweep end at about 10° and turn the jitter down on those two locks.

### 5. Saw-teeth along the fade line at temples, sides and nape (3/4, side, back) **[partly locked]**
- Photo: the fade is a smooth gradient from skin to short hair. There is no visible card edge.
- Ours: rows of flat, dark, pointed wedges along the fade line. The ID map shows they are **FadeCaps cards**
  (yellow in the family sheet). They are not paint: FadeCaps owns 19 % of the 3/4 bottom edge, 25 % of the side and
  26 % of the back; query side y 380–520: FadeCaps 32 %.
- They are non-authored hairline guides (`guide#…`, layer 4) from `lockGuides.interpolateHairline: true`. The
  remaining interpolated rows (`MainLocks`, layer 1, e.g. guide#64) sit along the front hairline.
- **Correction:** in the mq-10 report I said the 3/4 temple saw-teeth were the paint edge. The ID map shows the
  teeth are FadeCaps cards. A smaller staircase on the boundary of the painted dark cap is a second, separate edge.
- mq-11 options:
  - (a) Turn `interpolateHairline` off and cover the hairline with authored short locks.
  - (b) Keep it, but give the fade rows a soft tip and lower alpha so they melt into the paint.
  - (c) Shorten them (`hairlineTipReach`) so they end before the paint edge.
  - (a) is the cleanest; it needs a check that coverage guards still pass.

### 6. No skin fade: dark cap from temple to nape (side, back) **[locked]**
- Photo: a high skin fade. Bare skin above and behind the ear. The back tapers to a V and the lower occiput is skin.
- Ours: the painted scalp cap stays dark all the way down to the ear tops and the nape. The back reads as a bowl
  with a horizontal edge of teeth (back + backLow + FadeCaps own 78 % of the back bottom edge).
- Cause: the scalp fade paint settings (`scalpFadeStart` 0.006, `scalpFadeFull` 0.03) and the back/backLow
  lengths. The fade never reaches skin.
- mq-11 (if unlocked): raise the fade so it reaches skin above the ear and at the nape, and shorten backLow.
  Shape the back into a V by trimming backLow at the sides.

### 7. The front mass lacks forward-and-up volume in side view (side)
- Photo: the side outline rises steadily from crown to the front and ends in a large forward overhang above the
  brow, the highest point at the front.
- Ours: the top line is nearly flat from crown to front. The front ends in thin cyan crest spikes flicking
  forward-up. The volume under them is a thin shell (crest 52 % of the side top edge, sideL 26 %).
- Cause: same as issue 1, plus under, mid and top locks lying close to the scalp (heights 0.03–0.06). Nothing
  builds bulk between the scalp and the crest arc.
- mq-11: raise the mid and under height profiles at the front (qmid, mmid, umid) so the shell itself rises
  toward the front. Let the crest tips finish the wave instead of making it.

### 8. Crown whorl reads as spokes (back) **[locked]**
- Photo: the back top is messy, with chunky pieces swirling loosely. There is no clear spoke pattern.
- Ours: the crown radiates straight spokes from one point (crown owns 21 % of back pixels). The InnerMass shows at
  the centre as a gray disc in the family map.
- mq-11 (if unlocked): add twist (turn) and length jitter to the crown locks, and overlap them so the centre point
  is hidden.

### 9. Flat slabs visible at the hairline (3/4) and InnerMass showing through (all views)
- Ours: flat untextured planes at the front hairline in 3/4. In the family map they are gray (InnerMass) and cyan
  (`MainLocks` hairline rows). InnerMass is 8–9 % of visible hair in every view and 5–11 % of the bottom edges.
- Cause: gaps in the outer layer let the InnerMass shell show. The interpolated hairline rows are straight wide
  cards.
- mq-11: close the gaps with the fringe and base layout (issue 3). Check the InnerMass share drops. If hairline
  rows stay, narrow them.

### 10. Shading: lighter and glossier than the photo (all views)
- Photo: near-black brown hair, matte, with soft broad highlights and deep dark gaps between clumps.
- Ours: reads medium brown with pale streaky highlights, slightly plastic. The preset colours are dark (base
  `#28211d`, highlight `#55483f`). The lift comes from the lighting rig and the highlights. Ring weight is 0.15.
- Cause: not layout. The highlight strength and the lack of dark gaps (few overlapping clumps, issue 1) flatten
  the contrast.
- mq-11: none in layout. Revisit after the clumps are chunkier. A separate shading pass would lower the highlight
  strength and darken the occlusion between clumps.

### 11. Asymmetry is weaker than in the photo (front)
- Photo: the fullest volume and the dipping locks are on the viewer-left. The viewer-right temple is tight and
  shows the fade.
- Ours: after the mq-09 flip the sweep goes the right way. But the top mass is nearly symmetric, with spikes on
  both sides. The viewer-right still has flare and fringe covering the temple (f0, f1, flR labels).
- mq-11: weight crest and mid length and height toward the viewer-left (a left/right gradient). Shorten flR and
  the viewer-right fringe so the right temple shows the fade.

## What is already right (keep)

- The sweep goes toward viewer-left (mq-09), and the right temple tucks.
- There is no split between crest and fringe, and no bare wall at the hairline (mq-09/10).
- Nothing hangs in front of the eye in 3/4 (mq-10).
- The dark hairline edge lines are gone (mq-10).
- Coverage: front 0.993, 3/4 0.981, side 0.969.
- Guards pass on 3 seeds; Bishop step max 22.5 against the shipped ~32–35. TS/C# parity passes.

## Suggested mq-11 scope (layout only unless Jaycee unlocks more)

Issues 1, 2, 3, 4, 7 and 11 are layout fixes in `messy-quiff-gen.py` params plus one or two knobs:
- a per-lock tip shape and tip width for crest and mid;
- a heading clamp on the edge crest locks.

Issue 5(a), turning off `interpolateHairline`, is a one-line layout change. It needs authored hairline cover and a
coverage check. Issues 6 and 8 touch locked areas. Issue 10 is shading. Each mq-11 render should run with
`SC_V2_ID_PASS=1`, so every claim above can be checked by family and guide.
