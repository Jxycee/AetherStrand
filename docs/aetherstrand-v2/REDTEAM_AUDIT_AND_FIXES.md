AetherStrand 2.0 — /redteam Forensic Audit & Mandatory Pre-Merge Fixes
Audited by: Neon (primary source inspection across all Wave-1 & Wave-2 V2 files in Drive AetherStrand 2.0/)
Action for Claude Code: Apply all 3 Critical and 2 Major fixes below while wiring v2/universal-hair-studio before running final Unity/Web parity tests.


________________


Critical Fixes (Must Fix Before First Compile / Render)
1. Runtime MonoBehaviour Inside Editor Assembly (AetherStrandHairInspector.cs L59)
* Bug: AetherStrandHairComponent : MonoBehaviour and IAetherStrandStudioTarget are defined inside AetherStrandHairInspector.cs (namespace AetherStrand.HairStudio.Editor). Placing this file in Editor/ (includePlatforms: ["Editor"]) breaks Standalone Player builds for any scene/prefab using the component.
* Exact Fix: Move AetherStrandHairComponent and IAetherStrandStudioTarget into Runtime/V2/AetherStrandHairComponent.cs (namespace AetherStrand.V2) and keep only AetherStrandHairInspector in Editor/UI/AetherStrandHairInspector.cs.
2. L1 SH Self-Shadow Formula Mismatch (AetherStrand_HairV2_URP.shader L490–L492, L520 vs. AetherStrandL1ShBaker.cs)
* Bug: AetherStrandL1ShBaker.cs packs DC L0 into UV1.z and directional L1 in [-1, 1] into UV3.xyz (default CanonicalL0Uv1_L1Uv3), expecting saturate(IN.uv1.z + dot(IN.uv3.xyz, lightDir)). However, AetherStrand_HairV2_URP.shader evaluates saturate(0.5 + 0.5 * dot(IN.uv3.xyz, lightDir)), ignoring UV1.z—which darkens unoccluded vertices (L0 = 1, L1 = 0) to 0.5 (50% brightness loss!). Also ribbonGeometry.ts / AetherStrandRibbonGeometry.cs initialize unbaked UV3.xyz = (1,1,1) instead of (0,0,0).
* Exact Fix:
   1. In AetherStrand_HairV2_URP.shader (L490–L492 and L520), replace with: float shDir = saturate(IN.uv1.z + dot(IN.uv3.xyz, normalize(mainLight.direction))); (and addLight.direction in the additional lights loop).
   2. In ribbonGeometry.ts and AetherStrandRibbonGeometry.cs, initialize unbaked UV3.xyz = (0, 0, 0) (neutral L1) with UV1.z = bakedAo (DC term).
3. Blender Extension Silently Truncates UV1.zw, UV2.zw, UV3.zw (aetherstrand_blender_extension.py L270–L272)
* Bug: Blender UV layers are strictly 2D (FLOAT2), so loop[uv_layer].uv = (float(uv_pair[0]), float(uv_pair[1])) silently drops UV1.zw (bakedAO, seed), UV2.zw (ringU, ringV), and UV3.zw (shL1z, CardLayerId).
* Exact Fix: Pack .zw pairs into companion Blender UV layers (UV1_ZW, UV2_ZW, UV3_ZW) or custom FLOAT2 corner attributes on import/export, and re-pack them into UV1–UV3 Vector4 on Unity import (or re-run AetherStrandDomeNormals + AetherStrandL1ShBaker in Unity's AssetPostprocessor).


________________


Major Fixes
4. AetherStrandHatVolume.cs Clobbers Canonical Vertex Color (L406, L423)
* Bug: ApplyToHairMesh writes c.a = evals[i].HatMask (and defaults missing colors to Color.white), overwriting AET-24 Vertex Color (RGB = wind/outline normal, A = sim stiffness / outline width / root weight).
* Exact Fix: Evaluate hat exclusion volumes in the vertex shader via uniform _HatVolumeCenter/_HatVolumeAxis/_HatVolumeParams (zero mesh mutation, instant runtime hat equip/unequip) instead of writing to mesh.colors.
5. AetherStrandAnimeOverlayFeature.cs Triple-Draws 3-Pass Hair Meshes (L172–L176)
* Bug: s_DefaultShaderTagIds includes all 3 tags (UniversalForward, UniversalForwardOnly, SRPDefaultUnlit). Because AetherStrand_HairV2_URP.shader declares all 3 LightMode passes, using an override material with all 3 tags draws hair 3× per stencil pass.
* Exact Fix: Use a single tag { new ShaderTagId("UniversalForward") } when rendering with an override material in AetherStrandAnimeOverlayFeature.cs.


________________


Minor Fix
6. Standardize C# Namespaces
* Align AetherStrand.V2, AetherStrand.Rendering, AetherStrand.V2.Physics, and AetherStrand.HairStudio.Editor to AetherStrand.V2, AetherStrand.V2.Rendering, AetherStrand.V2.Physics, and AetherStrand.V2.Editor with explicit using AetherStrand.V2; imports so all .asmdef references resolve cleanly.