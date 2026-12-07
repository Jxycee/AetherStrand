// Bakes AetherStrand_V2StrandShift.png: the V2 hair shader's _ShiftMap, sampled in card space (uv0.x across the card,
// uv0.y root to tip). Each column band is one strand:
//   R = tangent shift (0.5 = none), so each strand's highlight sits a little higher or lower along the lock;
//   G = highlight strength (0.5 = unchanged), so some strands catch more light than their neighbours.
// Used only when a material opts in (_LockStrandShift / _StrandSpecVar > 0); the default gray map changes nothing.
// Deterministic: same seed, same bytes. Usage: node tools/cards/bake_strand_shift.mjs [out.png]
import fs from 'node:fs';
import zlib from 'node:zlib';

const W = 256, H = 256, SEED = 20261207;
const out = process.argv[2] ?? 'unity-plugin/com.aetherstrand.sculptedhair/Textures/AetherStrand_V2StrandShift.png';

let state = SEED >>> 0;
const rand = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };

// Strand bands across the card: widths 2-7 px, so about 55 strands per card.
const strands = [];
for (let x = 0; x < W;) {
  const w = 2 + Math.floor(rand() * 6);
  // Shift: neighbours differ (alternate the side of 0.5) so adjacent strands never share one highlight line.
  const side = strands.length % 2 ? 1 : -1;
  const shift = 0.5 + side * (0.12 + 0.38 * rand());
  // Strength: most strands near unchanged, some dim, a few bright.
  const r = rand();
  const strength = r < 0.25 ? 0.15 + 0.25 * rand() : r < 0.9 ? 0.45 + 0.2 * rand() : 0.85 + 0.15 * rand();
  strands.push({ x0: x, w, shift, strength, phase: rand() * Math.PI * 2, drift: 0.6 + 1.4 * rand() });
  x += w;
}

const px = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) {
  const v = y / (H - 1);
  for (let x = 0; x < W; x++) {
    // Strands wander slightly across the card along their length (no perfectly straight stripes).
    let best = strands[0], bestD = Infinity;
    for (const s of strands) {
      const c = s.x0 + s.w / 2 + Math.sin(v * Math.PI * s.drift + s.phase) * 1.5;
      const d = Math.abs(x + 0.5 - c) - s.w / 2;
      if (d < bestD) { bestD = d; best = s; }
    }
    // Slow change along the strand so one strand's highlight does not stay level from root to tip.
    const along = 0.08 * Math.sin(v * Math.PI * 2 * best.drift + best.phase);
    const R = Math.min(1, Math.max(0, best.shift + along));
    const G = best.strength;
    const i = (y * W + x) * 3;
    px[i] = Math.round(R * 255); px[i + 1] = Math.round(G * 255); px[i + 2] = 128;
  }
}

// Minimal PNG writer (8-bit RGB, no filter).
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
fs.writeFileSync(out, Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]));
console.log(`${out}: ${W}x${H}, ${strands.length} strands`);
