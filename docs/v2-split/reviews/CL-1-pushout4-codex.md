# CL-1 shell steering within verified constraints

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit 5f1729d` (2026-11-30). Raw output, unedited except console encoding repaired.

The shipped-preset parity harness passed with the existing mirror build, but targeted compiler runs against the parent reproduced two regressions: a large guide-tip jump across adjacent margins and avoidable shell protrusion when no sample fully clears the shell.

Full review comments:

- [P2] Avoid large tip jumps when a fallback crosses the shell tolerance — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:304-307
  With the undercut preset otherwise unchanged, moving `sdfMargin` from `0.03488081321120262` to the next float32 value, `0.03488081693649292`, moves guide 143’s tip by `0.1133` preset units; the parent moves it by only `3.8e-8`. The first segment’s preferred fallback barely crosses the shell tolerance, so the `remaining === 0` gate drops it and snaps to a distant bearing despite the averaged direction barely changing. Keep the fallback correction local as samples cross the tolerance in both mirrors, and add this margin pair to the parity fixture.

- [P2] Try improving samples before stopping shell steering — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:320-323
  With the undercut preset at `sdfMargin = 0.03`, guide 140’s first segment ends `0.00265` outside the shell, versus `0.000652` in the parent. The averaged endpoint makes shell excess worse, so this branch stops when no sample fully clears the shell, even though a head-clearing sample at the same pivot reduces excess to `0.000372`. When the average is rejected and no fully feasible sample exists, try a verified improving sample before stopping in both mirrors.
