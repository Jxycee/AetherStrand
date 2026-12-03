// Runtime BVH and signed closest-feature query, copied from the frozen head helper without modifying it.
export type Vec3 = [number, number, number];
type Box = { min: Vec3; max: Vec3 };
type Triangle = { index: number; vertices: [number, number, number]; box: Box; normal: Vec3 };
type Node = { box: Box; triangles: Triangle[] } | { box: Box; left: Node; right: Node };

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

export class TriangleSurface {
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
