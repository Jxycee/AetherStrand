import fs from 'node:fs';
import path from 'node:path';
import { decodePng, encodePng } from '../cards/png';
import type { HairPresetV2 } from '../../src/v2/universalCompiler';
import { readCapture } from './capture';
import { loadAtlas, loadHead, prepareHair, projectHeadLandmarks, rasterView, type CaptureView } from './raster';

const thresholds = { hairIoU: 0.97, silhouetteIoU: 0.98, landmarkErrorPx: 2 };

function loadMask(file: string, view: CaptureView) {
  const { w, h, rgb } = decodePng(fs.readFileSync(file));
  if (w !== view.width || h !== view.height) throw new Error(`Mask dimensions differ from the manifest: ${file}`);
  return Uint8Array.from({ length: w * h }, (_, i) => Number(rgb[i * 3] >= 128));
}

function compare(ts: Uint8Array, unity: Uint8Array) {
  let both = 0, tsOnly = 0, unityOnly = 0;
  for (let i = 0; i < ts.length; i++) {
    if (ts[i] && unity[i]) both++;
    else if (ts[i]) tsOnly++;
    else if (unity[i]) unityOnly++;
  }
  const union = both + tsOnly + unityOnly;
  return { iou: union > 0 ? both / union : null, both, tsOnly, unityOnly };
}

function overlay(file: string, ts: Uint8Array, unity: Uint8Array, width: number, height: number) {
  const colors = [[14, 19, 26, 255], [250, 118, 92, 255], [95, 171, 252, 255], [219, 224, 234, 255]];
  const rgba = new Uint8Array(ts.length * 4);
  for (let i = 0; i < ts.length; i++) rgba.set(colors[ts[i] + 2 * unity[i]], i * 4);
  fs.writeFileSync(file, encodePng(rgba, width, height, 3));
}

function calibrate(presetFile: string, captureFile: string, atlasFile: string, output: string) {
  const manifest = readCapture(captureFile);
  const dir = path.dirname(captureFile), stem = path.join(dir, manifest.tag);
  const preset: HairPresetV2 = JSON.parse(fs.readFileSync(presetFile, 'utf8'));
  const head = loadHead(stem + '_tobin_rest.obj', stem + '_tobin_render.bin');
  const atlas = loadAtlas(atlasFile);
  const prepareStart = performance.now();
  const hair = prepareHair(preset, head);
  const prepareSeconds = (performance.now() - prepareStart) / 1000;

  fs.mkdirSync(output, { recursive: true });
  const views = manifest.views.map(view => {
    const started = performance.now();
    const raster = rasterView(head, hair, atlas, view);
    const rasterSeconds = (performance.now() - started) / 1000;
    const prefix = path.join(output, view.name);
    const unityHair = loadMask(path.join(dir, view.mask), view);
    const unitySilhouette = loadMask(path.join(dir, view.silhouetteMask), view);
    const hairMask = compare(raster.hairMask, unityHair);
    const silhouette = compare(raster.silhouetteMask, unitySilhouette);
    overlay(prefix + '_hair.png', raster.hairMask, unityHair, view.width, view.height);
    overlay(prefix + '_silhouette.png', raster.silhouetteMask, unitySilhouette, view.width, view.height);
    const diagnostic = (name: string, ts: Uint8Array) => {
      const file = path.join(dir, view.mask.replace(/\.png$/, `_${name}.png`));
      if (!fs.existsSync(file)) return null;
      const unity = loadMask(file, view);
      overlay(prefix + `_${name}.png`, ts, unity, view.width, view.height);
      return compare(ts, unity);
    };
    const cards = diagnostic('cards', raster.cardMask);
    const coreVsUnityCards = fs.existsSync(path.join(dir, view.mask.replace(/\.png$/, '_cards.png')))
      ? compare(raster.coreMask, loadMask(path.join(dir, view.mask.replace(/\.png$/, '_cards.png')), view)) : null;
    const paint = diagnostic('paint', raster.paintMask);
    const landmarks = projectHeadLandmarks(head, view);
    const errors = Object.entries(landmarks).map(([name, p]) => {
      const expected = view.landmarks[name];
      if (!expected) throw new Error(`${view.name}: missing Unity landmark ${name}`);
      return { name, px: Math.hypot(expected.x - p.x, expected.y - p.y) };
    });
    const landmarkErrorPx = Math.max(...errors.map(error => error.px));
    const pass = hairMask.iou !== null && hairMask.iou >= thresholds.hairIoU && silhouette.iou !== null &&
      silhouette.iou >= thresholds.silhouetteIoU && landmarkErrorPx <= thresholds.landmarkErrorPx;
    return { view: view.name, hair: hairMask, silhouette, cards, coreVsUnityCards, paint, landmarkErrorPx, landmarks: errors, rasterSeconds, pass };
  });
  return {
    capture: manifest.tag, thresholds, prepareSeconds, fit: head.fit,
    compiler: hair.compiled.stats, push: { moved: hair.push.distances.length, skipped: hair.push.skipped },
    landmarkSource: { ts: head.landmarks.source, unity: manifest.landmarkSource },
    views, pass: views.every(view => view.pass) && head.landmarks.source === manifest.landmarkSource,
  };
}

const [preset, capture, atlas, out] = process.argv.slice(2);
if (!preset || !capture || !atlas || !out) throw new Error('Usage: calibrate <preset.json> <capture_outline.json> <atlas.png> <output-dir>');
const report = calibrate(preset, capture, atlas, out);
fs.writeFileSync(path.join(out, 'calibration.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
process.exitCode = report.pass ? 0 : 1;
