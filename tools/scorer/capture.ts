import fs from 'node:fs';
import type { CaptureView } from './raster';

export interface CaptureManifest {
  tag: string;
  landmarkSource: string;
  atlas: number;
  msaa: number;
  anisotropicFiltering: string;
  views: CaptureView[];
}

export function readCapture(file: string): CaptureManifest {
  const capture: CaptureManifest = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (capture.atlas !== 1 || capture.msaa !== 1 || capture.anisotropicFiltering !== 'ForceEnable') {
    throw new Error('Capture requires atlas=1, msaa=1 and anisotropicFiltering=ForceEnable. Recapture missing or incompatible metadata.');
  }
  const names = ['front', '34', 'side', 'back'];
  if (!Array.isArray(capture.views) || capture.views.length !== names.length || names.some((name, index) => {
    const v = capture.views[index];
    return v.name !== name || v.width !== 1024 || v.height !== 1024 || v.worldToClip.length !== 16 || !v.worldToClip.every(Number.isFinite);
  })) throw new Error('Capture requires the four 1024 px Unity views and finite camera matrices');
  return capture;
}
