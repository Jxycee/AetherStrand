# Copyright 2026 DSH Studio
# SPDX-License-Identifier: Apache-2.0
#
# Ported from AnyHair (https://github.com/baitouwuya/any-hair @ cd15edd88e174b45b95415b825800dbc7daa8569):
#   flow_and_features.cpp   make_tensor, sample_tensor, projected_line, curvature_line, blend_lines, hinge_transport,
#                           the three smoothing passes of initialize_flow
#   highpoly_h35_solver.py  _coherent_directed_face_field, taubin_fair_curve, _exterior (cavity test), _proximal_roots,
#                           _edge_graph / _geodesic
#
# Modified by AetherStrand: rewritten as vectorised numpy over our own mesh arrays; y-up preset units instead of z-up
# metres; glTF V (row 0 at v = 0); curvature from smoothed normals so the evidence is at lock scale, not strand scale;
# the pass counts are parameters; materials carry base colour only (no normal map).
from __future__ import annotations

import numpy as np
from PIL import Image

from mesh_topology import unit


# --- texture grooves -------------------------------------------------------------------------------------------------

def make_tensor(image, resolution):
    """Structure tensor (Juu, Juv, Jvv) of an sRGB image, per unit UV, normalised by its 90th-percentile energy."""
    h0, w0 = image.shape[:2]
    factor = min(1.0, resolution / max(w0, h0))
    w, h = max(1, round(w0 * factor)), max(1, round(h0 * factor))
    planes = [np.asarray(Image.fromarray(image[..., k], mode="F").resize((w, h), Image.Resampling.BOX)) for k in range(3)]
    tensor = np.zeros((3, h, w), np.float32)
    for p in planes:
        dx0, dy0 = np.roll(p, -1, 1) - np.roll(p, 1, 1), np.roll(p, -1, 0) - np.roll(p, 1, 0)
        dx = (np.roll(dx0, 1, 0) + np.roll(dx0, -1, 0) + 2 * dx0) * (w / resolution)
        dy = (np.roll(dy0, 1, 1) + np.roll(dy0, -1, 1) + 2 * dy0) * (h / resolution)
        tensor += np.stack([dx * dx, dx * dy, dy * dy])
    energy = (tensor[0] + tensor[2]).ravel()
    energy = energy[energy > 1e-8]
    if not len(energy):
        return None
    tensor /= np.percentile(energy, 90) + 1e-9
    for axis, extent in ((2, w), (1, h)):
        sigma = max(0.7, 4.0 * extent / 2048)
        radius = int(np.ceil(3 * sigma))
        k = np.exp(-0.5 * (np.arange(-radius, radius + 1) / sigma) ** 2)
        k /= k.sum()
        tensor = sum(wt * np.roll(tensor, shift, axis) for shift, wt in zip(range(-radius, radius + 1), k))
    return tensor


def sample_tensor(tensor, uv):
    _, h, w = tensor.shape
    x, y = uv[:, 0] * w - 0.5, uv[:, 1] * h - 0.5
    x0, y0 = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = x - x0, y - y0
    at = lambda i, j: tensor[:, j % h, i % w]
    return ((at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy)
            + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy).T


def projected_line(tensor, uv, e1, e2, n):
    """Groove direction (least colour change) of each face's texture, in 3D; axis and confidence."""
    trace = tensor[:, 0] + tensor[:, 2]
    d1, d2 = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]
    diff = tensor[:, 0] - tensor[:, 2]
    disc = np.hypot(diff, 2 * tensor[:, 1])
    theta = 0.5 * np.arctan2(2 * tensor[:, 1], diff) + 0.5 * np.pi
    ok = (trace > 1e-6) & (np.abs(det) > 1e-14)
    inv = np.where(ok, 1.0 / np.where(ok, det, 1.0), 0.0)[:, None]
    a = ((e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) * np.cos(theta)[:, None]
         + (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) * np.sin(theta)[:, None]) * inv
    a -= np.einsum("ij,ij->i", a, n)[:, None] * n
    weight = np.clip(disc / np.maximum(trace, 1e-12), 0, 1) * np.clip(trace / 0.04, 0, 1) * ok
    return unit(a), weight


def texture_line(mesh, e1, e2, n, resolution=None):
    axis, weight = np.zeros_like(n), np.zeros(len(n))
    resolution = resolution or (2048 if len(n) >= 500000 else 1024)
    for k, image in enumerate(mesh.textures):
        ids = np.flatnonzero(mesh.part == k)
        tensor = make_tensor(image, resolution) if image is not None and len(ids) else None
        if tensor is None:
            continue
        uv = mesh.uv[ids]
        axis[ids], weight[ids] = projected_line(sample_tensor(tensor, uv.mean(axis=1)), uv, e1[ids], e2[ids], n[ids])
    return axis, weight


# --- surface curvature -----------------------------------------------------------------------------------------------

def curvature_line(u, v, e1, e2, dn1, dn2, radius):
    """Axis of least absolute curvature (along a tubular lock) of each face, and its confidence."""
    dot = lambda a, b: np.einsum("ij,ij->i", a, b)
    x1, y1, x2, y2 = dot(e1, u), dot(e1, v), dot(e2, u), dot(e2, v)
    det = x1 * y2 - y1 * x2
    inv = (1.0 / np.where(np.abs(det) < 1e-18, np.inf, det))[:, None]
    c0, c1 = (dn2 * y1[:, None] - dn1 * y2[:, None]) * inv, (dn1 * x2[:, None] - dn2 * x1[:, None]) * inv
    a, off, c = dot(c0, u), 0.5 * (dot(c0, v) + dot(c1, u)), dot(c1, v)
    disc = np.hypot(a - c, 2 * off)
    k0, k1 = 0.5 * (a + c + disc), 0.5 * (a + c - disc)
    angle = 0.5 * np.arctan2(2 * off, a - c) + np.where(np.abs(k1) < np.abs(k0), 0.5 * np.pi, 0.0)
    contrast = np.abs(np.abs(k0) - np.abs(k1))
    axis = u * np.cos(angle)[:, None] + v * np.sin(angle)[:, None]
    return axis, contrast / (np.abs(k0) + np.abs(k1) + 0.2 / max(radius, 0.01))


def blend_lines(u, v, lines):
    """Sign-free (double-angle) weighted mean of tangent axes."""
    xx, xy, total = 0.0, 0.0, 0.0
    for axis, weight in lines:
        x, y = np.einsum("ij,ij->i", u, axis), np.einsum("ij,ij->i", v, axis)
        xx, xy, total = xx + weight * (x * x - y * y), xy + weight * 2 * x * y, total + weight
    theta = 0.5 * np.arctan2(xy, xx)
    return (u * np.cos(theta)[:, None] + v * np.sin(theta)[:, None],
            np.clip(np.hypot(xx, xy) / (total + 0.12), 0, 1))


def smooth_lines(axis, coherence, v, t, n, twins, valid, passes, cut=0.40):
    """Sign-free smoothing over edges; tangents are carried across the hinge, physical creases stay cut."""
    face = np.repeat(np.arange(len(t)), 3)
    corner = np.tile(np.arange(3), len(t))
    other = twins.ravel()
    keep = (other >= 0) & valid[face]
    face, corner, other = face[keep], corner[keep], other[keep]
    keep = valid[other] & (np.einsum("ij,ij->i", n[face], n[other]) >= cut)
    face, corner, other = face[keep], corner[keep], other[keep]
    edge = unit(v[t[face, (corner + 2) % 3]] - v[t[face, (corner + 1) % 3]])
    into, outof = np.cross(n[face], edge), np.cross(n[other], edge)
    for _ in range(passes):
        a = axis[other]
        carried = edge * np.einsum("ij,ij->i", a, edge)[:, None] + into * np.einsum("ij,ij->i", a, outof)[:, None]
        agree = np.einsum("ij,ij->i", carried, axis[face])
        w = (0.2 + 0.8 * coherence[other]) * (0.25 + 0.75 * np.abs(agree)) * np.where(agree < 0, -1.0, 1.0)
        total = axis * (1 + 2 * coherence)[:, None]
        for k in range(3):
            total[:, k] += np.bincount(face, carried[:, k] * w, len(t))
        axis = np.where(valid[:, None], unit(total), axis)
    return axis


def coherent_directed_field(v, t, twins, n, field, valid, iterations=2):
    """Directed bilateral smoothing: a neighbour only counts when its sheet normal and its direction both agree, so an
    opposing layer is never averaged in or flipped, and a face never turns more than 90 degrees in one pass."""
    project = lambda x, m: unit(x - np.einsum("ij,ij->i", x, m)[:, None] * m)
    raw = np.where(valid[:, None], project(field, n), 0.0)
    face, corner = np.repeat(np.arange(len(t)), 3), np.tile(np.arange(3), len(t))
    other = twins.ravel()
    pair = (other >= 0) & valid[face] & valid[np.maximum(other, 0)]
    face, corner, other = face[pair], corner[pair], other[pair]
    length = np.linalg.norm(v[t[face, (corner + 1) % 3]] - v[t[face, (corner + 2) % 3]], axis=1)
    sheet = (np.median(length) / np.maximum(length, 1e-12)) * np.maximum(np.einsum("ij,ij->i", n[face], n[other]), 0) ** 4
    for _ in range(iterations):
        w = 0.35 * sheet * np.maximum(np.einsum("ij,ij->i", raw[face], raw[other]), 0) ** 2
        carried = project(raw[other], n[face]) * w[:, None]
        total = raw.copy()
        for k in range(3):
            total[:, k] += np.bincount(face, carried[:, k], len(t))
        candidate = project(total, n)
        turn_ok = np.einsum("ij,ij->i", candidate, raw) >= 0
        raw = np.where((turn_ok & valid)[:, None], candidate, raw)
    return raw


# --- inner shell, roots and geodesic distance ------------------------------------------------------------------------

def cavity_faces(centers, n, center, radius):
    """Faces lining the cranial hollow (a wig-like mesh's inner shell)."""
    o = (centers - center) / radius
    radial = np.hypot(o[:, 0], o[:, 2])
    normal_radial = n[:, 0] * o[:, 0] + n[:, 2] * o[:, 2]
    outward = np.einsum("ij,ij->i", n, o)
    return (radial < 0.66) & (o[:, 1] > -1.05) & (o[:, 1] < 0.78) & (
        (outward < -0.32) | ((radial > 0.14) & (normal_radial < -0.40 * radial)))


def proximal_roots(v, labels, active, crown):
    """The vertex nearest the crown in every connected piece."""
    ids = np.flatnonzero(active)
    d = np.einsum("ij,ij->i", v[ids] - crown, v[ids] - crown)
    order = np.lexsort((d, labels[ids]))
    group = labels[ids][order]
    first = np.r_[True, group[1:] != group[:-1]] if len(group) else np.zeros(0, bool)
    return ids[order][first]


def geodesic(v, a, b, roots, start=None):
    """Multi-source distance along mesh edges."""
    n = len(v)
    src, dst = np.r_[a, b], np.r_[b, a]
    order = np.argsort(src, kind="stable")
    src, dst = src[order], dst[order]
    length = np.linalg.norm(v[src] - v[dst], axis=1)
    offset = np.r_[0, np.cumsum(np.bincount(src, minlength=n))]
    distance = np.full(n, np.inf)
    distance[roots] = 0.0 if start is None else start
    frontier = np.unique(roots)
    while len(frontier):
        count = offset[frontier + 1] - offset[frontier]
        end = np.cumsum(count)
        edges = np.arange(end[-1]) + np.repeat(offset[frontier] + count - end, count)
        candidate = np.repeat(distance[frontier], count) + length[edges]
        better = candidate < distance[dst[edges]]
        np.minimum.at(distance, dst[edges][better], candidate[better])
        frontier = np.unique(dst[edges][better])
    return distance


# --- curve fairing ---------------------------------------------------------------------------------------------------

def arc_length(p):
    return float(np.linalg.norm(np.diff(p, axis=0), axis=1).sum())


def taubin_fair_curve(points, lambda_=0.42, mu=-0.43, iterations=4, length_tolerance=0.005):
    """Endpoint-fixed two-pass Taubin fairing with a relative arc-length bound."""
    points = np.asarray(points, np.float64)
    result, length = points.copy(), arc_length(points)
    for _ in range(iterations):
        for w in (lambda_, mu):
            result[1:-1] += w * (0.5 * (result[:-2] + result[2:]) - result[1:-1])
    for scale in 0.5 ** np.arange(12):
        candidate = points + scale * (result - points)
        if abs(arc_length(candidate) - length) <= length_tolerance * length:
            return candidate
    return points.copy()
