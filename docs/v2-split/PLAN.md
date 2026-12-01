# AetherStrand 2.0: Codex + Claude Code parallel split

Written Nov 29, 2026 (evening, Central). Branch `v2/universal-hair-studio` at 22b26e1 (after c0fd19d compile fixes + NaN guard, and the stronger degenerate-triangle guard). Nothing here has started. It starts only when Jaycee says yes.

## 1. Who is good at what (short, sourced)

| | Codex CLI (GPT-6.2 Sol default) | Claude Code (Opus 5.5) |
|---|---|---|
| Cost | Sol is $2/$10 per M tokens. Terminal-Bench 4.1 full run about $0.3k vs $4.7k for Claude Code + Opus 5.5 [M] | Opus $4/$20, and Anthropic says Opus uses "meaningfully more" Claude Code quota [F] |
| Agentic terminal work | Terminal-Bench 4.1: 61.5% at max effort [M] | Terminal-Bench 4.1: 65.8% in Claude Code [M]; SWE-bench Pro 89.9% (Anthropic-reported) [D] |
| Long, many-file runs | Reviewers of GPT-6.2 say it stops early on end-to-end builds, is harder to steer, and long projects are hard to audit afterwards (mostly said of Astra, Sol commentary thin) [V]. Independent Codex testing saw a Sol regression on the AA coding-agent index [T] | Positioned and benchmarked for long-horizon, wide refactors and architecture [D, F] |
| Code review | Astra praised for code review, 3D and game work [V]. `codex review --commit/--base/--uncommitted` built in [R] | Strong, but reviewing its own work shares its blind spots, so a second model is the point |
| Math / geometry | GPQA 96.0% (Sol, effort unstated) [FL]; FrontierCode 2.0 43.8% [V] | ArXivMath 91.2% no tools, 96.9% with tools [C] |
| Screenshot / render judgment | No vision benchmark found for Sol; image attach exists but is a minor feature in the changelog [G] | SWE-bench Multimodal 61.4% (Vals 70.2%) [B, F]; OSWorld 2.1 81.8% partial [C]. Reads render PNGs directly |
| Windows | Native PowerShell and a Windows sandbox (restricted tokens + ACLs) since March 2026 [W]; steady stream of Windows sandbox path fixes through v0.172 [G] | Runs natively on the PC today (slice 1 + rerun 6b ran there) |
| Sandbox | `codex exec` is read-only by default; `--sandbox workspace-write` to edit; project config only loads for trusted dirs (`--trust`) [R] | Permission prompts + Jaycee's ask-first rules in ~/.claude/CLAUDE.md |
| Hallucination (AA-Omniscience) | Sol 55% [T] | Opus 59% hallucination rate on the same test, but higher accuracy (66% vs Sonnet 54%) [A] |

What follows from that:
- **Codex** gets bounded, well-specified, checkable work: geometry robustness, tests, parity harnesses, math memos, and reviews of Claude's math. One item per commit, with a written done check, because it tends to stop early and long runs are hard to audit.
- **Claude Code** gets the long, many-file look work, anything judged by eye against the game reference, every Unity run (it owns the one scratch project), and the job of measuring and landing Codex's commits.
- Each one reviews the other where the other is weak: Codex checks Claude's geometry and shader maths; Claude measures Codex's changes on Tobin and judges any visual effect.

Sources: [M] morphllm.com/best-ai-coding-agents-2026 · [V] venturebeat.com GPT-6.2 launch reception · [T] the-decoder.com GPT-6.2 launch · [FL] frontierlog.ai/model/gpt-6-2-sol · [G] gradually.ai/en/changelogs/codex-cli (Sol default catalog pick in v0.171.0) · [R] developers.openai.com/codex/noninteractive and /codex/cli/reference · [W] en.wikipedia.org/wiki/OpenAI_Codex_(AI_agent) · [A] computingforgeeks.com Sonnet 5.5 · [B] apidog.com Sonnet 5.5 benchmarks · [C] llm-stats.com Sonnet 5.5 launch · [D] tech-now.io Opus vs Sonnet 5.5 · [F] datastudios.org Opus vs Sonnet 5.5. Most numbers are vendor-reported; treat them as rough.

Unconfirmed: one page (Morph, Oct) says GPT-6 Astra was Codex's bundled default. The changelog says Sol became the default pick in v0.171.0 (Nov 20). Jaycee: run `/model` in Codex once to see which it is. The split holds either way.

## 2. Working setup on the PC (and why)

Updated Nov 30, 2026 to the even split Jaycee approved (Linear P-AET-1 doc "V2 split, even version: how Claude and Codex share the work"). It replaces the earlier "only Claude pushes / only Claude runs Unity" rules. Jaycee's words: "It should be seamless and not force things one way or the other".

- **Two copies of the repo.** Claude keeps the checkout on `v2/universal-hair-studio` (`C:\Dev\scratch\AetherStrand-v2`). Codex has its own clone on `codex-lane` (`C:\Dev\scratch\AetherStrand-v2-codex`). Reason: two agents in one working tree share one git index and trample each other's staging; a separate clone keeps Codex's whole sandbox inside one folder.
- **Linear is the queue.** Every piece of work is an issue in the AetherStrand 2.0 project. The issue text and its Agent notes are the brief; no separate handoff files. Each issue has a Lead label (Lead: Claude, Lead: Codex, Lead: Either). The label is a suggestion, not a lock: a free lane may take any open issue and says why in its pickup comment. To claim, move the issue to In Progress and comment "Picked up by Claude" or "Picked up by Codex". Two lanes never hold the same issue. Close only when every acceptance criterion is checked; new flaws become new issues. Each lane comments on, and closes, its own issues itself (Linear is connected to Codex). Claude audits Codex's closes against the criteria. Reason: one shared queue, no lane drives the other.
- **Default strengths, not ownership.** Codex tries first: numeric and geometry work, TS/C# mirroring, tests, CX-3 parity, probes and measurements, perf, Unity batch runs (through the job queue below), code review of Claude's commits. Claude tries first: look changes judged by eye, review of Codex's diffs, render reviews, the final visual call. Either lane can do anything. Reason: each model's measured strengths (section 1), without forcing either way.
- **Visual review tiers (Jaycee's call).** Deep: `gpt-6.2-astra` run by Codex, given the sheets and the relevant code read-only, so it can name the cause and propose a fix (hard look problems such as the back-edge chips or the crown whorl patch). Normal: Claude reviews renders as before and makes the final visual call, so an Astra or Terra miss gets caught. Basic: `gpt-6.1-terra` run by Codex for routine checks (did the change land, anything obviously broken). Astra costs about twice Opus per token, so it is kept for deep reviews; if Astra is unavailable, Claude takes the deep tier.
- **Commits: Codex leaves a ready commit; `tools/v2-split/land.ps1` lands it.** Codex's workspace-write sandbox keeps `.git` read-only by design and there is no supported setting to change that, so the sandbox stays as it is. Codex writes `work/ready-commit/files.txt` (paths), `message.txt` and `author.txt` in its clone. Claude runs `land.ps1 -Review` (builds the candidate tree in a throwaway index, writes the exact diff and a SHA-256 binding base commit, tree, author, message and file list), reads the diff, then `land.ps1 -Land -Approve <sha256>`: it refuses if any of those changed since review, runs CX-3 in the clone, commits on `codex-lane` with Codex's author and message (git commit-tree from the reviewed tree, hooks off), and cherry-picks (`-x`) onto `v2/universal-hair-studio`. Pushing stays a separate, explicit step on `v2/universal-hair-studio` only. Revisit if Codex gains a supported way to write git.
- **Unity job queue: `tools/v2-split/run-unity-jobs.ps1`.** Run by Claude when jobs are pending (`-List` first). One Unity project (`C:\Dev\scratch\aetherstrand-test`), one process at a time (lock file); there is no second project, so jobs queue. Codex writes job files to `work/unity-jobs/<id>.json` in its clone (EditMode tests or an `-executeMethod` render/drift run, which package tree to test, editor scripts to copy, `SC_*` env). The runner validates each job, points the project's package junction at the requested tree, runs Unity in batchmode, writes `result.json`, the log and PNGs to `work/unity-results/<id>/` in the clone, then restores the junction to Claude's checkout. `-List` shows the queue without running it and prints one approval hash per job; `-Only <id> -Approve <hash>` runs that job (the hash binds the job file and the git trees of the package and `tools/parity` it runs on); `-Recover` restores the junction and editor scripts after a crash. The runner sets `SC_PARITY_OUT` (the result folder) and `SC_PARITY_RIG` (`-Rig`); jobs may not set them. Reason: Unity writes outside Codex's sandbox, so Codex cannot start it itself.
- **One Codex thread per issue.** Resume with `codex exec resume <id>`; the thread id goes in the issue's Agent notes. When Jaycee is at the PC, Codex can run interactively and pull its next issue from Linear itself.
- **Reviews both ways.** Claude reviews Codex's diffs before they land. Codex (Sol, high) reviews Claude's commits at each milestone and after any shader change. Reviews go in `docs/v2-split/reviews/` and findings become issues.
- **Logs.** Each side owns one log: `docs/v2-split/CLAUDE_LOG.md` (Claude) and `docs/v2-split/CODEX_LOG.md` (Codex, written by Codex). Each reads the other's and never edits it. CODEX_LOG opens with a short "Needs Jaycee" section: numbered steps Jaycee must take for the split to work under Codex's current settings, each with why, kept current by Codex.
- **Models.** Claude Code on Opus 5.5 at high effort. Codex: Sol medium for normal work, Sol high for review, Luna low for search, Terra for basic visual checks and images, Astra high for deep visual reviews and stubborn bugs. Ask Jaycee before any effort above high.

## 3. File ownership (nobody edits the other side's files)

| Owner | Files |
|---|---|
| Claude | `Runtime/V2/*` (compiler, ribbon geometry, scalp fields and sampler, dome normals, L1 SH baker, schema, preset loader, hair component, hat volume, overlay feature, head SDF, DFTL), `Shaders/V2/*`, `Presets/V2/*`, `src/v2/*` (TS mirror), `Editor/V2/AetherStrandHairInspector.cs`, `Editor/V2/AetherStrandStudioOverlay.cs`, `package.json` and asmdefs, `docs/previews/v2-slice2/`, `docs/v2-split/CLAUDE_LOG.md`, the Unity scratch project |
| Codex | `Editor/V2/AetherStrandV2HeadBinding.cs`, `Editor/AetherStrandHeadFit.cs` (V1 file: only the pieces items CX-1.1 and CX-1.2 need, and V1 results must not change), `tools/parity/V2HeadBindingTest.cs`, new `Tests/Editor/V2/`, new `tools/v2-math-tests/`, new `tools/parity/v2-mirror/`, `Runtime/AetherStrandInterLock.cs` + `Runtime/AetherStrandMeshKernel.cs` (CX-5 only), `docs/v2-split/CODEX_LOG.md`, `docs/v2-split/decisions/`, `docs/v2-split/reviews/` |

If one side needs a change in the other's file, it writes the request in its own log and waits. Since the Nov 30 even split, either lane may take an issue that touches the other's files once it has claimed the issue in Linear; the table still says who to ask first, and two lanes never edit the same file at the same time.

## 4. Tasks

### Codex lane
| Id | Task | Done check | Hands to |
|---|---|---|---|
| CX-1 | Head-binding hardening, its own list in order, one commit each: (1) finite, positive fit scales or flip by determinant; (2) neutral-pose skinning for neck-weighted head vertices in fit and binding (likely cause of the 5.5 mm neck-seam drift); (3) winding from a known outward landmark, refuse ambiguous votes; (4) inside/outside sign at edges and concave spots (angle-weighted pseudo-normals); (5) report the neutral-pose offset separately from drift; (6) "no samples" instead of +/- infinity | Unity-free tests pass (CX-2); log entry per commit | Claude re-measures on Tobin (CL-4) |
| CX-2 | Tests: a Unity-free `dotnet` harness for the geometry maths (tiny, collinear, repeated-index, NaN, all-degenerate, flipped winding, negative scale, concave edge, empty input), plus EditMode tests for the Unity-bound parts | `dotnet run` passes; EditMode tests compile | Claude runs EditMode tests in batchmode |
| CX-3 | TS/C# mirror parity harness for the V2 compiler at float32 tolerance: guide roots (Bridson), ribbon frames (and the max Bishop frame step, review said 31.3 deg), card counts, vertex/UV channels | Harness reports per-field max error; passes on today's branch or lists each real mismatch | Gate for every Claude compiler commit |
| CX-4 | Follicle mask UV options memo (no code): re-bake the mask into head UV0, carry scalp UV in a mesh channel, or project in the shader. Maths, cost, seams, what the Square Enix pipeline does | `docs/v2-split/decisions/follicle-mask-uv.md` | Claude adds visual notes; **Jaycee picks** |
| CX-5 | Why Burst makes the hybrid lock-mesh build slower under IL2CPP (2.15 vs 1.62 ms). Read-only first: batch size, scheduling, aliasing, what IL2CPP already vectorises. Propose a change | Written cause + proposed change | Claude A/B times it with the rerun 6b CPU split timer |
| CX-R | Reviews Claude asks for | Review file written | Claude acts or answers in its log |

### Claude lane
| Id | Task | Done check | Hands to |
|---|---|---|---|
| CL-1 | Look pass A: coverage (child cards per guide so no bare scalp shows) and volume (crown lifts about 30-40 mm, swept up and forward, per the reference). Compiler, preset, TS mirror in step | Renders vs game ref and V1 at front, 3/4, side, back; CX-3 parity passes | Codex reviews geometry maths |
| CL-2 | Look pass B: squared, higher front hairline; tapered tips with a few flyaway spikes instead of round blobs (cross-sections, tips material) | Same renders and parity | Codex reviews |
| CL-3 | Shading: occlusion between cards (make Bake L1 SH real or an AO term), visible soft clumped anisotropic highlight, home look 0.4. Colour stays a preset choice | Renders; GPU cost stays inside the 60 FPS gate | Codex reviews HLSL maths (energy, NaN guards) |
| CL-4 | Land Codex's work: fetch from the clone, run V2HeadBindingTest and TobinFitTest on Tobin, run EditMode tests, render the binding views, cherry-pick, push | Neck-seam drift max falls from 5.5 mm; V1 TobinFitTest numbers unchanged; 0 invalid roots; no penetration | Notes back in CLAUDE_LOG |
| CL-5 | Editor-window checks with Jaycee at the PC: Frame Debugger passes, overlay one draw per pass, hat on/off, V2 MSAA+A2C vs TAA ghosting, follicle mask over UV0. Claude prepares a menu script and checklist so each check is one click | Screenshots in `docs/previews/v2-slice2/` | **Needs the Unity editor open in a window** |
| CL-6 | Scalp fade on the head once Jaycee picks the follicle UV option | Fade line matches the hairline in renders | Codex reviews the UV maths |
| CL-7 | Slice 2 summary: every number and render next to slice 1 and V1, self-critique against the game reference, final visual check | `docs/previews/v2-slice2/summary.md` | Jaycee reviews |

### Order and parallel tracks
- Start together: CX-1 and CX-3 (Codex) next to CL-1 (Claude). CX-3 lands first so it can gate CL-1.
- Then CX-2 + CX-4 next to CL-2, and CL-4 whenever Codex logs a finished CX-1 item.
- Then CX-5 next to CL-3. CL-5 whenever Jaycee is at the PC with the editor open. CL-6 after Jaycee's pick. CL-7 last.

## 5. Steps that need Jaycee
- Say yes to start (nothing runs before this).
- Open the Unity editor in a window for CL-5.
- Pick the follicle mask UV option after CX-4.
- If the scratch project has no Unity Test Framework package, say whether to add it (it downloads a package). If `dotnet --version` fails, say whether to install the .NET SDK. Until then the harness self-check stands in.
- Any merge or PR.

## 6. Linear
Plan doc in P-AET-1. Tasks map to existing issues where one exists (AET-36 head binding, AET-27 coverage, AET-25 tips, AET-8 hairline, AET-28 fade, AET-26/30 shading, AET-29/31 editor checks); new issues filed only for what had none: AET-38 (CX-1, under AET-36), AET-39 (CX-2), AET-40 (CX-3), AET-41 (CX-5), AET-42 (CL-5). Linear doc: https://linear.app/aetherstrand/document/aetherstrand-20-codex-claude-code-parallel-split-b07d8f607d6e
