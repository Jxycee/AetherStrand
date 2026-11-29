START HERE — AetherStrand 2.0 Master Handoff & Sunday Playbook (Duet & Claude Code)
Status: All hair research in Linear is 100% complete (13 docs). All clean-room V2 code, shaders, configs, and verification renders across M1, M2, M3, M5, and M6 (33 files + 3 PNGs; the original note said 32) are uploaded in this Google Drive folder (Sleeping Calamity / AetherStrand 2.0/).
Linear Project: AetherStrand 2.0 — Universal Hair Studio (P-AET-1)
Mandatory Audit File: Read REDTEAM_AUDIT_AND_FIXES.md in this folder before writing code.


________________


0. Repository & Branch Strategy (Read First)
* Stay in the existing repository (Jxycee/AetherStrand) on a fresh feature branch named v2/universal-hair-studio — do NOT create a new repository.
* Place all new V2 modules side-by-side under src/engine/v2/ (Web, parked until Slices 1–3 pass in Unity) and unity-plugin/com.aetherstrand.sculptedhair/Runtime/V2/ (plus Runtime/Shaders/ and Editor/), keeping V1 intact until V2 passes visual parity.
* Reason: Slice 1 immediately reuses existing AetherStrandHeadFit, AET-16 baked strand-card textures, and the Tobin test harness in Jxycee/AetherStrand without breaking V1 or GitHub/Linear history.
* Once Slices 1–3 pass on Tobin and M4 presets replace legacy archetypes, retire/archive V1 and cut the clean com.aetherstrand.hairstudio UPM release directly from Jxycee/AetherStrand.


1. Council Verdict (DO NOT DO A 32-FILE BIG-BANG DROP)
A 3-seat Council (Architect, Skeptic, Pragmatist) + /redteam forensic audit reviewed the entire V2 handoff package. The long-term architecture is validated, but wiring all 32 uncompiled files into one branch on Sunday is a quota trap.


Follow the 3-Slice Unity 6000.6 URP Playbook on Tobin below. Resolve /redteam bugs strictly as each slice enters the repo, and leave deferred items parked in Drive until Slices 1–2 produce real, verified GPU renders on Tobin.


________________


2. Three-Slice Sunday Integration Plan (Unity 6000.6 / URP 17.6 Forward+)
Slice 1 — UPM Skeleton, Bare-Metal M1 Mesh & Tobin Head Fit (Prove Geometry First)
* Files to wire from Drive:
   * package.json, AetherStrandMeshSchema.cs (AET-24), AetherStrandHeadSdf.cs (AET-23), AetherStrandRibbonGeometry.cs (AET-25), AetherStrandDomeNormals.cs (AET-26), AetherStrandScalpFields.cs (AET-27), AetherStrandUniversalCompiler.cs (AET-27, AET-18), undercutFadeV2Preset.json, and AetherStrand_HairV2_URP.shader (Approximate mode only to start, using existing AET-16 baked strand-card alpha textures).
* Mandatory fixes in Slice 1 (from REDTEAM_AUDIT_AND_FIXES.md):
   1. Standardize C# namespaces to AetherStrand.V2{,.Rendering,.Physics,.Editor} with clean .asmdef split.
   2. Split AetherStrandHairComponent + IAetherStrandStudioTarget out of AetherStrandHairInspector.cs into Runtime/V2/AetherStrandHairComponent.cs (never keep a MonoBehaviour in Editor/).
   3. Initialize unbaked UV3.xyz = (0, 0, 0) (neutral L1) in AetherStrandRibbonGeometry.cs (not (1, 1, 1)).
   4. Bridge AetherStrandHeadFit / barycentric scalp-cap projection onto Tobin's real MetaPerson head mesh so roots snap to Tobin's skull and ears instead of floating on hardcoded web-bust ellipsoids.
* Pass/Fail Gate: Zero Unity -batchmode compile/.asmdef errors; Tobin renders the undercut in Unity URP with flip-free Bishop normals, zero skull clipping, and verified UV0–UV3.
* Rollback: If MetaPerson head-space alignment or snapping breaks, freeze at Slice 1—do not pull M2/M3 until Tobin's silhouette sits flush on the skull.
Slice 2 — 80% Visual Payoff (Short-Hair Fade, Fixed L1 SH & Anime Overlay)
* Files to wire from Drive:
   * AetherStrandScalpSampler.cs (AET-28, AET-7), AetherStrand_ScalpFadeV2_URP.shader (AET-28), AetherStrandL1ShBaker.cs (AET-33), AetherStrandAnimeOverlayFeature.cs & AetherStrand_FringeShadowAndBrows.shader (AET-31).
* Mandatory fixes in Slice 2 (from REDTEAM_AUDIT_AND_FIXES.md):
   1. Fix AetherStrand_HairV2_URP.shader (L490–L492, L520) L1 SH evaluation to saturate(IN.uv1.z + dot(IN.uv3.xyz, normalize(lightDir))) so unoccluded vertices stay 1.0 instead of darkening by 50%.
   2. Restrict AetherStrandAnimeOverlayFeature.cs (L172–L176) override stencil draws to a single UniversalForward tag so 3-pass hair never triple-draws.
* Pass/Fail Gate: Tobin at the 0.4–0.5 realistic-anime home dial shows smooth dual-tiling fade blending, ear-anchored sideburns, soft forehead fringe shadows, brows-through-bangs with angle fade, and zero triple-draw spikes in URP Frame Debugger.
* Rollback: If RecordRenderGraph glitches in Forward+, toggle the Renderer Feature off and ship A2C + L1 SH + scalp fade first.
Slice 3 — Live Motion & Unity 6 UI Toolkit Studio
* Files to wire from Drive:
   * AetherStrandDftlSolver.cs (AET-20), AetherStrandHatVolume.cs (AET-34), AetherStrandHairInspector.cs & AetherStrandStudioOverlay.cs (AET-35).
* Mandatory fix in Slice 3 (from REDTEAM_AUDIT_AND_FIXES.md):
   1. Move AetherStrandHatVolume masking to vertex-shader uniforms (_HatVolumeCenter/_Axis/_Params) instead of overwriting mesh.colors alpha.
* Pass/Fail Gate: Stable 60 FPS turnaround sim (120-frame zero-stretch/zero-sag PlayMode test) and live Inspector/SceneView Overlay recompiles cleanly.


________________


3. Leave Parked in Drive Until Slices 1–3 Pass on Tobin
Do not spend Sunday quota wiring these until Tobin's Unity renders pass Slice 1–3:


* TypeScript Web Mirror (meshSchema.ts, headSdf.ts, ribbonGeometry.ts, domeNormalTransfer.ts, scalpFields.ts, universalCompiler.ts, scalpSampler.ts, scalpFadeV2.glsl.ts, l1ShShadowBaker.ts, dftlSolver.ts, hatExclusionVolume.ts) — wire only after C# math & visual look are locked in Unity so you never fix the same bug twice.
* Blender 4.2+ Extension (blender_manifest.toml, aetherstrand_blender_extension.py) — fix the .zw companion UV packing (REDTEAM_AUDIT_AND_FIXES.md #3) when wiring M6.
* Physics Ecosystem Adapters (AetherStrandBoneChainGenerator.cs, AetherStrandPhysicsAdapters.cs) — wire after built-in DFTL passes.
* Remaining Unbuilt Backlog: AET-32 (8-channel 2048² atlas baker + consistent LODs — build right before full M4 style preset sculpting), M4 style presets (AET-6, AET-10–AET-15, AET-21, AET-22), and AET-19 (web brush grooming).


________________


4. Linear Updates
Mark each issue Done only after its slice passes Unity -batchmode compile, parity/PlayMode tests, and real GPU render verification on Tobin.