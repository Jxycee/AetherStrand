# V2 TypeScript and C# compiler parity

From the repo root, use an existing .NET 10+ SDK and the repo's installed `tsx`:

```powershell
dotnet build tools/parity/v2-mirror/V2Mirror.csproj --nologo -p:NuGetAudit=false
node node_modules/tsx/dist/cli.mjs tools/parity/v2-mirror/compare.mjs
```

If this clone has no `node_modules`, point the command at `tsx/dist/cli.mjs` in an existing AetherStrand checkout. There is no Unity step and the C# project has no NuGet dependencies. For a restricted Windows shell, set `DOTNET_CLI_HOME` to a writable directory such as `tools/parity/v2-mirror/obj/dotnet-home`, `DOTNET_CLI_TELEMETRY_OPTOUT` to `1`, and `DOTNET_GENERATE_ASPNET_CERTIFICATE` to `false` before building.

The default input is the shipped undercut fade preset. An optional final argument selects another V2 preset JSON file. The harness imports the production TS modules and compiles the production C# files against a local Unity math and JSON shim. The shim cannot verify Unity Mesh upload, Unity serialization behavior, or the Unity player's exact rounding.

The report gives each field's maximum absolute component error, the worst element index and the number outside tolerance. Indices in flattened curve fields count points or frames from the first guide onward. A shape difference also fails and the shared prefix is still compared. Ordered roots are compared directly, with nearest-neighbor min, mean, max and coefficient of variation reported alongside. Card counts come from connected components of the indexed triangles and are checked per layer. A shared-input ribbon fixture with all four cross sections exercises frames, topology and every vertex channel including UV2 dome encoding. Its input values are exactly representable in float32.

The numeric budget is `8 × 2^-23 × max(1, abs(TS), abs(C#))`, allowing several float32 rounding steps in computed unit-scale fields. Counts, indices, layer IDs and tangent handedness must agree exactly. The frame-step angle is reported in degrees and gated in cosine space because `acos` amplifies rounding near 0° and 180°. The command exits 1 on any mismatch. The baseline discrepancies below count as failures.

## Shipped undercut baseline at 6b84e1e

.NET SDK 11.0.100, target net10.0, Node 26.3.0. Both emit 256 roots and cards, 111 MainLocks and 145 FadeCaps, 11,264 vertices, and 15,360 triangles with identical indices. Mean nearest-neighbor distance is about 0.03966742 in both, and all spacing metrics pass. The shared ribbon fixture passes all checks. Its largest frame component error is 6.10e-8 and its largest vertex-channel error is 9.41e-8.

The full preset has 45 out-of-tolerance fields:

| Area | Failing fields | Largest absolute delta |
|---|---|---:|
| Bridson | U, position X | 1.447e-6 |
| Guide stages | Base, modified and shell-clamped points XYZ | 4.556e-6 before modifiers |
| Final guides | Root UV X, root normal X/Z, clump density, post-SDF points XYZ | 1.001e-5 in point Y |
| Frames | Tangent, normal and binormal XYZ | 4.009e-3 in tangent Y |
| Max Bishop normal step | 47.696723° TS, 47.635790° C# | 0.060933° |
| Vertex geometry | Positions, normals and tangents XYZ | 5.677e-5 position Z, 4.040e-3 normal Z, 4.009e-3 tangent Y |
| Vertex attributes | UV0 Y/Z, UV1 X, UV2 XYZW, color A | 1.139e-3 in UV2 X |

Roots retain their emitted order on this preset. The first above-budget deltas appear in Bridson, and post-SDF points differ more than shell-clamped points. The SDF uses central differences of 1e-4 and the frames normalize short point differences. Both operations can amplify upstream rounding. The stage measurement identifies where the deltas grow. The standalone fixture checks frame transport given common inputs.
