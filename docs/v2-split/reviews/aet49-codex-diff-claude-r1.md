# AET-49 Codex lane (items 1, 4, 5, 6): Claude diff review, round 1

Diff: codex-lane working tree on e7f2015 (2026-11-30), 7 files, +339/-76. Reviewed by Claude; Unity check run by Claude.

- **Item 1, thin guide bands (`findBridsonSeeds`, `findSeedInFieldCell`, midpoint fallback).** Runs only when the area grid finds
  nothing (`area > 0` returns early) or Bridson returns no roots, so the shipped preset takes the old path (Codex: same hashes,
  256 roots / 1155 cards). The per-cell search bounds both threshold contours linearly per row and probes the rows where the
  overlap can change; candidates still go through `guideRootIsValid`, so a wrong probe can only miss, not accept a bad root.
  Accepted.
- **Item 4, paint edge ramp (`HairlineEdgeWeight`).** Mask 0 returns 0 explicitly, the ramp ends are clipped to [0, 1] instead
  of the 0.002 / +0.005 floors, and a zero-width ramp becomes a step at `_FollicleEdge`. Bare scalp stays bare; full mask
  reaches 1 with an inward edge. Accepted after the Unity coverage check (see AET-49 comment).
- **Item 5, whorl falloff.** Explicit cubic smoothstep with 1 inside `inner`, 0 at and beyond `outer`; TS and C# match. Accepted.
- **Item 6, Bishop diagnostics.** The compiler reports the frames it meshes with (`onCardFrames` observer, `frames` passed into
  `buildRibbonMesh`), so V2LookRender and CX-3 no longer rebuild frames from a copy of the inputs that could drift (the copy
  missed the AET-46 lay-flat root normal). Accepted.

No changes requested.
