"""Small built-in .glb / .obj reader (numpy + Pillow only, no trimesh).

read_mesh() returns one welded triangle soup for the whole file: world-space vertices, triangles, per-corner UVs, the
part (primitive) index of every triangle and each part's base-colour image. UVs stay per corner, so welding the seams
never loses them. Meshopt-compressed GLBs (what Tripo exports) go through decompressGlb.mjs first.
"""
from __future__ import annotations

import io
import json
import struct
import subprocess
import tempfile
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
_COMPONENT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
_WIDTH = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


@dataclass
class Mesh:
    """Triangles in the file's own axes. uv is (F, 3, 2) with V down (glTF: image row 0 at v = 0)."""
    vertices: np.ndarray
    triangles: np.ndarray
    uv: np.ndarray
    part: np.ndarray
    textures: list = field(default_factory=list)  # one float32 (h, w, 3) sRGB image in [0, 1], or None, per part
    source: str = ""


def _read_chunks(data: bytes):
    if data[:4] != b"glTF":
        raise ValueError("Not a GLB (a Git LFS pointer file, or a .gltf with external buffers?)")
    if struct.unpack_from("<I", data, 4)[0] != 2:
        raise ValueError("Only glTF 2.0 is supported")
    doc, binary, at = None, b"", 12
    while at + 8 <= len(data):
        size, kind = struct.unpack_from("<I4s", data, at)
        chunk = data[at + 8:at + 8 + size]
        if kind == b"JSON":
            doc = json.loads(chunk)
        elif kind == b"BIN\0":
            binary = chunk
        at += 8 + size
    if doc is None:
        raise ValueError("GLB has no JSON chunk")
    return doc, binary


def _accessor(doc, binary, index):
    a = doc["accessors"][index]
    if "sparse" in a:
        raise ValueError("Sparse accessors are not supported")
    dtype, width = np.dtype(_COMPONENT[a["componentType"]]), _WIDTH[a["type"]]
    if "bufferView" not in a:
        return np.zeros((a["count"], width), np.float64)
    view = doc["bufferViews"][a["bufferView"]]
    if view.get("buffer", 0) != 0:
        raise ValueError("External buffers are not supported")
    start = view.get("byteOffset", 0) + a.get("byteOffset", 0)
    item = dtype.itemsize * width
    stride = view.get("byteStride", item) or item
    raw = np.frombuffer(binary, np.uint8, count=stride * (a["count"] - 1) + item, offset=start)
    rows = np.lib.stride_tricks.as_strided(raw, (a["count"], item), (stride, 1))
    out = np.ascontiguousarray(rows).view(dtype).reshape(a["count"], width)
    if a.get("normalized"):
        limit = float(np.iinfo(dtype).max)
        out = np.maximum(out.astype(np.float64) / limit, -1.0)
    return out


def _node_matrix(node):
    if "matrix" in node:
        return np.asarray(node["matrix"], np.float64).reshape(4, 4).T
    m = np.eye(4)
    x, y, z, w = node.get("rotation", (0.0, 0.0, 0.0, 1.0))
    m[:3, :3] = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                 [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                 [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
    m[:3, :3] *= np.asarray(node.get("scale", (1.0, 1.0, 1.0)))
    m[:3, 3] = node.get("translation", (0.0, 0.0, 0.0))
    return m


def _world_matrices(doc):
    nodes = doc.get("nodes", [])
    scenes = doc.get("scenes")
    roots = scenes[doc.get("scene", 0)].get("nodes", []) if scenes else range(len(nodes))
    out, stack = [], [(i, np.eye(4)) for i in roots]
    while stack:
        i, parent = stack.pop()
        world = parent @ _node_matrix(nodes[i])
        if "mesh" in nodes[i]:
            out.append((i, nodes[i]["mesh"], world))
        stack += [(c, world) for c in nodes[i].get("children", [])]
    return sorted(out, key=lambda t: t[0])


def _image(doc, binary, primitive):
    """Base-colour image and the UV set and transform that address it."""
    material = doc["materials"][primitive["material"]] if "material" in primitive else {}
    info = material.get("pbrMetallicRoughness", {}).get("baseColorTexture")
    if info is None:
        return None, 0, (np.ones(2), np.zeros(2))
    xf = info.get("extensions", {}).get("KHR_texture_transform", {})
    transform = (np.asarray(xf.get("scale", (1.0, 1.0)), np.float64), np.asarray(xf.get("offset", (0.0, 0.0)), np.float64))
    texture = doc["textures"][info["index"]]
    source = texture.get("source")
    if source is None:
        for ext in texture.get("extensions", {}).values():
            source = ext.get("source", source)
    image = doc["images"][source]
    if "bufferView" not in image:
        raise ValueError("External images are not supported")
    view = doc["bufferViews"][image["bufferView"]]
    start = view.get("byteOffset", 0)
    with Image.open(io.BytesIO(binary[start:start + view["byteLength"]])) as im:
        pixels = np.asarray(im.convert("RGB"), np.float32) / 255.0
    return pixels, xf.get("texCoord", info.get("texCoord", 0)), transform


def _read_glb(path: Path) -> Mesh:
    data = path.read_bytes()
    doc, binary = _read_chunks(data)
    if "EXT_meshopt_compression" in doc.get("extensionsUsed", []):
        with tempfile.TemporaryDirectory() as tmp:
            plain = Path(tmp) / "plain.glb"
            subprocess.run(["node", str(HERE / "decompressGlb.mjs"), str(path.resolve()), str(plain)], check=True,
                           cwd=HERE, stdout=subprocess.DEVNULL)
            doc, binary = _read_chunks(plain.read_bytes())
    unknown = set(doc.get("extensionsRequired", [])) - {"KHR_mesh_quantization", "KHR_texture_transform", "EXT_texture_webp"}
    if unknown:
        raise ValueError(f"Unsupported required glTF extensions: {sorted(unknown)}")
    verts, tris, uvs, parts, textures, base = [], [], [], [], [], 0
    for _, mesh_index, world in _world_matrices(doc):
        for p in doc["meshes"][mesh_index]["primitives"]:
            if p.get("mode", 4) != 4:
                continue
            position = _accessor(doc, binary, p["attributes"]["POSITION"]).astype(np.float64)
            tri = (_accessor(doc, binary, p["indices"]).ravel() if "indices" in p else np.arange(len(position)))
            tri = tri.astype(np.int64).reshape(-1, 3)
            if np.linalg.det(world[:3, :3]) < 0:
                tri = tri[:, ::-1]
            image, uv_set, (scale, offset) = _image(doc, binary, p)
            key = f"TEXCOORD_{uv_set}"
            if key in p["attributes"]:
                uv = _accessor(doc, binary, p["attributes"][key]).astype(np.float64) * scale + offset
            else:
                uv, image = np.zeros((len(position), 2)), None
            verts.append(position @ world[:3, :3].T + world[:3, 3])
            uvs.append(uv[tri])
            parts.append(np.full(len(tri), len(textures), np.int32))
            tris.append(tri + base)
            textures.append(image)
            base += len(position)
    if not tris:
        raise ValueError("No triangles in the GLB")
    return Mesh(np.concatenate(verts), np.concatenate(tris), np.concatenate(uvs), np.concatenate(parts), textures, str(path))


def _read_obj(path: Path) -> Mesh:
    verts, vts, tris, uvs, parts, textures = [], [], [], [], [], []
    materials, slot, current = {}, {}, None

    def load_mtl(name):
        mtl = path.parent / name
        if not mtl.exists():
            return
        key = None
        for line in mtl.read_text(encoding="utf8", errors="replace").splitlines():
            t = line.split(None, 1)
            if len(t) == 2 and t[0] == "newmtl":
                key = t[1].strip()
            elif len(t) == 2 and t[0].lower() == "map_kd" and key is not None:
                materials[key] = t[1].split()[-1]

    for line in path.read_text(encoding="utf8", errors="replace").splitlines():
        t = line.split("#", 1)[0].split()
        if not t:
            continue
        if t[0] == "v":
            verts.append([float(x) for x in t[1:4]])
        elif t[0] == "vt":
            vts.append([float(t[1]), 1.0 - float(t[2])])  # OBJ V is up; keep glTF's V down
        elif t[0] == "mtllib":
            load_mtl(line.split(None, 1)[1].strip())
        elif t[0] == "usemtl":
            current = t[1]
        elif t[0] == "f":
            corners = []
            for w in t[1:]:
                s = w.split("/")
                i = int(s[0])
                j = int(s[1]) if len(s) > 1 and s[1] else 0
                corners.append((i - 1 if i > 0 else len(verts) + i, j - 1 if j > 0 else (len(vts) + j if j < 0 else -1)))
            if current not in slot:
                slot[current] = len(textures)
                file = path.parent / materials[current] if current in materials else None
                if file is not None and file.exists():
                    with Image.open(file) as im:
                        textures.append(np.asarray(im.convert("RGB"), np.float32) / 255.0)
                else:
                    textures.append(None)
            for k in range(1, len(corners) - 1):
                fan = (corners[0], corners[k], corners[k + 1])
                tris.append([c[0] for c in fan])
                uvs.append([vts[c[1]] if 0 <= c[1] < len(vts) else (0.0, 0.0) for c in fan])
                parts.append(slot[current])
    if not tris:
        raise ValueError("No faces in the OBJ")
    return Mesh(np.asarray(verts, np.float64), np.asarray(tris, np.int64), np.asarray(uvs, np.float64),
                np.asarray(parts, np.int32), textures, str(path))


def weld(mesh: Mesh, relative=1e-5) -> Mesh:
    """Merge coincident vertices (UV seams) and drop zero-area faces; per-corner UVs are kept."""
    eps = max(float(np.ptp(mesh.vertices, axis=0).max()) * relative, 1e-9)
    _, first, inverse = np.unique(np.round(mesh.vertices / eps).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    v, t = mesh.vertices[first], inverse.ravel()[mesh.triangles]
    area = np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1)
    keep = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0]) & (area > 0)
    return Mesh(v, t[keep], mesh.uv[keep], mesh.part[keep], mesh.textures, mesh.source)


def read_mesh(path) -> Mesh:
    path = Path(path)
    kind = path.suffix.lower()
    if kind not in (".glb", ".obj"):
        raise ValueError(f"Unsupported mesh type {kind}: use .glb or .obj")
    mesh = _read_glb(path) if kind == ".glb" else _read_obj(path)
    if not np.isfinite(mesh.vertices).all() or mesh.triangles.min() < 0 or mesh.triangles.max() >= len(mesh.vertices):
        raise ValueError("Invalid mesh geometry")
    return weld(mesh)


def sample_base_color(mesh: Mesh) -> np.ndarray:
    """Mean base colour per face in linear RGB: the three corners, the centroid and the three edge midpoints."""
    w = np.array([[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4], [1, 1, 0], [0, 1, 1], [1, 0, 1]], np.float64)
    w /= w.sum(axis=1, keepdims=True)
    out = np.full((len(mesh.triangles), 3), 0.5)
    for k, image in enumerate(mesh.textures):
        ids = np.flatnonzero(mesh.part == k)
        if image is None or not len(ids):
            continue
        h, wd = image.shape[:2]
        total = np.zeros((len(ids), 3))
        for bary in w:
            uv = np.einsum("c,fcj->fj", bary, mesh.uv[ids])
            uv -= np.floor(uv)
            x = np.minimum((uv[:, 0] * wd).astype(np.int64), wd - 1)
            y = np.minimum((uv[:, 1] * h).astype(np.int64), h - 1)
            c = image[y, x].astype(np.float64)
            total += np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
        out[ids] = total / len(w)
    return out
