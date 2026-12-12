"""Silhouette IoU benchmark for Track 2 (AET-69).

Compares Live Viewer ID-pass hair masks (<tag>_id_<view>.png) against the aligned + fit + volume-scaled
target .glb hair mesh rasterized through the exact capture cameras (worldToClip from <tag>_id_legend.json)
with matching Tobin head+body z-occlusion (from headWorld.ts).

- Natural (--lay-sides) presets are scored on the full hair silhouette (target gate: >= 0.90).
- Fade (--fade-cut) presets are scored strictly above the fade-cut boundary (excluding the shaved lower zone).
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

import head_align
import head_size
import mesh_to_guides as m2g
from mesh_topology import face_data, unit


def headframe_to_world(pts: np.ndarray, head_to_world: np.ndarray, scale: np.ndarray, offset: np.ndarray) -> np.ndarray:
    hx = -pts[:, 0] * scale[0] + offset[0]
    hy = pts[:, 1] * scale[1] + offset[1]
    hz = pts[:, 2] * scale[2] + offset[2]
    hom = np.stack([hx, hy, hz, np.ones(len(pts))], axis=1)
    return (hom @ head_to_world.T)[:, :3]


def project_world(pts_w: np.ndarray, w2c_col: list[float], size: int = 1024):
    m = np.asarray(w2c_col, dtype=np.float64).reshape(4, 4)  # column-major -> row vector @ m
    hom = np.concatenate([pts_w, np.ones((len(pts_w), 1))], axis=1)
    clip = hom @ m
    w = np.where(np.abs(clip[:, 3]) < 1e-12, 1e-12, clip[:, 3])
    ndc = clip[:, :3] / w[:, None]
    px = (ndc[:, 0] * 0.5 + 0.5) * size
    py = (0.5 - ndc[:, 1] * 0.5) * size
    return px, py, ndc[:, 2], clip[:, 3]


def rasterize_depth(tris: np.ndarray, px: np.ndarray, py: np.ndarray, pz: np.ndarray, cw: np.ndarray, size: int = 1024) -> np.ndarray:
    """Z-buffer rasterizer returning min NDC depth per pixel (+inf where empty)."""
    zbuf = np.full((size, size), np.inf, dtype=np.float32)
    i0, i1, i2 = tris[:, 0], tris[:, 1], tris[:, 2]
    valid = (cw[i0] > 0) & (cw[i1] > 0) & (cw[i2] > 0)
    tris = tris[valid]
    if not len(tris):
        return zbuf
    x0, y0, z0 = px[tris[:, 0]], py[tris[:, 0]], pz[tris[:, 0]]
    x1, y1, z1 = px[tris[:, 1]], py[tris[:, 1]], pz[tris[:, 1]]
    x2, y2, z2 = px[tris[:, 2]], py[tris[:, 2]], pz[tris[:, 2]]
    area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0)
    keep = np.abs(area) > 1e-6
    x0, y0, z0 = x0[keep], y0[keep], z0[keep]
    x1, y1, z1 = x1[keep], y1[keep], z1[keep]
    x2, y2, z2 = x2[keep], y2[keep], z2[keep]
    area = area[keep]
    neg = area < 0
    if neg.any():
        x1n, y1n, z1n = x1[neg].copy(), y1[neg].copy(), z1[neg].copy()
        x1[neg], y1[neg], z1[neg] = x2[neg], y2[neg], z2[neg]
        x2[neg], y2[neg], z2[neg] = x1n, y1n, z1n
        area[neg] = -area[neg]
    minx = np.maximum(0, np.floor(np.minimum(np.minimum(x0, x1), x2)).astype(np.int32))
    maxx = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(x0, x1), x2)).astype(np.int32))
    miny = np.maximum(0, np.floor(np.minimum(np.minimum(y0, y1), y2)).astype(np.int32))
    maxy = np.minimum(size - 1, np.ceil(np.maximum(np.maximum(y0, y1), y2)).astype(np.int32))
    for k in np.flatnonzero((minx <= maxx) & (miny <= maxy)):
        ax, ay, az = x0[k], y0[k], z0[k]
        bx, by, bz = x1[k], y1[k], z1[k]
        cx, cy, cz = x2[k], y2[k], z2[k]
        xlo, xhi, ylo, yhi = minx[k], maxx[k], miny[k], maxy[k]
        xs = np.arange(xlo, xhi + 1, dtype=np.float64)[None, :] + 0.5
        ys = np.arange(ylo, yhi + 1, dtype=np.float64)[:, None] + 0.5
        w0 = (bx - ax) * (ys - ay) - (by - ay) * (xs - ax)
        w1 = (cx - bx) * (ys - by) - (cy - by) * (xs - bx)
        w2 = (ax - cx) * (ys - cy) - (ay - cy) * (xs - cx)
        inside = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
        if not inside.any():
            continue
        zz = (w1 * az + w2 * bz + w0 * cz) / area[k]
        sub = zbuf[ylo:yhi + 1, xlo:xhi + 1]
        sub[inside] = np.minimum(sub[inside], zz[inside].astype(np.float32))
    return zbuf


def compute_target_masks(mesh_file: str, head_file: str, head_world_file: str, template_file: str, views: dict,
                         fit: float = 0.9, volume=(1.0, 1.0, 0.75, 0.9), size: int = 1024,
                         mode: str = "auto", crown_reg: bool = False, yaw_override: float | None = None, drape_long: bool = False):
    head_json = json.loads(Path(head_file).read_text(encoding="utf8"))
    hw_json = json.loads(Path(head_world_file).read_text(encoding="utf8"))
    head = head_align.load_head(head_file)

    head_to_world = np.asarray(hw_json["headToWorld"], dtype=np.float64).reshape(4, 4)
    scale = np.asarray(hw_json["fit"]["scale"], dtype=np.float64)
    offset = np.asarray(hw_json["fit"]["offset"], dtype=np.float64)
    occ_w = np.asarray(hw_json["positions"], dtype=np.float64).reshape(-1, 3)
    occ_tris = np.asarray(hw_json["triangles"], dtype=np.int32)

    head_verts_hf = np.asarray(head_json["positions"], dtype=np.float64)
    head_tris_hf = np.asarray(head_json["triangles"], dtype=np.int32)
    head_w = headframe_to_world(head_verts_hf, head_to_world, scale, offset)

    mesh = m2g.read_mesh(mesh_file)
    al, hair = m2g.register(mesh, head, mode, crown_reg=(crown_reg or drape_long), yaw_override_deg=yaw_override)
    origin = np.array([head.scalp["center"][c] for c in "xyz"])
    v_hf = origin + fit * (al.apply(mesh.vertices) - origin)
    v_hf = head_size.scale_volume(v_hf, head, volume)

    # Exclude inward-facing wig lining so only the exterior hair shell defines the silhouette.
    c_hair, n_hair, area_hair = face_data(v_hf, mesh.triangles)
    lining = np.einsum("ij,ij->i", unit(c_hair - origin), n_hair) < -0.25
    outer_hair = hair & (area_hair > 0) & ~lining
    hair_tris = mesh.triangles[outer_hair].astype(np.int32)

    tmpl = json.loads(Path(template_file).read_text(encoding="utf8"))
    scalp = m2g.Scalp(tmpl["scalpFieldsPatch"], head, fade_cut=True)
    tri_centers = v_hf[hair_tris].mean(axis=1)
    hair_tris_fade = hair_tris[~scalp.faded(tri_centers)]
    head_faded = scalp.faded(head_verts_hf[head_tris_hf].mean(axis=1))

    hair_w = headframe_to_world(v_hf, head_to_world, scale, offset)

    out = {}
    for vname, vinfo in views.items():
        w2c = vinfo["worldToClip"]
        opx, opy, opz, ocw = project_world(occ_w, w2c, size)
        z_occ = rasterize_depth(occ_tris, opx, opy, opz, ocw, size)

        hpx, hpy, hpz, hcw = project_world(head_w, w2c, size)
        z_head_faded = rasterize_depth(head_tris_hf[head_faded], hpx, hpy, hpz, hcw, size)

        gpx, gpy, gpz, gcw = project_world(hair_w, w2c, size)
        z_hair = rasterize_depth(hair_tris, gpx, gpy, gpz, gcw, size)
        z_hair_fade = rasterize_depth(hair_tris_fade, gpx, gpy, gpz, gcw, size)

        full_mask = np.isfinite(z_hair) & (z_hair <= z_occ + 0.001)
        fade_mask = np.isfinite(z_hair_fade) & (z_hair_fade <= z_occ + 0.001)
        lower_fade = np.isfinite(z_head_faded) & (z_head_faded <= z_occ + 0.002) & ~fade_mask
        out[vname] = {"full": full_mask, "fade": fade_mask, "lower_fade": lower_fade, "occ": np.isfinite(z_occ)}
    return out


def eval_tag(results_root: Path, tag: str, targets: dict, fade_cut: bool = False, overlay_out: Path | None = None):
    rdir = results_root / tag
    scores = {}
    inter_tot, union_tot = 0, 0
    panels = []
    for vname in ("front", "34", "side", "back"):
        id_img = np.asarray(Image.open(rdir / f"{tag}_id_{vname}.png").convert("RGB"))
        pred = (id_img[..., 0] | id_img[..., 1] | id_img[..., 2]) > 0
        t = targets[vname]
        if fade_cut:
            valid = ~t["lower_fade"]
            gt = t["fade"] & valid
            pr = pred & valid
        else:
            gt = t["full"]
            pr = pred
        inter = int((gt & pr).sum())
        union = int((gt | pr).sum())
        iou = inter / max(union, 1)
        scores[vname] = round(iou, 4)
        inter_tot += inter
        union_tot += union
        if overlay_out is not None:
            vis = np.full((1024, 1024, 3), [232, 226, 216], dtype=np.uint8)
            vis[t["occ"]] = [194, 188, 182]
            if fade_cut:
                vis[t["lower_fade"]] = [150, 144, 138]
            vis[gt & pr] = [44, 168, 72]      # Green = overlap
            vis[gt & ~pr] = [218, 62, 52]     # Red = target .glb only
            vis[pr & ~gt] = [52, 112, 226]    # Blue = compiled cards only
            ys, xs = np.nonzero(gt | pr | (t["occ"] & (np.arange(1024)[:, None] < 720)))
            y0, y1 = max(0, int(ys.min()) - 24), min(1024, int(ys.max()) + 24)
            x0, x1 = max(0, int(xs.min()) - 24), min(1024, int(xs.max()) + 24)
            side = max(y1 - y0, x1 - x0)
            cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
            y0, x0 = max(0, cy - side // 2), max(0, cx - side // 2)
            crop = Image.fromarray(vis[y0:min(1024, y0 + side), x0:min(1024, x0 + side)]).resize((400, 400), Image.Resampling.BILINEAR)
            d = ImageDraw.Draw(crop)
            d.text((8, 6), f"{tag} {vname}: IoU {iou:.3f}", fill=(20, 20, 20))
            panels.append(crop)
    scores["mean4"] = round(float(np.mean([scores[v] for v in ("front", "34", "side", "back")])), 4)
    scores["overall"] = round(inter_tot / max(union_tot, 1), 4)
    if overlay_out is not None and panels:
        overlay_out.parent.mkdir(parents=True, exist_ok=True)
        sheet = Image.new("RGB", (400 * 4 + 24, 424), (232, 226, 216))
        d = ImageDraw.Draw(sheet)
        mode = "above-fade-cut" if fade_cut else "full-head"
        d.text((8, 5), f"{tag} ({mode}) | mean4={scores['mean4']:.4f} overall={scores['overall']:.4f} | Green=match Red=glb Blue=cards", fill=(20, 20, 20))
        for i, p in enumerate(panels):
            sheet.paste(p, (i * 408, 24))
        sheet.save(overlay_out)
    return scores


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--mesh", default="work/tripo-inputs/pack2/models/tobin_hair_01_messy_quiff.glb")
    ap.add_argument("--head", default="work/mesh-to-guides/head.json")
    ap.add_argument("--head-world", default="work/mesh-to-guides/head_world.json")
    ap.add_argument("--template", default="tools/guide-authoring/layouts/undercut-messy-quiff-mq20.json")
    ap.add_argument("--results", default="C:/Dev/scratch/AetherStrand-live-viewer/work/live-viewer/results")
    ap.add_argument("--fit", type=float, default=0.9)
    ap.add_argument("--volume", type=float, nargs=4, default=(1.0, 1.0, 0.75, 0.9))
    ap.add_argument("--mode", choices=("auto", "hair", "bust"), default="auto")
    ap.add_argument("--crown-reg", action="store_true", help="use upper-cavity registration")
    ap.add_argument("--yaw-override", type=float, default=None, help="override registration yaw in degrees")
    ap.add_argument("--drape-long", action="store_true", help="align long hanging styles using upper-cavity registration")
    ap.add_argument("--natural", nargs="*", default=[])
    ap.add_argument("--fade", nargs="*", default=[])
    ap.add_argument("--overlay-dir")
    ap.add_argument("--out-json")
    args = ap.parse_args()

    res_root = Path(args.results)
    first_tag = (args.natural + args.fade)[0]
    legend = json.loads((res_root / first_tag / f"{first_tag}_id_legend.json").read_text(encoding="utf8"))
    targets = compute_target_masks(args.mesh, args.head, args.head_world, args.template, legend["views"],
                                   fit=args.fit, volume=tuple(args.volume),
                                   mode=args.mode, crown_reg=args.crown_reg, yaw_override=args.yaw_override, drape_long=args.drape_long)
    report = {"fit": args.fit, "volume": list(args.volume), "natural": {}, "fade": {}}
    ov_dir = Path(args.overlay_dir) if args.overlay_dir else None
    for tag in args.natural:
        ov = ov_dir / f"{tag}_iou_overlay.png" if ov_dir else None
        s = eval_tag(res_root, tag, targets, fade_cut=False, overlay_out=ov)
        report["natural"][tag] = s
        print(f"NATURAL {tag:16s}: front={s['front']:.4f} 34={s['34']:.4f} side={s['side']:.4f} back={s['back']:.4f} | mean4={s['mean4']:.4f} overall={s['overall']:.4f}")
    for tag in args.fade:
        ov = ov_dir / f"{tag}_iou_overlay.png" if ov_dir else None
        s = eval_tag(res_root, tag, targets, fade_cut=True, overlay_out=ov)
        report["fade"][tag] = s
        print(f"FADE    {tag:16s}: front={s['front']:.4f} 34={s['34']:.4f} side={s['side']:.4f} back={s['back']:.4f} | mean4={s['mean4']:.4f} overall={s['overall']:.4f}")
    if args.out_json:
        Path(args.out_json).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out_json).write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
