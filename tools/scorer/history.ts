import fs from 'node:fs';
import path from 'node:path';
import { createContext, prepareReferences, nativeRaster, scoreView } from './evaluate';
import { decodePng } from '../cards/png';
import { mean } from './terms';
import { readCapture } from './capture';
import { writeOverlays } from './overlays';
import { sha256 } from './protection.mjs';
import type { Raster } from './raster';

export async function checkHistory(root: string, output: string) {
  if (!output.startsWith(path.join(root, 'work') + path.sep)) throw new Error('History output must be under work/');
  fs.mkdirSync(output, { recursive: true });
  const cases = JSON.parse(fs.readFileSync('tools/scorer/history-cases.json', 'utf8'));
  const styles = JSON.parse(fs.readFileSync('tools/scorer/styles.json', 'utf8')).styles;
  const anchors = JSON.parse(fs.readFileSync('tools/scorer/anchors.json', 'utf8'));
  const context = createContext();
  const captures: Record<string, any> = {};
  const missing: { tag: string; reason: string }[] = [];
  for (const comparison of cases.comparisons) {
    const style = styles.find((s: any) => s.name === comparison.style);
    for (const tag of [comparison.before, comparison.after]) {
      if (captures[tag]) continue;
      const directory = path.join(root, 'work/scorer/stop3/history-inputs', tag);
      const file = path.join(directory, `${tag}_outline.json`);
      if (!fs.existsSync(file)) { missing.push({ tag, reason: 'Archived Unity manifest unavailable' }); continue; }
      let acceptedConfiguration = true, configurationReason = null;
      try { readCapture(file); } catch (error) { acceptedConfiguration = false; configurationReason = String((error as Error).message); }
      // Legacy masks can document historical order without being admitted as calibrated scorer inputs.
      // Never fabricate metadata or substitute a newly rendered mask for an archived capture.
      const capture = JSON.parse(fs.readFileSync(file, 'utf8'));
      const references = prepareReferences({ ...context, capture }, style.reference);
      const views = [];
      try {
        for (const ref of references) {
          const view = capture.views.find((v: any) => v.name === ref.view.name);
          const maskBytes = fs.readFileSync(path.join(directory, view.mask));
          const { w, h, rgb } = decodePng(maskBytes);
          if (w !== view.width || h !== view.height) throw new Error('Archived mask dimensions differ from its manifest');
          const mask = Uint8Array.from({ length: w * h }, (_, p) => Number(rgb[p * 3] >= 128));
          const raster = { width: w, height: h, hairMask: mask, directionX: new Float32Array(w * h), directionY: new Float32Array(w * h), lockId: new Int32Array(w * h).fill(-1) } as Raster;
          const image = nativeRaster(raster, ref);
          const result = scoreView(image, ref, anchors.styles[style.name].views[ref.view.name], true);
          views.push({ view: ref.view.name, mask: view.mask, maskSha256: sha256(maskBytes), outline: result.unclampedTerms.outline, rawOutline: result.raw.values.outline, iou: result.raw.iou, contourP90: result.raw.contourP90 });
          writeOverlays(path.join(output, `${tag}_${ref.view.name}`), image, ref.features.image);
        }
        captures[tag] = { tag, manifestSha256: sha256(fs.readFileSync(file)), acceptedConfiguration, configurationReason, views,
          mode: acceptedConfiguration ? 'calibrated capture input' : 'legacy archived-mask diagnostic only' };
        if (!acceptedConfiguration) missing.push({ tag, reason: `Cannot reproduce as a calibrated capture: ${configurationReason}` });
      } catch (error) { missing.push({ tag, reason: String((error as Error).message) }); }
    }
  }
  const comparisons = cases.comparisons.map((comparison: any) => {
    const before = captures[comparison.before], after = captures[comparison.after];
    const summarize = (capture: any) => capture ? mean(capture.views.filter((v: any) => comparison.views.includes(v.view)).map((v: any) => v.outline)) : null;
    const a = summarize(before), b = summarize(after);
    return { ...comparison, beforeOutline: a, afterOutline: b, orderPass: a !== null && b !== null ? b > a : null,
      calibratedReproduction: Boolean(before?.acceptedConfiguration && after?.acceptedConfiguration) };
  });
  const report = { metric: 'current frozen unclamped normalized Outline; equal selected views; ordering only, no old-value targets',
    captures, comparisons, unreproduced: missing, rankingsPass: comparisons.every((c: any) => c.orderPass === true),
    pass: missing.length === 0 && comparisons.every((c: any) => c.orderPass === true) };
  fs.writeFileSync(path.join(output, 'history.json'), JSON.stringify(report, null, 2) + '\n');
  return report;
}
