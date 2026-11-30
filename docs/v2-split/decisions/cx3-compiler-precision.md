# CX-3 compiler precision and the Bishop step

**Fix the C# compiler mirror.** On the shipped undercut, both implementations select and order the same 256 roots and emit the same topology. C# rounds preset data and intermediate geometry to binary32 at each stage. TS carries binary64 control points through the compiler and rounds segment rest lengths and mesh channels at specific storage boundaries. The current C# arithmetic does not reproduce that contract closely enough for the float32 output gate. It also puts roundoff into a finite-difference gradient before the gradient is normalized.

## Where the Bishop gap originates

The maximum occurs at zero-based **guide 162, frame 6 → 7** in both runtimes. It is a real difference between the directions being compared. Re-evaluating the C# normals with the TS dot and acos gives 47.635793°, versus the C# reported 47.635790°. At this angle the raw dot difference is about 7.86e-4, versus the existing 9.54e-7 cosine budget.

| Replay | Maximum Bishop normal step | What changed |
|---|---:|---|
| Shipped TS compiler | 47.696723309° | Full TS input and arithmetic |
| Shipped C# mirror | 47.635790000° | Full C# input and arithmetic |
| TS Bishop on C# final curves | 47.635793522° | Use the exact binary32 C# control points and root normals, then recompute point-scalp normals and frames in TS |
| TS SDF and Bishop on the C# pre-SDF shell curves | 47.699429269° | Hold the upstream C# points fixed and replace their SDF push-out with TS |
| C# with only the SDF gradient evaluated in binary64 | 47.695484000° | Promote the six distance probes, their subtraction and gradient normalization. Leave the distance used for the margin, the gradient output and point updates in binary32 |

In `AetherStrandHeadSdf.Eval`, C# forms `p ± 1e-4` in binary32 and evaluates the ellipsoid and capsule union in binary32 at both probe points. Subtraction exposes those rounded values in a small difference. Normalizing that difference converts probe error into a directional error. Each push moves along that direction and the Follow-The-Leader pass propagates shifted points downstream. With the same C# shell input, exchanging only the push-out implementation changes final points by as much as 1.004e-5 in one component across the preset, comparable to the full-compile error. The gradient-only C# experiment closes 98% of the original angle gap and still fails the existing gate.

Then `ComputeBishopFrames` normalizes short secants. In guide 162, the frame-7 secant `p[8] - p[6]` is only 0.339 mm, even though its two neighboring segments are about 3.4 mm each. The path locally doubles back. Dividing by that short length amplifies small point errors. Frame transport and scalp alignment propagate the resulting change in direction. The maximum tangent-component discrepancy occurs on a different guide, at guide 232, frame 2. Choosing a different tangent stencil or smoothing the curve would change the hairstyle and leave the earlier parity failures in place.

## How that accounts for the 45 fields

| Failing fields | Source of the discrepancy |
|---|---|
| Bridson U and position X (2) | C# rounds the scalp-field values, surface evaluation and inverse projection, weighted area and radius tuning, and the random fractions and candidate coordinates. The emitted roots retain the same correspondence on this preset. The U difference reaches 1.447e-6. With matched binary64 inputs and arithmetic it falls to 4.61e-15. Retaining only the C# input quantization while promoting the calculation gives 7.16e-8, so early binary32 arithmetic dominates the observed Bridson discrepancy. |
| Base, modified and shell-clamped points XYZ (9) | Base guides resample the fields and march in the local scalp frame. The early differences are already present before the first modifier, with 4.556e-6 in base point X. The shared modifier order and shell clamp carry those differences forward. |
| Final root UV X, root normal X/Z, clump density and point XYZ (7) | UV, normal and density carry the earlier sample and field differences. Post-SDF points include the direction error from the distance probes and the sequential length restoration, reaching 1.001e-5 in Y. |
| Bishop max step and tangent, normal and binormal XYZ (10) | The frame calculations see different control points and scalp projections. Normalization of short secants amplifies the input errors before transport. On the shared ribbon fixture, the measured frame difference stays within the budget. |
| Mesh position, normal and tangent XYZ (9) | Ribbon vertices offset each point along its normal and binormal. Inexact frame directions change the offset, the geometric normal and the flow tangent. |
| UV0 Y/Z, UV1 X, UV2 XYZW and color A (8) | UV0 Y and color A use normalized arc length. UV0 Z derives ambient AO from that coordinate. UV1 X carries root U. UV2 oct-encodes the dome/geometric normal blend and stores coordinates from the vertex position. |

## Exact change for Claude

1. **Read the original JSON as binary64 for compiler math.** In the preset loader and the compiler's working types, retain double values for centers and radii, scalp grids, shell grids, modifier parameters, and guide and ribbon controls. Parse the original values before any `float` conversion. A downstream cast from a Unity float vector to a double vector cannot recover these bits. Preserve the existing Unity-facing types where callers depend on them by converting at the boundary. Use double-precision defaults too.
2. **Carry doubles through the C# pipeline.** Use double scalars and two- and three-component double vectors through `AetherStrandScalpFields`, Bridson sampling and thinning, guide generation and modifiers, child construction, shell projection, SDF push-out, Bishop transport, ribbon profiles, arc lengths and dome calculations. Use `System.Math` for the transcendentals and explicit double vector operations in place of `Mathf` and Unity float vector operations on this path. Keep TS's expression order, constants, comparisons and RNG consumption. In the compiler RNG path, take a random fraction as `NextU32() / 4294967296.0` and form the range and index from that double. Preserve the existing float RNG entry points for other callers if needed.
3. **Preserve the existing binary32 rest-length boundary.** In `PushSplineOutside`, compute distance in double, then assign exactly once to `restLengths[i] = (float)Distance64(result[i], result[i + 1])`. Divide by the double current distance, and keep all edited points, finite-difference probes and gradients in double. TS's `Float32Array` already introduces this rounding. In a promoted C# scratch run that also widened the rest-length buffer, 10 checks still failed. Restoring just this boundary cleared them. Keep the `1e-4` probe distance, margins, iteration counts and final push unchanged.
4. **Pack when TS packs.** Write float32 position, normal, tangent, UVs and color at ribbon emission. Dome transfer should read the already packed vertex position and normal, widen those components for the calculation, and round UV2 on write. Calculate the Bishop step from the same double frames used for emission. If the public C# guides must carry Unity `Vector3` values, expose the actual internal double curves and frames to the parity harness before packing. A harness that recomputes from float32 public guide copies would measure a different tangent input.
5. **Keep the existing gate.** Run CX-3 on the original 256-card preset and on CL-1 with children. Check exact card/layer counts and indices, all per-field maxima, and the maximum Bishop step. Re-measure native Unity outputs and Tobin once the production change is in place. The offline experiment uses a math shim and does not measure Unity execution time or appearance.

## Verified change in scratch copies

I built unmodified, gradient-only and precision-promoted copies against the existing CX-3 .NET shim. The TS sources and parity comparisons were the same in each arm. For the end-to-end arm I widened the C# math, literals and config storage to double, retained `float[] restLengths`, rounded the ribbon channels at their writes, and rounded the dome UV2 write. I repeated the end-to-end experiment on the exact CL-1 coverage snapshot `5cd3a23` with the matching TS source and preset.

| Case | Checks outside tolerance | C# max Bishop step | TS max Bishop step |
|---|---:|---:|---:|
| Original undercut at `6b84e1e` | 45 | 47.635790000° | 47.696723309° |
| Gradient only in binary64 | 45 | 47.695484000° | 47.696723309° |
| Double throughout, including rest-length storage | 10 | 47.696608280° | 47.696723309° |
| Double with matched boundaries, preset quantized to binary32 before C# compile | 18 | 47.693658187° | 47.696723309° |
| **Double with matched boundaries and original JSON** | **0** | **47.696723310°** | **47.696723309°** |
| **Same fix on CL-1 coverage, 1,236 cards** | **0** | **52.422206682°** | **52.422206682°** |

With the tested fix, original post-SDF point Y differs by at most 3.36e-14, frame tangent Y by 1.09e-11, packed mesh position Z by 2.98e-8, and UV2 X by 1.19e-7. The precision change leaves the residual platform differences inside the existing budget for both tested presets.
