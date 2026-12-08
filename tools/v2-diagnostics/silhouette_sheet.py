# Light-background full-head silhouette sheet (post-process of V2LookRender look shots; cameras and raw renders untouched).
#
#   python tools/v2-diagnostics/silhouette_sheet.py <out.png> <tag> <label> [<tag> <label> ...] [--views front,side]
#
# Dark hair on the charcoal render background hides spikes on the top outline, and the close-up camera crops the top
# off. This keys the uniform background out of each <tag>_<view>.png in work/unity-results/<tag>/ (soft alpha from the
# colour distance to the corner background colour), puts it on a light cream background, and takes one tight 1:1 crop
# per view from the top of the hair down past the eyes. The render clear colour is exact, so only pixels at that exact
# colour (or a few levels off, at anti-aliased edges) are keyed; dark fade paint and eye shadow stay. The crop box comes
# from the hair in the <tag>_id_<view>.png ID map (SC_V2_ID_PASS=1 runs) when present, else the keyed foreground, and is
# the union over all tags, so rows line up.
import sys
import numpy as np
from PIL import Image, ImageDraw

BG_LIGHT = np.array([232, 226, 216], np.float32)  # ~#e8e2d8
LO, HI = 0.5, 6.0                                 # colour distance to the clear colour: <= LO background, >= HI foreground

def load(tag, view):
    a = np.asarray(Image.open(f'work/unity-results/{tag}/{tag}_{view}.png').convert('RGB'), np.float32)
    bg = np.median(np.concatenate([a[:4, :4].reshape(-1, 3), a[:4, -4:].reshape(-1, 3)]), axis=0)
    alpha = np.clip((np.linalg.norm(a - bg, axis=2) - LO) / (HI - LO), 0, 1)
    return a, alpha

def main(argv):
    views = ['front', 'side']
    if '--views' in argv:
        i = argv.index('--views'); views = argv[i + 1].split(','); argv = argv[:i] + argv[i + 2:]
    out, pairs = argv[0], list(zip(argv[1::2], argv[2::2]))
    boxes = {}
    for v in views:
        x0 = y0 = 10 ** 9; x1 = 0
        for tag, _ in pairs:
            _, al = load(tag, v); m = al > 0.5
            try:  # hair pixels from the ID map (1024 px, same framing as the 512 px look shot)
                idm = np.asarray(Image.open(f'work/unity-results/{tag}/{tag}_id_{v}.png').convert('RGB'))
                m = idm.reshape(al.shape[0], idm.shape[0] // al.shape[0], al.shape[1], -1, 3).any(axis=(1, 3, 4))
            except FileNotFoundError: pass
            ys, xs = np.where(m)
            x0, x1, y0 = min(x0, xs.min()), max(x1, xs.max()), min(y0, ys.min())
        side = int((x1 - x0) * 1.25); cx = (x0 + x1) // 2; top = y0 - side // 16
        boxes[v] = (cx - side // 2, top, cx - side // 2 + side, top + side)
    S = 480; rows = []
    for tag, label in pairs:
        row = Image.new('RGB', (S * len(views), S + 20), 'white'); d = ImageDraw.Draw(row)
        d.text((6, 4), f'{label}   ({" | ".join(views)}; background keyed to light)', fill='black')
        for c, v in enumerate(views):
            a, al = load(tag, v)
            comp = a * al[..., None] + BG_LIGHT * (1 - al[..., None])
            pad = 512  # crop boxes may run past the shot: pad with the light background, not black
            big = Image.new('RGB', (a.shape[1] + 2 * pad, a.shape[0] + 2 * pad), tuple(int(c) for c in BG_LIGHT))
            big.paste(Image.fromarray(comp.astype(np.uint8)), (pad, pad))
            bx = boxes[v]; im = big.crop((bx[0] + pad, bx[1] + pad, bx[2] + pad, bx[3] + pad)).resize((S, S), Image.LANCZOS)
            row.paste(im, (c * S, 20))
        rows.append(row)
    sheet = Image.new('RGB', (rows[0].width, sum(r.height for r in rows)), 'white'); y = 0
    for r in rows: sheet.paste(r, (0, y)); y += r.height
    sheet.save(out); print(out, boxes)

if __name__ == '__main__':
    main(sys.argv[1:])
