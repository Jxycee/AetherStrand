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

  // Merge every draw into one indexed mesh, Unity's own winding untouched (the browser draws the clay double-sided, so no
  // winding guess is needed). Index order: every unpainted submesh first, then the submeshes with group.paint (the
  // ScalpFade ones), so the browser can give them their own material with one geometry group each.
  const posParts: Float32Array[] = [], scalpParts: Float32Array[] = [], partParts: Uint8Array[] = [];
  const plain: number[] = [], painted: number[] = [];
  let base = 0;
  for (const draw of head.draws) {
    const count = draw.positions.length / 3;
    for (const g of draw.groups) {
      const into = g.paint ? painted : plain;
      for (let i = 0; i < g.indices.length; i++) into.push(g.indices[i] + base);
    }
    posParts.push(draw.positions); scalpParts.push(draw.scalp); partParts.push(new Uint8Array(count).fill(draw.head ? 1 : 0));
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
    { kind: 'head', headToWorld: head.headToWorld, anchors, draws: head.draws.length, objPath: objRel, renderPath: renderRel, paintedIndexStart: plain.length },
    {
      positions: concat(posParts, Float32Array), scalp: concat(scalpParts, Float32Array),
      indices: Uint32Array.from([...plain, ...painted]), isHead: concat(partParts, Uint8Array),
    },
  );
  const assets = { head, message, anchors };
  cache.set(key, assets);
  return assets;
}
