"""Macro lock guides from a hair mesh: direction field, streamlines over the outer shell, and a covering subset.

The direction evidence is AnyHair's (anyhair_flow.py). What differs is the target: AnyHair grows tens of thousands of
strands, AetherStrand needs about a hundred editable lock guides, so streamlines are traced at lock scale and a greedy
cover keeps the fewest, longest ones that still explain the shell.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

import anyhair_flow as ah
from head_align import Head, head_height, nearest, scalp_uv
from mesh_topology import (components, face_twins, smooth_vertices, unique_edges, unit, vertex_normals)
from shell_register import bins, NU, NV


@dataclass
class Shell:
    """The hair's faces in preset units with a root-to-tip direction on each."""
    v: np.ndarray
    t: np.ndarray
    twins: np.ndarray
    center: np.ndarray
    normal: np.ndarray
    area: np.ndarray
    hair: np.ndarray       # faces that are hair and not cavity lining
    visible: np.ndarray    # faces on the outermost shell
    direction: np.ndarray
    confidence: np.ndarray
    whorl: np.ndarray
    report: dict


def outer_visible(centers, areas, hair, origin, slack):
    """Faces within slack of the outermost hair in their direction from the skull's centre."""
    d = centers - origin
    r = np.linalg.norm(d, axis=1)
    iu, iv = bins(d / r[:, None])
    outer = np.zeros((NV, NU))
    np.maximum.at(outer, (iv[hair], iu[hair]), r[hair])
    return hair & (r > outer[iv, iu] - slack)


def find_whorl(centers, normals, axis, weight, origin, rng, count=900):
    """The point the hair radiates from: the one whose outward bearings best follow the groove axes.
    AnyHair roots its geodesic at the crown; generated hair often radiates from elsewhere (a cowlick at the hairline)."""
    pick = rng.choice(len(centers), min(20000, len(centers)), replace=False, p=weight / weight.sum())
    d, n, a = unit(centers[pick] - origin), normals[pick], axis[pick]
    cand = unit(centers[rng.choice(len(centers), count, replace=False, p=weight / weight.sum())] - origin)
    cand = cand[cand[:, 1] > -0.1]
    score = np.empty(len(cand))
    for i, s in enumerate(cand):
        t = -(s - (d @ s)[:, None] * d)
        far = np.linalg.norm(t, axis=1) > 0.15
        t = unit(t - np.einsum("ij,ij->i", t, n)[:, None] * n)
        score[i] = np.mean(np.abs(np.einsum("ij,ij->i", t[far], a[far])) ** 2)
    order = np.argsort(-score)
    best = cand[order[:5]]
    return unit(best.mean(axis=0)), float(score[order[0]]), float(np.median(score))


def build_shell(mesh, v, hair, head: Head, *, smooth_passes=8, directed_passes=10, slack=0.014, rng=None) -> Shell:
    from mesh_topology import face_data
    rng = rng or np.random.default_rng(3)
    t, count = mesh.triangles, len(v)
    c, n, area = face_data(v, t)
    twins = face_twins(t, count)
    a, b = unique_edges(t, count)
    origin = np.array([head.scalp["center"][k] for k in "xyz"])
    radius = float(np.mean([head.scalp["radii"][k] for k in "xyz"]))
    lining = np.einsum("ij,ij->i", unit(c - origin), n) < -0.25
    cavity = ah.cavity_faces(c, n, origin, radius)
    hair = hair & (area > 0)
    visible = outer_visible(c, area, hair & ~lining, origin, slack)
    hair = hair & ~((lining | cavity) & ~visible)

    # Groove + curvature axes. Normals are smoothed first so curvature reads the lock, not its strands.
    e1, e2 = v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]
    vn = unit(smooth_vertices(vertex_normals(t, n, area, count), a, b, 6))
    u = unit(e1)
    w = np.cross(n, u)
    curve = ah.curvature_line(u, w, e1, e2, vn[t[:, 1]] - vn[t[:, 0]], vn[t[:, 2]] - vn[t[:, 0]], radius)
    groove = ah.texture_line(mesh, e1, e2, n)
    crown = origin + np.array([0, 0.8 * radius, 0])
    fall = c - crown - np.array([0, 0.30 * radius, 0])
    fall = unit(fall - np.einsum("ij,ij->i", fall, n)[:, None] * n)
    axis, confidence = ah.blend_lines(u, w, [curve, groove, (fall, np.full(len(t), 0.13))])
    axis = ah.smooth_lines(axis, confidence, v, t, n, twins, hair, smooth_passes)

    whorl, whorl_score, whorl_median = find_whorl(c[visible], n[visible], axis[visible], area[visible] * (0.2 + confidence[visible]), origin, rng)

    # Root-to-tip sign from mesh-geodesic distance to the whorl, every loose piece rooted at its nearest vertex to it.
    used = np.zeros(count, bool)
    used[t[hair]] = True
    inside = used[a] & used[b]
    ea, eb = a[inside], b[inside]
    label = components(t, ea, eb, count)
    far = v[used] - origin
    target = origin + whorl * np.linalg.norm(far, axis=1)[np.argsort(-(unit(far) @ whorl))[:50]].mean()
    roots = ah.proximal_roots(v, label, used, target)
    start = np.linalg.norm(v[roots] - target, axis=1)
    geo = ah.geodesic(v, ea, eb, roots, start)
    geo = np.where(np.isfinite(geo), geo, 0.0)
    geo = smooth_vertices(geo[:, None], ea, eb, 8)[:, 0]
    g1, g2 = geo[t[:, 1]] - geo[t[:, 0]], geo[t[:, 2]] - geo[t[:, 0]]
    cross = np.cross(e1, e2)
    grad = unit(np.cross(cross, e2) * -g1[:, None] + np.cross(cross, e1) * g2[:, None])
    agree = np.einsum("ij,ij->i", axis, grad)
    field = unit(axis * np.where(agree < 0, -1.0, 1.0)[:, None] + 0.35 * grad)
    field = ah.coherent_directed_field(v, t, twins, n, field, hair, directed_passes)
    return Shell(v, t, twins, c, n, area, hair, visible, field, confidence, whorl, {
        "faces": int(len(t)), "hairFaces": int(hair.sum()), "visibleFaces": int(visible.sum()),
        "liningFaces": int((lining | cavity).sum()), "whorlDirection": whorl.round(3).tolist(),
        "whorlFit": whorl_score, "whorlFitMedian": whorl_median,
        "grooveConfidence": float(np.average(groove[1][visible], weights=area[visible])),
        "curvatureConfidence": float(np.average(curve[1][visible], weights=area[visible])),
        "signAgreement": float(np.average(np.abs(agree)[visible], weights=area[visible]))})


class SurfaceCloud:
    """Voxel-hashed faces for moving-least-squares queries while tracing."""

    def __init__(self, points, normals, directions, weights, cell):
        self.p, self.n, self.d, self.w, self.cell = points, normals, directions, weights, cell
        self.lo = points.min(axis=0) - cell
        ijk = ((points - self.lo) / cell).astype(np.int64)
        self.size = ijk.max(axis=0) + 2
        key = (ijk[:, 0] * self.size[1] + ijk[:, 1]) * self.size[2] + ijk[:, 2]
        self.order = np.argsort(key)
        k, start = np.unique(key[self.order], return_index=True)
        self.slices = dict(zip(k.tolist(), zip(start.tolist(), np.r_[start[1:], len(key)].tolist())))

    def near(self, p):
        base = ((p - self.lo) / self.cell).astype(np.int64)
        out = []
        for x in range(base[0] - 1, base[0] + 2):
            for y in range(base[1] - 1, base[1] + 2):
                row = (x * self.size[1] + y) * self.size[2] + base[2]
                for key in (row - 1, row, row + 1):
                    s = self.slices.get(int(key))
                    if s:
                        out.append(self.order[s[0]:s[1]])
        if not out:
            return None
        ids = np.concatenate(out)
        delta = self.p[ids] - p
        d2 = np.einsum("ij,ij->i", delta, delta)
        keep = d2 < self.cell ** 2
        return ids[keep], delta[keep], d2[keep]


def walk(cloud: SurfaceCloud, p, n, d, sign, step, limit, inertia=0.55, band=0.35):
    """March over the surface along +-direction until the lock ends; returns points and normals (start excluded)."""
    out, normals, length = [], [], 0.0
    heading = sign * d
    while length < limit:
        q = p + step * heading
        hit = cloud.near(q)
        if hit is None:
            break
        ids, delta, d2 = hit
        # Same sheet only: normals agree and the face lies near the tangent plane, so a tip never hops to the lock below.
        flat = np.abs(delta @ n) < band * cloud.cell
        face = (cloud.n[ids] @ n > 0.45) & flat & (sign * (cloud.d[ids] @ heading) > 0.1)
        if face.sum() < 4:
            break
        ids, delta, d2 = ids[face], delta[face], d2[face]
        w = cloud.w[ids] * np.exp(-3.0 * d2 / cloud.cell ** 2)
        total = w.sum()
        n_new = unit(w @ cloud.n[ids])
        q = q + ((w @ (delta @ n_new)) / total) * n_new
        # The footprint must straddle the point: at a tip or edge all the support is behind it.
        if (w @ (delta @ heading)) / total < -0.55 * cloud.cell:
            break
        flow = unit(sign * (w @ cloud.d[ids]))
        nxt = unit(inertia * heading + (1 - inertia) * flow)
        nxt = unit(nxt - (nxt @ n_new) * n_new)
        if nxt @ heading < 0.3:
            break
        length += float(np.linalg.norm(q - p))
        out.append(q)
        normals.append(n_new)
        p, n, heading = q, n_new, nxt
    return out, normals


def poisson(points, spacing, rng, limit=None):
    order = rng.permutation(len(points))
    cells, keep = {}, []
    for i in order:
        p = points[i]
        c = tuple((p / spacing).astype(int))
        if any(np.sum((points[j] - p) ** 2) < spacing ** 2
               for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) for j in cells.get((c[0] + x, c[1] + y, c[2] + z), ())):
            continue
        cells.setdefault(c, []).append(i)
        keep.append(i)
        if limit and len(keep) >= limit:
            break
    return np.array(keep)


@dataclass
class Trace:
    points: np.ndarray
    normals: np.ndarray
    seed: int


def trace_all(shell: Shell, faces, *, spacing=0.02, cell=0.02, step=0.008, max_length=0.75, min_length=0.09, inertia=0.55, rng=None):
    rng = rng or np.random.default_rng(5)
    ids = np.flatnonzero(faces)
    cloud = SurfaceCloud(shell.center[ids], shell.normal[ids], shell.direction[ids], shell.area[ids], cell)
    dense = ids[rng.choice(len(ids), min(len(ids), 60000), replace=False)]
    seeds = dense[poisson(shell.center[dense], spacing, rng)]
    traces = []
    for f in seeds:
        p, n, d = shell.center[f], shell.normal[f], shell.direction[f]
        fwd, fn = walk(cloud, p, n, d, 1.0, step, max_length, inertia)
        back, bn = walk(cloud, p, n, d, -1.0, step, max_length, inertia)
        pts = np.array(back[::-1] + [p] + fwd)
        nrm = np.array(bn[::-1] + [n] + fn)
        if len(pts) >= 5 and ah.arc_length(pts) >= min_length:
            traces.append(Trace(ah.taubin_fair_curve(pts, iterations=8), nrm, int(f)))
    return traces


def cover(traces, shell: Shell, faces, *, width, count, min_gain=0.0012, agree=0.3, rng=None, samples=14000):
    """Greedy maximum cover of the shell's area by locks of the given width; returns chosen indices and the share."""
    rng = rng or np.random.default_rng(9)
    ids = np.flatnonzero(faces)
    w = shell.area[ids]
    ids = ids[rng.choice(len(ids), min(samples, len(ids)), replace=False, p=w / w.sum())]
    p, n, d = shell.center[ids], shell.normal[ids], shell.direction[ids]
    hits = np.zeros((len(traces), len(ids)), bool)
    for i, tr in enumerate(traces):
        pts = tr.points
        tangent = unit(np.gradient(pts, axis=0))
        j, dist = nearest(p, pts)
        arc = j / max(len(pts) - 1, 1)
        # A point tip narrows over its last half, so it covers less there.
        half = 0.5 * width * np.where(arc < 0.5, 1.0, 1.0 - 0.75 * ((arc - 0.5) / 0.5) ** 2)
        hits[i] = (dist < half) & (np.einsum("ij,ij->i", tr.normals[j], n) > 0.2) & (np.einsum("ij,ij->i", tangent[j], d) > agree)
    open_, chosen = np.ones(len(ids), bool), []
    while len(chosen) < count:
        gain = (hits & open_).sum(axis=1)
        best = int(np.argmax(gain))
        if gain[best] < min_gain * len(ids):
            break
        chosen.append(best)
        open_ &= ~hits[best]
    return chosen, float(1 - open_.mean())
