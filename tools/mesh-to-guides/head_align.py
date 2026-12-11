"""Align a Tripo / Blender bust to Tobin and split it into hair and head.

Everything downstream works in preset (headFrame) units: x to the head's left, y up, z forward, about 0.34 m per unit.
The source's yaw, scale and position are solved, never assumed: skin-coloured faces are matched to Tobin's skin with a
trimmed two-way ICP over a yaw/scale grid, then pitch and per-axis scale are refined (Tripo heads are not Tobin's shape).
"""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from mesh_topology import unit


@dataclass
class Head:
    vertices: np.ndarray
    triangles: np.ndarray
    samples: np.ndarray       # dense points on the surface
    normals: np.ndarray       # outward, per sample
    scalp: dict
    hairline: np.ndarray      # lowest scalp v with hair, per column of the preset's scalp grid


def load_head(path) -> Head:
    """head.json from headFit.ts, sampled densely enough for nearest-point queries."""
    data = json.loads(Path(path).read_text())
    v, t = np.asarray(data["positions"], np.float64), np.asarray(data["triangles"], np.int64)
    tri = v[t]
    cross = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    area2 = np.linalg.norm(cross, axis=1)
    keep = area2 > 1e-12
    tri, n = tri[keep], (cross[keep] / area2[keep][:, None])
    w = np.array([[4, 1, 1], [1, 4, 1], [1, 1, 4], [2, 2, 2]], np.float64) / 6.0
    samples = np.einsum("sc,fcj->fsj", w, tri).reshape(-1, 3)
    return Head(v, t, samples, np.repeat(n, len(w), axis=0), data["scalpSurface"],
                np.asarray(data["hairlineV"]))


def scalp_uv(points, scalp, clamp=True):
    """worldToScalpUv (src/v2/scalpFields.ts), vectorised; with clamp off v may leave [0, 1]."""
    c = np.array([scalp["center"][k] for k in "xyz"])
    r = np.array([scalp["radii"][k] for k in "xyz"])
    q = (points - c) / r
    q = q / np.maximum(np.linalg.norm(q, axis=-1, keepdims=True), 1e-12)
    u = np.mod(np.arctan2(q[..., 0], q[..., 2]) / (2 * np.pi) + 0.5, 1.0)
    v = (np.arcsin(np.clip(q[..., 1], -1, 1)) - scalp["phiMin"]) / (scalp["phiMax"] - scalp["phiMin"])
    return u, np.clip(v, 0, 1) if clamp else v


def nearest(points, targets, chunk=2048):
    """Brute-force nearest target per point (BLAS), index and distance. Fine for the sizes used here."""
    p, t = np.asarray(points, np.float32), np.asarray(targets, np.float32)
    origin = t.mean(axis=0)
    p, t = p - origin, t - origin
    t2 = (t * t).sum(axis=1)
    index = np.empty(len(p), np.int64)
    for a in range(0, len(p), chunk):
        index[a:a + chunk] = np.argmin(t2 - 2.0 * (p[a:a + chunk] @ t.T), axis=1)
    return index, np.linalg.norm(np.asarray(points) - np.asarray(targets)[index], axis=1)


def head_height(points, head: Head):
    """Signed distance above Tobin's skin: exact enough (plane of the nearest dense sample when close)."""
    i, d = nearest(points, head.samples)
    plane = np.einsum("ij,ij->i", points - head.samples[i], head.normals[i])
    return np.where(d < 0.02, plane, np.copysign(d, plane)), i


def hair_threshold(luma, area):
    """Otsu split of log luma, area weighted: dark hair against lighter skin."""
    x = np.log(np.maximum(luma, 1e-4))
    hist, edges = np.histogram(x, bins=128, weights=area)
    mid = 0.5 * (edges[1:] + edges[:-1])
    w0, m0 = np.cumsum(hist), np.cumsum(hist * mid)
    w1, total = w0[-1] - w0, m0[-1]
    with np.errstate(divide="ignore", invalid="ignore"):
        between = w0 * w1 * (m0 / w0 - (total - m0) / w1) ** 2
    return float(np.exp(mid[np.nanargmax(between)]))


def _kabsch(a, b, w):
    """Similarity (s, R, t) taking a to b, weighted, with rotation limited to yaw about +y."""
    w = w / w.sum()
    ca, cb = w @ a, w @ b
    x, y = a - ca, b - cb
    c = (w * (x[:, 0] * y[:, 0] + x[:, 2] * y[:, 2])).sum()
    s = (w * (x[:, 2] * y[:, 0] - x[:, 0] * y[:, 2])).sum()
    r = yaw(np.arctan2(s, c))
    xr = x @ r.T
    scale = (w * (xr * y).sum(axis=1)).sum() / (w * (xr * xr).sum(axis=1)).sum()
    return scale, r, cb - scale * (r @ ca)


def yaw(a):
    return np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])


def pitch(a):
    return np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])


@dataclass
class Alignment:
    matrix: np.ndarray        # 3x3, source -> preset
    offset: np.ndarray
    report: dict

    def apply(self, p):
        return p @ self.matrix.T + self.offset


def align(skin, skin_normals, every, every_normals, smooth, smooth_normals, head: Head, rng=None, buzz=0.006) -> Alignment:
    """skin: points on the source's bare skin. every: points anywhere on its surface (for the reverse match).
    smooth: points of any colour on locally smooth surface with their outward normals: skin plus a buzzed or faded scalp.
    Those over the cranium fix the skull's size, which a face alone does not (Tripo heads have small skulls)."""
    rng = rng or np.random.default_rng(7)
    some = lambda x, n: rng.choice(len(x), min(n, len(x)), replace=False)
    ids, full_ids = some(skin, 1500), some(every, 12000)
    src, src_n, full, full_n = skin[ids], skin_normals[ids], every[full_ids], every_normals[full_ids]
    # Tobin's neck stops where the bust's may go on; its face and ears are bare in any haircut, so they must be matched.
    target = np.flatnonzero(head.samples[:, 1] > 0.0)
    face = np.flatnonzero((head.samples[:, 2] > 0.12) & (head.samples[:, 1] > 0.02) & (head.samples[:, 1] < 0.55))
    target, face = target[some(target, 8000)], face[some(face, 900)]
    target, target_n, face, face_n = head.samples[target], head.normals[target], head.samples[face], head.normals[face]
    ext = np.ptp(full[:, 1])

    def pairs(matrix, offset, keep, facing=-2.0):
        """Trimmed mutual matches; facing also asks the two normals to agree (so a neck never matches a jaw)."""
        turn = np.linalg.inv(matrix)
        a = src @ matrix.T + offset
        i, d = nearest(a, target)
        good = np.einsum("ij,ij->i", unit(src_n @ turn), target_n[i]) > facing
        good &= d <= np.quantile(d[good], keep)
        j, e = nearest(face, full @ matrix.T + offset)
        good2 = np.einsum("ij,ij->i", unit(full_n[j] @ turn), face_n) > facing
        good2 &= e <= np.quantile(e[good2], keep)
        pa = np.concatenate([src[good], full[j[good2]]])
        pb = np.concatenate([target[i[good]], face[good2]])
        w = np.concatenate([np.full(good.sum(), 1 / good.sum()), np.full(good2.sum(), 1 / good2.sum())])
        cost = float(np.sqrt(0.5 * (np.mean(d[good] ** 2) + np.mean(e[good2] ** 2))))
        return pa, pb, w, cost

    pick = rng.choice(len(smooth), min(4000, len(smooth)), replace=False)
    smooth, smooth_normals = smooth[pick], unit(smooth_normals[pick])
    skull = head.samples[:, 1] > 0.40
    skull_points, skull_normals = head.samples[skull], head.normals[skull]
    lifted = skull_points + buzz * skull_normals  # buzzed hair sits a little off the skin

    def skull_pairs(matrix, offset):
        a = smooth @ matrix.T + offset
        n = unit(smooth_normals @ np.linalg.inv(matrix))
        i, d = nearest(a, lifted)
        good = (np.einsum("ij,ij->i", n, skull_normals[i]) > 0.93) & (d < 0.09) & (a[:, 1] > 0.42)
        if good.sum() < 40:
            return None
        good &= d <= np.quantile(d[good], 0.85)
        # Plane targets: a scalp point may slide along the skull.
        gap = np.einsum("ij,ij->i", a[good] - lifted[i[good]], skull_normals[i[good]])
        return a[good], a[good] - gap[:, None] * skull_normals[i[good]], np.full(good.sum(), 1 / good.sum()), gap

    best = None
    grid = []
    for deg in range(0, 360, 30):
        for height in (0.85, 1.05):
            s = height / ext
            m = s * yaw(np.deg2rad(deg))
            off = np.array([0, 0.78, 0]) - m @ np.array([full[:, 0].mean(), full[:, 1].max(), full[:, 2].mean()])
            for _ in range(10):
                a, b, w, cost = pairs(m, off, 0.75)
                sc, r, off = _kabsch(a, b, w)
                m = sc * r
            grid.append((cost, deg, height))
            if best is None or cost < best[0]:
                best = (cost, m, off)
    _, m, off = best
    for _ in range(25):
        a, b, w, cost = pairs(m, off, 0.8)
        sc, r, off = _kabsch(a, b, w)
        m = sc * r
    similarity = cost
    # Refine pitch and per-axis scale about the solved yaw: source -> yaw -> pitch -> diag scale + offset.
    base_yaw = np.arctan2(m[0, 2], m[2, 2])
    tilt, scale = 0.0, np.full(3, np.cbrt(np.linalg.det(m)))
    for _ in range(60):
        a, b, w, cost = pairs(np.diag(scale) @ pitch(tilt) @ yaw(base_yaw), off, 0.8, 0.8)
        extra = skull_pairs(np.diag(scale) @ pitch(tilt) @ yaw(base_yaw), off)
        if extra is not None:
            inverse = np.linalg.inv(np.diag(scale) @ pitch(tilt) @ yaw(base_yaw))
            a = np.concatenate([a, (extra[0] - off) @ inverse.T])
            b, w = np.concatenate([b, extra[1]]), np.concatenate([w, 3.0 * extra[2]])
        # Linearised least squares in (scale xyz, offset xyz, pitch).
        q = a @ (pitch(tilt) @ yaw(base_yaw)).T
        dq = np.stack([np.zeros(len(q)), -q[:, 2], q[:, 1]], axis=1) * scale
        rows, rhs, weight = [], [], []
        for k in range(3):
            j = np.zeros((len(q), 7))
            j[:, k], j[:, 3 + k], j[:, 6] = q[:, k], 1.0, dq[:, k]
            rows.append(j); rhs.append(b[:, k]); weight.append(w)
        j, y, sw = np.concatenate(rows), np.concatenate(rhs), np.sqrt(np.concatenate(weight))
        # Keep the axes within a few percent of each other: the face may differ, the head should not be squashed.
        prior = np.zeros((4, 7)); lam = 0.05
        prior[0, :2] = (1, -1); prior[1, 1:3] = (1, -1); prior[2, 0] = 1; prior[2, 2] = -1; prior[3, 6] = 1
        x = np.linalg.lstsq(np.concatenate([j * sw[:, None], lam * prior]), np.concatenate([y * sw, np.zeros(4)]), rcond=None)[0]
        scale, off, tilt = x[:3], x[3:6], tilt + float(np.clip(x[6], -0.05, 0.05))
    matrix = np.diag(scale) @ pitch(tilt) @ yaw(base_yaw)
    grid.sort()
    return Alignment(matrix, off, {
        "yawDeg": float(np.rad2deg(base_yaw)), "pitchDeg": float(np.rad2deg(tilt)), "scale": scale.tolist(),
        "similarityRms": similarity, "faceRms": cost,
        "skullRms": None if extra is None else float(np.sqrt(np.mean(extra[3] ** 2))),
        "skullPoints": 0 if extra is None else len(extra[3]),
        "yawMargin": float(next((g[0] for g in grid if abs((g[1] - grid[0][1] + 180) % 360 - 180) > 45), np.nan) - grid[0][0])})
