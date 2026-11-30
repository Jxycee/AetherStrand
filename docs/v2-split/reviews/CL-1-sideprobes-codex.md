# CL-1 InnerMass side probes at fixed distances (f69a1d0) — Codex review

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit f69a1d0` (2026-11-30). Raw output, unedited except console encoding repaired.

The new probe spacing can let InnerMass cross fade strips that the parent compiler respected. A missing width also turns a quick validation failure into a long scan.

Full review comments:

- [P2] Check for InnerMass zone exits between probes — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1161-1164
  A fade strip can fall entirely between probes, so the search accepts a width that crosses it. With the undercut preset, a follicle mask of `1`, lengths of `0.12` except `0.07` in the first column, and `widthScale=21`, the new coarse probes let an edge vertex land at a sampled length of `0.0739`, below the `0.085` threshold; the parent stopped at the boundary. The fixed fine probes can also miss a strip: with a first-column length of `0.0849` and `widthScale=1.5`, an edge vertex moves `0.027` preset units past the parent's cap. Keep the search bounded, but check the intervals between probes for zone exits in both compilers ([CL-1 mirror requirement](docs/v2-split/PLAN.md#L60)).

- [P3] Reject non-finite InnerMass widths before marching — C:/Dev/scratch/AetherStrand-v2/src/v2/universalCompiler.ts:1160-1162
  When a custom JSON preset enables InnerMass but omits `innerMass.widthScale`, the TypeScript compiler computes `half` as `NaN`. The new `t >= half` check never succeeds, so on an all-main scalp the loop keeps probing until `t` overflows. An eight-guide preset went from reporting invalid geometry in about 15 ms on the parent to about 2.4 s on this commit. Reject non-finite computed widths before entering the search.
