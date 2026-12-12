// Writes the canonical card atlas layout and bake settings (src/v2/cardAtlas.ts, read through the contract) as JSON,
// plus the canonical atlas alpha, for tools/card-atlas3/bake.py, so the atlas3 maps land on exactly the same tile grid.
//   node --import tsx tools/live-viewer/cli/atlas-layout.ts [--out work/atlas3/layout.json]
import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, viewerRepoRoot } from '../server/config';
import { loadContract } from '../server/contract';

const args = process.argv.slice(2);
const outArg = args.indexOf('--out') >= 0 ? args[args.indexOf('--out') + 1] : 'work/atlas3/layout.json';
const out = path.resolve(viewerRepoRoot, outArg);
const config = loadConfig();
const c = await loadContract(config.contentRoot);
const layout = c.cardAtlasLayout();
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({
  contentRoot: config.contentRoot,
  canonicalAtlas: path.resolve(config.contentRoot, config.atlas),
  layout,
  settings: c.cardAtlasDefaults,
}, null, 2) + '\n');
console.error(`atlas-layout: ${layout.cols}x${layout.rows} tiles of ${layout.tileW}x${layout.tileH}, pad ${layout.padPx} -> ${out}`);
