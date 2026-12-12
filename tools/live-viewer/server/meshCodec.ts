// Binary message for meshes and the head (plan §4.4), shared by the server and the browser. Pure code: no Node or DOM.
//
// Layout: "AESV" magic, uint32 format version, uint32 header length, UTF-8 JSON header, zero padding to 4 bytes, then the
// typed-array blocks in the order header.blocks lists them, each starting on a 4-byte boundary (little-endian).

export const MAGIC = 'AESV';
export const FORMAT_VERSION = 1;

export type BlockType = 'f32' | 'u32' | 'i32' | 'u16' | 'u8';
export type TypedBlock = Float32Array | Uint32Array | Int32Array | Uint16Array | Uint8Array;
export interface BlockInfo { name: string; type: BlockType; length: number }

const ctor = { f32: Float32Array, u32: Uint32Array, i32: Int32Array, u16: Uint16Array, u8: Uint8Array } as const;
const typeOf = (a: TypedBlock): BlockType =>
  a instanceof Float32Array ? 'f32' : a instanceof Uint32Array ? 'u32' : a instanceof Int32Array ? 'i32' : a instanceof Uint16Array ? 'u16' : 'u8';
const align4 = (n: number) => (n + 3) & ~3;

/** Fixed block order for hair meshes (§4.4). Extra blocks may follow; the header names every block. */
export const MESH_BLOCK_ORDER = [
  'positions', 'normals', 'tangents', 'uv0', 'uv1', 'uv2', 'uv3', 'colors', 'indices',
  'cardTriangleStart', 'cardVertexStart', 'cardLockId', 'cardLayer', 'cardKind', 'cardBishopMaxDeg', 'cardTile',
  'guidePointCount', 'guidePoints', 'scalpMask', 'scalpLength',
] as const;

/** Card kinds in cardKind: 0 guide, 1 child, 2 innerMass, 3 shortLock. */
export const CARD_KINDS = ['guide', 'child', 'inner', 'shortLock'] as const;

export function encodeMessage<H extends object>(header: H, blocks: Record<string, TypedBlock>, order: readonly string[] = Object.keys(blocks)): ArrayBuffer {
  const names = [...order.filter(n => n in blocks), ...Object.keys(blocks).filter(n => !order.includes(n))];
  const info: BlockInfo[] = names.map(name => ({ name, type: typeOf(blocks[name]), length: blocks[name].length }));
  const json = new TextEncoder().encode(JSON.stringify({ ...header, blocks: info }));
  let size = align4(12 + json.length);
  for (const n of names) size += align4(blocks[n].byteLength);
  const buffer = new ArrayBuffer(size);
  const bytes = new Uint8Array(buffer), view = new DataView(buffer);
  for (let i = 0; i < 4; i++) bytes[i] = MAGIC.charCodeAt(i);
  view.setUint32(4, FORMAT_VERSION, true);
  view.setUint32(8, json.length, true);
  bytes.set(json, 12);
  let offset = align4(12 + json.length);
  for (const n of names) {
    const b = blocks[n];
    bytes.set(new Uint8Array(b.buffer, b.byteOffset, b.byteLength), offset);
    offset += align4(b.byteLength);
  }
  return buffer;
}

export function decodeMessage<H = Record<string, unknown>>(buffer: ArrayBuffer): { header: H & { blocks: BlockInfo[] }; blocks: Record<string, TypedBlock> } {
  const bytes = new Uint8Array(buffer), view = new DataView(buffer);
  if (buffer.byteLength < 12 || String.fromCharCode(...bytes.subarray(0, 4)) !== MAGIC) throw new Error('Not an AESV message');
  const version = view.getUint32(4, true);
  if (version !== FORMAT_VERSION) throw new Error(`Unsupported AESV version ${version}`);
  const headerLength = view.getUint32(8, true);
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + headerLength)));
  const blocks: Record<string, TypedBlock> = {};
  let offset = align4(12 + headerLength);
  for (const { name, type, length } of header.blocks as BlockInfo[]) {
    const C = ctor[type];
    if (offset % C.BYTES_PER_ELEMENT !== 0 || offset + length * C.BYTES_PER_ELEMENT > buffer.byteLength) throw new Error(`Block ${name} is out of range`);
    blocks[name] = new C(buffer, offset, length);
    offset += align4(length * C.BYTES_PER_ELEMENT);
  }
  if (offset !== buffer.byteLength) throw new Error('AESV message has trailing bytes');
  return { header, blocks };
}
