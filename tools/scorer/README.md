# V2 scorer

Run from a checkout or the generated bundle with **Node 22.15 or newer in the Node 22/24 release lines**. No npm install is needed. The built-in TypeScript transform and synchronous module hooks were introduced in Node 22.13 and 22.15 respectively. Node 26 removed the transform mode this source needs. The launcher preserves the existing compiler sources, resolving extensionless imports and removing imports of erased interfaces.

```powershell
node tools/scorer/run.mjs score --out work/scorer/current
node tools/scorer/run.mjs hash
node tools/scorer/run.mjs check
node tools/scorer/run.mjs test
node tools/scorer/run.mjs bundle --out work/scorer/bundle
node tools/scorer/run.mjs history --out work/scorer/history
```

`score` prints exactly one JSON line with `total`, `perStyle`, `terms`, `guards` and `evaluatorHash`. It also writes `score.json`, `timings.json` and four overlays per view, style and seed. Timings are separate from the deterministic score payload. Both bounded production terms and unclamped diagnostics are reported. Detail terms are disabled below the frozen 150-pixel floor. Guards retain their Stop 2 limits and reasons. Views are equal, three seeds use mean minus population spread, and the training total is their harmonic mean.

The bundle includes an explicit SHA256 file list, enforces 200 files / 8 MiB each / 32 MiB total, and copies the editable TypeScript compiler and the frozen evaluator/data without npm dependencies. Its manifest does not designate a held-out preset.

`reference-roles.json` records Jaycee's new references without changing the two frozen training styles. The mullet is the next training style after Stop 3. The two layered-fringe held-out sheets live in ignored private input storage under `work/scorer/private-held-out/`, are verified against fixed digests, and are excluded from Git and the search bundle. Only their digests travel with it. The frozen evaluator must have the private images and a supplied held-out preset before candidate/search mode is enabled. No preset or anchors for either new style are invented by this delivery.

## Candidate evaluation

Jaycee requires a supplied frozen held-out preset **before any search run**. Until one is supplied, ordinary baseline validation reports `searchReady: false`, and candidate/search mode fails. The held-out preset is hashed and protected, and is not a training style. Keep that input outside the agent-visible search bundle. This step does not invent a third reference or claim a held-out quality check.

Run the **frozen evaluator's launcher** with the separate candidate checkout. Pin the hash outside the candidate:

```powershell
node tools/scorer/run.mjs hash --held-out C:/private/held-out.json
node tools/scorer/run.mjs score --held-out C:/private/held-out.json --candidate-root C:/candidate --expected-hash HASH --out work/scorer/candidate
```

The evaluator compares the candidate's protected files and complete protected directory inventories with its frozen copies before loading candidate code. Modified, missing and added evaluator files, references, shared scoring helpers, atlas or an in-repository held-out preset are rejected. The hash includes the scorer, reference assets, anchors, cameras, head exports, atlas, frozen scoring dependencies and supplied held-out bytes. It is checked again after evaluation. Only the compiler entry and its dependencies load from the candidate; scoring helpers and references load from the frozen evaluator. Compiler runtime identity reads (`presetId`, `displayName`, including bracket/destructuring forms) and known style identity literals are conservatively rejected. Training presets remain candidate inputs. Source-policy validation supplements the frozen evaluator boundary; it is not an operating-system sandbox for arbitrary hostile code.

## Historical captures

`history-cases.json` identifies the pushed comparisons before scoring. Copy each original manifest and its masks under `work/scorer/stop3/history-inputs/TAG/`. The command reports ranking order with the current frozen Outline metric, never the old numeric values. Missing captures and incompatible/missing configuration metadata are listed. Legacy archived masks can be shown as labelled ranking diagnostics, but are not admitted as calibrated atlas-1 / MSAA-1 captures. Capture metadata is never synthesized or rewritten.

The scorer supplements the Unity and visual checks. A score does not mark the look complete. No Qualia run is authorized by this tool.
