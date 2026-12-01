// npx tsx tools/parity/outline-gate.ts <tag>_outline.json <preset.json> [references.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng } from '../cards/png';
import { compareMasks, decodePng, fillMaskHoles, fitSimilarity, loadRefSheet, refHairMask, refSilhouetteMask, type RefView } from '../preview/outline';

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

function register(view: CaptureView, ref: RefView) {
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

    console.log(`${view.name} (${view.yawDeg} deg) hair ${metrics(hair)} scale=${s.toFixed(4)} ${hairOverlay}`);
    console.log(`${view.name} (${view.yawDeg} deg) silhouette ${metrics(silhouette)} scale=${s.toFixed(4)} ${shapeOverlay}`);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
