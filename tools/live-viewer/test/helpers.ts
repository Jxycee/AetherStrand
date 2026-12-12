// Shared test setup: the viewer config (contentRoot from viewer.local.json, or the viewer's own repo root).
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig } from '../server/config';

export const config = loadConfig();
export const root = config.contentRoot;
export const PRESETS = 'unity-plugin/com.aetherstrand.sculptedhair/Presets/';
export const exists = (rel: string) => fs.existsSync(path.join(root, rel));
export const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
