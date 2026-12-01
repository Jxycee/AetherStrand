"""Fits and scores V2 body capsules (headSdf.body) against the avatar's measured skin.

Input: a look-harness log with the body profile (SC_V2_BODYPROFILE=1): bind-pose skin in web units through the inverse
head fit, back/front z per 0.05 height band in four |x| bins. For every band x bin skin point it marches outward along z
(+z front, -z back) to the capsule envelope: "proud" is envelope beyond the skin (hair rests that far off it), "outside"
is skin beyond the envelope (hair would sink into it past the 0.01 push-out margin).

Model: the two shoulder capsules are kept as given; the chest is N capsules along x out to |x| CHEST_HALF_X (under the
T-posed arms, past where side hair lands, so the chest a strand rests on has no sideways tilt); the torso below is a
midline and two side vertical capsules. Least squares on the gaps, skin outside past 0.01 weighted 400x; random search
from fixed starts and seeds, so a rerun gives the same capsules.

Result on 2026-12-01 (Tobin, v2look_hime4.log), not adopted; recorded on AET-5:
- The noble hime's torso-capsule set scores cost 2.26 (y <= -0.1 bands): its round torso tops stand 0.08-0.13 proud
  of the upper chest and tilt 0.34-0.72 sideways, which fans side hair out over the shoulders (v2-body-fan.ts: side
  tips |x| p50 0.385 with the body, 0.308 without).
- `fit 2` on the y <= -0.1 bands (cost 0.21) removed the fan (tips p50 0.328, back hair IoU 0.839 -> 0.862) but its
  upper chest capsule rose behind the neck and the shoulder-front corner stood 0.23 proud: side hair IoU 0.641 ->
  0.547, 3/4 0.635 -> 0.589 (hime6, docs/previews/v2-slice2/aet5/og5_hime6_body_sheet.png).
- With the shoulder-top bands included (this version) the top capsule's ridge ran along x and strands slid off its
  end to |x| 0.96. Capsules along x cannot follow the skin turning back toward the T-posed arm; a better body proxy
  (avatar-derived at bind time) is the follow-up.

Usage: python tools/v2-presets/fit_body_capsules.py <look log> score            (scores the noble hime builder's set)
       python tools/v2-presets/fit_body_capsules.py <look log> fit [chestCount]  (default 2)
"""
import math
import random
import re
import sys

SHOULDERS = [((-0.05, -0.24, -0.25), (-0.50, -0.30, -0.25), 0.24), ((0.05, -0.24, -0.25), (0.50, -0.30, -0.25), 0.24)]
CHEST_HALF_X = 0.55
MARGIN = 0.01


def read_profile(log_path):
    text = open(log_path, encoding='utf-8', errors='replace').read()
    line = re.search(r'V2LOOK body profile.*', text).group(0)
    pts = []
    for seg in line.split('|')[1:]:
        m = re.match(r'\s*(-?[\d.]+):\s*(.*)', seg)
        if not m:
            continue
        y = float(m.group(1)) - 0.025
        bins = [(float(a.replace('Infinity', 'inf')), float(b.replace('Infinity', 'inf')))
                for a, b in re.findall(r'(-?[\d.]+|-?Infinity)/(-?[\d.]+|-?Infinity)', m.group(2))]
        if y > 0.05 or y < -1.0:
            continue  # head above, hips below: no hair rests there
        for k, (bz, fz) in enumerate(bins[:4]):
            if not (math.isfinite(bz) and math.isfinite(fz)) or bz >= fz - 0.05:
                continue  # empty bin, or an arm crossing the band
            x = 0.05 + 0.1 * k
            if y > -0.1 and x < 0.2:
                continue  # the neck, which the head SDF's neck capsule covers; the shoulder tops beside it are fitted
            pts += [((x, y, bz), -1), ((x, y, fz), 1)]
    return pts


def capsule_distance(p, c):
    a, b, r = c
    ba = [b[i] - a[i] for i in range(3)]
    pa = [p[i] - a[i] for i in range(3)]
    h = max(0.0, min(1.0, sum(pa[i] * ba[i] for i in range(3)) / sum(v * v for v in ba)))
    return math.dist(p, [a[i] + ba[i] * h for i in range(3)]) - r


def envelope(p, caps):
    return min(capsule_distance(p, c) for c in caps)


def gap(p, s, caps):
    """> 0: envelope proud of the skin by this much along s*z; < 0: skin outside the envelope by -this."""
    d = envelope(p, caps)
    if d > 0:
        return -d
    z = p[2]
    while envelope((p[0], p[1], z), caps) <= 0 and abs(z - p[2]) < 0.6:
        z += s * 0.005
    return abs(z - p[2])


def cost(caps, pts):
    c = 0.0
    for p, s in pts:
        g = gap(p, s, caps)
        c += 400 * (-g - MARGIN) ** 2 if g < -MARGIN else (g * g if g > 0 else 0.0)
    return c


def build(q, chest_count):
    caps = list(SHOULDERS)
    for i in range(chest_count):
        cy, cz, cr = q[3 * i:3 * i + 3]
        caps.append(((-CHEST_HALF_X, cy, cz), (CHEST_HALF_X, cy, cz), cr))
    ty, tz, tr = q[3 * chest_count:3 * chest_count + 3]
    return caps + [((x, ty, tz), (x, -1.40, tz), tr) for x in (0.0, -0.22, 0.22)]


def report(caps, pts):
    rows = {}
    for p, s in pts:
        rows.setdefault(p[1], {}).setdefault(round(p[0], 2), {})[s] = gap(p, s, caps)
    print('back/front gap per band (+ envelope proud of skin, - skin outside envelope); bins |x| 0.05 0.15 0.25 0.35')
    for y in sorted(rows, reverse=True):
        cells = [f"{rows[y][x][-1]:+.3f}/{rows[y][x][1]:+.3f}" if x in rows[y] else '     ----/  ----' for x in (0.05, 0.15, 0.25, 0.35)]
        print(f'  y {y:+.3f}: ' + '  '.join(cells))
    gaps = [gap(p, s, caps) for p, s in pts]
    print(f'worst skin outside {max(0.0, -min(gaps)):.3f}  worst proud {max(gaps):.3f}  cost {cost(caps, pts):.4f}')


def fit(pts, chest_count):
    starts = {1: [[-0.45, -0.2, 0.28, -0.72, -0.17, 0.33]],
              2: [[-0.25, -0.18, 0.2, -0.5, -0.2, 0.27, -0.75, -0.18, 0.34],
                  [-0.3, -0.2, 0.22, -0.55, -0.19, 0.3, -0.8, -0.17, 0.33]]}[chest_count]
    best = None
    for si, q in enumerate(starts):
        random.seed(20 + si)
        c_best, step = cost(build(q, chest_count), pts), 0.03
        for it in range(1200):
            t = [v + random.gauss(0, step) for v in q]
            for k in range(2, len(t), 3):
                t[k] = max(0.1, t[k])
            c = cost(build(t, chest_count), pts)
            if c < c_best:
                c_best, q = c, t
            if it % 300 == 299:
                step *= 0.5
        if best is None or c_best < best[0]:
            best = (c_best, q)
    return build([round(v, 3) for v in best[1]], chest_count)


if __name__ == '__main__':
    pts = read_profile(sys.argv[1])
    if sys.argv[2] == 'fit':
        caps = fit(pts, int(sys.argv[3]) if len(sys.argv) > 3 else 2)
        print(repr(caps))
    else:
        sys.path.insert(0, __import__('os').path.dirname(__file__))
        import json
        preset = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', '..', 'unity-plugin',
                                'com.aetherstrand.sculptedhair', 'Presets', 'V2', 'nobleHimeV2Preset.json'), encoding='utf-8'))
        caps = [(tuple(c['a'][k] for k in 'xyz'), tuple(c['b'][k] for k in 'xyz'), c['radius']) for c in preset['headSdf']['body']]
    report(caps, pts)
