import fs from 'node:fs';
import type { ImageFields } from './terms';

export const FLOW_ZONES = ['top', 'sides', 'back', 'fade', 'nape'] as const;
type LockZone = 'top' | 'sides' | 'back';
export interface FlowRegion {
  lockLowerBoundary: [number, number][];
  napeY: number;
  defaultZone: LockZone;
  zones: { name: LockZone; polygon: [number, number][] }[];
}

function polygonContains(polygon: [number, number][], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function readFlowRegions(sidecar: string): Record<string, FlowRegion> | undefined {
  const file = sidecar.replace(/\.json$/, '.flow.json');
  if (!fs.existsSync(file)) return;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const region of Object.values(data.views) as FlowRegion[]) {
    const points = region.lockLowerBoundary;
    if (!Array.isArray(points) || points.length < 2 || !points.every(p => p.length === 2 && p.every(Number.isFinite)) ||
      !points.every((p, i) => i === 0 || p[0] > points[i - 1][0]) || !Number.isFinite(region.napeY) ||
      !FLOW_ZONES.slice(0, 3).includes(region.defaultZone)) throw new Error(`Invalid flow exclusion in ${file}`);
  }
  return data.views;
}

export function applyFlowRegion(image: ImageFields, region: FlowRegion, mirror: boolean) {
  const weights = image.clarity.slice(), zones = new Uint8Array(image.mask.length);
  const boundary = region.lockLowerBoundary;
  for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
    const i = y * image.width + x;
    const px = mirror ? image.width - x - 0.5 : x + 0.5, py = y + 0.5;
    let k = 1;
    while (k < boundary.length - 1 && boundary[k][0] < px) k++;
    const [a, b] = [boundary[k - 1], boundary[k]];
    const t = Math.max(0, Math.min(1, (px - a[0]) / (b[0] - a[0])));
    const lowerY = a[1] + t * (b[1] - a[1]);
    let zone: typeof FLOW_ZONES[number] = region.defaultZone;
    if (py >= lowerY) zone = py >= region.napeY ? 'nape' : 'fade';
    else zone = region.zones.find(r => polygonContains(r.polygon, px, py))?.name ?? zone;
    zones[i] = FLOW_ZONES.indexOf(zone);
    if (!image.mask[i] || zone === 'fade' || zone === 'nape') weights[i] = 0;
  }
  image.flowWeights = weights;
  image.flowZones = zones;
}
