// Rewrites a meshopt-compressed GLB (EXT_meshopt_compression, what Tripo exports) as a plain GLB, so the Python reader
// needs no codec. Decoding is three.js's own MeshoptDecoder, already a dependency. Nothing else in the file changes:
// quantized accessors, node transforms, UVs and embedded images pass through untouched.
//
// Usage: node tools/mesh-to-guides/decompressGlb.mjs <in.glb> <out.glb>
import fs from 'node:fs';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw Error('Usage: decompressGlb.mjs <in.glb> <out.glb>');
const bytes = fs.readFileSync(input);
if (bytes.length < 20 || bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(4) !== 2) throw Error('Expected a glTF 2 GLB');
let json, bin;
for (let at = 12; at + 8 <= bytes.length;) {
  const size = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4), data = bytes.subarray(at + 8, at + 8 + size);
  if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8'));
  if (type === 0x004e4942) bin = data;
  at += 8 + size;
}
if (!json || !bin) throw Error('GLB has no JSON or BIN chunk');
await MeshoptDecoder.ready;

const EXT = 'EXT_meshopt_compression';
const parts = [];
let length = 0;
const push = data => {
  const offset = length, pad = (4 - (data.length % 4)) % 4;
  parts.push(Buffer.from(data.buffer, data.byteOffset, data.length), Buffer.alloc(pad));
  length += data.length + pad;
  return offset;
};
let decodedViews = 0;
for (const view of json.bufferViews ?? []) {
  const m = view.extensions?.[EXT];
  let data;
  if (m) {
    if ((m.buffer ?? 0) !== 0) throw Error('External compressed buffer unsupported');
    data = new Uint8Array(m.count * m.byteStride);
    const start = m.byteOffset ?? 0;
    MeshoptDecoder.decodeGltfBuffer(data, m.count, m.byteStride, bin.subarray(start, start + m.byteLength), m.mode, m.filter);
    delete view.extensions[EXT];
    if (!Object.keys(view.extensions).length) delete view.extensions;
    decodedViews++;
  } else {
    if ((view.buffer ?? 0) !== 0) throw Error('External buffer unsupported');
    const start = view.byteOffset ?? 0;
    data = bin.subarray(start, start + view.byteLength);
  }
  view.buffer = 0;
  view.byteLength = data.length;
  view.byteOffset = push(data);
}
// gltfpack adds a fallback buffer for decoders without the extension; everything now lives in the one BIN chunk.
json.buffers = [{byteLength: length}];
for (const key of ['extensionsUsed', 'extensionsRequired']) {
  if (!json[key]) continue;
  json[key] = json[key].filter(e => e !== EXT);
  if (!json[key].length) delete json[key];
}
let text = Buffer.from(JSON.stringify(json), 'utf8');
text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(20), binHead = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0);
head.writeUInt32LE(2, 4);
head.writeUInt32LE(20 + text.length + 8 + length, 8);
head.writeUInt32LE(text.length, 12);
head.writeUInt32LE(0x4e4f534a, 16);
binHead.writeUInt32LE(length, 0);
binHead.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(output, Buffer.concat([head, text, binHead, ...parts]));
console.log(`${decodedViews} meshopt views decoded -> ${output}`);
