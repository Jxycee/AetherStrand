"""Hair mesh (.glb / .obj) -> AetherStrand V2 lock-guide layout for tools/guide-authoring/authorGuides.ts.

  1. read and weld the mesh                          mesh_io.py
  2. register it to Tobin                            shell_register.py (hair only, primary) or head_align.py (bust, fallback)
  3. keep hair, drop lining / face / skin / fade     here + trace_guides.outer_visible
  4. groove + curvature flow, root-to-tip sign       anyhair_flow.py (Apache-2.0 port) + trace_guides.build_shell
  5. trace, pick a covering set, apply the size chosen by eye  trace_guides.py, head_size.py
  6. root each lock on the scalp and write the layout here

Usage: python tools/mesh-to-guides/mesh_to_guides.py <mesh> --head head.json --fade-from <layout.json> --out <layout.json>
       --preset-id ID [--mode auto|hair|bust] [--guides 110] [--fade-cut] [--fit 1] [--fill-every N] [--smooth N] [--lay-sides] [--flip-hairline] [--hairline N] [--volume T F S B] [--report report.json]
head.json comes from headFit.ts.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

import numpy as np

import anyhair_flow as ah
import head_align
import head_size
import polish
import shell_register
import trace_guides as tg
from mesh_io import read_mesh, sample_base_color
from mesh_topology import (components, face_data, relief, smooth_vertices, unique_edges, unit)

HAIRLINE_WIDTH = 0.7  # of a full lock
FILL_HEIGHT = 0.5  # of the shell lock above it
SKIN_GAP = 0.012  # lowest a traced guide may run above the skin, preset units (about 4 mm)
ROOT_WIDTH = 0.42  # of the lock: a wide root shows as a square chip wherever nothing covers it
LUMA = np.array([0.2126, 0.7152, 0.0722])


# --- registration ----------------------------------------------------------------------------------------------------

def register_hair(mesh, head, *, crown_reg=False, yaw_override_deg=None):
    _, n, area = face_data(mesh.vertices, mesh.triangles)
    al, lining = shell_register.register(
        mesh.vertices, mesh.triangles, n, area, head,
        **({"crown_reg": True} if crown_reg else {}),
        **({"yaw_override_deg": yaw_override_deg} if yaw_override_deg is not None else {}),
    )
    return al, np.ones(len(mesh.triangles), bool), lining


def register_bust(mesh, head, min_height=0.018):
    """Fallback for meshes that include a head: align by skin, then mask everything that is not raised hair."""
    v, t, count = mesh.vertices, mesh.triangles, len(mesh.vertices)
    c, n, area = face_data(v, t)
    a, b = unique_edges(t, count)
    luma = sample_base_color(mesh) @ LUMA
    cut = head_align.hair_threshold(luma, area)
    rough = relief(t, n, area, a, b, count)[t].mean(axis=1)
    rng = np.random.default_rng(1)

    def pick(mask, k):
        ids = np.flatnonzero(mask & (area > 0))
        return rng.choice(ids, k, p=area[ids] / area[ids].sum())

    skin, every, smooth = pick(luma > cut, 4000), pick(area > 0, 20000), pick(rough < 0.03, 8000)
    al = head_align.align(c[skin], n[skin], c[every], n[every], c[smooth], n[smooth], head)
    al.report["mode"] = "bust"
    w = al.apply(v)
    wc = w[t].mean(axis=1)
    # The face is bare skin on any head, so its colour after alignment is the skin sample.
    face = (wc[:, 2] > 0.18) & (wc[:, 1] > 0.1) & (wc[:, 1] < 0.4) & (np.abs(wc[:, 0]) < 0.15)
    skin_luma = np.median(luma[face]) if face.any() else cut / 0.45
    per_vertex = lambda f: (sum(np.bincount(t[:, k], f * area, count) for k in range(3))
                            / np.maximum(sum(np.bincount(t[:, k], area, count) for k in range(3)), 1e-30))
    dark = smooth_vertices(per_vertex(luma)[:, None], a, b, 4)[:, 0] < 0.45 * skin_luma
    height, _ = head_align.head_height(w, head)
    wide = relief(t, n, area, a, b, count, 40)
    # Buzzed or painted fade is dark but flat and skin-hugging: ScalpFade draws that, so it is not hair here.
    raised = dark & ((height > min_height) | ((wide > 0.06) & (height > 0.4 * min_height))) & (w[:, 1] > 0.42)
    raised = smooth_vertices(raised.astype(float)[:, None], a, b, 6)[:, 0] > 0.5
    hair = raised[t].all(axis=1)
    inside = raised[a] & raised[b]
    label = components(t, a[inside], b[inside], count)[t[:, 0]]
    ids, total = np.unique(label[hair], return_inverse=True)
    size = np.bincount(total, area[hair])
    keep = ids[size > 0.02 * size.max()]  # brows, lashes and crumbs are separate small pieces
    hair &= np.isin(label, keep)
    al.report["hairAreaShare"] = float(area[hair].sum() / area.sum())
    return al, hair


def _has_skin_and_hair(mesh) -> bool:
    """True when the mesh has a clear bimodal dark-hair + bright-skin luminance split (a bust, not hair-only)."""
    _, _, area = face_data(mesh.vertices, mesh.triangles)
    luma = sample_base_color(mesh) @ LUMA
    cut = head_align.hair_threshold(luma, area)
    hi = luma > cut
    lo = ~hi
    if not hi.any() or not lo.any():
        return False
    hi_share = float(area[hi].sum() / max(area.sum(), 1e-12))
    if not (0.10 <= hi_share <= 0.85):
        return False
    hi_med = float(np.median(luma[hi]))
    lo_med = float(np.median(luma[lo]))
    return (hi_med - lo_med) >= 0.03 and (hi_med / max(lo_med, 1e-4)) >= 2.5


def register(mesh, head, mode, *, crown_reg=False, yaw_override_deg=None):
    if mode != "bust":
        try:
            al, hair, lining = register_hair(mesh, head, crown_reg=crown_reg, yaw_override_deg=yaw_override_deg)
            hollow = lining > 0.55 and al.report["openingConfidence"] > 0.15
            if mode == "hair" or hollow:
                return al, hair
            if not _has_skin_and_hair(mesh):
                return al, hair
        except ValueError:
            if mode == "hair":
                raise
            if not _has_skin_and_hair(mesh):
                raise ValueError("Hair-only registration failed and mesh has no bimodal skin+hair luminance for bust fallback")
    return register_bust(mesh, head)


# --- guides ----------------------------------------------------------------------------------------------------------

class Scalp:
    """The template's scalp-field grids (length = fade contour, follicleMask = hairline)."""

    def __init__(self, fields, head, fade_cut, threshold=0.085):
        self.head, self.fade_cut, self.threshold = head, fade_cut, threshold
        self.w, self.h = fields["width"], fields["height"]
        self.length = np.asarray(fields["length"]).reshape(self.h, self.w)
        self.mask = np.asarray(fields["follicleMask"]).reshape(self.h, self.w)

    def sample(self, grid, u, v):
        x, y = np.mod(u, 1.0) * self.w, np.clip(v, 0, 1) * (self.h - 1)
        x0, y0 = np.floor(x).astype(int), np.minimum(np.floor(y).astype(int), self.h - 2)
        fx, fy = x - x0, y - y0
        at = lambda i, j: grid[j, np.mod(i, self.w)]
        return ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy)
                + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy)

    def grows(self, u, v):
        """Where lock guides may root: inside the hairline, and above the fade when the sides are barber cut."""
        inside = self.sample(self.mask, u, v) > 0.25
        return inside & (self.sample(self.length, u, v) >= self.threshold) if self.fade_cut else inside

    def faded(self, points):
        """Points over the faded sides and back (never the forehead, where a fringe hangs past the hairline)."""
        u, v = head_align.scalp_uv(points, self.head.scalp)
        azimuth = np.abs(np.mod(u, 1.0) - 0.5)
        return (self.sample(self.length, u, v) < self.threshold) & (azimuth > 0.13)


def resample(p, n):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    x = np.linspace(0, s[-1], n)
    return np.stack([np.interp(x, s, p[:, k]) for k in range(3)], axis=1)


def relax(p, passes):
    """Plain end-fixed smoothing: a guide should follow a lock's sweep, not every bump of its sculpted surface."""
    p = p.copy()
    for _ in range(passes):
        p[1:-1] += 0.5 * (0.5 * (p[:-2] + p[2:]) - p[1:-1])
    return p


def cut_at(p, length):
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    if length >= s[-1]:
        return p
    keep = p[s < length]
    tip = np.array([np.interp(length, s, p[:, k]) for k in range(3)])
    return np.vstack([keep, tip])


def shingle(chosen, traces, *, width, longest, overlap, shortest, lead=0.0):
    """Turn the covering traces into locks: start each where earlier locks stop covering it, and split long runs, so
    roots spread over the scalp in overlapping tiers instead of all sprouting from the whorl.

    Returns (run, n): run[:n] is up to `lead` of the same trace upstream of the lock, for its root to hide under."""
    out, placed = [], np.zeros((0, 3))
    for i in chosen:
        p = resample(traces[i].points, max(8, int(ah.arc_length(traces[i].points) / 0.008)))
        step = ah.arc_length(p) / (len(p) - 1)
        whole, start = p, 0
        if len(placed):
            _, d = head_align.nearest(p, placed)
            under = d < 0.4 * width
            free = int(np.argmax(~under)) if (~under).any() else len(p)
            start = max(0, free - int(overlap / step))
            p = p[start:]
        total = ah.arc_length(p)
        if len(p) < 4 or total < shortest:
            continue
        pieces = max(1, int(np.ceil((total - overlap) / (longest - overlap))))
        span = (total + (pieces - 1) * overlap) / pieces
        for k in range(pieces):
            a = int(round(k * (span - overlap) / step))
            b = min(len(p), int(round((k * (span - overlap) + span) / step)) + 1)
            if b - a >= 4:
                n = min(start + a, int(lead / step))
                out.append((whole[start + a - n:start + b], n))
        placed = np.vstack([placed, p])
    return out


def grows_from_hairline(p, head):
    """True for a front run traced tip-first: it ends low on the forehead hairline but starts up in the quiff.

    The root-to-tip sign comes from distance to the whorl, which is wrong on the underside of hair combed up off the
    forehead: that hair is rooted at the hairline."""
    h, _ = head_align.head_height(p[[0, -1]], head)
    u, v = head_align.scalp_uv(p[-1], head.scalp)
    return abs((float(u) % 1.0) - 0.5) < 0.16 and 0.3 < float(v) < 0.68 and h[1] < 0.035 and h[0] > h[1] + 0.01


def root_path(p, head, scalp, sink):
    """Scalp root for a shell path, and the path from that root up onto it. None where the template grows no locks."""
    h, _ = head_align.head_height(p[:1], head)
    lift = float(max(h[0], 0.0))
    d = unit(p[min(3, len(p) - 1)] - p[0])
    back = float(np.clip(0.7 * lift + 0.012, 0.012, 0.07))
    origin = np.array([head.scalp["center"][c] for c in "xyz"])
    for tries in range(8):
        foot = p[0] - d * back * (1 - tries / 8)
        i, _ = head_align.nearest(foot[None], head.samples)
        skin, normal = head.samples[i[0]], head.normals[i[0]]
        u, v = head_align.scalp_uv(skin, head.scalp)
        if v > 0.02 and bool(scalp.grows(u, v)):
            break
    else:
        return None
    root = skin + normal * sink
    chord = p[0] - root
    reach = float(np.linalg.norm(chord))
    if reach < 0.01:
        return (float(u), float(v)), np.vstack([root, p[1:]])
    t0 = unit(0.55 * normal + 0.45 * unit(chord) + 0.35 * d)
    s = np.linspace(0, 1, max(4, int(reach / 0.008)))[:, None]
    h00, h10, h01, h11 = 2 * s**3 - 3 * s**2 + 1, s**3 - 2 * s**2 + s, -2 * s**3 + 3 * s**2, s**3 - s**2
    rise = h00 * root + h10 * reach * 0.9 * t0 + h01 * p[0] + h11 * reach * 0.9 * d
    return (float(u), float(v)), np.vstack([rise[:-1], p])


def zone_name(u, v):
    azimuth = abs((u % 1.0) - 0.5)
    if v > 0.80:
        return "top"
    return "fringe" if azimuth < 0.13 else "back" if azimuth > 0.36 else "side"


def scalp_point(u, v, head):
    """Tobin's skin at a scalp uv: the nearest sample to that point of the preset's scalp ellipsoid."""
    c, r = (np.array([head.scalp[k][x] for x in "xyz"]) for k in ("center", "radii"))
    az, el = (u - 0.5) * 2 * np.pi, head.scalp["phiMin"] + v * (head.scalp["phiMax"] - head.scalp["phiMin"])
    p = c + r * np.array([np.cos(el) * np.sin(az), np.sin(el), np.cos(el) * np.cos(az)])
    i, _ = head_align.nearest(p[None], head.samples)
    return head.samples[i[0]], head.normals[i[0]]


def hairline_row(locks, head, count, rng, inset=(-0.008, 0.025), seat=0.012, most=None, tuck_under=False):
    """Two staggered rows of locks along the front hairline, each borrowing the sweep of the nearest traced front lock.

    A hair mesh seldom starts exactly on Tobin's hairline, so its own locks leave a bare strip there."""
    def off_front(l):
        return abs(l["root"]["u"] - 0.5)
    fronts = [l for l in locks if not l["fill"] and off_front(l) < 0.17 and 0.4 < l["root"]["v"] < 0.8
              and head_align.head_height(l["points"][-1:], head)[0][0] > 0.03]
    tight_crop = False
    if not fronts:
        # Tight/cropped styles hug the forehead below 0.03; fall back to lower-height front donors clear of skin.
        tight_crop = True
        fronts = [l for l in locks if not l["fill"] and off_front(l) < 0.20 and 0.35 < l["root"]["v"] < 0.88
                  and head_align.head_height(l["points"][-1:], head)[0][0] > 0.004]
    rows, used = [], {}
    if tuck_under:
        inset = (0.016, 0.036) if tight_crop else (0.002, 0.028)
    for row in range(2):
        for u in np.linspace(0.355, 0.645, count - row):
            column = np.interp(u * len(head.hairline) - 0.5, np.arange(len(head.hairline)), head.hairline)
            uj, v = float(u + rng.normal(0, 0.003)), float(column + inset[row] + rng.uniform(0, 0.012))
            if not fronts:
                return []
            # With `most`, no lock lends its sweep more often than that: a row of copies reads as one thick rope.
            free = [l for l in fronts if most is None or (used.get(id(l), 0) < most and abs(l["root"]["u"] - u) < 0.05)] or fronts
            source = min(free, key=lambda l: abs(l["root"]["u"] - u))
            used[id(source)] = used.get(id(source), 0) + 1
            # Tobin's forehead stands off the scalp ellipsoid, so aim for the skin point that is painted as this v.
            want = v
            for _ in range(6):
                skin, normal = scalp_point(uj, v, head)
                v = float(np.clip(v + 0.8 * (want - head_align.scalp_uv(skin, head.scalp)[1]), 0.05, 0.9))
            skin, normal = scalp_point(uj, v, head)
            p = source["points"]
            s = np.linspace(0, 1, len(p))[:, None]
            # The root moves to the hairline; the tip stays with the lock it copies, spread sideways a little.
            shift = (skin + seat * normal - p[0]) * (1 - s) ** 1.5
            spread = 0.45 if tuck_under else 1.2
            q = p + shift + s * np.array([spread * (u - source["root"]["u"]), 0, 0])
            if tuck_under:
                # Own short sweep tucked under the first quiff tier instead of full-crown ribbons stacking on the forehead.
                max_len = float(rng.uniform(0.055, 0.088)) if tight_crop else float(rng.uniform(0.11, 0.165))
                q = cut_at(q, max_len)
                # Cap sideways travel so temple-corner locks never flare into a horn or cross the whole forehead.
                dx = q[:, 0] - q[0, 0]
                max_dx = 0.04 if tight_crop else 0.07
                if abs(u - 0.5) > 0.095:
                    # Temple corners: allow sweeping inward toward the quiff, clamp outward flare past the temple.
                    outward_sign = -1.0 if u < 0.5 else 1.0
                    dx = np.where(dx * outward_sign > 0, np.clip(dx, -0.015, 0.015), np.clip(dx, -max_dx, max_dx))
                else:
                    dx = np.clip(dx, -max_dx, max_dx)
                q = q.copy()
                q[:, 0] = q[0, 0] + dx
                min_h = min(seat, SKIN_GAP)
                q = head_size.set_height(resample(relax(resample(q, 40), 24), 40), head,
                                         lambda h: np.maximum(seat + 0.70 * np.maximum(h - seat, 0.0), min_h))
                q[0] = skin + seat * normal
            else:
                q = q[: int(len(q) * rng.uniform(0.72, 1.0))]
                q = head_size.set_height(resample(relax(resample(q, 40), 20), 40), head, lambda h: np.maximum(h, SKIN_GAP))
            h, _ = head_align.head_height(q, head)
            entry = {"zone": "hairline", "root": {"u": round(uj, 6), "v": round(v, 6)}, "points": q,
                     "height": float(np.median(h)), "fill": False, "low": False}
            if tuck_under:
                entry |= {"rootScale": 0.30 if tight_crop else 0.35, "taperStart": 0.38}
                if tight_crop:
                    entry["widthScale"] = float(rng.uniform(0.55, 0.75))
            rows.append(entry)
    return rows


def build(mesh_file, head, fields, *, mode="auto", crown_reg=False, yaw_override=None, guides=110, width=0.062, fade_cut=False, longest=0.40, shortest=0.09,
          overlap=0.07, overhang=0.045, fit=1.0, fill_every=0, smooth=0, lay_sides=False, drape_long=False, long_reach=False, flip_hairline=False, hairline=0, soft_hairline=False, fade_blend=False, part_u=None, volume=(1, 1, 1, 1),
          tuck=False, prune=False, gaps=False, feather=False, coherent=False, sdf_clear=False, head_sdf=None, sdf_margin=None, layer_thickness=polish.LAYER_THICKNESS, seed=3, log=print):
    if sdf_margin is None:
        if fade_cut and fade_blend:
            sdf_margin = 0.004
        elif (lay_sides or drape_long) and not fade_cut:
            sdf_margin = 0.006
        else:
            sdf_margin = 0.010
    mesh = read_mesh(mesh_file)
    al, hair = register(mesh, head, mode, crown_reg=crown_reg, yaw_override_deg=yaw_override)
    log("registered", json.dumps(al.report))
    origin = np.array([head.scalp["center"][c] for c in "xyz"])
    v = origin + fit * (al.apply(mesh.vertices) - origin)
    flow = {"smooth_passes": 18, "directed_passes": 18} if coherent else {}
    shell = tg.build_shell(mesh, v, hair, head, rng=np.random.default_rng(seed), **flow)
    log("shell", json.dumps(shell.report))
    if coherent:
        polish.orient_crown_flow(shell, head, log=log)
    traces = tg.trace_all(shell, shell.visible, rng=np.random.default_rng(seed + 1), **({"inertia": 0.8} if coherent else {}))
    if coherent:
        traces = polish.clean_traces(traces, head, min_length=shortest, log=log)
    if not traces:
        raise ValueError("No streamlines traced: the mesh has no usable hair surface")
    scalp = Scalp(fields, head, fade_cut)

    target = shell.visible & ~scalp.faded(shell.center) if fade_cut else shell.visible
    chosen, share = tg.cover(traces, shell, target, width=width, count=guides, **({"agree": 0.55} if coherent else {}))
    paths = shingle(chosen, traces, width=width, longest=longest, overlap=overlap, shortest=shortest,
                    lead=0.16 if tuck else 0.0)
    # Volume after covering: the cover compares traces with the source shell.
    if any(f != 1 for f in volume):
        paths = [(head_size.scale_volume(p, head, volume), n) for p, n in paths]
    if flip_hairline:
        paths = [(p[n:][::-1].copy(), 0) if grows_from_hairline(p[n:], head) else (p, n) for p, n in paths]
    if prune:
        paths = polish.orient(paths, head, log=log)
    if fit < 1:  # the shrunk mesh may sink into the head; its guides must not, or the compiler shoves them about
        paths = [(head_size.set_height(p, head, lambda h: np.maximum(h, SKIN_GAP)), n) for p, n in paths]
    # A hair mesh is a hollow shell, so its cards alone show the scalp and daylight between them. Opt-in fill: the same
    # flow again nearer the head, like the hair that would be under there.
    inner = [(head_size.set_height(p, head, lambda h: np.maximum(FILL_HEIGHT * h, SKIN_GAP)), n)
             for p, n in paths[::fill_every]] if fill_every else []
    locks, dropped = [], {"fade": 0, "root": 0, "short": 0}
    fade_rng = np.random.default_rng(seed + 9) if (fade_cut and fade_blend) else None
    for p, lead, is_fill in [(*q, False) for q in paths] + [(*q, True) for q in inner]:
        fade_trimmed = False
        if fade_cut:
            bare = scalp.faded(p[lead:])
            if bare[: max(2, len(bare) // 5)].all():
                dropped["fade"] += 1
                continue
            if bare.any():
                at = int(np.argmax(bare))
                oh = float(fade_rng.uniform(0.015, 0.115)) if fade_rng is not None else overhang
                p = head_size.lay_into_fade(cut_at(p, ah.arc_length(p[: lead + at + 1]) + oh), head, **({"smooth_blend": True} if fade_blend else {}))
                fade_trimmed = fade_blend
        if ah.arc_length(p[lead:]) < shortest:
            dropped["short"] += 1
            continue
        if tuck:
            seat = polish.seat_height(0 if is_fill else polish.SHELL_LAYER, sdf_margin, layer_thickness)
            rooted = polish.tucked_root(p, lead, head, scalp, seat, **({"long_reach": True} if (drape_long or long_reach) else {}))
        else:
            rooted = root_path(p, head, scalp, sink=0.012)
        if rooted is None:
            dropped["root"] += 1
            continue
        (u, vv), full = rooted
        full = resample(relax(ah.taubin_fair_curve(resample(full, 40), iterations=10), smooth), 40)
        if drape_long:
            full = head_size.drape_long(full, head)
            if ah.arc_length(full) < shortest:
                dropped["short"] += 1
                continue
            full = resample(relax(resample(full, 40), 12), 40) if tuck else resample(full, 40)
        elif lay_sides:
            full = head_size.trim_inside(head_size.lay_sides(full, head), head)
            if ah.arc_length(full) < shortest:
                dropped["short"] += 1
                continue
            full = resample(relax(resample(full, 40), 12), 40) if tuck else resample(full, 40)
        h, _ = head_align.head_height(full, head)
        entry = {"zone": zone_name(u, vv), "root": {"u": round(u, 6), "v": round(vv, 6)}, "points": full,
                 "height": float(np.median(h)), "fill": is_fill, "low": bool((lay_sides or drape_long) and h[-1] < 0.010)}
        if fade_trimmed:
            entry["taperStart"] = 0.32
        locks.append(entry)
    if prune:
        fills = [l for l in locks if l["fill"]]
        locks = polish.unroll(polish.prune([l for l in locks if not l["fill"]], log=log) + fills, head, log=log)
    if hairline:
        seat_l1 = polish.seat_height(polish.SHELL_LAYER, sdf_margin, layer_thickness)
        row = hairline_row(locks, head, hairline, np.random.default_rng(seed + 2),
                           **({"seat": seat_l1, "most": 2, "tuck_under": True} if tuck else {}))
        if prune and row:
            # Judged against the traced locks around them, but only the row itself is trimmed.
            around = [l for l in locks if not l["fill"]]
            row = [l for l in polish.prune(around + row, log=log) if l["zone"] == "hairline"]
        locks += row
    if soft_hairline:
        seat_l1 = polish.seat_height(polish.SHELL_LAYER, sdf_margin, layer_thickness)
        locks = polish.soften_hairline_row(locks, head, np.random.default_rng(seed + 7), seat=seat_l1 if tuck else 0.010)
    if gaps:
        locks += polish.fill_gaps(locks, head, scalp, width, np.random.default_rng(seed + 4), SKIN_GAP, sdf_margin=sdf_margin, log=log)
        if not fade_cut and not drape_long:
            # Traced locks rooted right on top of the ear ride up over it in a roll.
            locks = [l for l in locks if not (0.19 < abs(l["root"]["u"] - 0.5) < 0.30 and l["root"]["v"] < 0.32)]
            locks += polish.temple_rows(head, np.random.default_rng(seed + 6), lambda u, v: scalp_point(u, v, head), sdf_margin=sdf_margin)
    if feather:
        locks = polish.feather_nape(locks, head, np.random.default_rng(seed + 5))
    if part_u is not None:
        locks = polish.clean_part_line(locks, head, part_u)
    if (drape_long or sdf_clear) and head_sdf is not None:
        # Enforce pre-compile clearance against realHead + headSdf capsule union (neck/ears/body) after all polish steps
        # so the compiler never violently displaces nape or under-layer tips at compile time.
        clear_margin = sdf_margin + 0.002
        pushed_locks = 0
        cleared = []
        for l in locks:
            q, changed = head_size.enforce_head_sdf_clearance(l["points"], head, head_sdf, clear_margin, lock_root=True)
            if changed:
                pushed_locks += 1
                hm, _ = head_align.head_height(q, head)
                cleared.append(l | {"points": q, "height": float(np.median(hm))})
            else:
                cleared.append(l)
        locks = cleared
        log(f"sdf_clearance: pushed {pushed_locks}/{len(locks)} locks clear of headSdf+realHead (margin={clear_margin:.4f})")
    log(f"{len(traces)} traces, {len(chosen)} cover {share:.2f} of the shell, {len(locks)} locks, dropped {dropped}")
    return mesh, al, shell, locks, {"registration": al.report, "shell": shell.report, "fit": fit, "fillLocks": sum(l["fill"] for l in locks), "volume": list(volume), "traces": len(traces),
                                    "cover": share, "chosen": len(chosen), "locks": len(locks), "dropped": dropped}


def to_layout(locks, template, *, base, out, preset_id, name, width, strands, under_strands=None, samples_per_span=None,
              tuck=False, lay_sides=True, drape_long=False, sdf_clear=False, fade_cut=False, fade_blend=False, skin_fade=False, recess_scalp_fade=False, fade_density_mq17=False):
    """The template layout's defaults, modifiers and fade patches with its hand-authored locks swapped for traced ones."""
    keep = ("defaults", "lockGuides", "modifierPatch", "lockStage", "scalpFieldsPatch", "appearancePatch")
    layout = {"basePreset": base, "out": out, "presetId": preset_id, "displayName": name,
              "description": "Lock guides traced from a hair mesh by tools/mesh-to-guides over the mq20 low fade."}
    layout |= {k: template[k] for k in keep if k in template}
    if skin_fade and "scalpFieldsPatch" in layout:
        layout["scalpFieldsPatch"], layout["appearancePatch"] = polish.skin_fade_fields(
            layout["scalpFieldsPatch"], layout.get("appearancePatch"), **({"match_mq17": True} if fade_density_mq17 else {}))
    elif recess_scalp_fade and "scalpFieldsPatch" in layout:
        layout["scalpFieldsPatch"], layout["appearancePatch"] = polish.recess_scalp_fade_fields(
            layout["scalpFieldsPatch"], layout.get("appearancePatch"))
    if samples_per_span is not None:
        layout["lockGuides"] = {**layout.get("lockGuides", {}), "samplesPerSpan": int(samples_per_span)}
    count, rows = {}, []
    for lock in locks:
        z = "under" if lock["fill"] and lock["zone"] not in ("gap", "temple") else lock["zone"]
        w = width * (HAIRLINE_WIDTH if z == "hairline" else 1) * lock.get("widthScale", 1)
        if drape_long and z == "under":
            w *= 1.35
        base_root_width = 0.55 if (drape_long and z != "hairline") else polish.ROOT_WIDTH
        base_taper_start = 0.55 if (drape_long and z != "hairline") else polish.TAPER_START
        root_width = base_root_width * lock.get("rootScale", 0.5 if z == "hairline" else 1) if tuck else ROOT_WIDTH
        layer = 0 if lock["fill"] or lock["low"] else polish.SHELL_LAYER if tuck else int(np.clip(round(lock["height"] / 0.022), 1, 4))
        lock_strands = lock.get("strands", 1) if z == "fade" else (under_strands if (z == "under" and under_strands is not None) else strands)
        count[z] = count.get(z, 0) + 1
        rows.append({"id": f"{z}_{count[z] - 1}", "zone": z, "root": lock["root"],
                     "points": np.round(lock["points"], 5).tolist(),
                     "width": [round(w * root_width, 4), round(w, 4), 0], "taperStart": round(lock.get("taperStart", base_taper_start if tuck else 0.6), 3), "thickness": 0.25,
                     "layer": layer, "strands": lock_strands})
    # The base preset wraps Tobin's real head, ears included, in stand-in ear capsules that push locks up to 2 cm off it:
    # shrink them to nothing inside the skull so hair rests on the real ear. The lower margin lets it rest on the skin.
    # Only for hair laid over the ears: a high fade keeps the template's own collision.
    over_ears = (lay_sides or drape_long) and not fade_cut
    if over_ears:
        ear = lambda x: {"a": {"x": x}, "b": {"x": x}, "radius": 0.001}
        layout["headSdfPatch"] = {"earLeft": ear(-0.2), "earRight": ear(0.2)}
    # The template's automatic hairline row ignores the traced style and shows as a comb of stubs under it.
    # For --fade-cut --fade-blend, lower sdfMargin to 0.004 so flush lay_into_fade(tip=0.004) tips sit on PBR stubble
    # instead of being pushed back out to 0.010 by pushSplineOutsideHeadSdf.
    fade_flush = fade_cut and fade_blend
    margin_patch = {"sdfMargin": 0.004} if fade_flush else ({"sdfMargin": 0.006} if over_ears else {})
    layout["guideGenerationPatch"] = margin_patch | {"hairlineRow": {"enabled": False}}
    if fade_cut:
        # Trim the template's fade-cap cards tightly to the traced fade boundary so they never spawn floating stubs
        # down in the shaved lower fade; --skin-fade hard-cuts at lengthLayerThreshold (0.085) since the gradual
        # length ramp approaches 0.080 right below v_top.
        if skin_fade:
            layout["ribbonStylePatch"] = {"fadeCardKeepStart": 0.085, "fadeCardKeepFull": 0.085}
        else:
            layout["ribbonStylePatch"] = {"fadeCardKeepStart": 0.080, "fadeCardKeepFull": 0.085} if tuck else {"fadeCardKeepStart": 0.085, "fadeCardKeepFull": 0.0851}
    if tuck:
        layout["seatTracedLocks"] = True
    if drape_long or sdf_clear or fade_flush:
        layout["clearTracedLocks"] = True
    layout["tracedLocks"] = rows
    return layout


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("mesh")
    ap.add_argument("--head", required=True)
    ap.add_argument("--fade-from", required=True, help="template layout whose defaults and fade patches are reused")
    ap.add_argument("--fit", type=float, default=1.0, help="size of the whole hair about the skull, chosen by eye (0.95 = 5 %% smaller)")
    ap.add_argument("--fill-every", type=int, default=0, metavar="N", help="inner fill under every Nth lock (0 = none)")
    ap.add_argument("--smooth", type=int, default=0, metavar="PASSES", help="extra smoothing of every guide (0 = follow the mesh closely)")
    ap.add_argument("--lay-sides", action="store_true", help="lay sideburn, over-ear and nape hair onto the skin")
    ap.add_argument("--drape-long", action="store_true", help="opt-in: drape medium/long hanging hair clear of head/neck without flattening")
    ap.add_argument("--long-reach", action="store_true", help="opt-in: extend tucked_root scalp search for long hanging locks")
    ap.add_argument("--flip-hairline", action="store_true", help="root front locks at the hairline (hair combed up off the forehead)")
    ap.add_argument("--hairline", type=int, default=0, metavar="N", help="two rows of about N locks along the front hairline (0 = none)")
    ap.add_argument("--soft-hairline", action="store_true", help="opt-in: organically stagger and feather hairline locks")
    ap.add_argument("--tuck", action="store_true", help="root locks flat on the scalp under the hair above, with narrow roots")
    ap.add_argument("--coherent", action="store_true", help="smoother flow: locks follow the mesh's sweep instead of crossing")
    ap.add_argument("--prune", action="store_true", help="trim tips and drop locks that leave the flow around them")
    ap.add_argument("--gaps", action="store_true", help="add locks over scalp that nothing covers")
    ap.add_argument("--feather", action="store_true", help="uneven, finer nape hem")
    ap.add_argument("--volume", type=float, nargs=4, default=(1, 1, 1, 1), metavar=("TOP", "FRONT", "SIDE", "BACK"),
                    help="hair height above the head per zone, chosen by eye from renders (1 = as generated)")
    ap.add_argument("--out", required=True)
    ap.add_argument("--preset-id", required=True)
    ap.add_argument("--name", default="Traced hair mesh")
    ap.add_argument("--mode", choices=("auto", "hair", "bust"), default="auto")
    ap.add_argument("--crown-reg", action="store_true", help="opt-in: upper-cavity registration for long skirts and shallow crop caps")
    ap.add_argument("--yaw-override", type=float, default=None, help="opt-in: override registration yaw in degrees")
    ap.add_argument("--guides", type=int, default=110)
    ap.add_argument("--width", type=float, default=0.062)
    ap.add_argument("--strands", type=float, default=2)
    ap.add_argument("--under-strands", type=float, default=None, help="override child strands on inner fill ('under') locks (default: same as --strands)")
    ap.add_argument("--samples-per-span", type=int, default=None, help="opt-in lockGuides.samplesPerSpan override (default: template value)")
    ap.add_argument("--fade-cut", action="store_true", help="barber cut: end side and back locks at the template's fade line")
    ap.add_argument("--fade-blend", action="store_true", help="opt-in: stagger fade-line overhang, ease fade tips flush onto skin, and taper fade-trimmed locks earlier")
    ap.add_argument("--sdf-clear", action="store_true", help="opt-in: enforce pre-compile clearance against headSdf+realHead capsule union after polish")
    ap.add_argument("--part-u", type=float, default=None, help="opt-in: clean front part corridor and align near-part locks around U")
    ap.add_argument("--skin-fade", action="store_true", help="opt-in: taper the fade scalp field smoothly down to a skin-tight fade")
    ap.add_argument("--recess-scalp-fade", action="store_true", help="opt-in: recess dark forehead ScalpFade headband on non-fade styles")
    ap.add_argument("--fade-density-mq17", action="store_true", help="opt-in: match mq17 upper-fade density curve when --skin-fade is active")
    ap.add_argument("--report")
    args = ap.parse_args()
    head = head_align.load_head(args.head)
    template_file, out = Path(args.fade_from), Path(args.out)
    template = json.loads(template_file.read_text(encoding="utf8"))
    base_file = (template_file.parent / template["basePreset"]).resolve()
    base = Path(os.path.relpath(base_file, out.resolve().parent)).as_posix()
    base_preset = json.loads(base_file.read_text(encoding="utf8"))
    over_ears = (args.lay_sides or args.drape_long) and not args.fade_cut
    fade_flush = args.fade_cut and args.fade_blend
    sdf_margin = 0.004 if fade_flush else (0.006 if over_ears else float(base_preset["guideGeneration"]["sdfMargin"]))
    layer_thickness = float(base_preset["lockGuides"]["layerThickness"])
    effective_head_sdf = json.loads(json.dumps(base_preset["headSdf"]))
    if over_ears:
        effective_head_sdf["earLeft"]["a"]["x"] = -0.2
        effective_head_sdf["earLeft"]["b"]["x"] = -0.2
        effective_head_sdf["earLeft"]["radius"] = 0.001
        effective_head_sdf["earRight"]["a"]["x"] = 0.2
        effective_head_sdf["earRight"]["b"]["x"] = 0.2
        effective_head_sdf["earRight"]["radius"] = 0.001
    _, _, _, locks, report = build(args.mesh, head, template["scalpFieldsPatch"], mode=args.mode, crown_reg=args.crown_reg, yaw_override=args.yaw_override, guides=args.guides,
                                   width=args.width, fade_cut=args.fade_cut, fit=args.fit, fill_every=args.fill_every, smooth=args.smooth, lay_sides=args.lay_sides, drape_long=args.drape_long, long_reach=args.long_reach, flip_hairline=args.flip_hairline, hairline=args.hairline, soft_hairline=args.soft_hairline, fade_blend=args.fade_blend, part_u=args.part_u, volume=tuple(args.volume),
                                   tuck=args.tuck, coherent=args.coherent, prune=args.prune, gaps=args.gaps, feather=args.feather,
                                   sdf_clear=args.sdf_clear, head_sdf=effective_head_sdf, sdf_margin=sdf_margin, layer_thickness=layer_thickness)
    layout = to_layout(locks, template, base=base, out=f"{args.preset_id}.json", preset_id=args.preset_id, name=args.name,
                       width=args.width, strands=args.strands, under_strands=args.under_strands,
                       samples_per_span=args.samples_per_span, tuck=args.tuck, lay_sides=args.lay_sides, drape_long=args.drape_long,
                       sdf_clear=args.sdf_clear, fade_cut=args.fade_cut, fade_blend=args.fade_blend, skin_fade=args.skin_fade, recess_scalp_fade=args.recess_scalp_fade, fade_density_mq17=args.fade_density_mq17)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(layout, indent=1) + "\n", encoding="utf8", newline="\n")
    if args.report:
        Path(args.report).write_text(json.dumps(report, indent=2) + "\n", encoding="utf8", newline="\n")
    print(f"{len(locks)} traced locks -> {out}")


if __name__ == "__main__":
    main()
