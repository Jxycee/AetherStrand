// Runs the canonical atlas pixel rules (contentRoot tools/cards/check_atlas.ts, unchanged) on an atlas3 bake's alpha:
// tile padding empty, every run of alpha >= 0.5 at least 2 px wide, root rows opaque, tile pick spread.
//   node --import tsx tools/card-atlas3/check.ts [work/atlas3/anyhair] [work/atlas3/hairdeck] [work/atlas3/hybrid] ...   exit 0 = all pass
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tsImport } from 'tsx/esm/api';

const dirs = process.argv.slice(2).length ? process.argv.slice(2) : ['work/atlas3/anyhair', 'work/atlas3/hairdeck', 'work/atlas3/hybrid'];
let failed = 0;
for (const dir of dirs) {
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  const meta = JSON.parse(fs.readFileSync(path.join(dir, '..', 'layout.json'), 'utf8'));
  const check = await tsImport(pathToFileURL(path.join(meta.contentRoot, 'tools/cards/check_atlas.ts')).href, import.meta.url);
  const alpha = new Uint8ClampedArray(fs.readFileSync(path.join(dir, 'atlas3_alpha.bin')));
  if (alpha.length !== report.layout.size ** 2) throw new Error(`${dir}: alpha has ${alpha.length} bytes`);
  const errs: string[] = check.checkCardAtlas({ layout: report.layout, alpha });
  for (const e of errs.slice(0, 20)) console.error(`  FAIL ${e}`);
  console.error(`${report.variant}: ${errs.length ? `FAILED (${errs.length})` : 'PASS'}`);
  failed += errs.length ? 1 : 0;
}
process.exit(failed ? 1 : 0);
