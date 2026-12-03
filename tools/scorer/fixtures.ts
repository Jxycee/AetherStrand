import { allocateCompiledHairMesh } from '../../src/v2/meshSchema';
import type { prepareHair } from './raster';

const attributes = ['positions', 'normals', 'tangents', 'uv0', 'uv1', 'uv2', 'uv3', 'colors'] as const;
const components = [3, 3, 4, 4, 4, 4, 4, 4];
const stride = components.reduce((a, b) => a + b, 0);
const cardUOffset = 10;
type Vertex = number[];

function interpolate(a: Vertex, b: Vertex, t: number): Vertex {
  return a.map((v, i) => v + (b[i] - v) * t);
}

function clip(polygon: Vertex[], edge: number, lower: boolean): Vertex[] {
  const out: Vertex[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const da = a[cardUOffset] - edge, db = b[cardUOffset] - edge;
    const aInside = lower ? da >= 0 : da <= 0, bInside = lower ? db >= 0 : db <= 0;
    if (aInside) out.push(a);
    if (aInside !== bInside) out.push(interpolate(a, b, da / (da - db)));
  }
  return out;
}

/** Cut actual mesh triangles into four longitudinal ribbons before depth, alpha, flow and ID rasterization. */
export function splitLockRibbons(hair: ReturnType<typeof prepareHair>) {
  const source = hair.compiled.mesh;
  const vertices: number[] = [], cards: number[] = [];
  let cutTriangles = 0;
  const readVertex = (index: number): Vertex => {
    const values: number[] = [];
    attributes.forEach((name, i) => {
      const count = components[i];
      for (let k = 0; k < count; k++) values.push(source[name][index * count + k]);
    });
    return values;
  };
  for (let i = 0; i < source.indices.length; i += 3) {
    const triangle = [readVertex(source.indices[i]), readVertex(source.indices[i + 1]), readVertex(source.indices[i + 2])];
    const card = hair.cardByTriangle[i / 3];
    for (let ribbon = 0; ribbon < 4; ribbon++) {
      // Internal gaps are 10% of a ribbon's width, keeping the source lock's two outer edges.
      // Gaps physically separate ribbons so fragment measurements can see them where the reference resolves them.
      const lower = ribbon / 4 + (ribbon > 0 ? 0.0125 : 0);
      const upper = (ribbon + 1) / 4 - (ribbon < 3 ? 0.0125 : 0);
      const polygon = clip(clip(triangle, lower, true), upper, false);
      for (let t = 1; t + 1 < polygon.length; t++) {
        const [a, b, c] = [polygon[0], polygon[t], polygon[t + 1]];
        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
        if (!cross.some(v => v !== 0)) continue;
        vertices.push(...a, ...b, ...c);
        cards.push(card * 4 + ribbon);
        cutTriangles++;
      }
    }
  }
  const count = vertices.length / stride;
  const mesh = allocateCompiledHairMesh(count, count);
  let base = 0;
  attributes.forEach((name, a) => {
    const count = components[a];
    for (let i = 0; i < mesh.vertexCount; i++) for (let k = 0; k < count; k++) mesh[name][i * count + k] = vertices[i * stride + base + k];
    base += count;
  });
  for (let i = 0; i < count; i++) mesh.indices[i] = i;
  // Each of the four ribbons and all its child cards retain the original parent guide's ID.
  const lockIds = hair.lockIds.flatMap(id => [id, id, id, id]);
  return {
    hair: { ...hair, compiled: { ...hair.compiled, mesh }, cardByTriangle: Int32Array.from(cards), lockIds },
    geometry: { inputTriangles: source.indices.length / 3, outputTriangles: cutTriangles,
      inputCards: hair.lockIds.length, outputCards: hair.lockIds.length * 4, ribbonsPerCard: 4,
      internalGapFractionOfRibbon: 0.1, parentIdsPreserved: true },
  };
}
