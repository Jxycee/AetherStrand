// Tobin's head and body, loaded once from contentRoot through the contract, and packed for /api/head.
// The render draws are already in Unity world space; the hair goes head space -> world through headToWorld.
import path from 'node:path';
import type { Contract, Head } from './contract';
import { encodeMessage } from './meshCodec';

export interface HeadAnchors {
  /** Head bone world position (translation of headToWorld, row-major). */
  position: [number, number, number];
  /** Head-local up in world space (about 7 degrees off world up). */
  up: [number, number, number];
}

export function headAnchors(headToWorld: readonly number[]): HeadAnchors {
  const m = headToWorld;
  const up: [number, number, number] = [m[1], m[5], m[9]];
  const l = Math.hypot(...up);
  return { position: [m[3], m[7], m[11]], up: [up[0] / l, up[1] / l, up[2] / l] };
}

export interface HeadAssets { head: Head; message: ArrayBuffer; anchors: HeadAnchors }

const cache = new Map<string, HeadAssets>();

export function loadHeadAssets(c: Contract, objRel: string, renderRel: string): HeadAssets {
  const key = `${c.contentRoot}|${objRel}|${renderRel}`.toLowerCase();
  const hit = cache.get(key);
  if (hit) return hit;
  const head = c.loadHead(path.join(c.contentRoot, objRel), path.join(c.contentRoot, renderRel));

  // Merge every draw into one indexed mesh. Each draw's winding is set so its faces point away from its own centre,
  // which lets the browser cull back faces of the closed head and body (single-sided, as plan §4.3 asks).
  const posParts: Float32Array[] = [], idxParts: Uint32Array[] = [], partParts: Uint8Array[] = [];
  let base = 0;
  for (const draw of head.draws) {
    const p = draw.positions, count = p.length / 3;
    let cx = 0, cy = 0, cz = 0;
    for (let i = 0; i < p.length; i += 3) { cx += p[i]; cy += p[i + 1]; cz += p[i + 2]; }
    cx /= count; cy /= count; cz /= count;
    const all = draw.groups.flatMap(g => Array.from(g.indices));
    let outward = 0;
    for (let i = 0; i < all.length; i += 3) {
      const a = all[i] * 3, b = all[i + 1] * 3, d = all[i + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      outward += nx * (p[a] - cx) + ny * (p[a + 1] - cy) + nz * (p[a + 2] - cz);
    }
    const idx = new Uint32Array(all.length);
    for (let i = 0; i < all.length; i += 3) {
      idx[i] = all[i] + base;
      idx[i + 1] = (outward >= 0 ? all[i + 1] : all[i + 2]) + base;
      idx[i + 2] = (outward >= 0 ? all[i + 2] : all[i + 1]) + base;
    }
    posParts.push(p); idxParts.push(idx); partParts.push(new Uint8Array(count).fill(draw.head ? 1 : 0));
    base += count;
  }
  const concat = <T extends Float32Array | Uint32Array | Uint8Array>(parts: T[], C: new (n: number) => T) => {
    const out = new C(parts.reduce((s, x) => s + x.length, 0));
    let o = 0;
    for (const x of parts) { out.set(x as any, o); o += x.length; }
    return out;
  };
  const anchors = headAnchors(head.headToWorld);
  const message = encodeMessage(
    { kind: 'head', headToWorld: head.headToWorld, anchors, draws: head.draws.length, objPath: objRel, renderPath: renderRel },
    { positions: concat(posParts, Float32Array), indices: concat(idxParts, Uint32Array), isHead: concat(partParts, Uint8Array) },
  );
  const assets = { head, message, anchors };
  cache.set(key, assets);
  return assets;
}
