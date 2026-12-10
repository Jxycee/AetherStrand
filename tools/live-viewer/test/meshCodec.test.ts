// The AESV codec (plan §4.4): round trip, alignment, block order, and a real compiled mesh.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeMessage, encodeMessage, FORMAT_VERSION, MAGIC, MESH_BLOCK_ORDER } from '../server/meshCodec';
import { cardFromColor, idColor, idFamily, familyColors, hsvToRgb32 } from '../server/palette';

test('round trip keeps header and every block type exactly', () => {
  const blocks = {
    a: Float32Array.from([1.5, -2, Math.PI]), b: Uint32Array.from([0, 1, 4294967295]), c: Int32Array.from([-1, 7]),
    d: Uint16Array.from([1, 2, 3]), e: Uint8Array.from([9, 8, 7, 6, 5]),
  };
  const buf = encodeMessage({ hello: 'wörld', n: 3 }, blocks);
  const { header, blocks: out } = decodeMessage<{ hello: string; n: number }>(buf);
  assert.equal(header.hello, 'wörld');
  assert.equal(header.n, 3);
  for (const [k, v] of Object.entries(blocks)) {
    assert.equal(out[k].constructor, v.constructor, k);
    assert.deepEqual(Array.from(out[k]), Array.from(v), k);
  }
  assert.equal(new TextDecoder().decode(new Uint8Array(buf, 0, 4)), MAGIC);
  assert.equal(new DataView(buf).getUint32(4, true), FORMAT_VERSION);
});

test('every block starts on a 4-byte boundary, in the fixed mesh order', () => {
  const blocks: Record<string, Uint8Array | Float32Array> = { indices: new Uint8Array(3), positions: new Float32Array(5), extra: new Uint8Array(1) };
  const buf = encodeMessage({}, blocks, MESH_BLOCK_ORDER);
  const { header, blocks: out } = decodeMessage(buf);
  assert.deepEqual(header.blocks.map(b => b.name), ['positions', 'indices', 'extra']);
  for (const b of Object.values(out)) assert.equal(b.byteOffset % 4, 0);
  assert.equal(buf.byteLength % 4, 0);
});

test('bad input is rejected', () => {
  assert.throws(() => decodeMessage(new ArrayBuffer(8)), /Not an AESV/);
  const buf = encodeMessage({}, { a: new Float32Array(2) });
  new DataView(buf).setUint32(4, 99, true);
  assert.throws(() => decodeMessage(buf), /Unsupported AESV version/);
  const longer = new Uint8Array(encodeMessage({}, { a: new Float32Array(2) }).byteLength + 4);
  longer.set(new Uint8Array(encodeMessage({}, { a: new Float32Array(2) })));
  assert.throws(() => decodeMessage(longer.buffer), /trailing/);
});

test('ID colours round trip and follow Unity (card + 1, R low byte)', () => {
  assert.deepEqual(idColor(0), [1, 0, 0]);
  assert.deepEqual(idColor(255), [0, 1, 0]);
  assert.deepEqual(idColor(65535), [0, 0, 1]);
  for (const k of [0, 1, 254, 255, 256, 752, 70000]) assert.equal(cardFromColor(...idColor(k)), k);
  assert.equal(cardFromColor(0, 0, 0), -1);
});

test('families follow Unity IdFamily and palette', () => {
  assert.equal(idFamily('crest_4', 1), 'crest');
  assert.equal(idFamily('flareL_2', 1), 'flare');
  assert.equal(idFamily(null, 0), 'inner');
  assert.equal(idFamily(null, 4), 'FadeCaps');
  assert.equal(idFamily('solo', 1), 'solo');
  assert.deepEqual(hsvToRgb32(0, 0, 1), [255, 255, 255]);
  const f = familyColors(['crest', 'FadeCaps', 'MainLocks']);
  assert.deepEqual(f.crest, [60, 200, 255]);
  // Extras in ordinal order: FadeCaps (k=0, hue 0.13), MainLocks (k=1, hue 0.50) — as Unity's mq16b legend shows.
  assert.deepEqual(f.FadeCaps, [255, 224, 115]);
  assert.deepEqual(f.MainLocks, [115, 255, 255]);
});
