// Invoke the unchanged scorer on a fixed AET-45/Hime diagnostic preset; this is not a search driver.
import fs from 'node:fs';
import path from 'node:path';
import { createContext, prepareReferences, evaluatePreset } from '../scorer/evaluate';
import { writeOverlays } from '../scorer/overlays';

const [presetFile, baselineStyle, out] = process.argv.slice(2);
if (!presetFile || !baselineStyle || !out) throw new Error('Usage: score-preset preset.json frozen-baseline-style work/output');
const output = path.resolve(out), work = path.resolve('work');
// Output stays under work so diagnostics cannot overwrite the frozen evaluator/reference inputs.
if (!output.startsWith(work + path.sep)) throw new Error('Diagnostic output must stay under work/');
const config = JSON.parse(fs.readFileSync('tools/scorer/styles.json', 'utf8'));
const style = config.styles.find((s: { name: string }) => s.name === baselineStyle);
if (!style) throw new Error('Choose an existing frozen baseline style');
const anchor = JSON.parse(fs.readFileSync('tools/scorer/anchors.json', 'utf8')).styles[style.name];
const preset = JSON.parse(fs.readFileSync(presetFile, 'utf8'));
const context = createContext(), refs = prepareReferences(context, style.reference);
const result = evaluatePreset(context, preset, refs, anchor.views, anchor.shippedBySeed, config.seeds, {
  proxy: true,
  onView(image, reference, seed) {
    const folder = path.join(output, String(seed)); fs.mkdirSync(folder, { recursive: true });
    writeOverlays(path.join(folder, reference.view.name), image, reference.features.image);
  },
});
fs.mkdirSync(output, { recursive: true });
const report = { preset: presetFile, frozenBaseline: style.name,
  note: 'Fixed diagnostic measurement; frozen anchors, references, masks, terms and guard rules unchanged. No search.', ...result };
fs.writeFileSync(path.join(output, 'score.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
