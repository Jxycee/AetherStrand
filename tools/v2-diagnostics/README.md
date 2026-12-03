# Collision diagnostics (outside the frozen scorer)

Run from the repository root. `node --import tsx` works for these TS tools; the frozen scorer launcher requires **Node 22 or 24**, not Node 26. No tool here changes scorer source, guards, anchors, or reference images.

```powershell
# Recreate the four original inputs from e9b37ce and verify every LOD/channel.
node --jitless --import tsx tools/v2-diagnostics/compatibility.ts verify
node --import tsx tools/v2-diagnostics/collisionAudit.ts work/guide-m1/audit-before.json --before
node --import tsx tools/v2-diagnostics/collisionAudit.ts work/guide-m1/audit-after.json
node --import tsx tools/v2-diagnostics/scoreCollision.ts work/guide-m1/score-before --before
node --import tsx tools/v2-diagnostics/scoreCollision.ts work/guide-m1/score-after
node --import tsx --test src/v2/realHead.test.ts tools/v2-diagnostics/headMesh.test.ts
```

The audit uses the frozen head fit and proximity predicates. The JSON includes every kind × region combination, kind/region totals, compiler-clear counts, inside depth percentiles, and the worst frame transition. The accompanying Markdown is generated automatically. Kind membership uses actual compiler collections: `parentIndex >= 0` alone does **not** identify a child card. Regions are reporting bands, never compilation rules.

`scoreCollision.ts` calls the untouched evaluator at seed offsets 0/1/2. It adds undercutLocks as a diagnostic using the frozen fade anchors; locks has no official style-list entry. Official style scoring should also use the frozen launcher under Node 22/24:

```powershell
node tools/scorer/run.mjs score --out work/guide-m1/frozen-after
```

For a true before run use a clean e9b37ce worktree, with output under **that** worktree's `work/`. Do not change the launcher's output policy to write across worktrees. The recorded official output and evaluator hashes are archived in `docs/v2-split/reviews/real-head-collision/`.

## Bake any head

```powershell
node --import tsx tools/v2-diagnostics/bakeRealHead.ts --mesh neutral-head.obj --capture unity-head.bin --preset my-preset.json
# Rebind an existing payload. --base can instead name an unbaked input.
node --import tsx tools/v2-diagnostics/bakeRealHead.ts --mesh next-head.obj --capture next-head.bin --preset my-preset.json --replace
```

Input OBJ vertices must be in neutral head-bone coordinates, in the same metric as Unity's capture. Faces support slash and negative indices. Triangulate complex concave input polygons before export; ordinary input polygons use fan triangulation. Collision boundary loops are independently ear-clipped, including concave loops. Invalid branching or unsealable boundaries are rejected rather than silently choosing an avatar-specific patch. Render geometry is not changed.

`--capture` reads the Unity export's original fit samples and winding. `--fit fit.json` accepts the scorer `HeadFit` object; `--winding 1|-1` controls orientation without a capture. With neither, the fit is computed from the OBJ vertices, which is appropriate only when those vertices are the intended fit sample set. Fit samples and render vertices are not assumed interchangeable. Positive finite fit scales are required.

Defaults: `--cell 0.012 --band 0.06`; quantization is 0.00001. The baker rejects a band too narrow for interpolation error plus the preset's collision margin. There is no style-specific path. It writes sparse grid data and exact source geometry, sets `useCustomRealHead: true`, and emits bake metadata under `work/guide-m1/`. Explicit `useCustomRealHead: false` disables the entire block. Do not mutate a loaded block in place: runtime BVH and dense-grid caches are keyed by object identity. Rebinding creates a new payload.

## Parity and native checks

```powershell
dotnet build tools/parity/v2-mirror/V2Mirror.csproj
node --import tsx tools/parity/v2-mirror/compare.mjs unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/undercutLocksV2Preset.json
```

Repeat parity for fade and hime. The shared fixture exercises the grid, exact source query, projector and disabled-block behavior. `legacyMirror` can point `RuntimeSources` at baseline or current C# source and hash all nine mesh channels of all five LODs. Preserve the expected legacy TS fixture rather than recording a new expectation to make a failure pass.

Native captures use `tools/v2-split/run-unity-jobs.ps1` with its snapshot/approval/restore mechanism; `V2RealHeadJsonCheck.cs` is a Unity Editor entry point for native JsonUtility behavior. Read the runner's job/rig manifest and use a new job/output name for each source version. Never run two checks that write to the same output path. Capture metadata records source tree and rig hashes.

`makeCollisionSheets.ps1` assembles original 512×512 before/after images without resampling, adding labels outside the captures. Its paths are configurable. `writeCollisionReport.py` packages this milestone's fixed evidence; it requires the recorded native and scorer artifacts under `work/guide-m1/final-verification/` and the baseline worktree. It is a report packager, not a replacement acceptance test.
