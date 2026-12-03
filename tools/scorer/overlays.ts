import fs from 'node:fs';
import { encodePng } from '../cards/png';
import { tipsOf, type ImageFields } from './terms';

const palette = [[15, 20, 27], [249, 115, 91], [92, 175, 253], [217, 224, 233]];
export function writeOverlays(prefix: string, render: ImageFields, reference: ImageFields) {
  const { width, height } = render;
  const panels = Array.from({ length: 4 }, () => new Uint8Array(width * height * 4));
  function pixel(panel: number, x: number, y: number, color: readonly number[]) {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    panels[panel].set([...color.slice(0, 3), 255], (y * width + x) * 4);
  }
  function line(panel: number, x: number, y: number, dx: number, dy: number, color: number[]) {
    const length = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    for (let t = 0; t <= length; t++) pixel(panel, Math.round(x + t / length * dx), Math.round(y + t / length * dy), color);
  }
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    const color = palette[render.mask[i] + 2 * reference.mask[i]];
    pixel(0, x, y, color); pixel(1, x, y, color);
    pixel(2, x, y, reference.mask[i] ? [45, 52, 63] : palette[0]);
    const id = render.lockId[i];
    const hash = Math.imul(id + 1, 0x9e3779b1) >>> 0;
    pixel(3, x, y, render.mask[i] && id >= 0 ? [64 + (hash & 127), 64 + ((hash >>> 8) & 127), 64 + ((hash >>> 16) & 127)] : palette[0]);
  }
  const step = Math.max(8, Math.round(reference.unit * 0.1));
  for (let y = step; y < height; y += step) for (let x = step; x < width; x += step) {
    const i = y * width + x;
    if (!reference.mask[i] || (reference.flowWeights ?? reference.clarity)[i] < 0.25) continue;
    const len = step * 0.7;
    line(2, x, y, len * reference.directionX[i], len * reference.directionY[i], [80, 175, 255]);
    if (render.mask[i]) line(2, x, y, len * render.directionX[i], len * render.directionY[i], [255, 140, 95]);
  }
  for (const [image, color] of [[render, [255, 221, 65]], [reference, [60, 235, 225]]] as const) {
    for (const tip of tipsOf(image)) {
      line(1, tip.x - 4, tip.y, 8, 0, [...color]);
      line(1, tip.x, tip.y - 4, 0, 8, [...color]);
    }
  }
  for (let i = 0; i < panels.length; i++) fs.writeFileSync(prefix + '_' + ['outline', 'tips', 'flow', 'locks'][i] + '.png', encodePng(panels[i], width, height, 3));
}
