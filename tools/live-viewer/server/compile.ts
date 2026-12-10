// Compile a preset exactly as the frozen scorer does (prepareHair), plus what prepareHair keeps to itself.
//
// prepareHair compiles inside itself with its own observer, so it can't also hand back the Bishop frames. This file runs
// the same steps with the contract's exports: compile with one observer (cards + frames), fitMeshToHead, pushOutOfHead
// 3 mm, card grouping, lock ids. contract.test.ts checks the result equals prepareHair byte for byte (plan L2).
// It then adds Unity's ID-pass card list (V2LookRender.IdPass) and world-space buffers for the browser.
import crypto from 'node:crypto';
import fs from 'node:fs';
import type { CardAtlasLayout, CompiledGuideCurve, Contract, Head, HairCompileResult, RibbonFrame } from './contract';
import { encodeMessage, MESH_BLOCK_ORDER } from './meshCodec';
import { familyColors, idFamily, type RGB } from './palette';
import { bakeScalpFade, webToMmFor } from './scalpFade';

export type CardKind = 'guide' | 'child' | 'inner';
/** One card, in the fields and order of Unity's <tag>_id_legend.json cards[]. */
export interface CardInfo { card: number; guideId: string; family: string; kind: CardKind; parent: number; childIndex: number; layer: number }

export interface PrepareResult {
  compiled: HairCompileResult;
  push: unknown;
  cardByTriangle: Int32Array;
  lockIds: number[];
  /** Emitted curves in card order (the observer order, which is the mesh order). */
  emitted: CompiledGuideCurve[];
  /** Largest normal step between neighbouring Bishop frames, per card (degrees). */
  cardBishopMaxDeg: Float32Array;
}

const bishopStep = (frames: readonly RibbonFrame[]) => {
  let worst = 0;
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1].normal, b = frames[i].normal;
    const c = Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
    worst = Math.max(worst, (Math.acos(c) * 180) / Math.PI);
  }
  return worst;
};

/** prepareHair's steps (tools/scorer/raster.ts), with the Bishop frames observed too. */
export function prepareWithFrames(c: Contract, preset: unknown, head: Head): PrepareResult {
  const emitted: CompiledGuideCurve[] = [];
  const bishop: number[] = [];
  const compiled = c.compileHairPresetV2(preset, (curve, frames) => {
    if (curve.points.length >= 2) { emitted.push(curve); bishop.push(bishopStep(frames)); }
  });
  const { mesh, guides } = compiled;
  c.fitMeshToHead(mesh, head.fit);
  const push = c.pushOutOfHead(head.surface, mesh.positions, 0.003);
  const parentIds = new Map(guides.map((guide, i) => [guide, i + 1]));
  const cardByTriangle = new Int32Array(mesh.indices.length / 3);
  let lastVertex = -1, card = -1;
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const a = mesh.indices[i], b = mesh.indices[i + 1], d = mesh.indices[i + 2];
    if (Math.min(a, b, d) > lastVertex) card++;
    lastVertex = Math.max(lastVertex, a, b, d);
    cardByTriangle[i / 3] = card;
  }
  if (card + 1 !== emitted.length) throw new Error(`Card geometry has ${card + 1} groups for ${emitted.length} emitted curves`);
  const lockIds = emitted.map(curve => curve.parentIndex >= 0 ? curve.parentIndex + 1 : parentIds.get(curve)!);
  if (lockIds.some(id => !Number.isInteger(id))) throw new Error('Emitted card has no guide ID');
  return { compiled, push, cardByTriangle, lockIds, emitted, cardBishopMaxDeg: Float32Array.from(bishop) };
}

/** First triangle and first vertex of every card (cards are contiguous in both). */
export function cardRanges(indices: Uint32Array, cardByTriangle: Int32Array, cardCount: number) {
  const triStart = new Uint32Array(cardCount + 1), vertStart = new Uint32Array(cardCount + 1);
  let card = -1;
  for (let t = 0; t < cardByTriangle.length; t++) {
    if (cardByTriangle[t] !== card) {
      card = cardByTriangle[t];
      triStart[card] = t;
      vertStart[card] = Math.min(indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]);
    }
  }
  // Closing entries: one past the last triangle and one past the largest vertex index in use.
  triStart[cardCount] = cardByTriangle.length;
  let maxV = -1;
  for (let i = 0; i < indices.length; i++) if (indices[i] > maxV) maxV = indices[i];
  vertStart[cardCount] = maxV + 1;
  return { triStart, vertStart };
}

/** Unity's card list (V2LookRender.IdPass): kind, parent, family, guideId, childIndex, layer. */
export function cardList(compiled: HairCompileResult, emitted: CompiledGuideCurve[], firstVertex: Uint32Array): CardInfo[] {
  const guideIndex = new Map(compiled.guides.map((g, k) => [g, k]));
  const inner = new Set(compiled.innerMass);
  const childSeen = new Map<number, number>();
  const uv3 = compiled.mesh.uv3;
  return emitted.map((g, card) => {
    const layer = Math.round(uv3[firstVertex[card] * 4 + 3]);
    const parent = g.parentIndex >= 0 ? g.parentIndex : (guideIndex.get(g) ?? -1);
    const src = parent >= 0 && parent < compiled.guides.length ? compiled.guides[parent] : g;
    const id = src.authoredGuide?.id ?? null;
    const kind: CardKind = inner.has(g) ? 'inner' : g.parentIndex >= 0 ? 'child' : 'guide';
    let childIndex = -1;
    if (kind === 'child') { childIndex = childSeen.get(parent) ?? 0; childSeen.set(parent, childIndex + 1); }
    const family = kind === 'inner' ? 'inner' : idFamily(id, layer);
    const innerOrdinal = card - (emitted.length - compiled.innerMass.length);
    const guideId = id ?? (kind === 'inner' ? `inner_${innerOrdinal}` : `guide#${parent}`);
    return { card, guideId, family, kind, parent, childIndex, layer };
  });
}

/** Row-major 4x4 times point. */
const mulPoint = (m: readonly number[], x: number, y: number, z: number): [number, number, number] =>
  [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
const mulDir = (m: readonly number[], x: number, y: number, z: number): [number, number, number] => {
  const v: [number, number, number] = [m[0] * x + m[1] * y + m[2] * z, m[4] * x + m[5] * y + m[6] * z, m[8] * x + m[9] * y + m[10] * z];
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

export function sha256(bytes: Uint8Array | string) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

export interface CompileOutput {
  prepared: PrepareResult;
  cards: CardInfo[];
  families: Record<string, RGB>;
  message: ArrayBuffer;
  summary: Record<string, unknown>;
}

export interface CompileInputs {
  contract: Contract;
  head: Head;
  atlasLayout: CardAtlasLayout;
  presetPath: string;        // contentRoot-relative, for display
  presetAbs: string;         // already checked by security.ts
  source: Record<string, unknown>; // contentRoot git info for the header
  /** 'draft' compiles an in-memory copy with useCustomRealHead: false (plan §6.3); the file is never touched. */
  mode?: CompileMode;
  /** Preset bytes already read (the watcher passes them so a mid-save file is read once). */
  bytes?: Uint8Array;
}

export type CompileMode = 'full' | 'draft';

/** A preset file that isn't valid JSON (often a save in progress), with its line and column. */
export class PresetParseError extends Error {
  constructor(message: string, readonly line: number | null, readonly column: number | null) { super(message); }
}

export function parsePreset(bytes: Uint8Array): any {
  const text = new TextDecoder().decode(bytes);
  try {
    return JSON.parse(text);
  } catch (err) {
    const msg = String((err as Error).message);
    let line: number | null = null, column: number | null = null;
    const lc = /line (\d+) column (\d+)/.exec(msg);
    const pos = /position (\d+)/.exec(msg);
    if (lc) { line = Number(lc[1]); column = Number(lc[2]); }
    else if (pos) {
      const before = text.slice(0, Number(pos[1])).split('\n');
      line = before.length; column = before[before.length - 1].length + 1;
    } else if (text.trim() === '' || /end of JSON/i.test(msg)) {
      const lines = text.split('\n');
      line = lines.length; column = lines[lines.length - 1].length + 1;
    }
    throw new PresetParseError(msg, line, column);
  }
}

/** Compiles one preset and packs the AESV mesh message (world space) with its JSON summary. */
export function compilePreset(inp: CompileInputs): CompileOutput {
  const { contract: c, head } = inp;
  const bytes = inp.bytes ?? fs.readFileSync(inp.presetAbs); // raw bytes: presets are stored byte-exact (L4)
  const preset = parsePreset(bytes);
  const mode: CompileMode = inp.mode ?? 'full';
  if (mode === 'draft') preset.useCustomRealHead = false;
  const t0 = performance.now();
  const prepared = prepareWithFrames(c, preset, head);
  const compileMs = Math.round(performance.now() - t0);
  const { compiled, cardByTriangle, emitted } = prepared;
  const mesh = compiled.mesh;
  const cardCount = emitted.length;
  const { triStart, vertStart } = cardRanges(mesh.indices, cardByTriangle, cardCount);
  const cards = cardList(compiled, emitted, vertStart);
  const families = familyColors(cards.map(k => k.family));

  // Per card: layer, kind (0 guide, 1 child, 2 inner, 3 short lock), atlas tile (seed = uv1.w, layer = uv3.w).
  const cardLayer = new Uint8Array(cardCount), cardKind = new Uint8Array(cardCount), cardTile = new Uint16Array(cardCount);
  for (let k = 0; k < cardCount; k++) {
    const v = vertStart[k];
    cardLayer[k] = cards[k].layer;
    cardKind[k] = cards[k].kind === 'inner' ? 2 : cards[k].kind === 'child' ? 1 : emitted[k].isShortLock ? 3 : 0;
    cardTile[k] = c.atlasTileForCard(inp.atlasLayout, mesh.uv1[v * 4 + 3], mesh.uv3[v * 4 + 3]);
  }

  // World space for the browser (copies; the scorer-equal head-space mesh above stays untouched).
  const M = head.headToWorld;
  const n = mesh.vertexCount;
  const positions = new Float32Array(n * 3), normals = new Float32Array(n * 3), tangents = new Float32Array(n * 4);
  const det = M[0] * (M[5] * M[10] - M[6] * M[9]) - M[1] * (M[4] * M[10] - M[6] * M[8]) + M[2] * (M[4] * M[9] - M[5] * M[8]);
  for (let i = 0; i < n; i++) {
    positions.set(mulPoint(M, mesh.positions[i * 3], mesh.positions[i * 3 + 1], mesh.positions[i * 3 + 2]), i * 3);
    normals.set(mulDir(M, mesh.normals[i * 3], mesh.normals[i * 3 + 1], mesh.normals[i * 3 + 2]), i * 3);
    tangents.set(mulDir(M, mesh.tangents[i * 4], mesh.tangents[i * 4 + 1], mesh.tangents[i * 4 + 2]), i * 4);
    tangents[i * 4 + 3] = mesh.tangents[i * 4 + 3] * Math.sign(det || 1);
  }

  // Guide polylines: preset space, then webToHead, then headToWorld (plan §4.3).
  const guidePointCount = new Uint32Array(compiled.guides.length);
  const flat: number[] = [];
  compiled.guides.forEach((g, i) => {
    guidePointCount[i] = g.points.length;
    for (const p of g.points) flat.push(...mulPoint(M, ...c.webToHead(head.fit, [p.x, p.y, p.z])));
  });

  // ScalpFade textures and parameters (fieldPaint mirror), painted on Tobin's scalp in the browser.
  const fade = bakeScalpFade(preset, webToMmFor(head.fit.scale, M), c.sampleScalpFields);

  const stats = compiled.stats;
  const appearance = (preset.appearance ?? {}) as Record<string, unknown>;
  const summary = {
    presetPath: inp.presetPath,
    presetSha256: sha256(bytes),
    presetId: preset.presetId ?? null,
    displayName: preset.displayName ?? null,
    mode,
    ...(mode === 'draft' ? { draftNote: "Draft: collision uses the analytic head, not Tobin's real head. Card count and ID/family numbering differ from the full compile and from Unity (plan C7)." } : {}),
    compileMs,
    stats,
    counts: { vertices: n, triangles: mesh.indices.length / 3, guides: compiled.guides.length, children: compiled.children.length, innerMass: compiled.innerMass.length, cards: cardCount },
    countsMatchStats: n === stats.vertexCount && mesh.indices.length / 3 === stats.triangleCount,
    maxCardBishopDeg: cardCount ? Math.max(...prepared.cardBishopMaxDeg) : 0,
    families,
    appearance: { baseColor: appearance.baseColor, highlightColor: appearance.highlightColor, secondaryHighlightColor: appearance.secondaryHighlightColor, angelRingWeight: appearance.angelRingWeight },
    atlasLayout: inp.atlasLayout,
    headToWorld: M,
    guides: compiled.guides.map((g, index) => ({
      index, id: g.authoredGuide?.id ?? null, zone: g.authoredGuide?.zone ?? null, layer: g.authoredGuide?.layer ?? null,
      parentIndex: g.parentIndex, kind: g.isShortLock ? 'shortLock' : 'guide',
    })),
    source: inp.source,
    warnings: stats.validationErrors,
    scalpFade: { width: fade.width, height: fade.height, params: fade.params, color: appearance.baseColor ?? '#28211d' },
  };
  const message = encodeMessage(summary, {
    positions, normals, tangents, uv0: mesh.uv0, uv1: mesh.uv1, uv2: mesh.uv2, uv3: mesh.uv3, colors: mesh.colors, indices: mesh.indices,
    cardTriangleStart: triStart.subarray(0, cardCount), cardVertexStart: vertStart.subarray(0, cardCount),
    cardLockId: Int32Array.from(prepared.lockIds), cardLayer, cardKind, cardBishopMaxDeg: prepared.cardBishopMaxDeg, cardTile,
    guidePointCount, guidePoints: Float32Array.from(flat),
    scalpMask: fade.mask, scalpLength: fade.lengths,
  }, MESH_BLOCK_ORDER);
  return { prepared, cards, families, message, summary };
}
