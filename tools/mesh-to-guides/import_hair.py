"""One-command hair mesh (.glb / .obj) -> AetherStrand V2 preset importer.

Usage:
  python tools/mesh-to-guides/import_hair.py <mesh.glb> --style <quiff|fade-crop|parted-medium|layered-bob|auto> --preset-id <ID>
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

from mesh_io import read_mesh

REPO_ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent

DEFAULT_HEAD = REPO_ROOT / "work/mesh-to-guides/head.json"
DEFAULT_TEMPLATE = REPO_ROOT / "tools/guide-authoring/layouts/undercut-messy-quiff-mq20.json"
DEFAULT_BASE_PRESET = REPO_ROOT / "unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutMessyQuiffMq20Wip.json"
DEFAULT_OUT_DIR = REPO_ROOT / "work/mesh-to-guides/phase2"

BLENDER_CANDIDATES = [
    Path(r"C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"),
    Path(r"C:\Program Files\Blender Foundation\Blender 4.3\blender.exe"),
    Path(r"C:\Program Files\Blender Foundation\Blender 4.2\blender.exe"),
]

# Promoted M5 triangle budget: --strands 1 --under-strands 0 --samples-per-span 3
M5_BUDGET_ARGS = ["--strands", "1", "--under-strands", "0", "--samples-per-span", "3"]

ARCHETYPES: dict[str, list[str]] = {
    "quiff": [
        "--guides", "150", "--fit", "0.9", "--fill-every", "2", "--smooth", "140",
        "--flip-hairline", "--hairline", "18", "--soft-hairline", "--volume", "1", "1", "0.75", "0.9",
        "--tuck", "--coherent", "--prune", "--lay-sides", "--gaps", "--feather",
        *M5_BUDGET_ARGS,
    ],
    "fade-crop": [
        "--guides", "175", "--width", "0.068", "--fit", "0.95", "--fill-every", "1", "--smooth", "120",
        "--crown-reg", "--hairline", "16", "--soft-hairline", "--volume", "1", "1", "0.9", "0.95",
        "--tuck", "--coherent", "--prune", "--fade-cut", "--fade-blend", "--skin-fade", "--fade-density-mq17",
        "--strands", "1", "--under-strands", "1", "--samples-per-span", "3",
    ],
    "parted-medium": [
        "--guides", "175", "--width", "0.068", "--fit", "0.95", "--fill-every", "1", "--smooth", "120",
        "--crown-reg", "--drape-long", "--hairline", "14", "--soft-hairline", "--part-u", "0.43", "--recess-scalp-fade",
        "--volume", "1", "1", "0.95", "0.95",
        "--tuck", "--coherent", "--prune", "--gaps",
        *M5_BUDGET_ARGS,
    ],
    "layered-bob": [
        "--guides", "210", "--width", "0.080", "--fit", "0.95", "--fill-every", "1", "--smooth", "120",
        "--crown-reg", "--drape-long", "--hairline", "14", "--soft-hairline", "--part-u", "0.50", "--recess-scalp-fade",
        "--volume", "1", "1", "0.95", "0.95",
        "--tuck", "--coherent", "--prune", "--gaps", "--feather",
        "--strands", "2", "--under-strands", "1", "--samples-per-span", "3",
    ],
}


def find_blender(explicit: str | None) -> Path | None:
    if explicit:
        p = Path(explicit)
        return p if p.exists() else None
    which = shutil.which("blender")
    if which:
        return Path(which)
    for cand in BLENDER_CANDIDATES:
        if cand.exists():
            return cand
    return None


def decimate_with_blender(blender_exe: Path, mesh_path: Path, out_glb: Path, target_tris: int, current_tris: int) -> Path:
    ratio = max(0.02, min(0.99, target_tris / max(current_tris, 1)))
    out_glb.parent.mkdir(parents=True, exist_ok=True)
    ext = mesh_path.suffix.lower()
    import_cmd = (
        f"bpy.ops.import_scene.gltf(filepath=r'{mesh_path.resolve()}')"
        if ext in (".glb", ".gltf")
        else f"bpy.ops.wm.obj_import(filepath=r'{mesh_path.resolve()}')"
    )
    py_expr = (
        "import bpy\n"
        "bpy.ops.wm.read_factory_settings(use_empty=True)\n"
        f"{import_cmd}\n"
        "meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']\n"
        "for o in meshes:\n"
        "    bpy.context.view_layer.objects.active = o\n"
        "    mod = o.modifiers.new('Decimate', 'DECIMATE')\n"
        f"    mod.ratio = {ratio:.6f}\n"
        "    bpy.ops.object.modifier_apply(modifier=mod.name)\n"
        f"bpy.ops.export_scene.gltf(filepath=r'{out_glb.resolve()}', export_format='GLB')\n"
    )
    print(f"[import_hair] Decimating {current_tris:,} -> ~{target_tris:,} tris (ratio={ratio:.3f}) via Blender...")
    subprocess.run([str(blender_exe), "-b", "--python-expr", py_expr], check=True)
    return out_glb


def infer_style(vertices: np.ndarray) -> str:
    span = vertices.max(axis=0) - vertices.min(axis=0)
    width = max(float(span[0]), 1e-6)
    height = float(span[1])
    aspect = height / width
    if aspect > 1.25:
        return "layered-bob" if aspect > 1.50 else "parted-medium"
    if aspect < 0.85:
        return "fade-crop"
    return "quiff"


def estimate_tris(preset_data: dict) -> int:
    lg = preset_data.get("lockGuides", {})
    samples_per_span = int(lg.get("samplesPerSpan", 3))
    total = 0
    for g in lg.get("guides", []):
        spans = max(1, len(g.get("points", [])) - 1)
        strands = float(g.get("strands", 1.0))
        total += int(round(spans * samples_per_span * 2 * (1.0 + strands)))
    return total


def run_cmd(cmd: list[str], cwd: Path = REPO_ROOT, capture: bool = False) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, cwd=cwd, check=True, text=True, capture_output=capture)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("mesh", help="Input .glb or .obj hair mesh")
    ap.add_argument("--style", choices=("quiff", "fade-crop", "parted-medium", "layered-bob", "auto"), default="auto")
    ap.add_argument("--preset-id", required=True, help="Output preset ID (e.g. Style2PartedMediumV2)")
    ap.add_argument("--name", default=None, help="Display name (defaults to --preset-id)")
    ap.add_argument("--out-dir", default=str(DEFAULT_OUT_DIR), help="Output directory for layout, preset, and reports")
    ap.add_argument("--head", default=str(DEFAULT_HEAD), help="Path to head.json (auto-generated if missing)")
    ap.add_argument("--fade-from", default=str(DEFAULT_TEMPLATE), help="Template layout JSON")
    ap.add_argument("--mode", choices=("auto", "hair", "bust"), default="auto")
    ap.add_argument("--yaw-override", type=float, default=None, help="Optional yaw override in degrees")
    ap.add_argument("--no-decimate", action="store_true", help="Skip auto-decimation even if >300k tris")
    ap.add_argument("--decimate-threshold", type=int, default=300000)
    ap.add_argument("--decimate-target", type=int, default=150000)
    ap.add_argument("--blender", default=None, help="Explicit path to blender.exe")
    args = ap.parse_args()

    mesh_path = Path(args.mesh)
    if not mesh_path.exists():
        print(f"Error: mesh not found: {mesh_path}", file=sys.stderr)
        return 1

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    head_path = Path(args.head)
    if not head_path.exists():
        print(f"[import_hair] Generating {head_path} via headFit.ts...")
        head_path.parent.mkdir(parents=True, exist_ok=True)
        run_cmd(["node", "--import", "tsx", "tools/mesh-to-guides/headFit.ts", str(DEFAULT_BASE_PRESET), str(head_path)])

    mesh = read_mesh(mesh_path)
    tri_count = len(mesh.triangles)
    print(f"[import_hair] Loaded {mesh_path.name}: {tri_count:,} tris")

    work_mesh = mesh_path
    if tri_count > args.decimate_threshold and not args.no_decimate:
        blender_exe = find_blender(args.blender)
        if blender_exe is not None:
            dec_path = out_dir / "decimated" / f"{mesh_path.stem}_150k.glb"
            work_mesh = decimate_with_blender(blender_exe, mesh_path, dec_path, args.decimate_target, tri_count)
            mesh = read_mesh(work_mesh)
            print(f"[import_hair] Decimated mesh: {len(mesh.triangles):,} tris -> {work_mesh}")
        else:
            print(f"[import_hair] Warning: {tri_count:,} tris > {args.decimate_threshold:,} and Blender not found; continuing without decimation.")

    style = infer_style(mesh.vertices) if args.style == "auto" else args.style
    if args.style == "auto":
        print(f"[import_hair] Auto-selected style archetype: {style}")

    layout_path = out_dir / f"{args.preset_id}.layout.json"
    preset_path = out_dir / f"{args.preset_id}.json"
    report_path = out_dir / f"{args.preset_id}.report.json"
    val_path = out_dir / f"{args.preset_id}.val.json"

    m2g_cmd = [
        sys.executable, str(HERE / "mesh_to_guides.py"), str(work_mesh),
        "--head", str(head_path),
        "--fade-from", str(args.fade_from),
        "--out", str(layout_path),
        "--preset-id", args.preset_id,
        "--name", args.name or args.preset_id,
        "--mode", args.mode,
        "--report", str(report_path),
        *ARCHETYPES[style],
    ]
    if args.yaw_override is not None:
        m2g_cmd.extend(["--yaw-override", str(args.yaw_override)])
    print(f"[import_hair] Running mesh_to_guides.py ({style})...")
    run_cmd(m2g_cmd)

    print("[import_hair] Running authorGuides.ts...")
    run_cmd(["node", "--import", "tsx", "tools/guide-authoring/authorGuides.ts", str(layout_path), str(preset_path)])

    print("[import_hair] Running validateLockGuides.ts...")
    val_proc = run_cmd(
        ["node", "--import", "tsx", "tools/v2-diagnostics/validateLockGuides.ts", str(preset_path), str(val_path)],
        capture=True,
    )
    val_summary = json.loads(val_proc.stdout.strip().splitlines()[-1])
    preset_data = json.loads(preset_path.read_text(encoding="utf8"))

    fp = val_summary.get("footprint", {})
    samples = max(int(fp.get("samples", 1)), 1)
    uncovered_pct = 100.0 * float(fp.get("uncovered", 0)) / samples
    tris_est = estimate_tris(preset_data)
    raw_inside = int(val_summary.get("rawInside", 0))
    push_share = float(val_summary.get("pushShare", 0.0))

    print("\n=== AetherStrand Import Summary ===")
    print(f"Preset ID       : {args.preset_id} ({style})")
    print(f"Preset Path     : {preset_path}")
    print(f"Guides          : {val_summary.get('guides', 0)}")
    print(f"Tris Estimate   : ~{tris_est:,}")
    print(f"Raw Inside      : {raw_inside}")
    print(f"Push Share      : {push_share:.3f}")
    print(f"Uncovered Scalp : {uncovered_pct:.2f}% ({fp.get('uncovered', 0)}/{samples})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
