---
name: tripo-clean-hair
description: >-
  Generate clean, skull-cavity-preserving Tripo H3.5 hair meshes on a featureless matte-white
  floating egg dome, segment and strip the dome, and export to gitignored work/tripo-inputs/
  for AetherStrand Track 2 mesh-to-guides conversion.
---

# Tripo Clean Hair Generation & Dome-Strip Workflow

Use this skill whenever generating new 3D hair meshes via Tripo MCP for Track 2 (`tools/mesh-to-guides/`). Remember: **explicit Jaycee approval is required before spending Tripo credits**, and **NEVER stage or commit `.glb` files**.

## 1. Primary Recipe (Text-to-Model + Segment + Dome Strip)

1. **Generate on a featureless white egg dome (`tripo_text_to_model`):**
   - `family`: `"hd"`
   - `model_version`: `"v3.5-20261108"`
   - `geometry_quality`: `"detailed"`
   - `texture`: `true`
   - `texture_quality`: `"standard"`
   - `pbr`: `false`
   - `delight`: `true`
   - `idempotency_key`: deterministic key per style and attempt (e.g. `as_style2_parted_medium_v1`).
   - **Prompt structure:** Dark-brown sculpted hair with deep, distinct directional hair-clump grooves and crisp layered tips, sitting on a **featureless pure matte-white floating egg dome** (smooth blank white oval head form with zero facial anatomy).
   - **Negative prompt:** Explicitly exclude facial features, eyes, nose, mouth, ears, eyebrows, neck, shoulders, bust, mannequin stand, smooth clay blobs, helmet hair, and fused hair-skin geometry.
2. **Inspect the preview before segmenting:**
   - Confirm deep clump grooves, clean silhouette matching the target archetype, and clear visual separation between the dark-brown hair and the pure white egg dome.
3. **Segment (`tripo_segment_model`):**
   - Start with `balanced` segmentation; fall back to `detailed` only if the hair and dome partially fuse.
   - **NEVER call `tripo_complete_model`:** Completing the mesh fills in the concave skull cavity that `mesh_to_guides.py` relies on for scalp registration and inner-shell filtering.
4. **Export & strip the white dome:**
   - Export `.glb` into gitignored `work/tripo-inputs/<style_id>/` (never inside tracked folders).
   - Strip the matte-white egg dome mesh part(s) locally (by segmented node/part name or high-luminance matte-white vertex/texture color filter) and save the hair-only `.glb` in `work/tripo-inputs/<style_id>/`.
5. **Visual verification before tracing:**
   - Render a 4-view (front, 3/4, side, back) + underside cavity check PNG in `work/tripo-inputs/<style_id>/check.png` and inspect it directly to verify:
     * Zero white-dome remnants or fused ear/neck blobs.
     * Intact concave skull cavity underneath.
     * Clean directional clump relief suitable for `anyhair_flow.py`.

## 2. Fallback Recipe (If Segmentation Fuses)

If `tripo_segment_model` fuses the hair into the dome even on `detailed`:
1. Generate a clean floating, head-free 2D hair reference image (front + 3/4 or orthographic turnaround on a plain background) using `image-generator`.
2. Pass the image(s) to `tripo_image_to_model` or `tripo_multiview_to_model` with the same `family: "hd"`, `model_version: "v3.5-20261108"`, `geometry_quality: "detailed"`, `pbr: false`, `delight: true`, and a deterministic `idempotency_key`.

## 3. Operational Guardrails

- **Idempotency & crash recovery:** Always pass a deterministic `idempotency_key`. If a network/MCP call times out or returns an uncertain state, recover the existing task via `tripo_get_model_task_by_idempotency_key` before ever retrying.
- **Retry cap:** Maximum **1 retry** per style before pausing to adjust the prompt or switching to the fallback recipe.
- **Privacy & Git hygiene:** Keep all `.glb` binaries and preview renders strictly inside gitignored `work/tripo-inputs/`. Never stage or commit `.glb` files.
