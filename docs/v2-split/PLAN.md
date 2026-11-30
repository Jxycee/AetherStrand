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

- **Two copies of the repo.** Claude keeps the existing checkout on `v2/universal-hair-studio`. Codex gets its own local clone made from that checkout (`git clone <claude checkout> AetherStrand-codex`, then `git checkout -b codex-lane`). Reason: two agents in one working tree share one git index and trample each other's staging; a separate clone also keeps Codex's whole sandbox inside one folder. No network needed for the clone.
- **Only Claude pushes.** Codex commits in its clone. Claude fetches from the clone path, reviews and measures, then cherry-picks onto `v2/universal-hair-studio` and pushes. Reason: Codex's workspace-write sandbox has no network by default, and every Codex change touching head binding needs a Tobin re-measure before it lands. Cherry-pick keeps one linear branch with no merge commits.
- **Only Claude runs Unity.** Reason: one project can be open in one Unity process at a time (lock file), and Unity writes outside any sandbox folder. Codex writes Unity tests; Claude runs them in batchmode.
- **How they talk.** Each side owns one log file: `docs/v2-split/CLAUDE_LOG.md` (Claude's checkout) and `docs/v2-split/CODEX_LOG.md` (Codex's clone). Each reads the other's on disk and never edits it. Entries: date, item id, commit sha, what changed, what it needs from the other side. Claude asks Codex for reviews by running a separate read-only process: `codex review --commit <sha> --title "<item id>"` piped to `docs/v2-split/reviews/<item>-codex.md`, or `codex exec --sandbox read-only -o docs/v2-split/reviews/<item>-codex.md "<question>"`.
- **Models.** Claude Code on Opus 5.5 at high effort for the look work. Codex on its default model. Reason: Jaycee asked for lean usage, and Codex's per-run cost is a fraction of Opus.

## 3. File ownership (nobody edits the other side's files)

| Owner | Files |
|---|---|
| Claude | `Runtime/V2/*` (compiler, ribbon geometry, scalp fields and sampler, dome normals, L1 SH baker, schema, preset loader, hair component, hat volume, overlay feature, head SDF, DFTL), `Shaders/V2/*`, `Presets/V2/*`, `src/v2/*` (TS mirror), `Editor/V2/AetherStrandHairInspector.cs`, `Editor/V2/AetherStrandStudioOverlay.cs`, `package.json` and asmdefs, `docs/previews/v2-slice2/`, `docs/v2-split/CLAUDE_LOG.md`, the Unity scratch project |
| Codex | `Editor/V2/AetherStrandV2HeadBinding.cs`, `Editor/AetherStrandHeadFit.cs` (V1 file: only the pieces items CX-1.1 and CX-1.2 need, and V1 results must not change), `tools/parity/V2HeadBindingTest.cs`, new `Tests/Editor/V2/`, new `tools/v2-math-tests/`, new `tools/parity/v2-mirror/`, `Runtime/AetherStrandInterLock.cs` + `Runtime/AetherStrandMeshKernel.cs` (CX-5 only), `docs/v2-split/CODEX_LOG.md`, `docs/v2-split/decisions/`, `docs/v2-split/reviews/` |

If one side needs a change in the other's file, it writes the request in its own log and waits.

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
