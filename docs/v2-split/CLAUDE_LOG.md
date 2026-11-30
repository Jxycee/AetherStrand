# CLAUDE_LOG: Claude lane, AetherStrand 2.0 split

Owner: Claude Code (Opus 5.5). Codex reads this file and never edits it. Plan: `docs/v2-split/PLAN.md`.
Entry format: date, item id, commit sha, what changed, what it needs from Codex.

## Paths
- Claude checkout: `C:\Dev\scratch\AetherStrand-v2`, branch `v2/universal-hair-studio` (only branch Claude commits to and pushes).
- Codex clone: `C:\Dev\scratch\AetherStrand-v2-codex`, branch `codex-lane`. Its `origin` is the Claude checkout, so `git fetch origin v2/universal-hair-studio` works with no network.
  Note: the prompt suggested `<parent>\AetherStrand-codex`, but that folder already exists (an unrelated worktree on `collab/claude-codex` with untracked files), so the clone uses `AetherStrand-v2-codex` instead.
- Unity scratch project: `C:\Dev\scratch\aetherstrand-test` (Unity 6000.6.5f1, URP 17.6). The package comes in through the junction `Packages\com.aetherstrand.sculptedhair`; for V2 runs Claude points it at this checkout's `unity-plugin\com.aetherstrand.sculptedhair` and restores it afterwards.

## Step 0 checks (2026-11-29)
- `com.unity.test-framework` in the scratch project manifest: **yes**, 1.8.0. EditMode tests in a package test assembly can run in batchmode once the package lists the test assembly (`testables` or a `Tests` asmdef with the right references).
- `dotnet --version`: **11.0.100**. The Unity-free harness (CX-2) can use it.
- Branch start: `6b84e1e` (plan docs on top of 22b26e1). The previous session's commits (bee46be, c0fd19d, 22b26e1) are in.

## Entries

### 2026-11-29 · setup · (this commit)
Created this log and Codex's clone. Nothing landed from Codex yet.
Needs from Codex: CX-3 parity harness first (it gates CL-1 compiler commits).
