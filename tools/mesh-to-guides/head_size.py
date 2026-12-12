"""Per-zone volume control: how far the hair stands off the head.

Registration fits the hair's hollow to Tobin's skull. Whether the hair on it then looks like a believable amount for
that head is judged by eye on the renders, never by a threshold here: this module only applies the volume the author
chose (1 = exactly as generated, 0.7 = 70 % of its height above the skin in that zone), blended so zones leave no seam.
"""
from __future__ import annotations

import numpy as np

from head_align import Head, head_height, scalp_uv

ZONES = ("top", "front", "side", "back")


def zone_weights(points, head: Head, soft=0.04):
    """Smooth membership of each point in top / front / side / back."""
    u, v = scalp_uv(points, head.scalp)
    azimuth = np.abs(np.mod(u, 1.0) - 0.5)  # 0 = front, 0.5 = back
    step = lambda x, at: 1.0 / (1.0 + np.exp(-(x - at) / (0.25 * soft)))
    top = step(v, 0.78)
    front = (1 - top) * (1 - step(azimuth, 0.13))
    back = (1 - top) * step(azimuth, 0.36)
    return np.stack([top, front, np.clip(1 - top - front - back, 0, 1), back], axis=1)


def set_height(points, head: Head, change):
    """Move points along the head's outward direction; change(h) gets each height above the skin, returns the new one."""
    h, idx = head_height(points, head)
    # Along the skin normal near the head and away from the skull's centre far from it, where nearest-skin is noisy.
    origin = np.array([head.scalp["center"][c] for c in "xyz"])
    radial = (points - origin) / np.linalg.norm(points - origin, axis=1, keepdims=True)
    far = np.clip(h / 0.12, 0, 1)[:, None]
    direction = head.normals[idx] * (1 - far) + radial * far
    direction /= np.maximum(np.linalg.norm(direction, axis=1, keepdims=True), 1e-9)
    # Off the edge of Tobin's neck the nearest skin is sideways, not underneath: there is no height to change there.
    aside = np.linalg.norm(points - head.samples[idx] - h[:, None] * head.normals[idx], axis=1)
    known = 1.0 - np.clip((aside / np.maximum(np.abs(h), 0.02) - 0.6) / 0.4, 0, 1)
    return points + (known * (change(h) - h))[:, None] * direction


def scale_volume(points, head: Head, volume):
    """Scale each point's height above Tobin's skin by its zone's factor."""
    factor = zone_weights(points, head) @ np.asarray(volume, np.float64)
    return set_height(points, head, lambda h: np.where(h > 0, h * factor, h))


def lay_into_fade(points, head: Head, reach=0.16, tip=0.01, *, smooth_blend=False):
    """Barber's taper: over the last `reach` of a lock cut at the fade line, ease it down onto the head."""
    if smooth_blend:
        reach = max(reach, 0.24)
        tip = min(tip, 0.003)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
    x = np.clip((s - (s[-1] - reach)) / reach, 0, 1)
    x = x * x * (3 - 2 * x)
    return set_height(points, head, lambda h: h + x * (np.minimum(h, tip) - h))


def lay_sides(points, head: Head, low=0.008, shingle=0.06, start=0.60, end=0.33):
    """Short hair below the temples lies on the skin: ease sideburn, over-ear and nape runs of a lock down to it.

    Hair meshes are thick there, so their locks would hang in the air beside the face. Full effect below scalp v `end`,
    none above `start`, none over the forehead; it fades in from the root, which the compiler seats by itself. Above the
    ears it rests `shingle` higher per unit of v, so the tips of one tier cover the roots of the tier below."""
    u, v = scalp_uv(points, head.scalp)
    down = np.clip((start - v) / (start - end), 0, 1)
    down = down * down * (3 - 2 * down)
    azimuth = np.abs(np.mod(u, 1.0) - 0.5)
    off_face = np.clip((azimuth - 0.10) / 0.06, 0, 1)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
    weight = down * off_face * np.clip(s / (0.25 * s[-1]), 0, 1)
    rest = low + shingle * np.clip(v - 0.25, 0, 1)
    return set_height(points, head, lambda h: h + weight * (np.minimum(h, rest) - h))


def trim_inside(points, head: Head):
    """Drop the end of a lock from where it would run into the head or neck."""
    h, _ = head_height(points, head)
    inside = np.flatnonzero(h[len(h) // 4:] < 0)
    return points[:len(h) // 4 + inside[0]] if len(inside) else points


def drape_long(points, head: Head, min_clearance=0.008, neck_clearance=0.014):
    """Keep hanging cheek/jaw/shoulder locks clear of the head and neck without plastering or chopping ends.

    Unlike lay_sides() + trim_inside(), points already outside the clearance envelope are left untouched so
    the hanging skirt keeps its natural volume and length; only points that graze or enter the head/neck
    surface (where `known` > 0 in set_height) are eased outward to at least `min_clearance` (rising to
    `neck_clearance` below the ears/jaw).
    """
    _, v = scalp_uv(points, head.scalp)
    below_ear = np.clip((0.40 - v) / 0.20, 0.0, 1.0)
    below_ear = below_ear * below_ear * (3.0 - 2.0 * below_ear)
    clearance = min_clearance + (neck_clearance - min_clearance) * below_ear
    ramp = np.clip(np.linspace(0.0, 1.0, len(points)) / 0.15, 0.0, 1.0)
    target = clearance * ramp
    return set_height(points, head, lambda h: np.maximum(h, target))
