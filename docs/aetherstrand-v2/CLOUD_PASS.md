# AetherStrand 2.0 cloud pass (Nov 29, 2026)

Branch `v2/universal-hair-studio`, based on `claude/hybrid-phase2-unity` (Burst, comb hairline, hybrid phase 2 kept).
V1 is untouched; V2 lives beside it in `Runtime/V2`, `Editor/V2`, `Shaders/V2`, `Presets/V2` and `src/v2`.

**Nothing in C# or HLSL has been compiled.** The cloud has no Unity and no C# compiler. TypeScript was typechecked
(`tsc --strict`) and the guide sampler was smoke-tested in Node. Every Unity claim below needs the PC.

## What changed

| Area | Change |
|---|---|
| Import | 33 Drive files exported as plain text, de-escaped, committed beside V1. |
| Packaging | V2 namespaces, `AetherStrand.V2.Runtime` / `.Editor` asmdefs, package.json on Unity 6000.6 + URP 17.6.0 + Burst (unused deps dropped), shared `DeterministicRng`, duplicate types merged, CS1628 fixed, `.meta` files for every V2 asset. |
| Red-team 1 | `AetherStrandHairComponent` moved out of the editor-only file into runtime. |
| Red-team 2 / 2b | UV0 is float4 `[cardU, coordU, bakedAO, 0]`. bakedAO scales ambient only. UV1.z = shL0 and UV3.xyz = shL1 scale direct light only, so nothing is occluded twice. Unbaked meshes carry L0 = 1, L1 = 0. |
| Red-team 4 | Hat volume runs on the GPU (`AetherStrandHatVolume.hlsl`, property block). No mesh rewrite, vertex colour alpha untouched. |
| Red-team 5 | Overlay renderer lists use `UniversalForward` only (was 3 tags, up to 3 draws). |
| HairV2 shader | A2C in the depth pass at `_A2CCutoff` (0.5), core at ZTest Equal, new DepthOnly and MotionVectors passes, `_CLUSTER_LIGHT_LOOP`, soft tips in a separate Transparent material (`AetherStrand/HairV2Tips_URP`), hashed alpha labelled a degraded fallback. |
| Overlay | Fringe shadow and hair stencil use `overrideShader`, so each hair material's own `_AlphaMap` / `_A2CCutoff` shapes them (no more card rectangles). Stencil refs come from the feature settings via a render state block. |
| Compiler | Bridson variable-radius blue-noise guide roots in C# and TS (exact guide count; Node test: nearest-neighbour spacing varies 11–14% at 64–512 guides). TS honours `useCustom*`; C# already did. Tip trim plane was already wired. |
| Preset JSON | `AetherStrandPresetV2Json` loads the web tool's camelCase JSON in C# without Newtonsoft. |
| AET-36 | `AetherStrandV2HeadBinding`: V1 HeadFit bridge, root binding (triangle + barycentric), landmark residuals, penetration and temple-band stats, root drift over head turns and every blendshape, push-out backstop. Harness: `tools/parity/V2HeadBindingTest.cs`. |
| Parked | `Runtime/V2/Parked~/` (Unity ignores it): physics adapters and bone-chain generator, now capped at 16–32 driver chains. Blender extension stays parked. |
| Wording | "Bit-matched" claims now say the TS and C# mirrors agree within float32 tolerance. |

## Still open (not done in this pass)

- Inspector **Recompile** still only estimates and **Bake L1 SH** is a placeholder. Both can now call `AetherStrandPresetV2Json` + `AetherStrandUniversalCompiler.Compile`.
- The debug-mode global is set but no shader reads it.
- Vertex colour alpha is still overloaded (stiffness or width).
- Brows-through-bangs needs a custom pass on the brow shader. MetaPerson brows don't have one; use `useMaterialBrowsPass = false` (loses the brow texture) until a brow pass exists.
- V1 hair materials have no `_A2CCutoff`, so the overlay falls back to 0.5 for them.
- Scalp fade samples the follicle mask with mesh UV0, but the mask is baked in spherical scalp UV. The scalp is Lambert only.
- DFTL is managed CPU code with one collision sphere (Burst/Jobs and SDF collision later).
- Blender: UV `.zw` is lost on FBX export, and UV0 is now float4 too. Needs the sidecar or glTF.
- AET-36 assumes V2 web-bust space equals V1 web head-pivot space (V2 scalp centre y 0.445 vs V1 0.425). The Tobin run will show any offset.
- Closest-triangle queries are brute force. Fine for roots; the push-out pass over head-region vertices may take seconds. Add a BVH only if it is slow.
- The signed distance uses the face normal, so it can misreport the sign right at a sharp mesh edge.
- `src/v2/dftlSolver.ts` has one unused variable from the Drive version.

## PC checklist (in order)

1. Pull `v2/universal-hair-studio`, open in Unity 6000.6 / URP 17.6. Zero errors and zero warnings (AET-15).
2. IL2CPP rerun 6b from hybrid phase 2 (still pending).
3. Make a HairV2 core material plus a tips material on the same renderer. Frame Debugger: depth/A2C, forward core and tips draws, with depth priming on.
4. MSAA 4x + A2C against TAA/DLSS. Turn the head and check motion vectors for ghosting.
5. Overlay feature: one draw per pass; the fringe shadow follows strand shapes, not rectangles.
6. Hat on and off: the hair compresses and recovers with no mesh change.
7. Run `V2HeadBindingTest` on Tobin. Record invalid roots (must be 0), root-to-scalp min/max, landmark residuals, temple overshoot before/after, and drift max/mean. Then set the drift pass line on AET-36.
8. Front and 3/4 renders from the saved scene against the game-style reference sheet.
9. Follicle mask against the head's UV0 for the scalp fade.
10. 60 FPS gate.
11. Unpark the adapters and the Blender extension only after slices 1 and 2 pass.
