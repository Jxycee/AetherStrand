"""Builds the V2 noble hime preset (long straight hair to mid-back, blunt bangs) from field rules.

Fields are 16 x 12 scalp grids: column c is u = c / 16 (u 0.5 = face front, 0 = back), row r is v = r / 11 (row 0 is
the low ring at ear/nape level, row 11 the crown). The head, scalp surface and dome normals are the canonical web bust,
copied from the undercut preset so both styles fit the same head. Edit the rules here and rerun; the JSON is the output.

Usage: python tools/v2-presets/build_noble_hime.py
"""
import json
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PRESETS = os.path.join(ROOT, 'unity-plugin', 'com.aetherstrand.sculptedhair', 'Presets', 'V2')
W, H = 16, 12

base = json.load(open(os.path.join(PRESETS, 'undercutFadeV2Preset.json'), encoding='utf-8'))
p = json.loads(json.dumps(base))


def azimuth(c):
    """Degrees from the face front, signed (+ = the head's left, x < 0)."""
    return -((c / W) - 0.5) * 360.0


def grid(fn):
    return [round(fn(c, r), 4) for r in range(H) for c in range(W)]


# Bangs: the front top section between the temples, rows 6-9, combed forward and down over the forehead to the brow.
BANG_HALF_AZ = 55.0
BANG_ROWS = range(6, 10)
# Arc from each bang row's root to the brow line (y ~0.36 on the web bust), read off the guide plot.
BANG_LENGTH = {6: 0.26, 7: 0.31, 8: 0.37, 9: 0.43}
LONG_LENGTH = 2.0     # falls long; draped over the shoulders it rises, so the hem is cut after collision (planeAfterCollision)
HEM_Y = -0.6          # mid-back hem height (web units; chin ~0), from the profile reference


def is_bang(c, r):
    # Rows below the bang rows in the front columns are the forehead: hairless, but the hairline roots between them
    # and row 6 interpolate their fields, so they carry the bang values too.
    return abs(azimuth(c)) < BANG_HALF_AZ and r <= max(BANG_ROWS)


def flow_y(c, r):
    if is_bang(c, r):
        return -1.0                       # down the forehead
    if abs(azimuth(c)) < BANG_HALF_AZ and r > max(BANG_ROWS):
        return 1.0                        # crown behind the bangs: over the top to the back
    return -1.0                           # sides and back: straight down


f = p['scalpFields']
f['flowX'] = grid(lambda c, r: 0.0)
f['flowY'] = grid(flow_y)
# The row behind the bangs is short too: fields interpolate, and a root between the last bang row (forward) and the
# crown (back) gets a near-zero comb that gravity turns straight down the face, at whatever length the cells give.
BEHIND_BANG_LENGTH = 0.55


def length(c, r):
    if is_bang(c, r):
        return BANG_LENGTH[max(r, min(BANG_ROWS))]
    if abs(azimuth(c)) < BANG_HALF_AZ and r == max(BANG_ROWS) + 1:
        return BEHIND_BANG_LENGTH
    return LONG_LENGTH


f['length'] = grid(length)
assert all(BANG_LENGTH.get(r) or r < min(BANG_ROWS) for r in range(H) if r <= max(BANG_ROWS))
f['lift'] = grid(lambda c, r: 0.12 if is_bang(c, r) else 0.06)
# follicleMask and clumpDensity stay the undercut's: same hairline on the same head.

p['presetId'] = 'noble_hime_v2'
p['displayName'] = 'Noble Hime (long, blunt bangs)'
p['description'] = ('Long straight hair to mid-back with a blunt hem and blunt bangs to the brow; '
                    'game reference tools/hair-blocks/refs/noble-hime_game_views.json.')
p['seed'] = 20261201

g = p['guideGeneration']
g['segmentsPerGuide'] = 24
g['gravity'] = 1.0
g['stiffness'] = 0.3
g['drape'] = 1.0                 # fall from the widest point of the head, do not wrap under it
# Hair resting on the shoulders spreads out along them: half of that sideways spread is kept (Jaycee, Dec 1: some
# outward spread reads natural, V1 hugged too tight; aim between the current width and the reference). Side tips
# |x| p50: 0.388 at 0, 0.345 at 0.5, 0.308 at 1 (tools/parity/v2-body-fan.ts).
g['bodySpreadTaper'] = 0.5
# Layer stacking (AET-45): bang locks from rows 6-9 and the hairline row lay on one surface and cut through each other,
# drawn as dark diamond chips where their highlights differ (front-ray probe: 12% of top hits had another card within
# ~0.5 mm, tangents > 3 deg apart). Hair with a shorter run over the scalp sinks up to 0.04 under the top layer, so the
# locks stack in comb order with the outer volume unchanged (gate hair IoU within 0.01 of before). 0.3/0.03 left chips
# on the lower bangs; outward stacking at the same strength added volume (front over 0.32 -> 0.46). Renders himeSK3/SK4.
g['layerStack'] = {'perArc': 0.4, 'max': 0.04}
g.pop('crownWhorl', None)
p['guideShell']['scalpOnly'] = True  # long hair below the scalp hangs free of the shell

for m in p['modifiers']:
    if m['type'] == 'cut':
        m.update(minLengthScale=0.97, maxLengthScale=1.0, tipTrimPlaneY=HEM_Y, planeAfterCollision=True)
    # Pinned: the undercut moved to 50 clumps of r 0.11 for its crown locks (AET-45, Dec 1); the hime's look was judged
    # at 30 of r 0.14 and keeps it.
    if m['type'] == 'clump':
        m.update(clumpCount=30, radius=0.14)

# Body for long hair to rest on, fitted to the avatar the harness renders (Tobin) as measured by the look harness's
# body profile (SC_V2_BODYPROFILE=1: bind-pose skin in web units through the inverse head fit, back/front depth per
# 0.05 height band in four |x| bins). Measured: the back is flat at z -0.46 on the midline and -0.47 to -0.49 over the
# shoulder blades (|x| 0.1-0.3) from just below the chin down; chest front z 0.13-0.16; torso half-width 0.50-0.55
# below the arms. Shoulders run from the neck base out to each shoulder; the torso is a midline capsule (flat back
# and chest) and two side capsules (width, shoulder blades). Envelope: the skin is never more than 0.01 outside it
# (the push-out margin); it stands up to ~0.09 proud at the upper back by the neck and below the collarbone, where
# hair rests just off the skin rather than inside it. Web units, chin ~ y 0.
def cap(a, b, r):
    return {'a': dict(zip('xyz', a)), 'b': dict(zip('xyz', b)), 'radius': r}


p['headSdf']['body'] = [
    cap((-0.05, -0.24, -0.25), (-0.50, -0.30, -0.25), 0.24),
    cap((0.05, -0.24, -0.25), (0.50, -0.30, -0.25), 0.24),
    cap((0.0, -0.44, -0.17), (0.0, -1.40, -0.17), 0.32),
    cap((-0.22, -0.44, -0.17), (-0.22, -1.40, -0.17), 0.32),
    cap((0.22, -0.44, -0.17), (0.22, -1.40, -0.17), 0.32),
]
# Shell: sleek on top (0.05), opening toward the low ring (0.15 at row 0) to admit the stand-off of hair falling
# from the widest point of the head; a tighter low shell pinches every strand at the ring (seen on the guide plot).
p['guideShell']['maxOffset'] = grid(lambda c, r: 0.05 + 0.10 * max(0.0, 1.0 - r / 6.0))

p['ribbonStyle']['bluntTip'] = True
p['innerMass']['lengthScale'] = 0.25
p['appearance']['baseColor'] = '#1c1b1f'

def write(preset, name):
    out = os.path.join(PRESETS, name)
    with open(out, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(preset, fh, indent=2)
        fh.write('\n')
    print('wrote', out)


# The noble hime keeps its thin stray tips (Jaycee, Dec 1: they look natural), so its lock stage stays at the stray end.
write(p, 'nobleHimeV2Preset.json')

# Simplified hime: the same style at the clean-lock end of the AET-45 lock stage (each main lock's children merged into
# one wide card), so the lock stage is checked on long hair as well as the undercut. Everything else is shared.
simple = json.loads(json.dumps(p))
simple['presetId'] = 'noble_hime_simple_v2'
simple['displayName'] = 'Noble Hime, simplified (clean locks)'
simple['description'] = 'Clean-lock variant of the noble hime: wide locks instead of thin stray tips. ' + p['description']
simple['lockStage'] = {'cleanTips': 1.0}
# A clean lock needs its own tip shape. The tipTaper 0 inherited from the undercut overrides bluntTip and pinches every
# card to a point; harmless under 1300 thin children, but five times fewer wide cards then leave triangle gaps at the hem
# (back-view geometric cover y -0.55..-0.6: 20% at 0, 89% at 0.3, 96% at 0.55). 0.55 is bluntTip's own default and reads
# as the reference's blunt bangs and hem (renders himeS1-S3, docs/previews/v2-slice2/aet45/og8_*).
simple['ribbonStyle']['tipTaper'] = 0.55
# Bangs keep pointed lock tips at full length (tip taper 0): their points just reach the eyes without covering them,
# which Jaycee picked as the right eye coverage (render himeS1, Dec 1). Blunt bang tips at full length covered the eyes
# (himeS3), and shortening them to clear the eyes (himeB75) lost that coverage. Per-region taper: ribbonStyle.tipTaperGrid.
simple['ribbonStyle']['tipTaperGrid'] = grid(lambda c, r: 0.0 if is_bang(c, r) else 0.55)
write(simple, 'nobleHimeSimpleV2Preset.json')
