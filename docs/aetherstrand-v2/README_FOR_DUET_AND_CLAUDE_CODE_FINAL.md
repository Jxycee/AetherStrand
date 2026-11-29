AetherStrand 2.0 — Complete Handoff Package for Duet & Claude Code (FINAL)
Prepared by: Neon (4-Track Parallel Swarm Complete)
Linear Project: AetherStrand 2.0 — Universal Hair Studio (P-AET-1)
Master Blueprint: AetherStrand 2.0: Complete Vision & Architecture Blueprint
Plugin Engineering Guide: Plugin engineering: Unity 6 UPM + UI Toolkit and Blender 4.2+ Extensions
Final Hair Research (100% Complete): Hair research: hats and helmets, dyes and wet hair, and ray-traced hair


All hair research topics in Linear are now 100% complete (including hats/helmets, dyes/wet hair, ray-traced hair, procedural architecture/licensing, and Unity 6 UPM + Blender 4.2+ Extensions). No research blockers remain before coding.


________________


1. Complete File Manifest in Google Drive (Sleeping Calamity / AetherStrand 2.0/)
All 19 code/shader/preset files are 100% clean-room, IP-free, and deterministic. TypeScript (Web) and Unity C# / URP HLSL mirror each other within float32 tolerance (not bit for bit; see CLOUD_PASS.md):
Milestone M1 — Universal Mesh Compiler & Core Geometry (AET-24, AET-23, AET-25, AET-26, AET-27, AET-18)
Drive File
	Issue
	Target Repo Path (Jxycee/AetherStrand)
	meshSchema.ts
	AET-24
	src/engine/v2/meshSchema.ts
	AetherStrandMeshSchema.cs
	AET-24
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandMeshSchema.cs
	headSdf.ts
	AET-23
	src/engine/v2/headSdf.ts
	AetherStrandHeadSdf.cs
	AET-23
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandHeadSdf.cs
	ribbonGeometry.ts
	AET-25
	src/engine/v2/ribbonGeometry.ts
	AetherStrandRibbonGeometry.cs
	AET-25
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandRibbonGeometry.cs
	domeNormalTransfer.ts
	AET-26
	src/engine/v2/domeNormalTransfer.ts
	AetherStrandDomeNormals.cs
	AET-26
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandDomeNormals.cs
	scalpFields.ts
	AET-27
	src/engine/v2/scalpFields.ts
	AetherStrandScalpFields.cs
	AET-27
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpFields.cs
	universalCompiler.ts
	AET-27, AET-18
	src/engine/v2/universalCompiler.ts
	AetherStrandUniversalCompiler.cs
	AET-27, AET-18
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandUniversalCompiler.cs
	undercutFadeV2Preset.json
	AET-27
	src/presets/v2/undercutFadeV2Preset.json
	m1_undercut_v2_verification.png
	AET-27
	4-view verification render (Front, Side, Back, 3/4)
	Milestone M2 — Short Hair, Fades, Hairlines & Scalp Shader (AET-28, AET-7)
Drive File
	Issue
	Target Repo Path (Jxycee/AetherStrand)
	scalpSampler.ts
	AET-28, AET-7
	src/engine/v2/scalpSampler.ts
	AetherStrandScalpSampler.cs
	AET-28, AET-7
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandScalpSampler.cs
	AetherStrand_ScalpFadeV2_URP.shader
	AET-28
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/Shaders/AetherStrand_ScalpFadeV2_URP.shader
	scalpFadeV2.glsl.ts
	AET-28
	src/engine/v2/scalpFadeV2.glsl.ts
	m2_bluenoise_hairline_diagnostic.png
	AET-28, AET-7
	Uniform grid vs. Blue-noise + ear-anchored sideburns diagnostic plot
	Milestone M3 — URP Hybrid Rendering & Realistic-Anime Shading (AET-29, AET-30)
Drive File
	Issue
	Target Repo Path (Jxycee/AetherStrand)
	AetherStrand_HairV2_URP.shader
	AET-29, AET-30
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/Shaders/AetherStrand_HairV2_URP.shader
	Milestone M5 — Physics (AET-20)
Drive File
	Issue
	Target Repo Path (Jxycee/AetherStrand)
	dftlSolver.ts
	AET-20
	src/engine/v2/dftlSolver.ts
	AetherStrandDftlSolver.cs
	AET-20
	unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/AetherStrandDftlSolver.cs
	m3_m5_verification.png
	AET-30, AET-20
	120-frame DFTL stability + realistic-anime shading response plot
	

________________


2. Exact Action Checklist for Duet & Claude Code
1. Create branch v2/universal-hair-studio in Jxycee/AetherStrand and copy all 19 code/shader/preset files from Drive AetherStrand 2.0/ into the exact target paths above.
2. Run Web TS + Unity 6000.6 headless -batchmode compile & EditMode/PlayMode parity tests:
   * Compile undercutFadeV2Preset.json in both TS and C#, asserting < 1e-4 vertex/UV delta, zero NaNs, zero Head SDF penetrations, and flip-free Bishop frames.
   * Verify AetherStrand_HairV2_URP.shader and AetherStrand_ScalpFadeV2_URP.shader compile cleanly in URP 17.6 Forward+ with SRP Batcher active.
   * Verify AetherStrandDftlSolver passes 120-frame zero-stretch / zero-sag stability in PlayMode.
   * Render Tobin preview checks verifying dark back/side blotches (AET-21), steep forehead height (AET-22), sideburn ear anchoring (AET-7), and hairline/fade visibility (AET-8, AET-9).
3. Update Linear (P-AET-1):
   * Mark AET-24, AET-23, AET-25, AET-26, AET-27, AET-18, AET-28, AET-7, AET-29, AET-30, and AET-20 Done once tests and renders pass.
   * Next remaining build items:
      * M3: AET-31 (URP Renderer Features: hair-on-face fringe shadow & brows-through-bangs), AET-32 (8-channel 2048² card atlas baker + LODs), AET-33 (offline L1 SH self-shadow baker).
      * M4: Re-author core styles as V2 data presets (AET-6, AET-10–AET-15, AET-21, AET-22).
      * M5: AET-34 (bone-chain generator + Dynamic Bone / Magica Cloth 2 / VRM adapters + hat exclusion volumes).
      * M6: AET-19 + AET-35 (Unity 6 UPM + UI Toolkit + SceneView Overlays + Blender 4.2+ Extension, following the new Plugin Engineering Guide in Linear).