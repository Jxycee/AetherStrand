"""AetherStrand Hair Bridge — Blender 4.2+ / 4.5 LTS / 5.x Extension (__init__.py).

Provides a headless-safe bpy.data / bmesh pipeline for importing AetherStrand V2
hair JSON meshes with UV0-UV3 and FLOAT_COLOR (CORNER) attributes, managing the
5 canonical CardLayerId layers in a modern 3D Viewport N-panel using Blender 4.1+
layout.panel() collapsible sections, and exporting Unity 6 URP FBX assets with
colors_type='LINEAR'.
"""

from __future__ import annotations

import json
import os
from typing import Dict, List, Sequence, Tuple

import bmesh
import bpy
from bpy.props import (
    BoolProperty,
    CollectionProperty,
    FloatProperty,
    IntProperty,
    PointerProperty,
    StringProperty,
)
from bpy.types import Operator, Panel, PropertyGroup, UIList

CANONICAL_CARD_LAYERS: Tuple[Tuple[str, str], ...] = (
    ("InnerMass", "Inner Mass"),
    ("MainLocks", "Main Locks"),
    ("EdgeCards", "Edge Cards"),
    ("StrandCards", "Strand Cards"),
    ("FadeCaps", "Fade Caps"),
)

REQUIRED_UV_CHANNELS: Tuple[str, ...] = ("UV0", "UV1", "UV2", "UV3")
COLOR_ATTRIBUTE_NAME: str = "AetherStrandColor"
COLLECTION_NAME: str = "AetherStrand_V2"


class AETHERSTRAND_PG_CardLayerItem(PropertyGroup):
    """Per-layer metadata entry for one of the 5 canonical CardLayerId layers."""

    layer_id: StringProperty(
        name="Layer ID",
        description="Canonical AetherStrand CardLayerId identifier",
        default="InnerMass",
    )
    display_name: StringProperty(
        name="Display Name",
        description="Human-readable card layer label",
        default="Inner Mass",
    )
    enabled: BoolProperty(
        name="Enabled",
        description="Include this card layer in Unity FBX export and budget calculations",
        default=True,
    )
    density_scale: FloatProperty(
        name="Density Scale",
        description="Relative card density multiplier for this layer",
        default=1.0,
        min=0.0,
        max=2.0,
    )
    card_width: FloatProperty(
        name="Card Width (m)",
        description="Target strand card width in meters",
        default=0.018,
        min=0.001,
        max=0.25,
        subtype="DISTANCE",
    )
    triangle_count: IntProperty(
        name="Triangles",
        description="Cached triangle count for meshes tagged with this layer",
        default=0,
        min=0,
    )
    vertex_count: IntProperty(
        name="Vertices",
        description="Cached vertex count for meshes tagged with this layer",
        default=0,
        min=0,
    )


class AETHERSTRAND_PG_SceneSettings(PropertyGroup):
    """Scene-level settings for AetherStrand 2.0 hair bridge."""

    layers: CollectionProperty(type=AETHERSTRAND_PG_CardLayerItem)
    active_layer_index: IntProperty(
        name="Active Layer Index",
        default=0,
        min=0,
    )
    import_json_path: StringProperty(
        name="V2 JSON File",
        description="Path to an AetherStrand V2 hair JSON asset",
        default="",
        subtype="FILE_PATH",
    )
    export_fbx_path: StringProperty(
        name="Unity FBX Path",
        description="Destination FBX file path for Unity 6 URP",
        default="",
        subtype="FILE_PATH",
    )
    target_tri_budget: IntProperty(
        name="Triangle Budget",
        description="Target triangle budget for the combined hair asset",
        default=24000,
        min=500,
        max=250000,
    )
    preserve_uv_channels: BoolProperty(
        name="Preserve UV0-UV3",
        description="Ensure UV0, UV1, UV2, and UV3 layers are created and preserved on import",
        default=True,
    )
    write_float_color: BoolProperty(
        name="Write FLOAT_COLOR (CORNER)",
        description="Store linear RGBA hair attributes on CORNER domain as FLOAT_COLOR",
        default=True,
    )
    apply_unity_scale: BoolProperty(
        name="Unity Axis & Scale",
        description="Export with Unity -Z forward, +Y up, and FBX_SCALE_ALL",
        default=True,
    )
    head_sdf_radius: FloatProperty(
        name="Head SDF Radius",
        description="Reference Head SDF collision radius in meters",
        default=0.105,
        min=0.05,
        max=0.30,
        subtype="DISTANCE",
    )
    fade_cap_blend: FloatProperty(
        name="Fade Cap Blend",
        description="Short-hair fade cap transition softness",
        default=0.35,
        min=0.0,
        max=1.0,
    )


def _get_or_create_collection(scene: bpy.types.Scene, name: str) -> bpy.types.Collection:
    """Return existing AetherStrand collection or create and link it via bpy.data."""
    collection = bpy.data.collections.get(name)
    if collection is None:
        collection = bpy.data.collections.new(name)
        scene.collection.children.link(collection)
    elif collection.name not in scene.collection.children:
        scene.collection.children.link(collection)
    return collection


def _populate_canonical_layers(settings: AETHERSTRAND_PG_SceneSettings) -> None:
    """Ensure all 5 canonical CardLayerId items exist in settings.layers."""
    existing = {item.layer_id for item in settings.layers}
    for layer_id, display_name in CANONICAL_CARD_LAYERS:
        if layer_id not in existing:
            item = settings.layers.add()
            item.layer_id = layer_id
            item.display_name = display_name
            item.enabled = True


def _refresh_layer_stats(settings: AETHERSTRAND_PG_SceneSettings) -> None:
    """Recompute triangle and vertex counts per canonical CardLayerId from bpy.data."""
    tri_map: Dict[str, int] = {layer_id: 0 for layer_id, _ in CANONICAL_CARD_LAYERS}
    vert_map: Dict[str, int] = {layer_id: 0 for layer_id, _ in CANONICAL_CARD_LAYERS}

    collection = bpy.data.collections.get(COLLECTION_NAME)
    if collection is not None:
        for obj in collection.objects:
            if obj.type != "MESH" or obj.data is None:
                continue
            layer_id = str(obj.get("aetherstrand_layer_id", "MainLocks"))
            if layer_id not in tri_map:
                continue
            mesh = obj.data
            mesh.calc_loop_triangles()
            tri_map[layer_id] += len(mesh.loop_triangles)
            vert_map[layer_id] += len(mesh.vertices)

    for item in settings.layers:
        item.triangle_count = tri_map.get(item.layer_id, 0)
        item.vertex_count = vert_map.get(item.layer_id, 0)


def _build_mesh_from_layer_payload(
    layer_id: str,
    payload: Dict[str, object],
    preserve_uvs: bool,
    write_float_color: bool,
) -> bpy.types.Mesh:
    """Headless-safe bmesh + bpy.data mesh builder preserving UV0-UV3 & FLOAT_COLOR."""
    mesh_name = f"AetherStrand_{layer_id}_Mesh"
    mesh = bpy.data.meshes.new(mesh_name)

    raw_verts: Sequence[Sequence[float]] = payload.get("vertices", [])  # type: ignore[assignment]
    raw_faces: Sequence[Sequence[int]] = payload.get("faces", [])  # type: ignore[assignment]

    bm = bmesh.new()
    try:
        bm_verts = [
            bm.verts.new((float(v[0]), float(v[1]), float(v[2])))
            for v in raw_verts
            if len(v) >= 3
        ]
        bm.verts.ensure_lookup_table()

        created_faces = []
        for face_indices in raw_faces:
            if len(face_indices) < 3:
                continue
            try:
                f_verts = [bm_verts[int(idx)] for idx in face_indices]
                created_faces.append(bm.faces.new(f_verts))
            except (IndexError, ValueError):
                continue

        bm.faces.ensure_lookup_table()

        # Always create UV0..UV3 layers when preserve_uvs is enabled.
        if preserve_uvs:
            for uv_idx, uv_name in enumerate(REQUIRED_UV_CHANNELS):
                uv_layer = bm.loops.layers.uv.new(uv_name)
                raw_uv = payload.get(uv_name.lower()) or payload.get(uv_name)
                if not isinstance(raw_uv, list):
                    continue

                # Support either per-loop UV arrays or per-vertex UV arrays.
                total_loops = sum(len(f.loops) for f in created_faces)
                is_per_loop = len(raw_uv) == total_loops
                loop_cursor = 0
                for face in created_faces:
                    for loop in face.loops:
                        src_idx = loop_cursor if is_per_loop else loop.vert.index
                        if 0 <= src_idx < len(raw_uv) and len(raw_uv[src_idx]) >= 2:
                            uv_pair = raw_uv[src_idx]
                            loop[uv_layer].uv = (float(uv_pair[0]), float(uv_pair[1]))
                        loop_cursor += 1

        bm.to_mesh(mesh)
    finally:
        bm.free()

    # Write linear RGBA FLOAT_COLOR attribute on CORNER domain directly via bpy.data.
    if write_float_color:
        color_attr = mesh.color_attributes.new(
            name=COLOR_ATTRIBUTE_NAME,
            type="FLOAT_COLOR",
            domain="CORNER",
        )
        raw_colors = payload.get("colors")
        loop_count = len(mesh.loops)
        if isinstance(raw_colors, list) and len(raw_colors) > 0:
            is_per_loop = len(raw_colors) == loop_count
            for loop_idx, loop in enumerate(mesh.loops):
                src_idx = loop_idx if is_per_loop else loop.vertex_index
                if 0 <= src_idx < len(raw_colors) and len(raw_colors[src_idx]) >= 3:
                    c = raw_colors[src_idx]
                    r = float(c[0])
                    g = float(c[1])
                    b = float(c[2])
                    a = float(c[3]) if len(c) >= 4 else 1.0
                    color_attr.data[loop_idx].color = (r, g, b, a)
                else:
                    color_attr.data[loop_idx].color = (1.0, 1.0, 1.0, 1.0)
        else:
            for loop_idx in range(loop_count):
                color_attr.data[loop_idx].color = (1.0, 1.0, 1.0, 1.0)

    mesh.update()
    return mesh


class AETHERSTRAND_UL_CardLayers(UIList):
    """UIList displaying the 5 canonical CardLayerId layers with zero draw-time mutations."""

    def draw_item(
        self,
        _context,
        layout,
        _data,
        item,
        _icon,
        _active_data,
        _active_propname,
        _index,
    ):
        if self.layout_type in {"DEFAULT", "COMPACT"}:
            row = layout.row(align=True)
            row.prop(item, "enabled", text="")
            row.label(text=item.display_name, icon="CURVES_DATA")
            sub = row.row(align=True)
            sub.alignment = "RIGHT"
            sub.label(text=f"{item.triangle_count:,} tris")
        elif self.layout_type == "GRID":
            layout.alignment = "CENTER"
            layout.label(text=item.layer_id)


class AETHERSTRAND_OT_InitLayers(Operator):
    """Initialize the 5 canonical AetherStrand CardLayerId entries on the active scene."""

    bl_idname = "aetherstrand.init_layers"
    bl_label = "Initialize 5 Canonical Layers"
    bl_options = {"REGISTER", "UNDO"}

    def execute(self, context):
        settings = context.scene.aetherstrand_v2
        _populate_canonical_layers(settings)
        _refresh_layer_stats(settings)
        self.report({"INFO"}, "Initialized 5 canonical AetherStrand CardLayerId layers.")
        return {"FINISHED"}


class AETHERSTRAND_OT_ImportV2Json(Operator):
    """Import an AetherStrand V2 JSON hair asset via headless-safe bpy.data and bmesh."""

    bl_idname = "aetherstrand.import_v2_json"
    bl_label = "Import AetherStrand V2 JSON"
    bl_options = {"REGISTER", "UNDO"}

    def execute(self, context):
        settings = context.scene.aetherstrand_v2
        filepath = bpy.path.abspath(settings.import_json_path)

        if not filepath or not os.path.isfile(filepath):
            self.report({"ERROR"}, f"V2 JSON file not found: {filepath}")
            return {"CANCELLED"}

        try:
            with open(filepath, "r", encoding="utf-8") as fh:
                data = json.load(fh)
        except (OSError, json.JSONDecodeError) as exc:
            self.report({"ERROR"}, f"Failed to parse V2 JSON: {exc}")
            return {"CANCELLED"}

        layers_payload = data.get("layers")
        if not isinstance(layers_payload, dict) or not layers_payload:
            self.report({"ERROR"}, "V2 JSON must contain a non-empty 'layers' object.")
            return {"CANCELLED"}

        _populate_canonical_layers(settings)
        collection = _get_or_create_collection(context.scene, COLLECTION_NAME)
        imported_count = 0

        for layer_id, payload in layers_payload.items():
            if not isinstance(payload, dict):
                continue
            mesh = _build_mesh_from_layer_payload(
                layer_id=str(layer_id),
                payload=payload,
                preserve_uvs=settings.preserve_uv_channels,
                write_float_color=settings.write_float_color,
            )
            obj_name = f"AetherStrand_{layer_id}"
            obj = bpy.data.objects.new(obj_name, mesh)
            obj["aetherstrand_layer_id"] = str(layer_id)
            collection.objects.link(obj)
            imported_count += 1

        _refresh_layer_stats(settings)
        self.report(
            {"INFO"},
            f"Imported {imported_count} AetherStrand V2 layer mesh(es) into '{COLLECTION_NAME}'.",
        )
        return {"FINISHED"}


class AETHERSTRAND_OT_ExportUnityFbx(Operator):
    """Export enabled AetherStrand V2 card layers to Unity 6 FBX with colors_type='LINEAR'."""

    bl_idname = "aetherstrand.export_unity_fbx"
    bl_label = "Export Unity 6 FBX"
    bl_options = {"REGISTER"}

    def execute(self, context):
        settings = context.scene.aetherstrand_v2
        filepath = bpy.path.abspath(settings.export_fbx_path)

        if not filepath:
            self.report({"ERROR"}, "Specify a destination Unity FBX path first.")
            return {"CANCELLED"}

        if not filepath.lower().endswith(".fbx"):
            filepath += ".fbx"

        collection = bpy.data.collections.get(COLLECTION_NAME)
        if collection is None or len(collection.objects) == 0:
            self.report({"ERROR"}, f"Collection '{COLLECTION_NAME}' has no hair meshes to export.")
            return {"CANCELLED"}

        enabled_ids = {item.layer_id for item in settings.layers if item.enabled}
        export_objs = [
            obj
            for obj in collection.objects
            if obj.type == "MESH"
            and (not enabled_ids or str(obj.get("aetherstrand_layer_id", "MainLocks")) in enabled_ids)
        ]

        if not export_objs:
            self.report({"ERROR"}, "No enabled card layer meshes found for FBX export.")
            return {"CANCELLED"}

        view_layer = context.view_layer
        prev_selected = [obj for obj in view_layer.objects if obj.select_get()]
        prev_active = view_layer.objects.active

        try:
            for obj in view_layer.objects:
                obj.select_set(False)
            for obj in export_objs:
                obj.select_set(True)
            view_layer.objects.active = export_objs[0]

            export_kwargs = {
                "filepath": filepath,
                "use_selection": True,
                "global_scale": 1.0,
                "apply_scale_options": "FBX_SCALE_ALL" if settings.apply_unity_scale else "FBX_SCALE_NONE",
                "axis_forward": "-Z",
                "axis_up": "Y",
                "bake_space_transform": bool(settings.apply_unity_scale),
                "object_types": {"MESH", "ARMATURE"},
                "use_mesh_modifiers": True,
                "mesh_smooth_type": "FACE",
                "use_tspace": True,
                "colors_type": "LINEAR",
                "prioritize_active_color": False,
                "add_leaf_bones": False,
            }
            bpy.ops.export_scene.fbx(**export_kwargs)
        finally:
            for obj in view_layer.objects:
                obj.select_set(False)
            for obj in prev_selected:
                if obj.name in view_layer.objects:
                    obj.select_set(True)
            view_layer.objects.active = prev_active

        self.report(
            {"INFO"},
            f"Exported {len(export_objs)} hair mesh(es) with LINEAR vertex colors to '{filepath}'.",
        )
        return {"FINISHED"}


class AETHERSTRAND_OT_ValidateAttributes(Operator):
    """Verify UV0-UV3 layers and FLOAT_COLOR (CORNER) attributes on all AetherStrand meshes."""

    bl_idname = "aetherstrand.validate_attributes"
    bl_label = "Validate UV0-UV3 & FLOAT_COLOR"
    bl_options = {"REGISTER"}

    def execute(self, context):
        settings = context.scene.aetherstrand_v2
        _refresh_layer_stats(settings)

        collection = bpy.data.collections.get(COLLECTION_NAME)
        if collection is None or len(collection.objects) == 0:
            self.report({"WARNING"}, f"No objects found in '{COLLECTION_NAME}'.")
            return {"CANCELLED"}

        issues: List[str] = []
        checked = 0
        for obj in collection.objects:
            if obj.type != "MESH" or obj.data is None:
                continue
            checked += 1
            mesh = obj.data
            uv_names = {uv.name for uv in mesh.uv_layers}
            missing_uvs = [name for name in REQUIRED_UV_CHANNELS if name not in uv_names]
            if missing_uvs:
                issues.append(f"{obj.name}: missing UV channels {missing_uvs}")

            color_attr = mesh.color_attributes.get(COLOR_ATTRIBUTE_NAME)
            if color_attr is None:
                issues.append(f"{obj.name}: missing color attribute '{COLOR_ATTRIBUTE_NAME}'")
            elif color_attr.data_type != "FLOAT_COLOR" or color_attr.domain != "CORNER":
                issues.append(
                    f"{obj.name}: expected FLOAT_COLOR/CORNER, got "
                    f"{color_attr.data_type}/{color_attr.domain}"
                )

        if issues:
            self.report({"WARNING"}, f"Checked {checked} mesh(es); {len(issues)} issue(s): {issues[0]}")
            return {"FINISHED"}

        self.report(
            {"INFO"},
            f"Validated {checked} mesh(es): UV0-UV3 and FLOAT_COLOR (CORNER) intact.",
        )
        return {"FINISHED"}


class AETHERSTRAND_PT_MainPanel(Panel):
    """Modern 3D Viewport N-panel using Blender 4.1+ layout.panel() collapsible sections.

    Strictly read-only during draw(): zero scene mutations and zero bpy.ops calls.
    """

    bl_label = "AetherStrand 2.0"
    bl_idname = "AETHERSTRAND_PT_main_panel"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "AetherStrand"

    def draw(self, context):
        layout = self.layout
        settings = context.scene.aetherstrand_v2

        # Collapsible Section 1: Canonical 5 CardLayerId Layers
        header, body = layout.panel("aetherstrand_layers", default_closed=False)
        header.label(text="Card Layers (5 Canonical)", icon="OUTLINER_OB_CURVES")
        if body is not None:
            if len(settings.layers) == 0:
                body.operator("aetherstrand.init_layers", icon="ADD")
            else:
                body.template_list(
                    "AETHERSTRAND_UL_CardLayers",
                    "",
                    settings,
                    "layers",
                    settings,
                    "active_layer_index",
                    rows=5,
                )
                if 0 <= settings.active_layer_index < len(settings.layers):
                    active_item = settings.layers[settings.active_layer_index]
                    box = body.box()
                    box.label(text=f"Selected: {active_item.layer_id}")
                    box.prop(active_item, "density_scale", slider=True)
                    box.prop(active_item, "card_width")

        # Collapsible Section 2: V2 JSON Import & Unity 6 FBX Export
        header, body = layout.panel("aetherstrand_io", default_closed=False)
        header.label(text="V2 JSON & Unity 6 FBX", icon="EXPORT")
        if body is not None:
            col = body.column(align=True)
            col.prop(settings, "import_json_path")
            col.operator("aetherstrand.import_v2_json", icon="IMPORT")

            body.separator(factor=0.5)

            col = body.column(align=True)
            col.prop(settings, "export_fbx_path")
            col.operator("aetherstrand.export_unity_fbx", icon="EXPORT")

            body.separator(factor=0.5)
            body.operator("aetherstrand.validate_attributes", icon="CHECKMARK")

        # Collapsible Section 3: Budget & Attribute Preservation
        header, body = layout.panel("aetherstrand_budget", default_closed=True)
        header.label(text="Budget & Attributes", icon="MESH_DATA")
        if body is not None:
            total_tris = sum(item.triangle_count for item in settings.layers if item.enabled)
            total_verts = sum(item.vertex_count for item in settings.layers if item.enabled)
            ratio = (total_tris / max(1, settings.target_tri_budget)) * 100.0

            box = body.box()
            box.label(text=f"Active Tris: {total_tris:,} / {settings.target_tri_budget:,} ({ratio:.1f}%)")
            box.label(text=f"Active Verts: {total_verts:,}")

            body.prop(settings, "target_tri_budget")
            body.prop(settings, "preserve_uv_channels")
            body.prop(settings, "write_float_color")
            body.prop(settings, "apply_unity_scale")

        # Collapsible Section 4: Head SDF & Short-Hair Fade
        header, body = layout.panel("aetherstrand_sdf_fade", default_closed=True)
        header.label(text="Head SDF & Fade Caps", icon="MOD_SOLIDIFY")
        if body is not None:
            body.prop(settings, "head_sdf_radius")
            body.prop(settings, "fade_cap_blend", slider=True)


classes = (
    AETHERSTRAND_PG_CardLayerItem,
    AETHERSTRAND_PG_SceneSettings,
    AETHERSTRAND_UL_CardLayers,
    AETHERSTRAND_OT_InitLayers,
    AETHERSTRAND_OT_ImportV2Json,
    AETHERSTRAND_OT_ExportUnityFbx,
    AETHERSTRAND_OT_ValidateAttributes,
    AETHERSTRAND_PT_MainPanel,
)

_register_classes, _unregister_classes = bpy.utils.register_classes_factory(classes)


def register():
    _register_classes()
    bpy.types.Scene.aetherstrand_v2 = PointerProperty(type=AETHERSTRAND_PG_SceneSettings)


def unregister():
    # CRITICAL for Blender 5.x: delete Scene PointerProperty BEFORE unregistering PropertyGroup classes.
    if hasattr(bpy.types.Scene, "aetherstrand_v2"):
        del bpy.types.Scene.aetherstrand_v2
    _unregister_classes()


if __name__ == "__main__":
    register()
