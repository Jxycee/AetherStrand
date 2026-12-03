import { boundary } from './terms';

/** Exact Euclidean distance to foreground pixels, using separable lower envelopes. */
export function distanceField(mask: Uint8Array, width: number, height: number) {
  const result = Float64Array.from(mask, value => value ? 0 : 1e12);
  function transform(values: number[]) {
    const n = values.length, locations = new Int32Array(n), cuts = new Float64Array(n + 1), out = new Float64Array(n);
    let k = 0; cuts[0] = -Infinity; cuts[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let p = locations[k];
      let cut = (values[q] + q * q - values[p] - p * p) / (2 * (q - p));
      while (cut <= cuts[k]) { k--; p = locations[k]; cut = (values[q] + q * q - values[p] - p * p) / (2 * (q - p)); }
      k++; locations[k] = q; cuts[k] = cut; cuts[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (cuts[k + 1] < q) k++; out[q] = (q - locations[k]) ** 2 + values[locations[k]]; }
    return out;
  }
  for (let y = 0; y < height; y++) result.set(transform(Array.from(result.subarray(y * width, (y + 1) * width))), y * width);
  for (let x = 0; x < width; x++) {
    const column = transform(Array.from({ length: height }, (_, y) => result[y * width + x]));
    for (let y = 0; y < height; y++) result[y * width + x] = Math.sqrt(column[y]);
  }
  return result;
}

export function referenceBlob(mask: Uint8Array, width: number, height: number, unit: number) {
  type Point = [number, number];
  const points = boundary(mask, width, height).map((i): Point => [i % width, Math.floor(i / width)]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const chain = (points: Point[]) => {
    const hull: Point[] = [];
    for (const p of points) {
      while (hull.length > 1 && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop();
      hull.push(p);
    }
    return hull;
  };
  const lower = chain(points), upper = chain(points.slice().reverse());
  const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  const distances = distanceField(mask, width, height), output = new Uint8Array(mask.length);
  const radiusPixels = 0.10 * unit;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    const inside = hull.length >= 3 && hull.every((a, k) => cross(a, hull[(k + 1) % hull.length], [x, y]) >= 0);
    output[i] = Number(mask[i] || distances[i] <= radiusPixels || inside);
  }
  return { mask: output, radiusHeadUnits: 0.10, hullPoints: hull.length };
}

export function areaAdded(original: Uint8Array, blob: Uint8Array, unit: number) {
  let originalPixels = 0, blobPixels = 0, addedPixels = 0;
  for (let i = 0; i < original.length; i++) {
    originalPixels += original[i]; blobPixels += blob[i]; addedPixels += Number(blob[i] && !original[i]);
  }
  return { originalPixels, blobPixels, addedPixels, addedHeadUnitsSquared: addedPixels / unit ** 2, addedFraction: addedPixels / Math.max(1, originalPixels) };
}
