// The viewer's only door into production and scorer code (plan §4.2, C10).
//
// Every module is imported by file URL from `contentRoot`, so the viewer compiles the live guide-fit tree, not its own
// snapshot. Those files are TypeScript with extensionless imports and enums, which Node cannot load by itself, so they go
// through tsx's scoped loader (tsImport). No other viewer file may import src/v2 or tools/scorer.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { tsImport } from 'tsx/esm/api';

/** Files the contract reads, relative to contentRoot. */
export const contractFiles = {
  compiler: 'src/v2/universalCompiler.ts',
  meshSchema: 'src/v2/meshSchema.ts',
  lockGuides: 'src/v2/lockGuides.ts',
  cardAtlas: 'src/v2/cardAtlas.ts',
  scalpFields: 'src/v2/scalpFields.ts',
  raster: 'tools/scorer/raster.ts',
  head: 'tools/scorer/head.ts',
} as const;

// Shapes the viewer relies on. Kept loose (the real types live in contentRoot); contract.test.ts calls every one.
export type Vec3Obj = { x: number; y: number; z: number };
export interface CompiledHairMesh {
  vertexCount: number; positions: Float32Array; normals: Float32Array; tangents: Float32Array;
  uv0: Float32Array; uv1: Float32Array; uv2: Float32Array; uv3: Float32Array; colors: Float32Array; indices: Uint32Array;
}
export interface CompiledGuideCurve {
  authoredGuide?: { id?: string; zone?: string; layer?: number; points?: unknown[] };
  parentIndex: number; isHairlineRow?: boolean; isShortLock?: boolean; points: Vec3Obj[];
}
export interface CompilerStats {
  guideCount: number; childCount: number; vertexCount: number; triangleCount: number; shellClampedPoints: number;
  sdfPushedPoints: number; minControlPointSdf: number; minVertexSdf: number; maxBishopNormalStepDeg: number; validationErrors: string[];
}
export interface HairCompileResult {
  mesh: CompiledHairMesh; guides: CompiledGuideCurve[]; children: CompiledGuideCurve[]; innerMass: CompiledGuideCurve[]; stats: CompilerStats;
}
export interface RibbonFrame { tangent: Vec3Obj; normal: Vec3Obj; binormal: Vec3Obj }
export type HeadFit = { scale: [number, number, number]; offset: [number, number, number] };
export interface DrawGroup { indices: Uint32Array; paint: boolean }
export interface Head {
  vertices: [number, number, number][]; indices: Uint32Array | number[]; headToWorld: number[];
  draws: { head: boolean; positions: Float32Array; scalp: Float32Array; groups: DrawGroup[] }[];
  fit: HeadFit; surface: unknown; landmarks: unknown;
}
export interface CardAtlasLayout {
  size: number; cols: number; rows: number; padPx: number; tileW: number; tileH: number; contentW: number; contentH: number;
  layerFirst: number[]; layerCount: number[];
}

export interface Contract {
  contentRoot: string;
  compileHairPresetV2(preset: unknown, onCardFrames?: (curve: CompiledGuideCurve, frames: readonly RibbonFrame[]) => void): HairCompileResult;
  CardLayerId: Record<string | number, string | number>;
  decodeOctNormal(x: number, y: number): Vec3Obj;
  validateLockGuides(config: unknown, ...rest: unknown[]): string[];
  atlasTileForCard(layout: CardAtlasLayout, seed: number, layer: number): number;
  cardAtlasLayout(): CardAtlasLayout;
  /** The canonical atlas bake settings (tile groups and clump styles), read by tools/card-atlas3 through cli/atlas-layout.ts. */
  cardAtlasDefaults: Record<string, unknown>;
  loadHead(objPath: string, renderPath: string): Head;
  prepareHair(preset: unknown, head: Head): {
    compiled: HairCompileResult; push: unknown; cardByTriangle: Int32Array; lockIds: number[];
    /** fieldPaint's sampler: (p, dx, dy) with p = {u, v, w} scalp varyings; returns the fade weight. */
    paint: (p: any, dx: any, dy: any) => number;
  };
  loadAtlas(file: string): unknown;
  HeadSurface: new (...args: any[]) => unknown;
  webToHead(fit: HeadFit, p: ArrayLike<number>): [number, number, number];
  fitMeshToHead(mesh: CompiledHairMesh, fit: HeadFit): void;
  pushOutOfHead(surface: unknown, positions: Float32Array, margin: number): unknown;
  sampleScalpFields(grid: unknown, u: number, v: number): { follicleMask: number; length: number };
}

const cache = new Map<string, Promise<Contract>>();

async function load(contentRoot: string): Promise<Contract> {
  const url = (rel: string) => pathToFileURL(path.join(contentRoot, rel)).href;
  const imp = (rel: string) => tsImport(url(rel), import.meta.url) as Promise<any>;
  const [compiler, meshSchema, lockGuides, cardAtlas, raster, head, scalpFields] = await Promise.all([
    imp(contractFiles.compiler), imp(contractFiles.meshSchema), imp(contractFiles.lockGuides),
    imp(contractFiles.cardAtlas), imp(contractFiles.raster), imp(contractFiles.head), imp(contractFiles.scalpFields),
  ]);
  return {
    contentRoot,
    compileHairPresetV2: compiler.compileHairPresetV2,
    CardLayerId: meshSchema.CardLayerId,
    decodeOctNormal: meshSchema.decodeOctNormal,
    validateLockGuides: lockGuides.validateLockGuides,
    atlasTileForCard: cardAtlas.atlasTileForCard,
    cardAtlasLayout: cardAtlas.cardAtlasLayout,
    cardAtlasDefaults: cardAtlas.CARD_ATLAS_DEFAULTS,
    loadHead: raster.loadHead,
    prepareHair: raster.prepareHair,
    loadAtlas: raster.loadAtlas,
    HeadSurface: head.HeadSurface,
    webToHead: head.webToHead,
    fitMeshToHead: head.fitMeshToHead,
    pushOutOfHead: head.pushOutOfHead,
    sampleScalpFields: scalpFields.sampleScalpFields,
  };
}

/** Loads (once per contentRoot) the read-only production and scorer exports the viewer uses. */
export function loadContract(contentRoot: string): Promise<Contract> {
  const key = path.resolve(contentRoot).toLowerCase();
  if (!cache.has(key)) cache.set(key, load(path.resolve(contentRoot)));
  return cache.get(key)!;
}
