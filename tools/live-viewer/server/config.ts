// Viewer settings: committed defaults (viewer.config.json) with local overrides (viewer.local.json, gitignored) on top.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const viewerDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const viewerRepoRoot = path.resolve(viewerDir, '../..');

export interface ViewerConfig {
  host: string;
  port: number;
  lan: boolean;
  /** Absolute path of the tree the viewer compiles and reads (C10). Defaults to the viewer's own repo root. */
  contentRoot: string;
  presetRoots: string[];
  atlas: string;
  atlasOverrides: Record<string, string>;
  /** Absolute path of the light rig JSON (rig_studio.json), or null for built-in defaults. */
  rig: string | null;
  lookBg: string;
  head: { obj: string; render: string };
  cameras: string;
  blockedPaths: string[];
  /** Quick draft before each full compile (plan §6.3): auto = when the last full compile took over 1.5 s. */
  progressive: 'auto' | 'always' | 'off';
  /** Absolute folder of the optional PBR Fade Pack maps (gitignored, never committed or synced). */
  fadePackDir: string;
  /** Absolute folder of the Track 1a atlas3 bakes (tools/card-atlas3/bake.py; gitignored candidates, never committed or synced). */
  atlas3Dir: string;
  /** Optional absolute path of a playwright-core package folder (reused from another checkout; see README). */
  playwrightCore: string | null;
  /** Python with Pillow + numpy for the unchanged diagnostics scripts (id_overlay.py, silhouette_sheet.py). */
  python?: string;
}

function readJson(file: string): Record<string, unknown> {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
}

export function loadConfig(dir = viewerDir): ViewerConfig {
  const base = readJson(path.join(dir, 'viewer.config.json'));
  const local = readJson(path.join(dir, 'viewer.local.json'));
  const merged = { ...base, ...local } as Record<string, any>;
  // Local presetRoots add to the defaults; local blockedPaths add to the committed list (never remove one).
  merged.presetRoots = [...(base.presetRoots as string[] ?? []), ...(local.presetRoots as string[] ?? [])];
  merged.blockedPaths = [...new Set([...(base.blockedPaths as string[] ?? []), ...(local.blockedPaths as string[] ?? [])])];
  merged.atlasOverrides = { ...(base.atlasOverrides as object ?? {}), ...(local.atlasOverrides as object ?? {}) };
  merged.contentRoot = path.resolve(merged.contentRoot ?? viewerRepoRoot);
  // An explicit "atlas": null in the local file means "use the committed default".
  if (!merged.atlas) merged.atlas = base.atlas;
  if (!['auto', 'always', 'off'].includes(merged.progressive)) merged.progressive = 'auto';
  merged.fadePackDir = path.resolve(merged.fadePackDir ?? path.join(viewerRepoRoot, 'work', 'fade-pack'));
  merged.atlas3Dir = path.resolve(merged.atlas3Dir ?? path.join(viewerRepoRoot, 'work', 'atlas3'));
  merged.rig = merged.rig ?? (process.env.VIEWER_RIG || null);
  merged.playwrightCore = merged.playwrightCore ?? (process.env.VIEWER_PLAYWRIGHT_CORE || null);
  merged.lan = false; // Bound to localhost only (plan §15 #5); there is no LAN switch.
  merged.host = '127.0.0.1';
  return merged as ViewerConfig;
}
