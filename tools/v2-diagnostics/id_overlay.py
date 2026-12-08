# Guide/card ID pass reader (SC_V2_ID_PASS=1 renders from tools/parity/V2LookRender.cs).
#
#   python tools/v2-diagnostics/id_overlay.py sheet <results-dir> <tag> [out.png]
#       Family-colour sheet for the front and 3/4 views, each authored guide labelled at its projected tip
#       (f0 = fringe_0, b3 = base_3, u = under, c = crest, m = mid, fl = flare, cr = crown, t = top). A white label means
#       the guide or one of its children owns a pixel within 12 px of the tip (point tips fade out before the exact tip); a grey label means the tip is hidden.
#   python tools/v2-diagnostics/id_overlay.py query <results-dir> <tag> <view> x0 y0 x1 y1 [--by card|guide|family]
#       Which cards / guides / families own the pixels in a box (png pixels, y down), largest first.
import json, os, sys
from collections import Counter
import numpy as np
from PIL import Image, ImageDraw

ABBR = {'fringe': 'f', 'base': 'b', 'under': 'u', 'crest': 'c', 'mid': 'm', 'crown': 'cr', 'top': 't'}

def load(d, tag):
    L = json.load(open(os.path.join(d, f'{tag}_id_legend.json')))
    return L

def ids(d, tag, view):
    a = np.array(Image.open(os.path.join(d, f'{tag}_id_{view}.png')).convert('RGB')).astype(np.int64)
    return a[..., 0] + a[..., 1] * 256 + a[..., 2] * 65536  # card + 1, 0 = no hair

def label(gid):
    fam, _, n = gid.rpartition('_')
    if fam.startswith('flare'): return 'fl' + fam[5:] + n
    return ABBR.get(fam, fam[:2]) + n if fam else gid

def sheet(d, tag, out):
    L = load(d, tag); cards = L['cards']
    panels = []
    for view in ('front', '34'):
        fam = Image.open(os.path.join(d, f'{tag}_family_{view}.png')).convert('RGB')
        idm = ids(d, tag, view); tips = L['tips'][view]
        parent_of = np.array([-2] + [c['parent'] for c in cards])  # index by card + 1
        owner = parent_of[idm]
        dr = ImageDraw.Draw(fam)
        for c in cards:
            if c['kind'] != 'guide' or c['guideId'].startswith('guide#'): continue
            x, y, z = tips[c['card']]
            if z <= 0 or not (0 <= x < 1024 and 0 <= y < 1024): continue
            xi, yi = int(round(x)), int(round(y))
            win = owner[max(0, yi - 12):yi + 13, max(0, xi - 12):xi + 13]
            vis = bool((win == c['parent']).any())
            t = label(c['guideId'])
            dr.ellipse((xi - 2, yi - 2, xi + 2, yi + 2), fill=(255, 255, 255) if vis else (90, 90, 90))
            dr.text((xi + 3, yi - 6), t, fill=(255, 255, 255) if vis else (120, 120, 120), stroke_width=1 if vis else 0, stroke_fill=(0, 0, 0))
        panels.append(fam)
    W = sum(p.width for p in panels); H = panels[0].height + 40
    img = Image.new('RGB', (W, H), 'white'); x = 0
    for p in panels: img.paste(p, (x, 40)); x += p.width
    dr = ImageDraw.Draw(img); x = 6
    dr.text((6, 2), f'{tag}: family colours, guide labels at tips (white = tip visible, grey = hidden). Left front, right 3/4.', fill='black')
    for f, rgb in L['families'].items():
        dr.rectangle((x, 20, x + 10, 30), fill=tuple(rgb)); dr.text((x + 13, 19), f, fill='black'); x += 14 + 7 * len(f) + 10
    img.save(out); print(out)

def query(d, tag, view, box, by):
    L = load(d, tag); cards = L['cards']
    x0, y0, x1, y1 = box
    sub = ids(d, tag, view)[y0:y1, x0:x1]
    cnt = Counter(int(v) for v in sub.ravel() if v > 0)
    total = sub.size; hair = sum(cnt.values())
    agg = Counter()
    for k, n in cnt.items():
        c = cards[k - 1]
        key = {'card': f"card {c['card']} {c['guideId']} {c['kind']} child {c['childIndex']}", 'guide': c['guideId'], 'family': c['family']}[by]
        agg[key] += n
    print(f'{view} box {box}: {hair}/{total} px hair ({hair / total:.1%})')
    for k, n in agg.most_common(40): print(f'  {n:6d}  {n / max(1, hair):6.1%}  {k}')

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'sheet': sheet(a[1], a[2], a[3] if len(a) > 3 else os.path.join(a[1], f'{a[2]}_idsheet.png'))
    elif a[0] == 'query':
        by = a[a.index('--by') + 1] if '--by' in a else 'guide'
        query(a[1], a[2], a[3], [int(v) for v in a[4:8]], by)
    else: sys.exit(__doc__ if False else 'usage: see header')
