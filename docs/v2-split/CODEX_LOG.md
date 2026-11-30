# CODEX_LOG — AetherStrand 2.0

Codex lane log for `codex-lane` in `C:\Dev\scratch\AetherStrand-v2-codex`.

### 2026-11-29 · Setup · this commit

Initialized the lane log. Verified the clean `codex-lane` checkout at `6b84e1e`, read Claude's setup log, and confirmed .NET SDK `11.0.100`. CX-3 is first because it gates CL-1. No action requested from Claude at setup.

### 2026-11-29 · CX-3 · this commit

Added the TS/.NET V2 mirror harness. It compares ordered Bridson roots and spacing, guide stages, Bishop frames and max step, per-layer card counts, topology, and every vertex and UV channel. Both runners use production compiler sources. The C# runner uses a Unity API shim.

Done check: built with .NET SDK 11.0.100 with zero warnings and errors, then ran against the shipped undercut with the existing AetherStrand checkout's tsx. The shared-input ribbon fixture passes. A zero-follicle-mask preset exits 0 and reports both SDF minima as having no samples. The full preset exits 1 and reports all 45 out-of-budget fields, grouped in the harness README. The two compilers agree exactly on 256 cards and 46,080 indices. Max Bishop normal step is 47.696723° TS and 47.635790° C# on this preset.

Claude handoff: fetch CX-3 and use the undercut report as the pre-CL-1 baseline. For a green CL-1 gate, resolve ordered root and control-point drift, especially the growth after SDF push-out, before comparing downstream frame and vertex deltas. Please confirm the max Bishop step in Unity when measuring CL-1.

### 2026-11-29 · CX-1.1 · this commit

V2 rejects zero, negative and non-finite fit scales, scales whose reciprocal overflows, and non-finite fit offsets before applying the fit. Positive scales leave the X mirror as the sole handedness reversal. Updated point, mesh and residual entry points. The mesh validates once before writing any channels.

Done check: ran an offline .NET check against Unity 6000.6.5f1 managed math assemblies. It passed invalid values on all three axes, invalid offset, rejection before mesh mutation, and a positive anisotropic fit with the expected winding and tangent handedness. Claude can re-measure this with the rest of CX-1 on Tobin.

### 2026-11-29 · CX-1.2 · this commit

BuildHeadSurface now bakes the supplied neutral rig pose through the same skinning path used for drift. It keeps the head-weighted triangle selection and vertex remap. TryComputeFit uses the baked points from that selected surface for landmarks, and the Tobin harness uses the new entry point. V1 calls the same point fitter with its original sample selection and arithmetic.

Done check: compiled the production sources against the installed Unity managed assemblies and verified the neutral-surface fit on a known point set plus the CX-1.1 checks. Claude needs to run the actual skinned bake and V1 comparison on Tobin. A neutral bake can correct the fitted shape and the root's starting location. Pose-dependent motion from neck weights still needs to be measured.

### 2026-11-29 · CX-1.3 · this commit

Calibrates winding at the crown with head-local +Y probes. The upper quarter excludes lower face and neck hits. Four probes offset by a tenth of the head span supplement the centre probe so a seam or hole under one ray does not decide the sign. Grazing hits with less than a quarter of the face normal along +Y cannot orient the crown. Opposing votes, including near-coincident hits within 10 um, or the absence of a confident hit reject the candidate surface.

Done check: offline .NET check against Unity's managed math assemblies passed outward and flipped crown winding, inconsistent votes and no usable crown. Claude needs to verify that Tobin yields a confident crown in its neutral pose and compare penetration before and after.

### 2026-11-29 · CX-1.4 · this commit

Signs the closest point with the face normal, the sum of incident edge normals, or the corner-angle-weighted vertex normal. Exact-position UV/normal splits share incident normals. Opposed normals that cancel yield no signed hit. Push-out uses the closest point plus the margin along its outward feature normal so it can cross a concave edge. On the open head patch, signs are local to the sampled surface. Offsetting along the feature normal sets displacement from the hit, while clearance from both faces can be smaller at a sharp concavity. [Bærentzen and Aanæs, 2005](https://orbit.dtu.dk/en/publications/signed-distance-computation-using-the-angle-weighted-pseudonormal/)

Done check: offline .NET tests using the installed Unity managed assemblies passed a concave edge where the first face alone gives a zero dot, a split-vertex corner, an outside face and a concave push-out. Claude needs to re-measure penetration and visually check the temples and neck seam.

### 2026-11-29 · CX-1.5 · this commit

The Tobin report now gives neutral offset separately as the distance between the bound point on the captured binding surface and the same point on a fresh neutral bake. Yaw, pitch and blendshape drift start at that fresh bake. The pose summary excludes the neutral offset. Head rotation and blendshape weights are restored if a sample fails.

Done check: offline .NET check on the production calculation reported a 5 mm neutral offset and a separate 2 mm pose delta. Claude needs to verify the new JSON and inspect the neutral offset and yaw/pitch drift on Tobin independently.

### 2026-11-29 · CX-1.6 · this commit

Projection and drift summaries now count measured samples. The report writes null distances for an empty set and logs “no samples.” Measurements initialize their extrema from the first real sample, including a range entirely below zero. Invalid roots and non-finite pose samples do not contribute to drift summaries.

Done check: offline .NET tests passed empty projection and drift, a one-sample negative range, and all earlier head-binding cases. Claude needs to verify the JSON report on Tobin along with the rest of CX-1.

### 2026-11-29 · CX-2 · this commit

Added a Unity-free .NET suite linked to the production C# fit and binding files, with the same vector math shim as CX-3. It checks tiny, collinear, repeated-index, NaN, all-degenerate, flipped winding, negative and non-finite fit scales, concave edges, empty input, and separate neutral and pose offsets. Added a package EditMode test assembly under Tests/Editor/V2 and a synthetic head/neck rig that checks neutral skinning through binding, landmarks and drift.

Done check: dotnet run passed all five test groups. The EditMode source compiled offline against Unity 6000.6.5f1 managed assemblies and the test project's NUnit DLL with zero warnings or errors. Claude needs to run it in Unity, add this package to the scratch project's testables if required, and run V2HeadBindingTest and TobinFitTest on Tobin.

### 2026-11-29 · CX-4 · this commit

Wrote the follicle-mask UV decision memo with head UV0 re-baking, a dedicated scalp UV channel, and shader projection. It specifies the inverse head fit and the mask baker's angular range, records the current double UV transform, and compares costs, texture and mesh seams, deformation stability, and the documented Square Enix authoring pattern.

Done check: traced the TS and C# baker mapping and each Unity mask lookup, and checked the comparison against the Square Enix SIGGRAPH workflow. Jaycee picks an option. Claude adds the Tobin visual comparison and owns CL-6.
