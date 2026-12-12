# Copyright 2026 DSH Studio
# Modified by AetherStrand, 2026-12-10: the procedural strand painter of AnyHair native/src/card_geometry.cpp
# (make_strands, rasterize_tile, dilate_tile; commit cd15edd88e174b45b95415b825800dbc7daa8569) ported to Python/numpy,
# laid out on AetherStrand's CardAtlasLayout tile grid, with AetherStrand's pixel rules (2 px minimum strand width,
# solid root band, empty tile padding) and per-tile coverage calibrated to the canonical atlas. See THIRD_PARTY_NOTICES.md.
#
# Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with
# the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0 (LICENSES/Apache-2.0.txt).
# Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on
# an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the
# specific language governing permissions and limitations under the License.
"""Track 1a: bake the 3-map PBR card atlas (atlas3) on the canonical CardAtlasLayout grid.

Three variants, written to <out>/<variant>/:
  anyhair  AnyHair's procedural strand painter (ported). Its alpha is new: per tile, the strand count is calibrated so
           the tile's coverage (alpha >= 0.5) matches the canonical tile's.
  hairdeck HairDeck's card convention (u across, v root->tip, one random per strand, as in its uv0/uv1) applied to
           AetherStrand's own clump painter (a mirror of src/v2/cardAtlas.ts). Its alpha IS the canonical atlas alpha,
           byte for byte; the mirror only supplies which strand covers each pixel. No HairDeck code is used.
  hybrid   AET-68 option 3: AnyHair's rasterizer (normals, depth, AO, id unchanged) with strands placed by AetherStrand's
           clump structure (subClumps, rootSigma, converge, tipStagger, edgeShorten, shared sub-clump wave with
           per-strand jitter; make_hybrid_strands). Coverage calibrated per tile like anyhair.

Maps (row 0 of every buffer = v 0 = the image's BOTTOM row, as Unity samples; rows are flipped when writing PNGs):
  atlas3_color.png   RGB strand shade (greyscale, sRGB; the shader tints it with the preset hair colour), A coverage
  atlas3_normal.png  tangent-space normal, OpenGL Y+ (x across the card, y root->tip, z out), A 255
  atlas3_data.png    R strand id (1..255), G root->tip (0..1 over the tile content), B depth in the card (0 front .. 1
                     back), A ambient occlusion
  atlas3_alpha.bin   the colour map's alpha as raw bytes (bottom-up), for tools/card-atlas3/check.ts

  python tools/card-atlas3/bake.py [--layout work/atlas3/layout.json] [--out work/atlas3] [--variant anyhair|hairdeck|hybrid|both|all]
"""
import argparse
import base64
import hashlib
import json
import math
import os
import sys

import numpy as np
from PIL import Image

U32 = 0xFFFFFFFF

# Opt-in packed highlight controls (AetherStrand V3 Roadmap Step 2; default OFF).
# 256 x 4 uint8 table indexed by original strand ID (0..255):
#   col 0: primary lobe jitter (linear u8)      -> Data.R
#   col 1: secondary lobe jitter (linear u8)    -> raw-path diagnostic only
#   col 2: secondary lobe jitter (sRGB u8)      -> Color.G (for sRGB Color texture)
#   col 3: binary sparkle (0 or 255)            -> Color.B (filtered continuously by GPU)
PACKED_HIGHLIGHT_VERSION = 'packed-v1'
PACKED_HIGHLIGHT_LUT_SHA256 = 'db99f350411b689db840271b13b9e6bbe61c913da79b329c0757758da70d309a'
PACKED_HIGHLIGHT_LUT_B64 = (
    'RjB4/4BVnABEF1X/lSlv/7mYywCAImYA+L3g/+OEv/+4VZ0AtjiC/w8TTv+0TZUArXSzAJeo1ACP'
    'ut4A5o7FAF4STAB/7Pb/1j2GALGIwQB5hL4AGJ7PAOU6g/9A6/YAL6rVAPJtrgBDbK7/DgYp/zGW'
    'yv+9eLYAORxdAGGKwwChKG7/Ek6WALB/uwCXba//pDN7/0OSxwCpNHwAk9PrAKufz/8Yu9//wkuU'
    'AGaJwgBd8PgAF1CY/4Cq1f/MQosAxgs6AMwhZf9ZNHwAL4zEAEpFjgD3QIkARP3+/zgHMADq2e7/'
    'dTuEAIbH5QB8EEf/N0+XAD4WUwAof7sAv6/YAGS/4QCQGFb/p/D4AGB8uQBertcAjtPrANo8hf8c'
    'rdcAtV2i/3K63gCxAAAAqkqSACrl8/9Xa60A8qHQ/2CWygC2IWX/P47FABCczQAZKW8APanVAJ5M'
    'lAC19fv/tub0AET4/P9M5vT/uDR8APYBDQDPkMb/AiZrAKnd7wCJGVj/M5fKACXf8ABy3O//X3m3'
    'ADhsrgAhDkL/jxlY/2Dw+AC+LHMA0RdVAKVboQCH2O3/8A5C/wcze/+BCDEAFQQiAG9wsQACL3b/'
    'covD/1EyewAag74AWGKm/x8RSQBQebcA5aTSADbN6AD3LHMAgAgxAJeAvP/0cLEAT5fKAD4+h//8'
    'jcT/6LDY/0GUyP9WW6H/QMnm/178/v+vyub/G/D4AJHx+QDyRY4AToS+/wwXVQDhlsoAI9DpAIV7'
    'uQAvgLwA84nCAG694ACjwOEAlt7w/6mazAA28/r/7bndAP4cXgCdTZUAFKPR/+/O6P+ZVp0An5jL'
    '/3To9f+AR5D/aNru/+UiZv8BhsAA5ECJ/6Pu9wA1ebcAlun1/4QFJwCZLHP/rJzN/1fU6wANstoA'
    '1afU/yDJ5v9Tfbr/AGqsACwZWP9LotAAu1ObADb3+wBiDUAAyoG9AK0RSf+P2+8AABNN/0EDGwCY'
    'XaP/DHm3AOBwsf+S7Pb/EXm3AAgUTwDTLnYAgDZ/AGYDHgAWkccAjS52AEjZ7v+hjMT/mne1AJ9E'
    'jQBCBCT/57ne/6xzswCMaawASonC/9FwsQBoDUD/iHSzAJXk8wADNH0AAKDQ/8pbof/2drUAHv3+'
    '/7yezwAL+Pz//uf0APB8uQCT/v8ACFCY/59UmwBVK3L/AY7F/0be8AA1tdsAmGut/z6Hwf+RLHQA'
    'OxpZALpoqwDcRI0ALOPy/1gsc//w0OkAxFuhAFjd7wDrK3L/gsjl/wSSxwCGTpb/XlCY/z98uf8b'
    'hL8A+Z3OAAPO6ACDpdL/uJnMAE223P/qP4gA7YvDAA98uQAwotEA0VSb//SGwP9mlsoAKkyV/w=='
)


def load_packed_highlight_lut():
    """Decode and SHA-256 verify the frozen 256x4 highlight control lookup table."""
    raw = base64.b64decode(PACKED_HIGHLIGHT_LUT_B64)
    digest = hashlib.sha256(raw).hexdigest()
    if len(raw) != 1024 or digest != PACKED_HIGHLIGHT_LUT_SHA256:
        raise ValueError(f'Packed highlight LUT integrity mismatch: len={len(raw)}, sha256={digest}')
    return np.frombuffer(raw, dtype=np.uint8).reshape(256, 4)


# ---------------------------------------------------------------------------------------------------------- AnyHair
def ah_hash(x):
    x &= U32
    x ^= x >> 16
    x = (x * 0x7FEB352D) & U32
    x ^= x >> 15
    x = (x * 0x846CA68B) & U32
    return x ^ (x >> 16)


def ah_random(seed):
    return float(ah_hash(seed) >> 8) * (1.0 / 16777216.0)


def ramp(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def srgb(x):
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(np.maximum(x, 0.0), 1.0 / 2.4) - 0.055)


# AnyHair's six tile styles (dense mass .. sparse flyaways); AetherStrand's tile groups pick one each.
AH_COUNTS = (328, 278, 236, 190, 136, 92)
AH_CLUMPS = (12, 9, 7, 6, 5, 3)
GROUP_STYLE = {'mass': 0, 'lock': 1, 'edge': 2, 'strand': 4, 'fade': 1}


def make_strands(style, tile, seed, count_scale):
    """AnyHair make_strands: style picks the counts/widths/flyaways, tile (the AetherStrand tile index) the random keys."""
    count = max(8, int(round(AH_COUNTS[style] * count_scale)))
    clumps = AH_CLUMPS[style]
    out = []
    for i in range(count):
        key = ah_hash(seed ^ (((tile + 1) * 0x9E3779B9) & U32) ^ i)
        r = lambda k: ah_random((key + k * 0xC2B2AE35) & U32)
        u = (i + 0.12 + 0.75 * r(0)) / count
        middle = (math.floor(u * clumps) + 0.5) / clumps
        center = u + (middle - u) * (0.18 + 0.45 * r(1))
        flyaway = style >= 4 and r(10) < 0.23
        width = (0.53 + 1.16 * r(2)) * (0.0039 if style < 2 else 0.0035 if style < 4 else 0.0030)
        out.append(dict(
            offset=u, target=0.5 + (center - 0.5) * (0.96 if flyaway else 0.74 - 0.052 * style), width=width,
            root=0.097 * r(3) * r(3), tip=1.0 - (0.06 + 0.025 * style) * r(4) * r(4),
            amplitude=(0.002 + 0.008 * r(5)) * (2.35 if flyaway else 1.0), phase=2 * math.pi * r(6),
            wave=2 * math.pi * (0.33 + 0.8 * r(7)), shade=0.28 + 0.59 * r(8), depth=r(9),
            id=1 + ah_hash(key ^ 0x95A713D9) % 255))
    out.sort(key=lambda s: s['depth'])  # stable, as std::stable_sort
    return out


# Hybrid only: linear shade gain, chosen from the measured mq17 card-to-fade ratios under cardShading=v3 (ungained the
# hybrid rendered 1.23-1.78x, lighter than AnyHair; target 1.05-1.50x). Its body strands leave fewer dark gaps between
# strands than AnyHair's even comb, so the same per-strand shade reads lighter; the bake mean alone (~0.50) can't show it.
# The v3 shader's /0.52 gain is untouched, so the anyhair and hairdeck numbers stay as signed off.
HYBRID_SHADE_GAIN = 0.85
BODY_SHARE = 0.5  # hybrid: share of strands that form the clump body (the rest are the canonical loose strands)


def make_hybrid_strands(style, gstyle, tile, seed, count_scale):
    """Hybrid (AET-68 option 3): AnyHair strands placed by AetherStrand's clump structure (cardAtlas.ts drawClumpTile).
    Same dict shape as make_strands, so rasterize_anyhair, its normals, depth, AO and id are unchanged. What differs:
    - roots are Gaussian on the canonical rootSigma, not AnyHair's evenly stratified offsets (the even spacing plus
      parallel paths is what striped wide curls like corduroy);
    - each strand belongs to its nearest sub-clump (subClumps) and gathers to that sub-clump's tip, pulled in by converge;
    - lengths are the canonical tipStagger / edgeShorten, so locks end in staggered points;
    - a sub-clump's strands share its wave (the lock moves together) with a small per-strand phase/amplitude/length
      jitter so they never run exactly parallel;
    - half the strands (BODY_SHARE) form the canonical clump body: spread across bodyWidth, length from the body's
      (1 - t)^bodyPower taper, so centre strands run longest and each lock ends in a point;
    - the tip fade is shorter (tipFade 0.07 vs AnyHair's 0.18), so ends read as points, not a soft comb.
    Widths, shades, depths and ids are AnyHair's per-style terms."""
    r = mulberry((seed ^ (((tile + 1) * 0x85EBCA6B) & U32)) & U32)
    lerpI = lambda rng: round(rng[0] + (rng[1] - rng[0]) * r())
    nsub = lerpI(gstyle['subClumps'])
    subs = []
    for k in range(nsub):
        axis = 0.5 + (r() - 0.5) * 0.08 if nsub == 1 else 0.3 + 0.4 * (k + 0.5) / nsub + (r() - 0.5) * 0.08
        subs.append(dict(axis=axis, tip=0.5 + (axis - 0.5) * (1.1 + r() * 0.4) + (r() - 0.5) * 0.06,
                         amp=gstyle['wave'] * (0.5 + r()) * 1.6, freq=1 + r() * 1.5, phase=r() * 6.283))
    body_half = 0.5 * gstyle['bodyWidth'] / nsub
    count = max(8, int(round(AH_COUNTS[style] * count_scale)))
    out = []
    for i in range(count):
        key = ah_hash(seed ^ (((tile + 1) * 0x9E3779B9) & U32) ^ (i * 0x27D4EB2F & U32))
        q = lambda k: ah_random((key + k * 0xC2B2AE35) & U32)
        if q(13) < BODY_SHARE:
            # Body strand: the canonical clump body (a solid lock tapering as (1 - t)^bodyPower) as strands. A strand d
            # from the sub-clump axis ends where the body's half-width reaches d, so centre strands run longest and the
            # lock ends in a point (the length taper makes the point: the strands stay near-parallel, gathering 15%
            # toward the sub-clump's path, so short edge strands never cross the body).
            sc = subs[int(q(14) * nsub) % nsub]
            d = (2 * q(15) - 1) * body_half
            u0 = min(0.98, max(0.02, sc['axis'] + d))
            body_len = gstyle['bodyLen'] * (0.85 + 0.15 * q(16))
            ln = max(0.15, body_len * (1 - (abs(d) / body_half) ** (1 / gstyle['bodyPower'])) * (0.9 + 0.1 * q(17)))
            path = sc['axis'] + (sc['tip'] - sc['axis']) * smooth(min(1.0, ln)) ** 1.15
            end = path + 0.85 * d
            tip_u = min(0.96, max(0.04, u0 + (end - u0) / ramp(0.8)))
        else:
            u0 = 0.5
            for t in range(8):
                g = math.sqrt(-2 * math.log(max(q(20 + 2 * t), 1e-12))) * math.cos(2 * math.pi * q(21 + 2 * t))
                u0 = 0.5 + g * gstyle['rootSigma']
                if 0.02 < u0 < 0.98:
                    break
            u0 = min(0.98, max(0.02, u0))
            sc = min(subs, key=lambda c: abs(c['axis'] - u0))
            edge = min(1.0, abs(u0 - 0.5) / 0.5)
            ln = max(0.2, 1 - gstyle['tipStagger'] * q(4) ** 1.4 - gstyle['edgeShorten'] * edge * edge * (0.5 + 0.5 * q(11)))
            tip_u = min(0.96, max(0.04, sc['tip'] + (u0 - sc['axis']) * (1 - gstyle['converge'])))
        width = (0.53 + 1.16 * q(2)) * (0.0039 if style < 2 else 0.0035 if style < 4 else 0.0030)
        out.append(dict(
            offset=u0, target=tip_u, width=width, root=0.03 * q(3) * q(3), tip=min(0.995, ln * (0.97 + 0.03 * q(12))),
            amplitude=sc['amp'] * (0.8 + 0.4 * q(5)), phase=sc['phase'] + 0.35 * (q(6) - 0.5),
            wave=2 * math.pi * sc['freq'] * (0.92 + 0.16 * q(7)), shade=0.28 + 0.59 * q(8), depth=q(9),
            id=1 + ah_hash(key ^ 0x95A713D9) % 255, tipFade=0.07))
    out.sort(key=lambda s: s['depth'])
    return out


def rasterize_anyhair(W, H, strands, min_radius_px):
    """AnyHair rasterize_tile on a W x H content rect: 3 x 2 subsamples per pixel; each subsample keeps the foremost
    strand's attributes. Vectorised per strand (a strand covers each subsample row at most once, so the painter's
    order between strands is kept exactly)."""
    XS, YS = 3, 2
    SW, SH = W * XS, H * YS
    alpha = np.zeros((SH, SW)); cover = np.zeros((SH, SW)); shade = np.zeros((SH, SW)); depth = np.zeros((SH, SW))
    ao = np.zeros((SH, SW)); nrm = np.zeros((SH, SW, 3)); sid = np.zeros((SH, SW), np.uint8)
    rows = np.arange(SH)
    v_all = (rows // YS + ((rows % YS) + 0.5) / YS) / H
    rmin = min_radius_px / W
    for s in strands:
        m = (v_all >= s['root']) & (v_all <= s['tip'])
        if not m.any():
            continue
        rr = rows[m]; v = v_all[m]
        along = (v - s['root']) / (s['tip'] - s['root'])
        gather = ramp(0.8 * along)
        phase = s['phase'] + s['wave'] * v
        center = s['offset'] + (s['target'] - s['offset']) * gather + s['amplitude'] * np.sin(phase) * np.sin(v * math.pi)
        taper = (0.64 + 0.36 * ramp(along / 0.16)) * (1.0 + (0.09 - 1.0) * ramp((along - 0.61) / 0.39))
        radius = np.maximum(s['width'] * taper, rmin)  # AetherStrand: strands at least 2 px wide at alpha 0.5
        opacity = ramp(along / 0.064) * ramp((1.0 - along) / s.get('tipFade', 0.18))  # tipFade: hybrid only
        first = np.clip(np.ceil((center - radius) * SW - 0.5), 0, SW).astype(int)
        end = np.clip(np.floor((center + radius) * SW - 0.5) + 1, 0, SW).astype(int)
        K = int(max(1, (end - first).max()))
        j = first[:, None] + np.arange(K)[None, :]
        valid = j < end[:, None]
        across = ((j + 0.5) / SW - center[:, None]) / radius[:, None]
        a = opacity[:, None] * ramp((1.0 - np.abs(across)) * 4.8)
        valid &= a > 0
        if not valid.any():
            continue
        R = np.broadcast_to(rr[:, None], j.shape)[valid]; J = j[valid]; A = a[valid]; X = across[valid]
        Al = np.broadcast_to(along[:, None], j.shape)[valid]; Ph = np.broadcast_to(phase[:, None], j.shape)[valid]
        Vv = np.broadcast_to(v[:, None], j.shape)[valid]
        prev_cover = cover[R, J]
        alpha[R, J] += A * (1.0 - alpha[R, J])
        w = ~(A < 0.10 * prev_cover)
        R, J, A, X, Al, Ph, Vv = R[w], J[w], A[w], X[w], Al[w], Ph[w], Vv[w]
        nx = X * 0.78
        dx_dv = (s['target'] - s['offset']) * (3.84 * Al * (1.0 - 0.8 * Al)) / (s['tip'] - s['root']) + \
            s['amplitude'] * (s['wave'] * np.cos(Ph) * np.sin(Vv * math.pi) + math.pi * np.sin(Ph) * np.cos(Vv * math.pi))
        cover[R, J] = A
        shade[R, J] = s['shade'] * (0.78 + 0.22 * (1.0 - X * X)) * (0.77 + 0.23 * ramp(Al * 2.2))
        depth[R, J] = s['depth']
        ao[R, J] = 0.55 + 0.38 * s['depth'] + 0.07 * (1.0 - np.abs(X))
        n = np.stack([nx, -nx * dx_dv * W / H, np.sqrt(np.maximum(0.0, 1.0 - nx * nx))], -1)
        nrm[R, J] = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)
        sid[R, J] = s['id']
    return resolve_subsamples(W, H, alpha, cover, shade, depth, ao, nrm, sid, XS, YS)


def resolve_subsamples(W, H, alpha, cover, shade, depth, ao, nrm, sid, XS, YS):
    """AnyHair's per-pixel resolve: alpha is the subsample mean; shading, depth, AO and normal are cover-weighted; the
    id is the primary subsample's (largest cover, then deepest)."""
    g = lambda x: x.reshape(H, YS, W, XS, *x.shape[2:]).swapaxes(1, 2).reshape(H, W, XS * YS, *x.shape[2:])
    al, cv, sh, dp, oc, nn, ii = g(alpha), g(cover), g(shade), g(depth), g(ao), g(nrm), g(sid)
    A = al.mean(-1); C = cv.sum(-1)
    safe = np.maximum(C, 1e-12)
    shade_px = (sh * cv).sum(-1) / safe
    depth_px = (dp * cv).sum(-1) / safe
    ao_px = (oc * cv).sum(-1) / safe
    n = (nn * cv[..., None]).sum(2)
    n = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)
    order = np.lexsort((dp.reshape(-1, XS * YS).T, cv.reshape(-1, XS * YS).T), axis=0)[-1].reshape(H, W)
    ids = np.take_along_axis(ii, order[..., None], -1)[..., 0]
    return dict(alpha=A, cover=C, shade=shade_px, depth=depth_px, ao=ao_px, normal=n, id=ids)


# ------------------------------------------------------------------ AetherStrand clump painter (src/v2/cardAtlas.ts)
def mulberry(seed):
    a = [seed & U32]

    def imul(x, y):
        return (x * y) & U32

    def nxt():
        a[0] = (a[0] + 0x6D2B79F5) & U32
        t = a[0]
        t = imul(t ^ (t >> 15), t | 1)
        t ^= (t + imul(t ^ (t >> 7), t | 61)) & U32
        return ((t ^ (t >> 14)) & U32) / 4294967296.0
    return nxt


def smooth(t):
    return t * t * (3 - 2 * t)


def paint_clump_tile(cw, ch, style, seed, ids_rng):
    """Mirror of drawClumpTile: the same random sequence and geometry, recording per pixel the strand (or body) that
    covers it with the most alpha, its across position and its root->tip position. Returns float alpha too, to check
    the mirror against the canonical atlas."""
    r = mulberry(seed)
    alpha = np.zeros((ch, cw), np.float32)
    best = np.zeros((ch, cw)); owner = np.zeros((ch, cw), np.int32); across = np.zeros((ch, cw)); tpos = np.zeros((ch, cw))
    infos = []  # per owner: (id, depth, shade)

    def new_owner(kind):
        rnd = ids_rng()
        infos.append((1 + int(rnd * 255) % 255, ids_rng(), 0.28 + 0.59 * ids_rng() if kind == 'strand' else 0.5 + 0.2 * ids_rng()))
        return len(infos)

    def plot_row(y, x0, x1, xc, half, own, t):
        if y < 0 or y >= ch:
            return
        xs = np.arange(x0, x1 + 1)
        a = np.minimum(1.0, np.maximum(0.0, half + 0.5 - np.abs(xs + 0.5 - xc)))
        k = (xs >= 0) & (xs < cw) & (a > 0)
        xs, a = xs[k], a[k]
        if xs.size == 0:
            return
        cur = alpha[y, xs].astype(np.float64)
        alpha[y, xs] = (1 - (1 - cur) * (1 - np.minimum(a, 1))).astype(np.float32)
        w = a > best[y, xs]
        xs, a = xs[w], a[w]
        best[y, xs] = a; owner[y, xs] = own; tpos[y, xs] = t
        across[y, xs] = np.clip((xs + 0.5 - xc) / max(half, 1e-6), -1, 1)

    lerpI = lambda rng: round(rng[0] + (rng[1] - rng[0]) * r())
    nsub = lerpI(style['subClumps'])
    subs = []
    for k in range(nsub):
        axis = 0.5 + (r() - 0.5) * 0.08 if nsub == 1 else 0.3 + 0.4 * (k + 0.5) / nsub + (r() - 0.5) * 0.08
        subs.append(dict(axis=axis, tip=0.5 + (axis - 0.5) * (1.1 + r() * 0.4) + (r() - 0.5) * 0.06,
                         amp=style['wave'] * (0.5 + r()), freq=1 + r() * 1.5, phase=r() * 6.283))
    body_half = 0.5 * style['bodyWidth'] / nsub
    for sc in subs:
        own = new_owner('body')
        rows_b = round(style['bodyLen'] * (0.85 + 0.15 * r()) * ch)
        for y in range(rows_b):
            t = y / rows_b
            uc = sc['axis'] + (sc['tip'] - sc['axis']) * smooth(t) ** 1.15 + sc['amp'] * math.sin(sc['freq'] * 6.283 * (y / ch) + sc['phase']) * (y / ch)
            half = max(1.0, body_half * cw * (1 - t) ** style['bodyPower'])
            xc = uc * cw
            plot_row(y, math.floor(xc - half - 1), math.ceil(xc + half + 1), xc, half, own, y / ch)
    n_str = lerpI(style['strands'])
    w0, w1 = max(2, style['widthPx'][0]), max(2, style['widthPx'][1])
    for _ in range(n_str):
        u0 = 0.5
        for _t in range(8):
            u0 = 0.5 + math.sqrt(-2 * math.log(max(r(), 1e-12))) * math.cos(2 * math.pi * r()) * style['rootSigma']
            if 0.02 < u0 < 0.98:
                break
        u0 = min(0.98, max(0.02, u0))
        bi = 0
        for k in range(1, nsub):
            if abs(subs[k]['axis'] - u0) < abs(subs[bi]['axis'] - u0):
                bi = k
        sc = subs[bi]
        edge = min(1, abs(u0 - 0.5) / 0.5)
        ln = max(0.2, 1 - style['tipStagger'] * r() ** 1.4 - style['edgeShorten'] * edge * edge * (0.5 + 0.5 * r()))
        tip_u = min(0.96, max(0.04, sc['tip'] + (u0 - sc['axis']) * (1 - style['converge'])))
        fz_phase, fz_freq = r() * 6.283, 3 + r() * 4
        own = new_owner('strand')
        nrows = round(ln * ch)
        for y in range(nrows):
            t = y / ch
            k = smooth(min(1, t / ln))
            uc = u0 + (tip_u - u0) * k ** 1.15 + sc['amp'] * math.sin(sc['freq'] * 6.283 * t + sc['phase']) * t + \
                style['frizz'] * math.sin(fz_freq * 6.283 * t + fz_phase)
            half = 0.5 * (w0 + (w1 - w0) * (t / ln))
            xc = min(cw - half - 0.5, max(half + 0.5, uc * cw))
            plot_row(y, math.floor(xc - half - 1), math.ceil(xc + half + 1), xc, half, own, t)
    band = max(2, round(style['rootBand'] * ch))
    soft = max(2, style['rootEdgeSoft'] * cw)
    xs = np.arange(cw)
    e = np.minimum(1, np.minimum(xs + 0.5, cw - xs - 0.5) / soft)
    for y in range(band):
        fy = 1 if y < band - 3 else 1 - (y - (band - 3)) / 3
        alpha[y] = np.maximum(alpha[y], (e * fy).astype(np.float32))
    return alpha, owner, across, tpos, infos


def shade_hairdeck(cw, ch, owner, across, tpos, infos):
    """Per-pixel maps from the clump painter's owners, shaded with AnyHair's strand terms so A and B differ only in
    strand geometry: cylinder normal (across * 0.78), shade by strand random and across, depth/AO by strand random."""
    info = np.array([(0, 0.0, 0.0)] + infos, dtype=float)
    has = owner > 0
    idv = info[owner, 0]; dep = info[owner, 1]; shd = info[owner, 2]
    nx = across * 0.78
    n = np.stack([nx, np.zeros_like(nx), np.sqrt(np.maximum(0, 1 - nx * nx))], -1)
    along = np.clip(tpos, 0, 1)
    shade = shd * (0.78 + 0.22 * (1 - across ** 2)) * (0.77 + 0.23 * ramp(along * 2.2))
    ao = 0.55 + 0.38 * dep + 0.07 * (1 - np.abs(across))
    return dict(cover=has.astype(float), shade=shade, depth=dep, ao=ao, normal=n, id=idv.astype(np.uint8))


# ------------------------------------------------------------------------------------------------- atlas assembly
def dilate(maps, src):
    """AnyHair dilate_tile: every pixel without shading takes its nearest shaded pixel's colour, normal, id, depth and
    AO (breadth-first by 4-neighbour rings), so mip levels never pull in black. Alpha is not touched."""
    h, w = src.shape
    donor = np.where(src, np.arange(h * w).reshape(h, w), -1)
    while (donor < 0).any():
        before = (donor < 0).sum()
        for dy, dx in ((0, -1), (0, 1), (-1, 0), (1, 0)):
            sh = np.full_like(donor, -1)
            ys = slice(max(dy, 0), h + min(dy, 0)); yd = slice(max(-dy, 0), h + min(-dy, 0))
            xs = slice(max(dx, 0), w + min(dx, 0)); xd = slice(max(-dx, 0), w + min(-dx, 0))
            sh[yd, xd] = donor[ys, xs]
            fill = (donor < 0) & (sh >= 0)
            donor[fill] = sh[fill]
        if (donor < 0).sum() == before:
            break
    flat = donor.reshape(-1)
    out = {}
    for k, m in maps.items():
        mm = m.reshape(h * w, *m.shape[2:])
        out[k] = mm[np.maximum(flat, 0)].reshape(m.shape)
    return out


def bake(variant, L, settings, canon_alpha, seed, pack_highlights=False):
    S, P, TW, TH, CW, CH = L['size'], L['padPx'], L['tileW'], L['tileH'], L['contentW'], L['contentH']
    color = np.zeros((S, S, 4), np.uint8); normal = np.zeros((S, S, 4), np.uint8); data = np.zeros((S, S, 4), np.uint8)
    normal[..., 3] = 255
    lut = load_packed_highlight_lut() if pack_highlights else None
    report = []
    for g in settings['groups']:
        for t in range(g['first'], g['first'] + g['count']):
            ox, oy = (t % L['cols']) * TW, (t // L['cols']) * TH
            canon = canon_alpha[oy + P:oy + P + CH, ox + P:ox + P + CW]
            target = float((canon >= 128).mean())
            if variant in ('anyhair', 'hybrid'):
                style = GROUP_STYLE[g['name']]
                gen = (lambda sc: make_strands(style, t, seed, sc)) if variant == 'anyhair' else \
                    (lambda sc: make_hybrid_strands(style, g['style'], t, seed, sc))
                lo, hi, scale = 0.05, (4.0 if variant == 'anyhair' else 8.0), 1.0
                for _ in range(11 if variant == 'anyhair' else 14):  # bisection on the strand count so coverage matches the canonical tile
                    px = rasterize_anyhair(CW, CH, gen(scale), 1.3)
                    band_alpha(px['alpha'], g['style'], CW, CH)
                    a8 = resolve_slivers(np.round(np.clip(px['alpha'], 0, 1) * 255).astype(np.uint8))
                    cov = float((a8 >= 128).mean())
                    if abs(cov - target) < 0.01:
                        break
                    lo, hi = (scale, hi) if cov < target else (lo, scale)
                    scale = 0.5 * (lo + hi)
                mirror_diff = None
            else:
                alpha_f, owner, across, tpos, infos = paint_clump_tile(
                    CW, CH, g['style'], (settings['seed'] ^ (((t + 1) * 0x9E3779B1) & U32)) & U32,
                    lambda st=[ah_hash(seed ^ t)]: next_rand(st))
                mirror = np.round(alpha_f.astype(np.float64) * 255).astype(int)
                mirror_diff = int(np.abs(mirror - canon.astype(int)).max())
                px = shade_hairdeck(CW, CH, owner, across, tpos, infos)
                a8 = canon.copy()  # the canonical alpha, byte for byte
                cov = target
            # Tile buffers (whole tile incl. padding), shading dilated across the tile, alpha only in the content.
            tile = lambda val, fill=0: np.full((TH, TW) + np.shape(val)[2:], fill, dtype=float)
            src = np.zeros((TH, TW), bool); src[P:P + CH, P:P + CW] = px['cover'] > 0
            maps = {}
            for k in ('shade', 'depth', 'ao', 'id'):
                m = tile(px[k]); m[P:P + CH, P:P + CW] = px[k]; maps[k] = m
            m = np.zeros((TH, TW, 3)); m[..., 2] = 1; m[P:P + CH, P:P + CW] = px['normal']; maps['normal'] = m
            maps = dilate(maps, src)
            blk = (slice(oy, oy + TH), slice(ox, ox + TW))
            gain = HYBRID_SHADE_GAIN if variant == 'hybrid' else 1.0
            shade_u8 = np.round(np.clip(srgb(maps['shade'] * gain), 0, 1) * 255).astype(np.uint8)
            ids_u8 = maps['id'].astype(np.uint8)
            if pack_highlights:
                color[blk + (0,)] = shade_u8
                color[blk + (1,)] = lut[ids_u8, 2]  # secondary jitter (sRGB-encoded for sRGB Color texture)
                color[blk + (2,)] = lut[ids_u8, 3]  # binary sparkle at source (0 or 255), GPU-filtered continuously
            else:
                color[blk + (slice(0, 3),)] = shade_u8[..., None]
            color[oy + P:oy + P + CH, ox + P:ox + P + CW, 3] = a8
            normal[blk + (slice(0, 3),)] = np.round(np.clip(0.5 + 0.5 * maps['normal'], 0, 1) * 255).astype(np.uint8)
            vv = (np.arange(TH) - P) / (CH - 1)
            data[blk + (0,)] = lut[ids_u8, 0] if pack_highlights else ids_u8
            data[blk + (1,)] = np.round(np.clip(vv, 0, 1) * 255).astype(np.uint8)[:, None]
            data[blk + (2,)] = np.round(np.clip(maps['depth'], 0, 1) * 255).astype(np.uint8)
            data[blk + (3,)] = np.round(np.clip(maps['ao'], 0, 1) * 255).astype(np.uint8)
            report.append(dict(tile=t, group=g['name'], canonCoverage=round(target, 4), coverage=round(cov, 4),
                               **({'mirrorMaxDiff': mirror_diff} if mirror_diff is not None else {})))
    return color, normal, data, report


def next_rand(state):
    state[0] = ah_hash((state[0] + 0x9E3779B9) & U32)
    return (state[0] >> 8) / 16777216.0


def band_alpha(alpha, style, cw, ch):
    """AetherStrand's solid root band with soft side edges (cardAtlas.ts), so the card's root row is opaque."""
    band = max(2, round(style['rootBand'] * ch))
    soft = max(2, style['rootEdgeSoft'] * cw)
    xs = np.arange(cw)
    e = np.minimum(1, np.minimum(xs + 0.5, cw - xs - 0.5) / soft)
    for y in range(band):
        fy = 1 if y < band - 3 else 1 - (y - (band - 3)) / 3
        alpha[y] = np.maximum(alpha[y], e * fy)


def resolve_slivers(a8):
    """AetherStrand rule (check_atlas.ts): every horizontal run of alpha >= 0.5 is at least 2 px wide, so MSAA 4 never
    shows 1 px slivers. AnyHair fades its strand ends by opacity, so where an end crosses the cutoff it leaves 1 px runs.
    Each such run is widened into its stronger horizontal neighbour (raised to exactly 128); at the content edge, where
    there is no neighbour to take, it drops to 127 instead. Repeats until none are left (a widening can only grow runs)."""
    a8 = a8.copy()
    for _ in range(8):
        on = a8 >= 128
        left = np.zeros_like(on); left[:, 1:] = on[:, :-1]
        right = np.zeros_like(on); right[:, :-1] = on[:, 1:]
        lone = on & ~left & ~right
        if not lone.any():
            break
        ys, xs = np.nonzero(lone)
        w = a8.shape[1]
        ln = np.where(xs > 0, a8[ys, np.maximum(xs - 1, 0)].astype(int), -1)
        rn = np.where(xs < w - 1, a8[ys, np.minimum(xs + 1, w - 1)].astype(int), -1)
        edge = (xs == 0) | (xs == w - 1)
        a8[ys[edge], xs[edge]] = 127
        k = ~edge
        tx = np.where(ln[k] >= rn[k], xs[k] - 1, xs[k] + 1)
        a8[ys[k], tx] = 128
    return a8


def save(img, path):
    Image.fromarray(img[::-1].copy(), 'RGBA').save(path, optimize=False)  # bottom-up buffer -> top-down PNG


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--layout', default='work/atlas3/layout.json')
    ap.add_argument('--out', default='work/atlas3')
    ap.add_argument('--variant', default='all', choices=['anyhair', 'hairdeck', 'hybrid', 'hybrid-packed', 'both', 'all'])
    ap.add_argument('--pack-highlights', action='store_true',
                    help='Opt-in: write precomputed strand highlight controls into Data.R / Color.G / Color.B '
                         'in a separate <variant>-packed folder (leaves original maps untouched).')
    a = ap.parse_args()
    meta = json.load(open(a.layout, encoding='utf-8'))
    L, settings = meta['layout'], meta['settings']
    canon_img = np.asarray(Image.open(meta['canonicalAtlas']).convert('RGBA'))
    canon_alpha = canon_img[::-1, :, 0].copy()  # alpha lives in the red channel; flip to bottom-up
    seed = int(settings['seed'])
    variants = {'both': ['anyhair', 'hairdeck'], 'all': ['anyhair', 'hairdeck', 'hybrid']}.get(a.variant, [a.variant])
    for v_req in variants:
        pack = a.pack_highlights or v_req.endswith('-packed')
        base_v = v_req[:-len('-packed')] if v_req.endswith('-packed') else v_req
        out_v = f'{base_v}-packed' if pack else base_v
        d = os.path.join(a.out, out_v)
        os.makedirs(d, exist_ok=True)
        color, normal, data, report = bake(base_v, L, settings, canon_alpha, seed, pack_highlights=pack)
        save(color, os.path.join(d, 'atlas3_color.png'))
        save(normal, os.path.join(d, 'atlas3_normal.png'))
        save(data, os.path.join(d, 'atlas3_data.png'))
        color[..., 3].tofile(os.path.join(d, 'atlas3_alpha.bin'))
        report_doc = dict(variant=out_v, baseVariant=base_v, layout=L, seed=seed, tiles=report)
        if pack:
            report_doc['highlightControls'] = PACKED_HIGHLIGHT_VERSION
            report_doc['lookupSha256'] = PACKED_HIGHLIGHT_LUT_SHA256
            report_doc['colorSpace'] = 'sRGB'
            report_doc['channelMap'] = {
                'colorR': 'shade_srgb_unchanged',
                'colorG': 'secondary_jitter_srgb',
                'colorB': 'sparkle_binary_source',
                'colorA': 'coverage_unchanged',
                'dataR': 'primary_jitter_linear',
                'dataG': 'tip_unchanged',
                'dataB': 'depth_unchanged',
                'dataA': 'ao_unchanged',
                'normalRGBA': 'normal_unchanged',
            }
        json.dump(report_doc, open(os.path.join(d, 'report.json'), 'w'), indent=1)
        cov = [(r['canonCoverage'], r['coverage']) for r in report]
        print(f'{out_v}: {len(report)} tiles; coverage canonical {np.mean([c[0] for c in cov]):.3f} vs {np.mean([c[1] for c in cov]):.3f}; '
              f'worst tile delta {max(abs(c[0] - c[1]) for c in cov):.3f}'
              + (f"; mirror max diff {max(r['mirrorMaxDiff'] for r in report)}" if base_v == 'hairdeck' else '') + f' -> {d}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
