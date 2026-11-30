"""Slice 2 comparison sheet: one row per view (front, 3/4, side, back), columns
game reference | V1 | V2 slice 1 | one or more V2 slice 2 runs.

The game reference, V1 and V2 slice 1 columns are cropped from the slice 1 sheet
(docs/previews/v2-slice1/v2_undercut_vs_game_vs_v1.png); none of those inputs changed since.

usage: python v2_look_sheet.py <out.png> <work_dir> <tag> [<tag> ...] [--labels "a|b"]
Each tag reads <work_dir>/<tag>_{front,34,side,back}.png written by V2LookRender.cs.
"""
import os
import sys

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
S1 = os.path.join(HERE, "..", "..", "docs", "previews", "v2-slice1", "v2_undercut_vs_game_vs_v1.png")
ROWS = [(34, 454), (464, 884), (894, 1314), (1324, 1744)]
COLS = {"game reference": (10, 228), "V2 slice 1": (240, 660), "V1": (1100, 1520)}
VIEWS = ["front", "34", "side", "back"]
CELL = 420
HEAD = 24


def main():
    args = sys.argv[1:]
    labels = None
    if "--labels" in args:
        i = args.index("--labels")
        labels = args[i + 1].split("|")
        del args[i:i + 2]
    out, work, tags = args[0], args[1], args[2:]
    if labels is not None and len(labels) != len(tags):
        sys.exit(f"--labels has {len(labels)} entries for {len(tags)} tags")
    labels = labels or tags
    s1 = Image.open(S1).convert("RGB")
    fixed = ["game reference", "V1", "V2 slice 1"]
    heads = fixed + labels
    widths = [228 - 10, CELL, CELL] + [CELL] * len(tags)
    sheet = Image.new("RGB", (sum(widths) + 10 * (len(widths) + 1), HEAD + 4 * (CELL + 10) + 10), (34, 35, 40))
    d = ImageDraw.Draw(sheet)
    x = 10
    for ci, (h, w) in enumerate(zip(heads, widths)):
        d.text((x, 6), h, fill=(220, 220, 220))
        for ri, (y0, y1) in enumerate(ROWS):
            y = HEAD + ri * (CELL + 10)
            # Source by column position, never by label: a run labelled "V1" still shows that run.
            if ci < len(fixed):
                x0, x1 = COLS[fixed[ci]]
                cell = s1.crop((x0, y0, x1, y1))
            else:
                cell = Image.open(os.path.join(work, f"{tags[ci - len(fixed)]}_{VIEWS[ri]}.png")).convert("RGB").resize((CELL, CELL), Image.LANCZOS)
            sheet.paste(cell, (x, y))
        x += w + 10
    sheet.save(out)
    print("wrote", out)


if __name__ == "__main__":
    main()
