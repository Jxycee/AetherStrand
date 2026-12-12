"""Register a hair-only mesh (no head) to Tobin by its inner shell: the hollow the skull sits in.

Primary path for Track 2. Rays from inside the hollow find the innermost surface in every direction; those points are
fitted onto Tobin's skull with a small clearance. The front is where level rays escape (the face opening), following
AnyHair's _front (highpoly_h35_solver.py, Apache-2.0, Copyright 2026 DSH Studio; modified by AetherStrand: any yaw
instead of four cardinal ones, y-up). head_align.py is the fallback for meshes that include a head.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from head_align import Alignment, Head, nearest, pitch, scalp_uv, yaw
from mesh_topology import unit

NU, NV = 180, 90  # direction bins: azimuth x elevation, 2 degrees each


@dataclass
class Radial:
    """Innermost and outermost surface distance from a centre, per direction bin (nan where nothing is hit)."""
    center: np.ndarray
    inner: np.ndarray
    outer: np.ndarray
    inner_sample: np.ndarray  # index of the innermost sample per bin, -1 where empty


def bins(direction):
    az = np.arctan2(direction[:, 0], direction[:, 2])
    el = np.arcsin(np.clip(direction[:, 1], -1, 1))
    iu = np.clip(((az / (2 * np.pi) + 0.5) * NU).astype(np.int64), 0, NU - 1)
    iv = np.clip(((el / np.pi + 0.5) * NV).astype(np.int64), 0, NV - 1)
    return iu, iv


def surface_samples(v, t, normals, areas, count, rng):
    ids = rng.choice(len(t), count, p=areas / areas.sum())
    a, b = rng.random(count), rng.random(count)
    flip = a + b > 1
    a[flip], b[flip] = 1 - a[flip], 1 - b[flip]
    tri = v[t[ids]]
    return tri[:, 0] + a[:, None] * (tri[:, 1] - tri[:, 0]) + b[:, None] * (tri[:, 2] - tri[:, 0]), normals[ids], ids


def radial_map(points, center) -> Radial:
    d = points - center
    r = np.linalg.norm(d, axis=1)
    iu, iv = bins(d / np.maximum(r, 1e-12)[:, None])
    key = iv * NU + iu
    inner, outer = np.full(NU * NV, np.inf), np.zeros(NU * NV)
    np.minimum.at(inner, key, r)
    np.maximum.at(outer, key, r)
    sample = np.full(NU * NV, -1, np.int64)
    hit = r == inner[key]
    sample[key[hit]] = np.flatnonzero(hit)
    empty = outer <= 0
    inner[empty], outer[empty] = np.nan, np.nan
    return Radial(center, inner.reshape(NV, NU), outer.reshape(NV, NU), sample.reshape(NV, NU))


def hollow_center(points, normals):
    """A point well inside the cavity: where the inward-facing lining's normals agree to meet (least squares)."""
    lo, hi = points.min(axis=0), points.max(axis=0)
    c = 0.5 * (lo + hi)
    for _ in range(12):
        m = radial_map(points, c)
        ids = m.inner_sample[m.inner_sample >= 0]
        p, n = points[ids], normals[ids]
        facing = np.einsum("ij,ij->i", unit(p - c), n) < -0.3
        if facing.sum() < 60:
            return c, float(facing.mean()) if len(facing) else 0.0
        p, n = p[facing], n[facing]
        # Lines through the lining along its normals pass near the skull's centre.
        a = np.eye(3) * len(p) - n.T @ n
        b = (p - np.einsum("ij,ij->i", p, n)[:, None] * n).sum(axis=0)
        target = np.linalg.solve(a + 1e-9 * np.eye(3), b)
        c = c + 0.5 * (np.clip(target, lo, hi) - c)
    return c, float(facing.mean())


def opening_yaw(m: Radial, el_lo: float = -40.0, el_hi: float = 15.0):
    """Azimuth of the face opening: mean direction of the level rays that escape."""
    el = (np.arange(NV) + 0.5) / NV * 180 - 90
    band = (el > el_lo) & (el < el_hi)
    escape = np.isnan(m.inner[band])
    az = ((np.arange(NU) + 0.5) / NU - 0.5) * 2 * np.pi
    w = escape.mean(axis=0)
    x, z = (w * np.sin(az)).sum(), (w * np.cos(az)).sum()
    return float(np.arctan2(x, z)), float(np.hypot(x, z) / max(w.sum(), 1e-9))


def is_hair_shell(report: dict, lining: float) -> bool:
    """Return True when shell registration found a plausible hair-only cavity (for --mode auto)."""
    return (
        lining > 0.12
        and report.get("liningSamples", 0) >= 200
        and report.get("skullRms", 1.0) < 0.025
    )


def _crown_center(points: np.ndarray, center: np.ndarray, lining: float) -> np.ndarray:
    """For shallow crop caps where hollow_center drifts toward the open bottom, anchor below the crown."""
    lo, hi = points.min(axis=0), points.max(axis=0)
    if lining >= 0.25 and (hi[1] - lo[1]) >= 0.55:
        return center
    top = points[points[:, 1] > hi[1] - 0.25]
    return np.array([top[:, 0].mean(), hi[1] - 0.28, top[:, 2].mean()])


def _solve_skull_fit(
    p: np.ndarray,
    radial_in: np.ndarray,
    center: np.ndarray,
    head: Head,
    lifted: np.ndarray,
    skull_normals: np.ndarray,
    skull_center: np.ndarray,
    front: float,
    *,
    steps: int = 160,
    use_rim: bool = True,
    min_a_y: float = 0.35,
):
    """Fit inner-shell lining points to Tobin's lifted skull surface."""
    tilt, turn, level = 0.0, -front, 0.0
    rim = np.empty((0, 3), dtype=p.dtype)
    if use_rim:
        az = (np.arctan2(*(p - center)[:, [0, 2]].T) - front + np.pi) % (2 * np.pi) - np.pi
        rim_ids = []
        for lo in np.deg2rad(np.arange(-24, 24, 4)):
            ids = np.flatnonzero((az >= lo) & (az < lo + np.deg2rad(4)))
            if len(ids) > 3:
                rim_ids.append(ids[np.argsort(radial_in[ids, 1])[max(0, len(ids) // 20)]])
        rim = p[rim_ids]
    phi_span = head.scalp["phiMax"] - head.scalp["phiMin"]
    size = np.median(np.linalg.norm(lifted - skull_center, axis=1)) / np.median(np.linalg.norm(p - center, axis=1))
    scale = np.full(3, size)
    off = skull_center - size * (yaw(turn) @ center)
    gap = np.zeros(len(p))
    good = np.ones(len(p), dtype=bool)
    for step in range(steps):
        if use_rim and len(rim) >= 4 and step % 8 == 7:
            u, vv = scalp_uv(rim @ (np.diag(scale) @ pitch(tilt) @ yaw(turn)).T + off, head.scalp, clamp=False)
            want = head.hairline[np.minimum((u * len(head.hairline)).astype(int), len(head.hairline) - 1)]
            # Positive pitch lowers the front.
            level = float(np.clip(level + 0.7 * np.median(vv - want) * phi_span, -0.2, 0.2))
        rot = pitch(tilt) @ yaw(turn)
        q = p @ rot.T
        a = q * scale + off
        i, _ = nearest(a, lifted)
        gap = np.einsum("ij,ij->i", a - lifted[i], skull_normals[i])
        # Lining deeper than the skull is a real clash; lining standing off it may only be loose hair, so it weighs less.
        good = (np.abs(gap) <= np.quantile(np.abs(gap), 0.85)) & (a[:, 1] > min_a_y)
        if min_a_y > 0.35 and good.sum() < 150:
            good = (np.abs(gap) <= np.quantile(np.abs(gap), 0.85)) & (a[:, 1] > 0.35)
        w = np.where(gap[good] > 0.0, 0.5, 1.0)
        mm = skull_normals[i[good]]
        dq = np.stack([np.zeros(good.sum()), -q[good, 2], q[good, 1]], axis=1) * scale
        dy = np.stack([q[good, 2], np.zeros(good.sum()), -q[good, 0]], axis=1) * scale
        j = np.concatenate([mm * q[good], mm, (mm * dq).sum(1, keepdims=True), (mm * dy).sum(1, keepdims=True)], axis=1)
        sw = np.sqrt(w / w.sum())
        prior = np.zeros((6, 8))
        prior[0, :2], prior[1, 1:3], prior[2, 0], prior[2, 2] = (1, -1), (1, -1), 1, -1
        prior[3, 6], prior[4, 7], prior[5, 3] = 1, 1, 1
        # Absolute priors: near-uniform scale, level head, centred; yaw stays near the opening (a skull is nearly
        # round, so the surface alone fixes it poorly).
        lam = np.array([0.15, 0.15, 0.15, 0.5, 0.20, 0.05])
        have = np.array([scale[0] - scale[1], scale[1] - scale[2], scale[0] - scale[2], tilt - level, turn + front, 0.0])
        x = np.linalg.lstsq(np.concatenate([j * sw[:, None], lam[:, None] * prior]),
                            np.concatenate([-gap[good] * sw, -lam * have]), rcond=None)[0]
        x *= min(1.0, 0.05 / max(np.abs(x[:3]).max(), np.abs(x[6:]).max(), 1e-9))
        scale, off, tilt, turn = scale + x[:3], off + x[3:6], tilt + x[6], turn + x[7]
    return scale, off, tilt, turn, gap, good, len(rim)


def register(
    v,
    t,
    normals,
    areas,
    head: Head,
    clearance=0.012,
    rng=None,
    *,
    crown_reg: bool = False,
    yaw_override_deg: float | None = None,
):
    rng = rng or np.random.default_rng(11)
    points, pn, _ = surface_samples(v, t, normals, areas, 400000, rng)
    center, lining = hollow_center(points, pn)
    if crown_reg:
        center = _crown_center(points, center, lining)
    m = radial_map(points, center)
    front, confidence = opening_yaw(m)
    ids = m.inner_sample[m.inner_sample >= 0]
    p, n = points[ids], pn[ids]
    radial = unit(p - center)
    inner = np.einsum("ij,ij->i", radial, n) < -0.25  # true lining, not the far side of an overhanging lock
    if inner.sum() < 200:
        raise ValueError("No hollow found: the mesh has no inner shell, so use the head path (it may include a head)")
    p, n = p[inner], n[inner]
    radial_in = radial[inner]
    skull = head.samples[:, 1] > 0.40
    skull_points, skull_normals = head.samples[skull], head.normals[skull]
    lifted = skull_points + clearance * skull_normals
    skull_center = np.array([0.0, 0.47, -0.02])

    min_a_y = 0.42 if crown_reg else 0.35
    use_rim = not crown_reg

    if yaw_override_deg is not None:
        front = -np.deg2rad(yaw_override_deg)
    elif crown_reg:
        if confidence < 0.25:
            # Shallow caps escape 360 deg below the horizon; disambiguate yaw via 8-way skull-fit RMS.
            best_rms = np.inf
            for fd in np.deg2rad(np.arange(-180, 180, 45)):
                _, _, _, _, gap_try, good_try, _ = _solve_skull_fit(
                    p, radial_in, center, head, lifted, skull_normals, skull_center, float(fd),
                    steps=50, use_rim=False, min_a_y=min_a_y,
                )
                rms_try = float(np.sqrt(np.mean(gap_try[good_try] ** 2)))
                if rms_try < best_rms:
                    best_rms = rms_try
                    front = float(fd)
        else:
            # Prefer high-forehead opening (30..60 deg) when strong so side-swept bangs don't bias yaw.
            front_hi, conf_hi = opening_yaw(m, el_lo=30.0, el_hi=60.0)
            if conf_hi > 0.80:
                front = front_hi

    scale, off, tilt, turn, gap, good, rim_len = _solve_skull_fit(
        p, radial_in, center, head, lifted, skull_normals, skull_center, front,
        steps=160, use_rim=use_rim, min_a_y=min_a_y,
    )
    matrix = np.diag(scale) @ pitch(tilt) @ yaw(turn)
    return Alignment(matrix, off, {
        "mode": "inner-shell", "yawDeg": float(np.rad2deg(turn)), "pitchDeg": float(np.rad2deg(tilt)), "scale": scale.tolist(),
        "rimAzimuths": rim_len, "openingConfidence": confidence, "liningShare": lining, "liningSamples": int(inner.sum()),
        "skullRms": float(np.sqrt(np.mean(gap[good] ** 2))), "skullGapMedian": float(np.median(gap)),
        "skullGapP10": float(np.quantile(gap, 0.1)), "skullGapP90": float(np.quantile(gap, 0.9))}), lining
