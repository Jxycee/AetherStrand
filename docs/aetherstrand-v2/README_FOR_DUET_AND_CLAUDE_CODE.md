AetherStrand 2.0 — Handoff Package for Duet & Claude Code
Prepared by: Neon
Linear Project: AetherStrand 2.0 — Universal Hair Studio (P-AET-1)
Master Blueprint: AetherStrand 2.0: Complete Vision & Architecture Blueprint
Milestone: M1: Universal Mesh Compiler & Core Geometry (AET-24, AET-23, AET-25, AET-26)


________________


1. Files Delivered in This Drive Folder (AetherStrand 2.0/)
All files below are 100% clean-room, IP-free, and deterministic. TypeScript (Web) and C# (Unity 6 URP) mirror each other within float32 tolerance (not bit for bit; see CLOUD_PASS.md):


Drive File
	Linear Issue
	Target Repo Path (Jxycee/AetherStrand)
	Purpose
	meshSchema.ts
	AET-24
	src/engine/v2/meshSchema.ts
	Canonical CompiledHairMesh schema (UV0–UV3, VertexColor, CardLayerId, CrossSectionType), octahedral normal encode/decode, and NaN/unit-length validator.
	AetherStrandMeshSchema.cs
	AET-24
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandMeshSchema.cs
	Unity C# parity mirror + ToUnityMesh() uploader (auto UInt32 index format when > 65535 verts).
	headSdf.ts
	AET-23
	src/engine/v2/headSdf.ts
	Analytical smooth-min union SDF (cranium + jaw + neck + ears, calibrated to AetherStrandHeadFit web bust landmarks) + pushSplineOutsideHeadSdf() with FTL length preservation.
	AetherStrandHeadSdf.cs
	AET-23
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs
	Unity C# parity mirror of headSdf.ts.
	ribbonGeometry.ts
	AET-25
	src/engine/v2/ribbonGeometry.ts
	Flip-free Parallel Transport (Bishop) frame solver + Flat2, VShape3, Curved4, and TaperedPrism3 cross-section compiler with blunt-tip support (AET-12).
	AetherStrandRibbonGeometry.cs
	AET-25
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandRibbonGeometry.cs
	Unity C# parity mirror of ribbonGeometry.ts.
	domeNormalTransfer.ts
	AET-26
	src/engine/v2/domeNormalTransfer.ts
	Smooth outer-dome dual normal transfer (60%–85% dome blend, default 0.75, optional upwardLift) packed into UV2.xy (octahedral) + front-ortho angel-ring UVs in UV2.zw.
	AetherStrandDomeNormals.cs
	AET-26
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandDomeNormals.cs
	Unity C# parity mirror of domeNormalTransfer.ts.
	

________________


2. Exact Action Checklist for Duet & Claude Code
Step A — Finish Remaining Research First (Duet)
1. Complete the remaining 3 research topics noted in the Overview doc (hats & helmets, dyes & wet hair, ray-traced hair) and publish them to Linear.
2. Update AET-30, AET-32, AET-33, and AET-34 with any concrete findings (keep all code/shader/preset specs strictly IP-free).
Step B — Wire M1 Foundation into Jxycee/AetherStrand (Claude Code)
1. Create a clean feature branch (e.g., v2/m1-mesh-compiler) and copy the 8 files above into their target paths.
2. Add a TypeScript ↔ C# Parity Test (tools/unity-parity/v2_m1_parity.test.ts + Unity EditMode test):
   * Run the same vertical-quiff spline (crossing +Y) through pushSplineOutsideHeadSdf → buildRibbonMesh (all 4 cross-section types) → applySmoothDomeDualNormals in both TS and C#.
   * Assert vertex positions, normals, tangents, UV0–UV3, and indices match within 1e-4 and validateCompiledMesh passes with zero errors.
3. Wire UV2.xy Oct-Decoded Smoothed Normal into Shaders (AET-26):
   * In both Web GLSL (hairShaders.ts) and Unity URP HLSL (AetherStrand_Hair.shader), decode UV2.xy via DecodeOctNormal(uv2.xy) (snippet included in meshSchema.ts) for diffuse / toon-ramp / GI / angel-ring lighting, while keeping geometric normal + tangent for Kajiya-Kay/Marschner specular.
   * Expose _DomeNormalBlend (0.0–1.0, default 0.75) and verify on a test undercut/quiff render that dark back/side blotches (AET-21) and vertical quiff twists disappear.
4. Build AET-27 (Universal Mesh Compiler: Guide-Shell + Canonical 2D Scalp-UV Fields) & AET-18 (Guide Curves + Modifier Stack):
   * Feed guide curves generated from Scalp-UV fields (Flow, Length, Lift, Clump/Density) directly into headSdf.ts → ribbonGeometry.ts → domeNormalTransfer.ts so hairBuilder.ts and AetherStrandMeshGenerator.cs share one universal compiler.
Step C — Update Linear Issues
* Move AET-24, AET-23, AET-25, and AET-26 to In Progress as soon as the branch starts, and mark Done once the TS + Unity EditMode parity test and headless compile gate pass.
* Do not resume bespoke tweaking on AET-6 (Undercut Fade) until AET-27 (Universal Mesh Compiler) and AET-28 (Shared Follicle/Length Mask + Dual-Tiling Scalp Shader) are landed.