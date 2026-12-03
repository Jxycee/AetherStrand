import fs from 'node:fs';
import { decodeOctNormal, encodeOctNormal, type CompiledHairMesh } from '../../src/v2/meshSchema';

export type Vec3 = [number, number, number];
type Box = { min: Vec3; max: Vec3 };
type Triangle = { index: number; vertices: [number, number, number]; box: Box; normal: Vec3 };
type Node = { box: Box; triangles: Triangle[] } | { box: Box; left: Node; right: Node };

export interface HeadFit {
  scale: Vec3;
  offset: Vec3;
  height: number;
  width: number;
  depth: number;
  chinY: number;
}

const f32 = Math.fround;
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const magnitude = (p: Vec3) => Math.sqrt(dot(p, p));
const normalized = (p: Vec3): Vec3 => magnitude(p) > 1e-5 ? mul(p, 1 / magnitude(p)) : [0, 0, 0];
const bounds = (): Box => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });

function extend(box: Box, p: Vec3) {
  for (let axis = 0; axis < 3; axis++) {
    box.min[axis] = Math.min(box.min[axis], p[axis]);
    box.max[axis] = Math.max(box.max[axis], p[axis]);
  }
}

export function computeHeadFit(points: readonly Vec3[]): HeadFit {
  if (points.length < 200) throw new Error('Head fit requires at least 200 points');
  const all = bounds();
  for (const p of points) extend(all, p);
  const chinY = all.min[1];
  const height = f32(all.max[1] - chinY);
  if (height < 0.05) throw new Error('Head fit height is under 5 cm');
  const cut = f32(chinY + f32(f32(0.55) * height));
  const upper = points.filter(p => p[1] >= cut);
  if (upper.length < 50) throw new Error('Head fit requires at least 50 cranium points');
  const cranium = bounds();
  for (const p of upper) extend(cranium, p);
  const width = f32(cranium.max[0] - cranium.min[0]);
  const depth = f32(cranium.max[2] - cranium.min[2]);
  // AetherStrandHeadFit's canonical web-bust dimensions and temple scale floor.
  const scale: Vec3 = [f32(width / f32(0.5432)), f32(height / f32(0.742)), f32(depth / f32(0.6104))];
  scale[0] = Math.max(scale[0], f32(f32(0.94) * Math.max(scale[1], scale[2])));
  const offset: Vec3 = [f32(f32(cranium.max[0] + cranium.min[0]) * 0.5), chinY, f32(f32(cranium.max[2] + cranium.min[2]) * 0.5)];
  if (!scale.every(s => s > 0 && Number.isFinite(1 / s)) || !offset.every(Number.isFinite)) throw new Error('Invalid head fit');
  return { scale, offset, height, width, depth, chinY };
}

export function webToHead({ scale, offset }: HeadFit, p: ArrayLike<number>): Vec3 {
  return [
    f32(f32(-p[0] * scale[0]) + offset[0]),
    f32(f32(p[1] * scale[1]) + offset[1]),
    f32(f32(p[2] * scale[2]) + offset[2]),
  ];
}

export function fitMeshToHead(mesh: CompiledHairMesh, fit: HeadFit) {
  const [sx, sy, sz] = fit.scale;
  const normal = (x: number, y: number, z: number): Vec3 => normalized([-x / sx, y / sy, z / sz]);
  for (let i = 0; i < mesh.positions.length / 3; i++) {
    const p = i * 3, t = i * 4;
    mesh.positions.set(webToHead(fit, mesh.positions.subarray(p, p + 3)), p);
    mesh.normals.set(normal(mesh.normals[p], mesh.normals[p + 1], mesh.normals[p + 2]), p);
    const tangent = normalized([-mesh.tangents[t] * sx, mesh.tangents[t + 1] * sy, mesh.tangents[t + 2] * sz]);
    mesh.tangents.set([...tangent, -mesh.tangents[t + 3]], t);
    const dome = decodeOctNormal(mesh.uv2[t], mesh.uv2[t + 1]);
    const oct = encodeOctNormal(...normal(dome.x, dome.y, dome.z));
    mesh.uv2.set([oct.x, oct.y], t);
  }
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const b = mesh.indices[i + 1];
    mesh.indices[i + 1] = mesh.indices[i + 2];
    mesh.indices[i + 2] = b;
  }
}

export function readHeadObj(path: string) {
  const vertices: Vec3[] = [];
  const indices: number[] = [];
  for (const line of fs.readFileSync(path, 'utf8').split(/\r?\n/)) {
    const [kind, a, b, c] = line.trim().split(/\s+/);
    if (kind === 'v') vertices.push([f32(Number(a)), f32(Number(b)), f32(Number(c))]);
    if (kind === 'f') indices.push(Number(a) - 1, Number(b) - 1, Number(c) - 1);
  }
  if (!vertices.length || !indices.length || vertices.some(p => !p.every(Number.isFinite)) ||
    indices.some(i => !Number.isInteger(i) || i < 0 || i >= vertices.length)) throw new Error(`Invalid head surface in ${path}`);
  return { vertices, indices };
}

/** Closest point and barycentrics, using the same feature checks as the Unity binding. */
function closestPoint(p: Vec3, a: Vec3, b: Vec3, c: Vec3): [Vec3, Vec3] {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return [a, [1, 0, 0]];
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return [b, [0, 1, 0]];
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const w = d1 / (d1 - d3);
    return [add(a, mul(ab, w)), [1 - w, w, 0]];
  }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return [c, [0, 0, 1]];
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    return [add(a, mul(ac, w)), [1 - w, 0, w]];
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 >= d3 && d5 >= d6) {
    const w = (d4 - d3) / (d4 - d3 + d5 - d6);
    return [add(b, mul(sub(c, b), w)), [0, 1 - w, w]];
  }
  const denom = 1 / (va + vb + vc), v = vb * denom, w = vc * denom;
  return [add(add(a, mul(ab, v)), mul(ac, w)), [1 - v - w, v, w]];
}

function buildTree(triangles: Triangle[]): Node {
  const box = bounds();
  for (const t of triangles) {
    extend(box, t.box.min);
    extend(box, t.box.max);
  }
  if (triangles.length <= 8) return { box, triangles };
  const size = sub(box.max, box.min);
  const axis = size.indexOf(Math.max(...size));
  triangles.sort((a, b) => (a.box.min[axis] + a.box.max[axis]) - (b.box.min[axis] + b.box.max[axis]) || a.index - b.index);
  const half = triangles.length >>> 1;
  return { box, left: buildTree(triangles.slice(0, half)), right: buildTree(triangles.slice(half)) };
}

function boxDistance2(box: Box, p: Vec3) {
  let distance = 0;
  for (let axis = 0; axis < 3; axis++) distance += Math.max(0, box.min[axis] - p[axis], p[axis] - box.max[axis]) ** 2;
  return distance;
}

export interface SurfaceHit { triangle: number; point: Vec3; bary: Vec3; normal: Vec3; signedDistance: number }

export class HeadSurface {
  private readonly tree: Node;
  private readonly box = bounds();
  private readonly welded: number[];
  private readonly corners: Vec3[];
  private readonly edges = new Map<string, Vec3>();

  constructor(readonly vertices: Vec3[], indices: readonly number[], private readonly windingSign: number) {
    if (windingSign !== 1 && windingSign !== -1) throw new Error('Invalid head-surface winding');
    const first = new Map<string, number>();
    this.welded = vertices.map((p, index) => {
      extend(this.box, p);
      const key = p.join(',');
      if (!first.has(key)) first.set(key, index);
      return first.get(key)!;
    });
    this.corners = vertices.map(() => [0, 0, 0]);
    const triangles: Triangle[] = [];
    for (let i = 0; i < indices.length; i += 3) {
      const corners: [number, number, number] = [indices[i], indices[i + 1], indices[i + 2]];
      const [a, b, c] = corners.map(index => vertices[index]);
      const n = cross(sub(b, a), sub(c, a));
      const area2 = dot(n, n);
      if (!(area2 > 1e-20) || !Number.isFinite(area2)) continue;
      const normal = mul(n, 1 / Math.sqrt(area2));
      const box = bounds();
      for (let k = 0; k < 3; k++) {
        const v = corners[k], l = corners[(k + 1) % 3], r = corners[(k + 2) % 3];
        extend(box, vertices[v]);
        const left = sub(vertices[l], vertices[v]), right = sub(vertices[r], vertices[v]);
        const angle = Math.atan2(magnitude(cross(left, right)), dot(left, right));
        const id = this.welded[v];
        this.corners[id] = add(this.corners[id], mul(normal, angle));
        const key = this.edgeKey(v, l);
        this.edges.set(key, add(this.edges.get(key) ?? [0, 0, 0], normal));
      }
      triangles.push({ index: i / 3, vertices: corners, normal, box });
    }
    if (!triangles.length) throw new Error('No valid head triangles');
    this.tree = buildTree(triangles);
  }

  private edgeKey(a: number, b: number) {
    const u = this.welded[a], v = this.welded[b];
    return u < v ? `${u},${v}` : `${v},${u}`;
  }

  isNear(p: Vec3, pad: number) {
    return p.every((value, axis) => value >= this.box.min[axis] - pad && value <= this.box.max[axis] + pad);
  }

  closest(p: Vec3): SurfaceHit | undefined {
    let hit: { triangle: Triangle; point: Vec3; bary: Vec3 } | undefined;
    let best = Infinity;
    const visit = (node: Node, distance: number) => {
      if (distance > best) return;
      if ('triangles' in node) {
        for (const triangle of node.triangles) {
          const [a, b, c] = triangle.vertices;
          const [point, bary] = closestPoint(p, this.vertices[a], this.vertices[b], this.vertices[c]);
          const delta = sub(p, point), next = dot(delta, delta);
          if (next < best || (next === best && hit && triangle.index < hit.triangle.index)) {
            hit = { triangle, point, bary };
            best = next;
          }
        }
        return;
      }
      const left = boxDistance2(node.left.box, p), right = boxDistance2(node.right.box, p);
      if (left <= right) { visit(node.left, left); visit(node.right, right); }
      else { visit(node.right, right); visit(node.left, left); }
    };
    visit(this.tree, 0);
    if (!hit) return undefined;
    const { triangle, point, bary } = hit;
    const vertex = bary.indexOf(1), edge = bary.indexOf(0);
    let normal = triangle.normal;
    if (vertex >= 0) normal = normalized(this.corners[this.welded[triangle.vertices[vertex]]]);
    else if (edge >= 0) normal = normalized(this.edges.get(this.edgeKey(triangle.vertices[(edge + 1) % 3], triangle.vertices[(edge + 2) % 3]))!);
    if (dot(normal, normal) === 0) return undefined;
    normal = mul(normal, this.windingSign);
    const signedDistance = Math.sqrt(best) * (dot(sub(p, point), normal) >= 0 ? 1 : -1);
    return { triangle: triangle.index, point, bary, normal, signedDistance };
  }
}

export function pushOutOfHead(surface: HeadSurface, positions: Float32Array, margin: number) {
  const distances: number[] = [];
  let skipped = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const p: Vec3 = [positions[i], positions[i + 1], positions[i + 2]];
    if (!surface.isNear(p, margin + 0.02)) continue;
    const hit = surface.closest(p);
    if (!hit) { skipped++; continue; }
    if (hit.signedDistance >= margin) continue;
    const moved = add(hit.point, mul(hit.normal, margin));
    positions.set(moved, i);
    distances.push(magnitude(sub([positions[i], positions[i + 1], positions[i + 2]], p)));
  }
  return { distances, skipped };
}

/** Measure the same neutral mesh features as V2OutlineCapture, in head-bone space. */
export function measureLandmarks(vertices: Vec3[], fit: HeadFit) {
  const [centerX, , centerZ] = fit.offset;
  const { chinY, height, width, depth } = fit;
  let chin: Vec3 | undefined;
  for (const p of vertices) {
    if (Math.abs(p[0] - centerX) > width * 0.05 || p[2] < centerZ + depth * 0.16 ||
      p[1] < chinY - height * 0.02 || p[1] > chinY + height * 0.22) continue;
    if (!chin || p[1] < chin[1]) chin = p;
  }
  const measureEar = (side: number) => {
    const lateral = (p: Vec3) => (p[0] - centerX) * side;
    const elevation = (p: Vec3) => (p[1] - chinY) / height;
    const inBand = (p: Vec3) => elevation(p) >= 0.22 && elevation(p) <= 0.76 && Math.abs(p[2] - centerZ) <= depth * 0.31;
    let cranium = 0, peak = 0;
    for (const p of vertices) {
      if (elevation(p) >= 0.68) cranium = Math.max(cranium, lateral(p));
      if (inBand(p)) peak = Math.max(peak, lateral(p));
    }
    if (cranium <= 0 || peak < cranium * 1.04) return;
    const edge = Math.max(cranium * 1.02, peak * 0.89);
    let top: Vec3 | undefined, lobe: Vec3 | undefined, count = 0;
    for (const p of vertices) {
      if (!inBand(p) || lateral(p) < edge) continue;
      if (!top || p[1] > top[1]) top = p;
      if (!lobe || p[1] < lobe[1]) lobe = p;
      count++;
    }
    if (top && lobe && count >= 3 && top[1] - lobe[1] >= height * 0.06) return { top, lobe };
  };
  const a = measureEar(1), b = measureEar(-1);
  if (chin && a && b) return { source: 'avatar-mesh', chin, topA: a.top, lobeA: a.lobe, topB: b.top, lobeB: b.lobe };
  // Fallback points for the canonical web bust, from V2OutlineCapture.
  return {
    source: 'web-bust-fallback',
    chin: webToHead(fit, [0, 0.012, 0.056680]),
    topA: webToHead(fit, [0.290181, 0.272640, -0.053476]),
    topB: webToHead(fit, [-0.289929, 0.272041, -0.061491]),
    lobeA: webToHead(fit, [0.262323, 0.197532, -0.059908]),
    lobeB: webToHead(fit, [-0.262323, 0.197532, -0.059908]),
  };
}
