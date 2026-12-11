"""Vectorised triangle-mesh topology shared by the importer: face data, edge twins, vertex graph and smoothing."""
from __future__ import annotations

import numpy as np


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-20)


def face_data(v, t):
    tri = v[t]
    cross = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    area2 = np.linalg.norm(cross, axis=1)
    return tri.mean(axis=1), cross / np.maximum(area2, 1e-30)[:, None], 0.5 * area2


def face_twins(t, count):
    """(F, 3) face across the edge opposite each corner, -1 on a border or a non-manifold edge."""
    a, b = t[:, [1, 2, 0]].ravel(), t[:, [2, 0, 1]].ravel()
    key = np.minimum(a, b).astype(np.int64) * count + np.maximum(a, b)
    order = np.argsort(key, kind="stable")
    k = key[order]
    _, start, size = np.unique(k, return_index=True, return_counts=True)
    two = start[size == 2]
    h0, h1 = order[two], order[two + 1]
    twins = np.full(len(a), -1, np.int64)
    twins[h0], twins[h1] = h1 // 3, h0 // 3
    return twins.reshape(-1, 3)


def unique_edges(t, count):
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), axis=1)
    key = np.unique(e[:, 0].astype(np.int64) * count + e[:, 1])
    return key // count, key % count


def smooth_vertices(values, a, b, iterations, keep=0.5):
    """Uniform Laplacian averaging of per-vertex values over mesh edges."""
    n = len(values)
    degree = np.bincount(a, minlength=n) + np.bincount(b, minlength=n)
    scale = (1.0 - keep) / np.maximum(degree, 1)
    x = np.asarray(values, np.float64).copy()
    flat = x.reshape(n, -1)
    for _ in range(iterations):
        total = np.empty_like(flat)
        for k in range(flat.shape[1]):
            total[:, k] = np.bincount(a, flat[b, k], n) + np.bincount(b, flat[a, k], n)
        flat[:] = np.where(degree[:, None] > 0, keep * flat + scale[:, None] * total, flat)
    return flat.reshape(x.shape)


def vertex_normals(t, normals, areas, count):
    out = np.zeros((count, 3))
    w = normals * areas[:, None]
    for k in range(3):
        for c in range(3):
            out[:, c] += np.bincount(t[:, k], w[:, c], count)
    return unit(out)


def components(t, a, b, count):
    """Vertex component labels (min-label propagation with pointer jumping)."""
    label = np.arange(count)
    while True:
        low = np.minimum(label[a], label[b])
        new = label.copy()
        np.minimum.at(new, label[a], low)
        np.minimum.at(new, label[b], low)
        while True:
            jump = new[new]
            if np.array_equal(jump, new):
                break
            new = jump
        if np.array_equal(new, label):
            return label
        label = new


def relief(t, normals, areas, a, b, count, iterations=12):
    """0 on smooth skin, rising with local normal variation (locks and strand grooves), per vertex."""
    n = vertex_normals(t, normals, areas, count)
    return 1.0 - np.linalg.norm(smooth_vertices(n, a, b, iterations), axis=1)
