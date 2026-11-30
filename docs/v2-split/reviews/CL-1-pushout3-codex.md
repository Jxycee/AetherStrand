# Codex review of a19ce0b (CL-1 continuous push-out shell steering)

Command: `codex review -c model="gpt-6.2-sol" -c model_reasoning_effort="high" --commit a19ce0b` (2026-11-30). Raw output, unedited.

The new seed-99 fixture passes, but targeted checks against the parent reproduced a large tip jump from a one-ULP margin change, missed feasible shell endpoints, and slower compilation when many points need steering.

Full review comments:

- [P2] Reject shell steering steps that increase excess — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:283-287
  With the shipped undercut preset otherwise unchanged, moving `sdfMargin` between adjacent float32 values near `0.019999903` shifts guide 210’s tip by `0.0302` preset units; the parent moves it by less than `3.1e-7`. The normalized average can increase shell excess even though every contributing sample reduces it, and committing that worse endpoint lets later passes amplify the difference. Check the final head-cleared endpoint for improvement before accepting it, and add the adjacent-margin pair to the [CX-3 parity gate](docs/v2-split/PLAN.md#L52).

- [P2] Keep a feasible endpoint when the averaged path enters the head — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:285-287
  With the undercut preset’s scalp radii reduced by 10% and `clampStrength` at 1, guide 156’s sixth segment ends `4.2e-4` outside the shell; the parent stays within `1e-6`. Two sampled endpoints already satisfy both constraints at the same pivot, but the shell-only bisection moves the average into the head and `clearHead` moves it back outside the shell. Refine against both constraints and retain a verified feasible sample if the averaged path cannot satisfy both.

- [P2] Reuse sphere samples across shell passes — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:266-274
  When many points need shell steering, each pass recomputes shell excess and head clearance at the same 128 endpoints even though the pivot and segment length do not change. In a read-only Node benchmark with the undercut preset’s scalp radii reduced by 15%, median compile time rose from about `0.61 s` to `1.23 s`. Cache the per-endpoint geometry values for the segment and stop retrying when no direction contributes.

- [P3] Try the pivot normal before giving up on segment length — C:/Dev/scratch/AetherStrand-v2/src/v2/headSdf.ts:241-247
  With a locked root inside a spherical head, the valid directions can occupy a cap too narrow for any of the 128 fixed samples. For a radius of `0.3`, margin `0.01`, and segment from `(0, 0, 0.2)` to `(0.11001, 0, 0.2)`, the new search misses that cap and the final safety push stretches the segment to `0.11100`. The parent finds a valid bracket using the pivot normal and preserves the length. Restore that candidate before falling back to an off-sphere push.

- [P3] Freeze the seed-99 boundary fixture input — C:/Dev/scratch/AetherStrand-v2/tools/parity/v2-mirror/Program.cs:52-57
  If the shipped preset is tuned to generate fewer than 246 guides, `guides[245]` throws and aborts the [CX-3 parity gate](docs/v2-split/PLAN.md#L52) even when it is comparing a different preset. Preset edits that keep the index valid can also silently replace the boundary case with a different curve. Store the shared curve and its head and shell inputs as fixed fixture data instead of regenerating them from the live preset.
