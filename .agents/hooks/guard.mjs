#!/usr/bin/env node
// PreToolUse safety guard for AetherStrand (.agents/hooks.json).
// Reads Antigravity PreToolUse JSON on stdin; writes {"decision":"allow"|"deny",...} on stdout (exit 0).
import fs from 'node:fs';

const mode = process.argv[2]; // 'file' | 'cmd'
const raw = fs.readFileSync(0, 'utf8').trim();
const payload = raw ? JSON.parse(raw) : {};
const args = payload?.toolCall?.args ?? {};

function norm(p) {
  return String(p ?? '').replaceAll('\\', '/');
}

function reply(decision, reason) {
  const out = reason ? { decision, reason } : { decision };
  process.stdout.write(JSON.stringify(out) + '\n');
  process.exit(0);
}

const FROZEN_FILE_PATTERNS = [
  { re: /(^|\/)tools\/scorer\//i, label: 'frozen scorer (tools/scorer/**)' },
  { re: /(^|\/)src\/v2\//i, label: 'frozen V2 compiler (src/v2/**)' },
  // unity-plugin/** unlocked for Track 1b (AET-68 — Unity 6 URP V3 Shaders) with Jaycee's approval.
  { re: /(^|\/)undercut-messy-quiff-mq(0[2-9]|1[0-9]|20)\b/i, label: 'frozen mq02..mq20 layout' },
  { re: /(^|\/)UndercutMessyQuiffMq(0[2-9]|1[0-9]|20)Wip\.json$/i, label: 'frozen mq02..mq20 preset' },
  { re: /(^|\/)TracedMessyQuiffP1(\.layout)?\.json$/i, label: 'frozen TracedMessyQuiffP1 preset/layout' },
  { re: /(^|\/)aetherstrand-(physics-)?test(\/|$)/i, label: 'un-gitted Unity project' },
  { re: /(^|\/)AetherStrand-v2-cxledge(\/|$)/i, label: 'hands-off worktree (AetherStrand-v2-cxledge)' },
  { re: /(^|\/)viewer\.local\.json$/i, label: 'local Live Viewer config (viewer.local.json)' },
  { re: /(^|\/)rig_studio\.json$/i, label: 'parity camera rig (rig_studio.json)' },
];

const PRIVATE_ASSET_RE = /(work\/(refs|fade-pack|atlas3|tripo-inputs|scorer\/private-held-out)|_ref_sheet\.png|\.glb\b|(^|[\s"'/])CLAUDE\.md\b)/i;

const BLOCKED_CMD_PATTERNS = [
  { re: /\bgit\s+push\b[^\r\n]*(\s--all\b|\s--mirror\b)/i, label: 'forbidden git push --all / --mirror' },
  { re: /\bgit\s+push\b[^\r\n]*codex\/mullet-training-reference\b/i, label: 'forbidden push of codex/mullet-training-reference (contains reference images)' },
  { re: /\bgit\s+stash\s+pop\b(?!\s+stash@\{)/i, label: 'forbidden bare git stash pop (shared across 12 worktrees)' },
];

/** Strip -m/--message "..."/'...' commit message bodies before checking staged/committed file paths. */
function stripCommitMessages(cmd) {
  return cmd.replace(/\s(-m|--message)(?:=|\s+)("([^"\\]|\\.)*"|'[^']*'|\S+)/gi, '');
}

if (mode === 'file') {
  const p = norm(args.Path ?? args.path ?? '');
  for (const rule of FROZEN_FILE_PATTERNS) {
    if (rule.re.test(p)) {
      reply('deny', `Blocked edit to ${rule.label}: ${p}. Ask Jaycee before unlocking frozen zones.`);
    }
  }
  reply('allow');
}

if (mode === 'cmd') {
  const cmd = norm(args.CommandLine ?? args.command ?? '');
  for (const rule of BLOCKED_CMD_PATTERNS) {
    if (rule.re.test(cmd)) {
      reply('deny', `Blocked command (${rule.label}).`);
    }
  }
  const cmdNoMsg = stripCommitMessages(cmd);
  if (/\bgit\s+(add|stage|commit)\b/i.test(cmdNoMsg) && PRIVATE_ASSET_RE.test(cmdNoMsg)) {
    reply('deny', 'Blocked command (staging/committing private or binary asset: work/refs, fade-pack, atlas3, tripo-inputs, .glb, CLAUDE.md).');
  }
  reply('allow');
}

reply('allow');
