# V2 head-binding tests

Run the Unity-free suite from the repo root with an existing .NET 10+ SDK.

```powershell
dotnet run --project tools/v2-math-tests/V2MathTests.csproj -p:NuGetAudit=false
```

The suite links the production fit, binding and vertex-schema sources. It uses the parity harness math shim. Unity-native methods throw when called by this suite. It covers triangle degeneracy, winding, fit rejection and handedness, concave closest features and push-out, signed ranges, empty samples, separate neutral and pose offsets, and per-triangle bone weights.

The Unity EditMode test is in the package's `Tests/Editor/V2` assembly. Enable the embedded package in the Unity project's `testables` list if needed and run `AetherStrand.V2.Editor.Tests.NeutralHeadBindingTests`. The test uses a synthetic head and neck rig with a known 10 mm neutral skinning offset. Run the separate `V2HeadBindingTest` and `TobinFitTest` for real-rig measurements.
