# Follicle-mask UV decision

**Decision for Jaycee.** For a fixed Tobin deliverable with a usable head atlas, re-baking to head UV0 is the closest fit to the documented Square Enix asset workflow. If AetherStrand needs to share a mask across avatars with arbitrary or overlapping UV0, a dedicated scalp UV channel preserves the reusable texture and keeps the runtime lookup simple. Shader projection trades texture preparation for per-fragment work and a dependence on rest-space data.

## Coordinate contract

The RGBA mask stores the signed hairline field in R, length in G, density in B and sideburn weight in A. Its baker evaluates the mask on the cranium ellipsoid. The current Unity shader samples the mask from the same interpolant used for skin UV, after the vertex stage applies `_SkinBaseMap_ST`. The mask branch then applies `_FollicleMaskTex_ST`. Even with identity transforms these inputs need different coordinates. A shared mask lookup should use its own UVs and transform in every pass that consumes it. See `Runtime/V2/AetherStrandScalpSampler.cs`, `src/v2/scalpSampler.ts`, and `Shaders/V2/AetherStrand_ScalpFadeV2_URP.shader` in the package.

All three options use the mask baker's projection. For a neutral head-bone point **p**, recover web-space **w** by undoing the V2 fit offset and axis scales, then unmirroring X. With the baker's ellipsoid center **c** and radii **r**, normalize **q** = (**w** − **c**) / **r** componentwise. Sample at

- `u = frac(atan2(q.x, q.z) / (2π) + 0.5)`
- `v = clamp01((asin(clamp(q.y, -1, 1)) - φmin) / (φmax - φmin))`

For the shipped mask baker, `φmin = -0.45π` and `φmax = 0.5π`. The V2 guide compiler's scalp fields use different limits, so plug in the actual mask profile. The mapping places the azimuth seam on the back meridian. Reject the projection at the ellipsoid center and use the baker's wrap and pole convention consistently.

## A. Re-bake to the head's UV0

Rasterize the target head triangles in raw UV0. For each covered texel, interpolate the triangle's neutral head positions in barycentric coordinates, project to the baker's scalp UV, and sample the four mask channels. This is one bake per head UV layout and fit. It can also evaluate the procedural field at the projected ellipsoid point if the bake needs to avoid a second texture resampling.

- **Runtime.** One mask sample on the existing UV0 interpolant if it carries raw UV0, plus normal skin sampling. A separate RGBA8 mipmapped 512×512 texture costs about 1.33 MiB before compression per unique head and mask. Uncompressed 1024×1024 costs about 5.33 MiB. Keep the mask linear and preserve its data channels.
- **Seams.** Dilate each island's RGBA values into its padding and check across the neck, ears and mirrored islands at mip levels used in play. Overlapping UV0 islands can only share a texel when their desired mask values agree. Inspect texel density at the poorly allocated portions of the hairline. Use a separate mask binding per head submesh if the underlying head has multiple UV atlases.
- **Fit.** The coordinates stay attached through skinning and blendshapes. Changing head topology, UV0 layout or the authored fit can require a new bake. This option suits shipping a specific avatar with a controlled atlas.

## B. Store scalp UV in a head mesh channel

Project each neutral head vertex once and store the result as a dedicated UV pair. Pass those values directly from the skinned mesh to the shader, leaving UV0 available for skin. Find a free channel per imported head before selecting it. Hair ribbon UVs are a separate vertex layout.

- **Runtime.** One float2 vertex attribute and interpolant, plus one mask sample. A full float2 adds 8 bytes per head vertex, about 156 KiB for 20,000 vertices before split-vertex overhead. The same spherical mask can serve multiple avatars and does not require per-avatar copies.
- **Seams.** For a triangle crossing the back azimuth seam, unwrap locally so a triangle from 0.98 to 0.02 interpolates across 1.0. Split shared vertices where triangle charts require different integer offsets. Repeat in U and clamp V. Preserve the unwrapped U until sampling so derivatives choose valid mip levels. At the crown, U becomes ill-conditioned and interpolation error can grow on long triangles. Check the pole and nape with the actual head tessellation.
- **Fit.** The added coordinates follow the original skin and blendshape deformation. Any vertex splits must carry all attributes, bone weights and blendshape deltas. Recompute the mesh channel when the fitted reference head changes.

## C. Project in the shader

Pass a neutral web-space or head-bone-space position and evaluate the projection per fragment with the corresponding fit and mask parameters. An affine map to ellipsoid space can be applied before interpolation. Nonlinear projection after interpolation avoids the UV interpolation error near the crown and seam.

- **Runtime.** One mask sample plus reciprocal-length normalization, `atan2` and `asin` or equivalent math per shaded fragment and in any other pass that needs the full projected mask. A rest-position vertex stream, if needed, adds a float3, 12 bytes per vertex before splits, and an interpolant. It avoids per-avatar textures but costs more shader work per visible pixel than A or B. GPU timing on the target head and resolution would determine the practical difference.
- **Seams.** Take derivative-aware mip gradients across the periodic U discontinuity. Repeat addressing alone does not fix an implicit derivative spanning nearly a full texture. Near the pole, use the baker's convention and verify filtering. U/V cannot be inferred reliably at the ellipsoid center.
- **Fit.** Projecting deformed positions in inverse head-bone space is sufficient only where the head behaves rigidly. Neck weights, expression morphs and other non-rigid motion can slide the fade relative to the skin if current deformed positions are used. A stable rest-space source preserves registration. A per-vertex shader projection has the interpolation and unwrapping requirements of B.

## Square Enix workflow

Square Enix's Final Fantasy XV character workflow describes constructing hair in Maya nHair, creating matching real-time polygons and baking the source look into textures. The documented pattern is to bake expensive authoring data onto renderable assets. That supports option A by analogy for an individually authored character. The published talk does not specify a scalp-fade mask, the head's UV channel for it, or a spherical shader projection. [Kurosaka and Iwabuchi, Character Workflow of Final Fantasy XV, SIGGRAPH 2016](https://history.siggraph.org/wp-content/uploads/2022/09/2016-Talks-Kazutaka_Character-Workflow-of-Final-Fantasy-XV.pdf)

## Visual check for CL-6

Compare a debug mask with the projected roots on Tobin at the frontal hairline, temple, behind the ears, nape seam and crown. Check the same points at close and distant mip levels, through a head turn and a neck-weighted pose. Compare forward, depth and any clipped passes for the same edge. Use the visual comparison to choose an atlas resolution or justify a mesh-channel or shader change.
