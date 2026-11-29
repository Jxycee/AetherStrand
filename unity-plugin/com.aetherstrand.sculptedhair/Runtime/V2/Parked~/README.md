# Parked V2 code (not compiled)

Unity skips folders whose names end in `~`, so nothing here is compiled or shipped.

- `AetherStrandPhysicsAdapters.cs` and `AetherStrandBoneChainGenerator.cs`: M5 adapters (Dynamic Bone,
  Magica Cloth 2, VRM spring bones), AET-34. Parked by Jaycee on Nov 29 until Slices 1 and 2 pass on the PC.
  The bone-chain generator now drives 16-32 chains (`BoneChainConfig.MaxChains`, default 24) picked by
  farthest-point sampling, not one chain per guide (up to 256, about 1,500 bones).
- To un-park: move the files back to `Runtime/V2/`, then fix the open review items first (adapters allocate
  AnimationCurves and use reflection every LateUpdate; VRM10 joints are not registered with Vrm10Instance;
  check Magica `clothType` 0 is BoneCloth).

The Blender extension in `tools/blender/v2-extension/` is parked too (AET-35). It must stay a separate GPL
download, and its UV `.zw` loss (red-team fix 3) is still open: see `docs/aetherstrand-v2/CLOUD_PASS.md`.
