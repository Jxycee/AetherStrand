// npx tsx tools/parity/outline-gate.ts <tag>_outline.json <preset.json> [references.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng } from '../cards/png';
import { compareMasks, decodePng, fillMaskHoles, fitSimilarity, loadRefSheet, refHairMask, refSilhouetteMask, type RefView } from '../preview/outline';
import { blurThreshold, contourProfile, findLockTips, type LockTipStats } from './lockTips';

type Point = [number, number];
type PixelPoint = { x: number; y: number };
interface CaptureView {
  name: string;
  mask: string;
  silhouetteMask: string;
  width: number;
  height: number;
  yawDeg: number;
  landmarks: Record<string, PixelPoint>;
}

const views = [['front', 'front'], ['34', '3q'], ['side', 'left'], ['back', 'back']] as const;
const overlayColors = [
  [16, 20, 28, 255],     // neither
  [255, 120, 100, 255],  // render
  [93, 175, 255, 255],   // reference
  [207, 216, 229, 255],  // both
];

export function register(view: CaptureView, ref: RefView) {
  // Sidecar landmarks are in the original crop. Reflect x and swap image-side names
  // so an ear on the reflected image's left is paired with the render's left ear.
  const points = Object.entries(ref.landmarks).map(([name, [x, y]]) => {
    if (ref.mirror && /[LR]$/.test(name)) {
      name = name.slice(0, -1) + (name.endsWith('L') ? 'R' : 'L');
    }
    return { name, p: [ref.mirror ? ref.crop[2] - x : x, y] as Point };
  });
  const rendered = view.landmarks;
  const p: Point[] = [];
  const q: Point[] = [];
  for (const { name, p: point } of points) {
    const landmark = rendered[name];
    if (!landmark || ![...point, landmark.x, landmark.y].every(Number.isFinite)) {
      throw new Error(`${view.name}: missing or invalid landmark ${name}`);
    }
    p.push(point);
    q.push([landmark.x, landmark.y]);
  }
  if (p.length < 2 || p.every(([x, y]) => x === p[0][0] && y === p[0][1])) {
    throw new Error(`${view.name}: need at least two distinct reference landmarks`);
  }
  const chin = points.find(({ name }) => name === 'chin')?.p;
  const ear = points.find(({ name }) => name === 'earTop')?.p;
  if ((view.name === '34' || view.name === 'side') && chin && ear) {
    const referenceDx = chin[0] - ear[0];
    const renderDx = rendered.chin.x - rendered.earTop.x;
    if (referenceDx * renderDx < 0) {
      console.warn(`${view.name} (${view.yawDeg}°): reference faces the opposite way after mirror=${!!ref.mirror}. `
        + `Review mirror=${!ref.mirror} if the render yaw is correct. Scores for this view are diagnostic.`);
    }
  }
  return { p, q, scale: fitSimilarity(p, q).s, hasBothEars: points.some(({ name }) => name.endsWith('L'))
    && points.some(({ name }) => name.endsWith('R')) };
}

function readMask(dir: string, file: string, view: CaptureView): Uint8Array {
  const image = decodePng(fs.readFileSync(path.join(dir, file)));
  if (image.w !== view.width || image.h !== view.height) {
    throw new Error(`${view.name}: PNG dimensions differ from the capture manifest (${file})`);
  }
  return Uint8Array.from({ length: image.w * image.h }, (_, i) => Number(image.rgb[i * 3] >= 128));
}

function writeOverlay(dir: string, file: string, w: number, h: number, render: Uint8Array, warped: Uint8Array) {
  const overlay = new Uint8Array(render.length * 4);
  for (let i = 0; i < render.length; i++) overlay.set(overlayColors[render[i] + 2 * warped[i]], i * 4);
  const output = path.join(dir, path.basename(file, '.png') + '_overlay.png');
  fs.writeFileSync(output, encodePng(overlay, w, h, 3));
  return output;
}

// Below the chin, keep visible hair and drop the neck, shoulders and clothing from the shape score.
function restrictToHeadAndHair(silhouette: Uint8Array, hair: Uint8Array, width: number, chinY: number) {
  for (let i = 0; i < silhouette.length; i++) {
    if (Math.floor(i / width) + 0.5 >= chinY) silhouette[i] = hair[i];
  }
}

// AET-45 lock tips on render and reference alike (see lockTips.ts), in head units (ear top to chin).
function lockTips(view: CaptureView, renderHair: Uint8Array, warpedRef: Uint8Array, refSize: { w: number; h: number }, fit: { s: number; tx: number; ty: number }) {
  const { width: w, height: h, landmarks: lm } = view;
  const panel = compareMasks(new Uint8Array(w * h), w, h, { ...refSize, mask: new Uint8Array(refSize.w * refSize.h).fill(1) }, fit, true).warped;
  const ears = ['earTopL', 'earTopR'].map((k) => lm[k]).filter((p) => p && Number.isFinite(p.x));
  // A capture may carry only the per-side ear tops (earTopL/R); their mean stands in for earTop.
  const earTop = lm.earTop && Number.isFinite(lm.earTop.x) ? lm.earTop
    : ears.length ? { x: ears.reduce((t, p) => t + p.x, 0) / ears.length, y: ears.reduce((t, p) => t + p.y, 0) / ears.length } : undefined;
  if (!earTop) throw new Error(`${view.name}: lock tips need earTop or earTopL/R landmarks`);
  const bilateral = view.name === 'front' || view.name === 'back';
  const cx = bilateral && ears.length === 2 ? (ears[0].x + ears[1].x) / 2 : (earTop.x + lm.chin.x) / 2;
  const cy = bilateral && ears.length === 2 ? (ears[0].y + ears[1].y) / 2 : earTop.y;
  const unit = Math.abs(lm.chin.y - cy);
  const sigma = fit.s / 2;
  const minProminence = Math.max(2 * fit.s, 0.03 * unit);
  const score = (mask: Uint8Array) => findLockTips(contourProfile(blurThreshold(mask, w, h, sigma), panel, w, h, cx, cy), unit, cy, minProminence);
  const clippedRender = renderHair.map((v, i) => v & panel[i]);
  return { render: score(clippedRender), reference: score(warpedRef), refHeadPx: unit / fit.s };
}

function tipsText(t: LockTipStats) {
  return `tips top/lower ${t.count.top}/${t.count.lower} width ${t.medianWidth.toFixed(3)} depth ${t.medianDepth.toFixed(3)}`;
}

function writeTipsOverlay(dir: string, file: string, w: number, h: number, render: Uint8Array, warped: Uint8Array, tips: { render: LockTipStats; reference: LockTipStats }) {
  const overlay = new Uint8Array(render.length * 4);
  for (let i = 0; i < render.length; i++) overlay.set(overlayColors[render[i] + 2 * warped[i]], i * 4);
  const mark = (x0: number, y0: number, color: number[]) => {
    for (let d = -14; d <= 14; d++) for (let t = -1; t <= 1; t++) for (const [x, y] of [[x0 + d, y0 + t], [x0 + t, y0 + d]]) {
      const xi = Math.round(x), yi = Math.round(y);
      if (xi >= 0 && yi >= 0 && xi < w && yi < h) overlay.set(color, (yi * w + xi) * 4);
    }
  };
  for (const t of tips.render.tips) mark(t.x, t.y, [255, 230, 0, 255]);
  for (const t of tips.reference.tips) mark(t.x, t.y, [0, 255, 230, 255]);
  const output = path.join(dir, path.basename(file, '.png') + '_tips.png');
  fs.writeFileSync(output, encodePng(overlay, w, h, 3));
  return output;
}

function metrics({ iou, over, under }: { iou: number; over: number; under: number }) {
  return `IoU=${iou.toFixed(4)} over=${over.toFixed(4)} under=${under.toFixed(4)}`;
}

function main() {
  const [runPath, presetPath, mapPath = fileURLToPath(new URL('./outline-references.json', import.meta.url))] = process.argv.slice(2);
  if (!runPath || !presetPath || process.argv.length > 5) {
    throw new Error('Usage: tsx tools/parity/outline-gate.ts <tag>_outline.json <preset.json> [references.json]');
  }
  const preset = path.basename(presetPath);
  const mapping: Record<string, string> = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
  if (!Object.hasOwn(mapping, preset)) throw new Error(`No outline reference configured for ${preset}`);
  const sidecar = path.resolve(path.dirname(mapPath), mapping[preset]);
  const { sheet, img } = loadRefSheet(sidecar);
  const dir = path.dirname(runPath);
  const run: { views: CaptureView[]; landmarkSource: string } = JSON.parse(fs.readFileSync(runPath, 'utf8'));
  const prepared = views.map(([name, refName]) => {
    const captures = run.views.filter((capture) => capture.name === name);
    const ref = sheet.views[refName];
    if (captures.length !== 1 || !ref) throw new Error(`Expected one capture for ${name} and a reference panel for ${refName}`);
    const [view] = captures;
    if (!view.silhouetteMask || !Number.isFinite(view.landmarks.chin?.y)) {
      throw new Error(`${name}: recapture the run with the silhouette and avatar landmark export`);
    }
    return { view, ref, ...register(view, ref) };
  });
  // Match CPU preview registration. Bilateral views establish one head scale
  // unless the sidecar explicitly requests an independently scaled panel.
  const bilateral = prepared.filter(({ hasBothEars }) => hasBothEars);
  const sharedScale = bilateral.length
    ? bilateral.reduce((sum, { scale }) => sum + scale, 0) / bilateral.length
    : undefined;
  console.log(`Reference ${sidecar}`);
  console.log(`Landmark source ${run.landmarkSource}`);
  console.log('Silhouette scores use the head and visible hair, excluding neck and clothing below the chin.');
  console.log('Overlay colors: coral render, blue reference, gray overlap.');
  console.log('Scores count only pixels inside each reference panel (the crop is all the reference shows).');
  console.log('Locks: silhouette tips (yellow render, cyan reference on _tips.png); width at half depth and depth in head units (ear top to chin).');
  for (const { view, ref, p, q, scale } of prepared) {
    const s = ref.ownScale ? scale : sharedScale ?? scale;
    if (!Number.isFinite(s) || s <= 0) {
      throw new Error(`${view.name}: invalid landmark fit; check the sidecar and mirror setting`);
    }
    const fit = {
      s,
      tx: p.reduce((sum, point, i) => sum + (q[i][0] - s * point[0]) / p.length, 0),
      ty: p.reduce((sum, point, i) => sum + (q[i][1] - s * point[1]) / p.length, 0),
    };
    const { width: w, height: h } = view;
    const renderHair = readMask(dir, view.mask, view);
    const referenceHair = refHairMask(img, ref);
    const hair = compareMasks(renderHair, w, h, referenceHair, fit, true);
    const hairOverlay = writeOverlay(dir, view.mask, w, h, renderHair, hair.warped);

    const renderShape = fillMaskHoles(readMask(dir, view.silhouetteMask, view), w, h);
    const refShape = refSilhouetteMask(img, ref);
    if (!refShape.mask.some(Boolean)) throw new Error(`${view.name}: no reference silhouette detected`);
    const chinY = view.landmarks.chin.y;
    restrictToHeadAndHair(renderShape, renderHair, w, chinY);
    restrictToHeadAndHair(refShape.mask, referenceHair.mask, refShape.w, (chinY - fit.ty) / fit.s);
    const silhouette = compareMasks(renderShape, w, h, refShape, fit, true);
    const shapeOverlay = writeOverlay(dir, view.silhouetteMask, w, h, renderShape, silhouette.warped);

    const tips = lockTips(view, renderHair, hair.warped, referenceHair, fit);
    const tipsOverlay = writeTipsOverlay(dir, view.mask, w, h, renderHair, hair.warped, tips);

    console.log(`${view.name} (${view.yawDeg} deg) hair ${metrics(hair)} scale=${s.toFixed(4)} ${hairOverlay}`);
    console.log(`${view.name} (${view.yawDeg} deg) silhouette ${metrics(silhouette)} scale=${s.toFixed(4)} ${shapeOverlay}`);
    console.log(`${view.name} (${view.yawDeg} deg) locks render ${tipsText(tips.render)} | reference ${tipsText(tips.reference)}`
      + ` (reference head ${tips.refHeadPx.toFixed(0)} px) ${tipsOverlay}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
