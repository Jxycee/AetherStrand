"""Phase 2 clean-up of traced locks, every step opt-in: roots tucked under the hair above, stray tips pruned, scalp gaps
closed, nape hem feathered. A lock is the dict mesh_to_guides.build() makes: points, root, zone, fill, ...
"""
from __future__ import annotations

import numpy as np

import anyhair_flow as ah
import head_align
import head_size
from mesh_topology import unit

ROOT_WIDTH = 0.2      # of the lock: a narrow wedge, so a root that does show is a strand and not a chip
TAPER_START = 0.45    # full width early: with a narrow root, a late knot would leave scalp between locks
SHELL_LAYER = 1       # the compiler seats a root sdfMargin + layer * layerThickness off the skin and shifts the WHOLE lock
LAYER_THICKNESS = 0.004  # by the difference, so tall layers float every root: the traced heights already stack the locks
SEAT = {0: 0.006, 1: 0.006 + LAYER_THICKNESS}  # default over-ear seat (sdfMargin=0.006)


def seat_height(layer, sdf_margin=0.006, layer_thickness=LAYER_THICKNESS):
    return sdf_margin + layer * layer_thickness


def arc(p):
    return np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]


def resample(p, n):
    s = arc(p)
    x = np.linspace(0, s[-1], n)
    return np.stack([np.interp(x, s, p[:, k]) for k in range(3)], axis=1)


def ease(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def tucked_root(p, lead, head, scalp, seat, *, long_reach=False):
    """Scalp root for a traced run, lying along the scalp under the hair above it.

    p[:lead] is the stretch of the same streamline upstream of the lock, already covered by other locks: the root goes
    back along it, pressed down to the skin, and eases up to full height where the lock itself starts. A run with nothing
    upstream (at the whorl or an edge) gets a short tangential run-up instead. With long_reach=True, extends search and
    falls back to projecting up onto the nearest valid scalp sample so long hanging locks are not dropped."""
    lift = float(max(head_align.head_height(p[lead:lead + 1], head)[0][0], 0.0))
    d = unit(p[min(lead + 3, len(p) - 1)] - p[lead])
    s = arc(p)
    max_want = 0.35 if long_reach else 0.15
    want = float(np.clip(1.4 * lift + 0.03, 0.03, max_want))

    def skin_at(x):
        i, _ = head_align.nearest(x[None], head.samples)
        u, v = head_align.scalp_uv(head.samples[i[0]], head.scalp)
        ok = v > 0.02 and bool(scalp.grows(u, v))
        return head.samples[i[0]], head.normals[i[0]], float(u), float(v), ok

    first = int(np.searchsorted(s, s[lead] - want)) if lead else 0
    for j in range(first, lead):
        if s[lead] - s[j] < 0.5 * want:
            break
        skin, normal, u, v, ok = skin_at(p[j])
        if ok:
            q = p[j:].copy()
            run = arc(q)
            up = ease(run / (s[lead] - s[j]))
            q = head_size.set_height(q, head, lambda h: np.where(run < s[lead] - s[j], seat + up * (np.maximum(h, seat) - seat), h))
            q[0] = skin + seat * normal
            return (u, v), q
    back = float(np.clip(lift + 0.02, 0.02, 0.26 if long_reach else 0.09))
    steps = 16 if long_reach else 8
    found = False
    for tries in range(steps):
        skin, normal, u, v, ok = skin_at(p[lead] - d * back * (1 - tries / steps))
        if ok:
            found = True
            break
    if not found and long_reach:
        su, sv = head_align.scalp_uv(head.samples, head.scalp)
        valid = np.flatnonzero((sv > 0.02) & np.asarray(scalp.grows(su, sv), dtype=bool))
        _, v_lead = head_align.scalp_uv(p[lead], head.scalp)
        if len(valid):
            if float(v_lead) < 0.65:
                high = valid[sv[valid] >= 0.55]
                if len(high):
                    valid = high
            y_boost = 0.09 if float(v_lead) < 0.65 else 0.06
            anchor = p[lead] - d * 0.10 + np.array([0.0, y_boost, 0.0])
            dist = np.linalg.norm(head.samples[valid] - anchor, axis=1)
            best = int(valid[int(np.argmin(dist))])
            skin, normal, u, v = head.samples[best], head.normals[best], float(su[best]), float(sv[best])
            found = True
    if not found:
        return None
    root, q = skin + seat * normal, p[lead:]
    chord = q[0] - root
    reach = float(np.linalg.norm(chord))
    if reach < 0.01:
        return (u, v), np.vstack([root, q[1:]])
    flat = lambda x: unit(x - (x @ normal) * normal)
    t0 = unit(0.2 * normal + 0.8 * flat(0.5 * flat(chord) + 0.5 * d))
    x = np.linspace(0, 1, max(4, int(reach / 0.008)))[:, None]
    rise = ((2 * x**3 - 3 * x**2 + 1) * root + (x**3 - 2 * x**2 + x) * reach * 0.9 * t0
            + (-2 * x**3 + 3 * x**2) * q[0] + (x**3 - x**2) * reach * 0.9 * d)
    if long_reach:
        rise = head_size.set_height(rise, head, lambda h: np.maximum(h, seat))
    return (u, v), np.vstack([rise[:-1], q])


def neighbourhood(locks, radius=0.06):
    """Per lock and point: how well its direction agrees with the other locks around it (1 = same way; nan = alone), and
    how far it stands above them."""
    pts = [l["points"] for l in locks]
    tan = [unit(np.gradient(p, axis=0)) for p in pts]
    rad = [np.linalg.norm(p - CENTER, axis=1) for p in pts]
    owner = np.concatenate([np.full(len(p), i) for i, p in enumerate(pts)])
    P, T, R = np.concatenate(pts), np.concatenate(tan), np.concatenate(rad)
    out = []
    for i, p in enumerate(pts):
        others = owner != i
        d2 = ((p[:, None] - P[None, others]) ** 2).sum(axis=2)
        w = np.exp(-d2 / (0.5 * radius) ** 2) * (d2 < radius**2)
        mass = w.sum(axis=1)
        mean = w @ T[others]
        agree = np.where(mass > 0.3, np.einsum("ij,ij->i", tan[i], mean / np.maximum(np.linalg.norm(mean, axis=1, keepdims=True), 1e-9)), np.nan)
        # Radial stand-off needs a wider look: a stray tip has no one close by.
        ahead = np.exp(-d2 / radius**2) * (d2 < (2 * radius) ** 2)
        out.append((agree, rad[i] - (ahead @ R[others]) / np.maximum(ahead.sum(axis=1), 1e-9), mass))
    return out


CENTER = np.array([0.0, 0.445, -0.015])


def orient_crown_flow(shell, head, log=print):
    """Per-side sign coherence on the upper back/crown before tracing: hair behind the front quiff flows outward and
    downward on its own hemisphere rather than upward or across the midline into the opposite side."""
    c, d, n, vis = shell.center, shell.direction, shell.normal, shell.visible
    # Target outward-and-downward reference on the upper back/crown hemisphere (leave ear/lower-side area untouched).
    back = vis & (c[:, 2] < -0.04) & (c[:, 1] > 0.50) & (c[:, 1] < 0.78)
    x = c[:, 0]
    side_x = np.where(np.abs(x) > 0.03, np.sign(x), 0.0)
    ref = unit(np.stack([0.35 * side_x, np.full(len(c), -0.75), np.full(len(c), -0.55)], axis=1))
    ref = unit(ref - np.einsum("ij,ij->i", ref, n)[:, None] * n)
    cur = np.einsum("ij,ij->i", d, ref)
    # Flip faces clearly pointing upward or back across the midline against their hemisphere's outward/downward flow.
    up_or_in = (d[:, 1] > 0.15) | ((np.abs(x) > 0.04) & (x * d[:, 0] < -0.25 * np.abs(x)))
    flip = back & up_or_in & (cur < -0.15)
    if flip.any():
        d2 = d.copy()
        d2[flip] = -d2[flip]
        shell.direction = ah.coherent_directed_field(shell.v, shell.t, shell.twins, n, d2, shell.hair, iterations=6)
    log(f"orient_crown_flow: flipped {int(flip.sum())} upper-back/crown faces")


def clean_traces(traces, head, min_length=0.09, log=print):
    """Split back/crown midline-bridging traces and drop upward/inward back crossers before cover()."""
    from trace_guides import Trace

    # 1. Split traces that bridge from one hemisphere (|x| > 0.035) to the other behind the front fringe (z < 0.05).
    split_list, n_split = [], 0
    for tr in traces:
        p, nrm = tr.points, tr.normals
        xs, zs = p[:, 0], p[:, 2]
        cross_idx = np.flatnonzero((xs[:-1] * xs[1:] <= 0) & (zs[:-1] < 0.05))
        if len(cross_idx) and xs.min() < -0.035 and xs.max() > 0.035:
            cuts = [0] + (cross_idx + 1).tolist() + [len(p)]
            added_any = False
            for a, b in zip(cuts[:-1], cuts[1:]):
                if b - a >= 5 and ah.arc_length(p[a:b]) >= min_length:
                    split_list.append(Trace(p[a:b].copy(), nrm[a:b].copy(), tr.seed))
                    added_any = True
            if added_any:
                n_split += 1
        else:
            split_list.append(tr)

    # 2. Drop back-crown traces that climb upward into the crown or run sharply inward toward the midline.
    kept, n_drop_back = [], 0
    for tr in split_list:
        p = tr.points
        mid = p[len(p) // 2]
        dx, dy, dz = float(p[-1, 0] - p[0, 0]), float(p[-1, 1] - p[0, 1]), float(p[-1, 2] - p[0, 2])
        if mid[2] < -0.02:
            climbs = dy > 0.02 and p[-1, 1] > 0.70
            inward = (p[0, 0] < -0.04 and dx > 0.045 and abs(dx) > 0.75 * abs(dz)) or (
                p[0, 0] > 0.04 and dx < -0.045 and abs(dx) > 0.75 * abs(dz)
            )
            if climbs or inward:
                n_drop_back += 1
                continue
        kept.append(tr)
    log(f"clean_traces: split {n_split}, dropped {n_drop_back} back/inward, kept {len(kept)}/{len(traces)}")
    return kept


def orient(paths, head, log=print):
    """Reverse side and back runs traced tip-first: those that point against the flow all around them. The top and
    front stay as traced: a quiff really does have hair crossing over itself."""
    near = neighbourhood([{"points": p[n:]} for p, n in paths])
    out, flipped = [], 0
    for (p, n), (agree, _, _) in zip(paths, near):
        known = agree[~np.isnan(agree)]
        u, v = head_align.scalp_uv(p[n:][len(p[n:]) // 2], head.scalp)
        side = abs((float(u) % 1.0) - 0.5) > 0.2 and float(v) < 0.75
        against = side and len(known) > 0 and np.median(known) < -0.4
        flipped += against
        out.append((p[n:][::-1].copy(), 0) if against else (p, n))
    log(f"orient: {flipped} runs reversed")
    return out


def prune(locks, shortest=0.09, log=print):
    """Trim a lock's tip from where it leaves the flow around it; drop locks that curl up or run across it altogether."""
    kept, dropped, trimmed = [], [], []
    for l, (agree, above, mass) in zip(locks, neighbourhood(locks)):
        p = l["points"]
        length = ah.arc_length(p)
        straight = float(np.linalg.norm(p[-1] - p[0]) / length)
        known = agree[~np.isnan(agree)]
        tag = f"{l['zone']}@{l['root']['u']:.2f},{l['root']['v']:.2f}"
        if straight < 0.6 or (len(known) and np.median(known) < 0.25):
            dropped.append(f"{tag} straight {straight:.2f} agree {np.median(known) if len(known) else 1:.2f}")
            continue
        half = len(p) // 2
        # Also trim lone stray upper-back wisps standing well outside their radial neighbourhood (never front quiff).
        back_standoff = (p[:, 2] < -0.10) & (above > 0.032)
        bad = (np.nan_to_num(agree, nan=0.0) < 0.35) | (mass < 0.6) | back_standoff
        run = np.flatnonzero(~bad[half:])
        end = half + (run[-1] if len(run) else 0) + 1
        if end < len(p) - 2:
            end = min(len(p), end + 3)  # a little free tip is what makes it messy
            q = p[:end]
            trimmed.append(f"{tag} {1 - end / len(p):.2f}")
            if ah.arc_length(q) < shortest:
                dropped.append(tag + " stub")
                continue
            l = l | {"points": resample(q, len(p))}
        kept.append(l)
    log(f"prune: dropped {len(dropped)} {dropped}; trimmed {len(trimmed)} {trimmed}")
    return kept


def unroll(locks, head, keep=0.6, log=print):
    """End front locks at the crest of the quiff's roll. A sculpted quiff curls over and under, so a trace along its skin
    runs back down onto the forehead, against the hair that grows up from there."""
    out, cut = [], 0
    for l in locks:
        p = l["points"]
        u, v = head_align.scalp_uv(p, head.scalp)
        if abs(float(u[-1]) - 0.5) < 0.19 and float(v[-1]) < 0.66 and float(v[0]) > 0.58:
            h, _ = head_align.head_height(p, head)
            top = int(np.argmax(h))
            low = np.flatnonzero(h[top:] < keep * h[top])
            if len(low) and top + low[0] >= len(p) // 2:
                l = l | {"points": resample(p[: top + low[0] + 1], len(p))}
                cut += 1
        out.append(l)
    log(f"unroll: {cut} locks cut")
    return out


def lock_at(source, skin, normal, seat, start=0, length=None):
    """A copy of a lock's sweep from its point `start` on, rooted at `skin`: the offset fades out along it."""
    p = source[start:]
    if length:
        p = p[: max(5, int(np.searchsorted(arc(p), length)) + 1)]
    x = np.linspace(0, 1, len(p))[:, None]
    return resample(p + (skin + seat * normal - p[0]) * (1 - 0.6 * ease(x)), 40)


def fill_gaps(locks, head, scalp, width, rng, skin_gap, spacing=0.05, sdf_margin=0.006, log=print):
    """Locks for scalp that no lock lies over, each borrowing the sweep of the nearest lock."""
    seat0 = seat_height(0, sdf_margin)
    pts = np.concatenate([l["points"] for l in locks])
    half = np.concatenate([0.5 * width * np.interp(np.linspace(0, 1, len(l["points"])), [0, .25, .6, 1], [ROOT_WIDTH, .7, 1, .1]) for l in locks])
    owner = np.concatenate([np.full(len(l["points"]), i) for i, l in enumerate(locks)])
    step = np.concatenate([np.arange(len(l["points"])) for l in locks])
    out = unit(pts - CENTER)
    u, v = head_align.scalp_uv(head.samples, head.scalp)
    # Not on or before the ears (bare skin or sideburn) nor at the front, which hairline_row() plants.
    off = np.abs(u - 0.5)
    ears, front = (off > 0.13) & (off < 0.34) & (v < 0.58), (off < 0.17) & (v < 0.6)
    ok = np.flatnonzero((v > 0.12) & ~ears & ~front & scalp.grows(u, v))
    ok = rng.permutation(ok)[:6000]
    bare = []
    for i in ok:
        d = np.linalg.norm(out - unit(head.samples[i] - CENTER), axis=1) * np.linalg.norm(head.samples[i] - CENTER)
        if not (d < half).any():
            bare.append(i)
    added, placed = [], []
    for i in bare:
        x = head.samples[i]
        if any(np.linalg.norm(x - q) < spacing for q in placed):
            continue
        placed.append(x)
        # The lock passing closest with enough run left; root a little upstream so the lock lies over the gap.
        d = np.linalg.norm(pts - x, axis=1) + 0.2 * (step > 24)
        k = int(np.argmin(d))
        src, j = locks[owner[k]], int(step[k])
        t = unit(src["points"][min(j + 2, 39)] - src["points"][max(j - 2, 0)])
        n, _ = head_align.nearest((x - 0.035 * t)[None], head.samples)
        uu, vv = head_align.scalp_uv(head.samples[n[0]], head.scalp)
        if not (vv > 0.02 and bool(scalp.grows(uu, vv))):
            n = np.array([i])
            uu, vv = head_align.scalp_uv(x, head.scalp)
        q = lock_at(src["points"], head.samples[n[0]], head.normals[n[0]], seat0, start=min(j, 24))
        q = head_size.set_height(q, head, lambda h: np.maximum(0.7 * h, skin_gap))
        q[0] = head.samples[n[0]] + seat0 * head.normals[n[0]]
        qu, qv = head_align.scalp_uv(q, head.scalp)
        over_ear = np.flatnonzero((np.abs(qu - 0.5) > 0.13) & (np.abs(qu - 0.5) < 0.33) & (qv < 0.27))
        if len(over_ear):
            q = q[: max(over_ear[0], 2)]
        if ah.arc_length(q) < 0.07:
            continue
        q = resample(q, 40)
        h, _ = head_align.head_height(q, head)
        added.append({"zone": "gap", "root": {"u": round(float(uu), 6), "v": round(float(vv), 6)}, "points": q,
                      "height": float(np.median(h)), "fill": True, "low": True})
    log(f"gaps: {len(bare)} bare of {len(ok)} scalp samples, {len(added)} locks added")
    return added


def skin_at_uv(u, v, head, point_at):
    """The skin point that is painted as scalp uv (u, v): the real head is narrower than the scalp ellipsoid at the
    temples, so the nearest skin to the ellipsoid point belongs to some other uv and has to be walked back."""
    a, b = u, v
    for _ in range(8):
        skin, normal = point_at(a, b)
        su, sv = head_align.scalp_uv(skin, head.scalp)
        a, b = a + 0.7 * (u - float(su)), float(np.clip(b + 0.7 * (v - float(sv)), 0.02, 0.95))
    return point_at(a, b)


def temple_rows(head, rng, point_at, per_side=9, sdf_margin=0.006):
    """Sideburn and over-ear hair: short locks combed down, and back toward the ear, flat on the skin. Meshes are vague
    there and the importer's head fit hides it, but bare skin between sideburn and ear reads as a hole."""
    seat0 = seat_height(0, sdf_margin)
    out = []
    for mirror in (False, True):
        for row, (top, n, u_hi) in enumerate(((0.47, per_side, 0.305), (0.43, per_side - 2, 0.292))):
            for u in np.linspace(0.222, u_hi, n):
                u0 = float(u + rng.normal(0, 0.005))
                column = np.interp(u0 * len(head.hairline) - 0.5, np.arange(len(head.hairline)), head.hairline)
                burn = 0.262 < u0 < 0.312  # in front of the ear the hair runs down into a sideburn
                end = 0.10 + rng.uniform(-0.02, 0.06) if burn else 0.17 + rng.uniform(-0.02, 0.03)  # over the ear: its tip rests on it
                start = max(top, column + 0.05) + rng.uniform(-0.04, 0.04)
                if start - end < 0.08:
                    continue
                x = np.linspace(0, 1, 16)
                us = u0 - (0.014 if burn else 0.045) * x**1.2
                vs = start + (end - start) * x
                lift = seat0 + 0.004 * ease(x / 0.3)  # under the traced side hair: only the tips come out below it
                q = []
                for a, b, h in zip(us, vs, lift):
                    skin, normal = skin_at_uv(1 - a if mirror else a, b, head, point_at)
                    q.append(skin + h * normal)
                q = np.array(q)
                for _ in range(4):
                    q[1:-1] += 0.5 * (0.5 * (q[:-2] + q[2:]) - q[1:-1])
                q = head_size.set_height(resample(q, 40), head, lambda h: np.maximum(h, seat0))
                out.append({"zone": "temple", "root": {"u": round(1 - u0 if mirror else u0, 6), "v": round(start, 6)}, "points": q,
                            "height": 0.015, "fill": row == 1, "low": True, "widthScale": float(rng.uniform(0.4, 0.65)),
                            "rootScale": 0.35})
    return out


def feather_nape(locks, head, rng, shortest=0.1):
    """Break the nape hem: each hem lock becomes two finer ones side by side that end at uneven heights; stubs go."""
    out = []
    for l in locks:
        p = l["points"]
        u, v = head_align.scalp_uv(p[-1], head.scalp)
        if l.get("zone") == "temple" or not (abs((float(u) % 1.0) - 0.5) > 0.27 and float(v) < 0.24):
            out.append(l)
            continue
        total = ah.arc_length(p)
        if total < shortest:
            continue
        _, i = head_align.head_height(p, head)
        side = unit(np.cross(unit(np.gradient(p, axis=0)), head.normals[i]))
        x = ease(np.linspace(0, 1, len(p)) / 0.5)[:, None]
        center_nape = abs((float(u) % 1.0) - 0.5) > 0.42
        for sign in (-1, 1):
            q = p + sign * x * side * rng.uniform(0.008, 0.016)
            keep = total - min(0.35 * total, rng.uniform(0, 0.05))
            q = q[: max(5, int(np.searchsorted(arc(q), keep)))]
            # Cap center-nape V-point so the hem reads soft and rounded rather than a dark downward spike.
            if center_nape:
                y_floor = 0.205 + float(rng.uniform(-0.008, 0.010))
                below = np.flatnonzero(q[len(q) // 3 :, 1] < y_floor)
                if len(below):
                    q = q[: max(5, len(q) // 3 + int(below[0]) + 1)]
            if ah.arc_length(q) < 0.07:
                continue
            q = resample(q, len(p))
            q = head_size.set_height(q, head, lambda h: np.where(np.linspace(0, 1, len(h)) > 0.15, np.maximum(h, 0.004), h))
            # Spread the pair's scalp roots slightly sideways so two hem cards do not stack on one midline root.
            root_u = round((l["root"]["u"] + sign * 0.006) % 1.0, 6)
            out.append(l | {"root": {"u": root_u, "v": l["root"]["v"]}, "points": q,
                            "widthScale": float(rng.uniform(0.5, 0.75)), "taperStart": float(rng.uniform(0.4, 0.55)), "rootScale": 0.5})
    return out


def _inv_smoothstep(y):
    y = float(np.clip(y, 0.0, 1.0))
    return 0.5 - float(np.sin(np.arcsin(1.0 - 2.0 * y) / 3.0))


def skin_fade_fields(fields, appearance=None, *, threshold=0.085, skin=0.003, start=0.006, full=0.098, power=0.72, match_mq17=False):
    """Reshape the template's low-buzz scalpFields into a gradual skin-tight taper fade (opt-in --skin-fade).

    Anchors bare skin to the template's own zero contour (matching the original V3 ear arch, sideburn and nape
    fade-to-skin position) and inverts the shader's smoothstep so fade density rises as t**power (perceptually even
    in sRGB from bare skin at v_zero through velvety mid-section stubble up to full density hidden under the
    overhanging hair at v_top + 0.065), eliminating both the dark plateau and any Mach-band seam at v_top.
    With match_mq17=True, brings full stubble density smoothly up to v_top and matches mq17's edge softness/breakup."""
    w, h = int(fields["width"]), int(fields["height"])
    orig = np.asarray(fields["length"], dtype=float).reshape(h, w)
    L = orig.copy()
    top_L = threshold - 0.001
    for x in range(w):
        u = x / w
        if 0.38 <= u <= 0.62:
            continue
        hi = np.flatnonzero(orig[:, x] >= threshold)
        v_top = float(hi[0]) / (h - 1) if len(hi) else 1.0
        above = np.flatnonzero(orig[:, x] > 0.005)
        v_zero = float(max(0, int(above[0]) - 1)) / (h - 1) if len(above) else 0.0
        v_full = v_top if match_mq17 else min(1.0, v_top + 0.065)
        span = max(v_full - v_zero, 0.06)
        target_full = top_L if match_mq17 else full
        for y in range(h):
            v = y / (h - 1)
            if v <= v_zero and orig[y, x] < threshold:
                L[y, x] = skin
                continue
            t = max(0.0, min(1.0, (v - v_zero) / span))
            ramp = start + (target_full - start) * _inv_smoothstep(t ** power)
            if orig[y, x] < threshold:
                L[y, x] = round(min(top_L, max(skin, ramp)), 4)
            elif v < v_full:
                L[y, x] = round(min(float(orig[y, x]), max(threshold + 0.0005, ramp)), 4)
    if match_mq17:
        # Soften/recess the forehead hairline edge (0.35 <= u <= 0.65) so dark scalp paint never peeks as a strip.
        v_grid = np.linspace(0.0, 1.0, h)
        for x in range(w):
            azimuth = abs((x / w) - 0.5)
            if azimuth > 0.15:
                continue
            w_front = 1.0 - ease(np.clip((azimuth - 0.09) / 0.06, 0.0, 1.0))
            recess = 0.055 * w_front
            src_v = v_grid - recess
            shifted = np.interp(src_v, v_grid, orig[:, x], left=skin, right=orig[-1, x])
            above_f = np.flatnonzero(shifted > 0.005)
            if len(above_f):
                v0 = float(above_f[0]) / max(h - 1, 1)
                taper = ease(np.clip((v_grid - v0) / 0.07, 0.0, 1.0))
                shifted = skin + (shifted - skin) * taper
            L[:, x] = np.where(src_v < 0.0, skin, np.minimum(orig[:, x], shifted))
    new_fields = {**fields, "length": [round(float(val), 4) for val in L.ravel()]}
    if match_mq17:
        new_ap = {**(appearance or {}), "scalpFadeStart": start, "scalpFadeFull": 0.075, "scalpFadeCurve": 1.0,
                  "scalpFadeEdgeSoftness": 0.45, "scalpHairlineSoftness": 0.28,
                  "scalpEdgeBreakup": 0.15, "scalpEdgeOutward": 0.15}
    else:
        new_ap = {**(appearance or {}), "scalpFadeStart": start, "scalpFadeFull": full, "scalpFadeCurve": 1.0}
    return new_fields, new_ap


def recess_scalp_fade_fields(fields, appearance=None, *, forehead_recess=0.06, side_recess=0.03, taper_span=0.08, skin=0.003):
    """Pull back and soften the forehead/temple ScalpFade edge for non-fade medium/long styles.

    Prevents mq20's sharp dark painted ScalpFade cap from peeking out as an artificial headband along a parted
    forehead or pulled-back hairline."""
    w, h = int(fields["width"]), int(fields["height"])
    orig = np.asarray(fields["length"], dtype=float).reshape(h, w)
    L = orig.copy()
    v_grid = np.linspace(0.0, 1.0, h)
    for x in range(w):
        azimuth = abs((x / w) - 0.5)  # 0 = front center forehead
        if azimuth >= 0.32:
            continue
        front_w = 1.0 - ease(np.clip((azimuth - 0.14) / 0.08, 0.0, 1.0))
        temple_w = 1.0 - ease(np.clip((azimuth - 0.22) / 0.10, 0.0, 1.0))
        recess = side_recess * temple_w + (forehead_recess - side_recess) * front_w
        if recess <= 0.0:
            continue
        src_v = v_grid - recess
        shifted = np.interp(src_v, v_grid, orig[:, x], left=skin, right=orig[-1, x])
        above = np.flatnonzero(shifted > 0.005)
        if len(above):
            v0 = float(above[0]) / max(h - 1, 1)
            taper = ease(np.clip((v_grid - v0) / max(taper_span, 1e-4), 0.0, 1.0))
            shifted = skin + (shifted - skin) * taper
        L[:, x] = np.where(src_v < 0.0, skin, np.minimum(orig[:, x], shifted))
    new_fields = {**fields, "length": [round(float(val), 4) for val in L.ravel()]}
    new_ap = {**(appearance or {}), "scalpFadeStart": 0.015, "scalpFadeFull": 0.12, "scalpFadeCurve": 1.0,
              "scalpHairlineSoftness": 0.28, "scalpEdgeBreakup": 0.18, "scalpEdgeOutward": 0.15}
    return new_fields, new_ap


def _scalp_point(u, v, head):
    c = np.array([head.scalp["center"][k] for k in "xyz"])
    r = np.array([head.scalp["radii"][k] for k in "xyz"])
    az = (u - 0.5) * 2.0 * np.pi
    el = head.scalp["phiMin"] + v * (head.scalp["phiMax"] - head.scalp["phiMin"])
    p = c + r * np.array([np.cos(el) * np.sin(az), np.sin(el), np.cos(el) * np.cos(az)])
    i, _ = head_align.nearest(p[None], head.samples)
    return head.samples[i[0]], head.normals[i[0]]


def soften_hairline_row(locks, head, rng, *, v_jitter=0.014, u_jitter=0.005, root_scale=(0.24, 0.38),
                        width_scale=(0.85, 1.08), taper_start=(0.28, 0.42), forward_flow=0.35,
                        seat=0.010, skin_gap=0.004):
    """Break up a ruler-straight forehead hairline row with staggered root v, narrower roots, and organic flow.

    Operates only on locks with zone == 'hairline'; all other locks are returned unchanged."""
    traced_fronts = [l for l in locks if l.get("zone") != "hairline" and not l.get("fill")
                     and abs(l["root"]["u"] - 0.5) < 0.20 and l["root"]["v"] > 0.35]
    out, idx = [], 0
    for l in locks:
        if l.get("zone") != "hairline":
            out.append(l)
            continue
        p = l["points"].copy()
        stagger = ((-1.0) ** idx) * 0.4 * v_jitter + float(rng.uniform(-0.6, 0.6)) * v_jitter
        idx += 1
        u0 = float(np.clip(l["root"]["u"] + rng.normal(0.0, u_jitter), 0.30, 0.70))
        v0 = float(np.clip(l["root"]["v"] + stagger, 0.35, 0.85))
        skin, normal = skin_at_uv(u0, v0, head, lambda a, b: _scalp_point(a, b, head))
        s = np.linspace(0.0, 1.0, len(p))[:, None]
        q = p + (skin + seat * normal - p[0]) * ((1.0 - s) ** 2.0)
        if traced_fronts and forward_flow > 0.0:
            same_side = [t for t in traced_fronts if (t["root"]["u"] - 0.5) * (u0 - 0.5) >= 0 or abs(t["root"]["u"] - u0) < 0.03]
            if same_side:
                nbr = min(same_side, key=lambda t: abs(t["root"]["u"] - u0))
                np_pts = resample(nbr["points"], len(q))
                if float(np.dot(unit(np_pts[-1] - np_pts[0]), unit(q[-1] - q[0]))) > 0.5:
                    delta = (np_pts - np_pts[0]) - (q - q[0])
                    q = q + forward_flow * (s ** 1.3) * delta
        q[:, 0] += (s.ravel() ** 1.5) * float(rng.uniform(-0.006, 0.006))
        q = head_size.set_height(q, head, lambda h: np.maximum(h, skin_gap))
        q[0] = skin + seat * normal
        h, _ = head_align.head_height(q, head)
        out.append(l | {
            "root": {"u": round(u0, 6), "v": round(v0, 6)},
            "points": q,
            "height": float(np.median(h)),
            "rootScale": float(rng.uniform(*root_scale)),
            "widthScale": float(rng.uniform(*width_scale)),
            "taperStart": float(rng.uniform(*taper_start)),
        })
    return out


def fade_blend_skirt(locks, head, scalp, rng, *, sdf_margin=0.010):
    """Opt-in --fade-blend hook: returns locks unchanged so fade blending relies on staggered overhang + flush
    lay_into_fade(..., smooth_blend=True) without spawning short lifted shingle cards."""
    return list(locks)


def clean_part_line(locks, head, part_u: float, *, half_width=0.032, v_min=0.45, v_max=0.92):
    """Remove front part-line lumps and part-crossing roots to carve a crisp anatomical hair part (opt-in --part-u).

    Drops hairline/gap stubs rooted in the front part corridor (|du| < half_width and v < 0.72), and nudges
    traced locks near the part corridor just outside the crease (part_u +/- 0.008) on the side of their flow."""
    def wrap_du(u):
        return ((float(u) - part_u + 0.5) % 1.0) - 0.5

    out = []
    for l in locks:
        u = float(l["root"]["u"])
        v = float(l["root"]["v"])
        du = wrap_du(u)
        if l.get("zone") in ("hairline", "gap") and abs(du) < half_width and v < 0.72:
            continue
        if abs(du) < half_width * 1.4 and v_min <= v <= v_max:
            p = l["points"].copy()
            span = min(10, len(p) - 1)
            dx = float(p[span, 0] - p[0, 0]) if span > 0 else 0.0
            side = (1.0 if dx >= 0.0 else -1.0) if abs(dx) > 1e-4 else (1.0 if du >= 0.0 else -1.0)
            new_du = du if abs(du) >= 0.008 and du * side > 0 else side * 0.008
            new_u = float((part_u + new_du) % 1.0)
            skin, normal = skin_at_uv(new_u, v, head, lambda a, b: _scalp_point(a, b, head))
            h0 = max(float(head_align.head_height(p[:1], head)[0][0]), 0.006)
            s = np.linspace(0.0, 1.0, len(p))
            blend = np.clip(1.0 - s / 0.25, 0.0, 1.0)[:, None]
            p = p + (skin + h0 * normal - p[0]) * blend
            part_skin, _ = _scalp_point(part_u, v, head)
            x_crease = float(part_skin[0]) + side * 0.003
            first_q = s <= 0.25
            wrong = first_q & (((p[:, 0] - x_crease) * side) < 0.0)
            if wrong.any():
                p[wrong, 0] = x_crease
            p = head_size.set_height(p, head, lambda h: np.maximum(h, 0.004))
            hm, _ = head_align.head_height(p, head)
            out.append(l | {
                "root": {"u": round(new_u, 6), "v": round(v, 6)},
                "points": p,
                "height": float(np.median(hm)),
            })
        else:
            out.append(l)
    return out
