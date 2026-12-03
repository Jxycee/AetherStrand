import { decodeOctNormal } from '../../src/v2/meshSchema';
import type { HairPresetV2 } from '../../src/v2/universalCompiler';
import { webToHead } from './head';
import { mean, percentile } from './terms';
import { topCoverage, type Raster, type prepareHair } from './raster';
import type { Context } from './evaluate';

// CL-1 pass marks recorded in docs/v2-split/CLAUDE_LOG.md, November 29, before scorer development.
export const TOP_FLOORS: Record<string, number> = { front: 0.895, '34': 0.902, side: 0.890, back: 0.967 };
export interface GuardMeasurements {
  validationErrors: string[];
  nonFinite: number;
  bishopStep: number;
  inside: number;
  invalidRoots: number;
  pushShare: number;
  pushP95: number;
  alphaLayers: number;
  coverage: Record<string, number | null>;
}

export function meanLayers(rasters: Raster[]) {
  return mean(rasters.map(r => {
    let pixels = 0, layers = 0;
    for (let i = 0; i < r.hairMask.length; i++) if (r.hairMask[i]) { pixels++; layers += r.alphaLayers[i]; }
    return pixels ? layers / pixels : 0;
  }));
}

export function measureGuards(context: Context, hair: ReturnType<typeof prepareHair>, preset: HairPresetV2, rasters: Raster[]): GuardMeasurements {
  const { mesh, stats } = hair.compiled;
  let nonFinite = 0, inside = 0, invalidRoots = 0;
  for (const values of [mesh.positions, mesh.normals, mesh.tangents, mesh.uv0, mesh.uv1, mesh.uv2, mesh.uv3, mesh.colors]) {
    for (const value of values) if (!Number.isFinite(value)) nonFinite++;
  }
  for (let i = 0; i < mesh.positions.length; i += 3) {
    const p: [number, number, number] = [mesh.positions[i], mesh.positions[i + 1], mesh.positions[i + 2]];
    if (context.head.surface.isNear(p, 0.02) && (context.head.surface.closest(p)?.signedDistance ?? 0) < 0) inside++;
  }
  for (const curve of [...hair.compiled.guides, ...hair.compiled.children, ...hair.compiled.innerMass]) {
    if (curve.points.length < 2) continue;
    const root = curve.points[0];
    if (!context.head.surface.closest(webToHead(context.head.fit, [root.x, root.y, root.z]))) invalidRoots++;
  }
  const coverage = Object.fromEntries(context.capture.views.map(view => [view.name, topCoverage(context.head, hair, context.atlas, view, preset).coverage]));
  return { validationErrors: stats.validationErrors, nonFinite, bishopStep: stats.maxBishopNormalStepDeg, inside, invalidRoots,
    pushShare: hair.push.distances.length / mesh.vertexCount, pushP95: percentile(hair.push.distances, 0.95), alphaLayers: meanLayers(rasters), coverage };
}

export function checkGuards(candidate: GuardMeasurements, shipped: GuardMeasurements) {
  const reasons: string[] = [];
  if (candidate.validationErrors.length) reasons.push('compiler validation errors');
  if (candidate.nonFinite) reasons.push('non-finite mesh values');
  if (!Number.isFinite(candidate.bishopStep) || candidate.bishopStep > shipped.bishopStep) reasons.push('Bishop step worse than shipped');
  if (candidate.inside) reasons.push('vertices inside Tobin after push');
  if (candidate.invalidRoots) reasons.push('invalid root bindings');
  if (!Number.isFinite(candidate.pushShare) || candidate.pushShare > shipped.pushShare * 1.25) reasons.push('pushed share above 1.25x shipped');
  if (!Number.isFinite(candidate.pushP95) || candidate.pushP95 > shipped.pushP95 * 1.25) reasons.push('push p95 above 1.25x shipped');
  if (!Number.isFinite(candidate.alphaLayers) || candidate.alphaLayers > shipped.alphaLayers * 2) reasons.push('alpha layers above 2x shipped');
  for (const [view, floor] of Object.entries(TOP_FLOORS)) {
    const value = candidate.coverage[view];
    if (value === null || value === undefined || !Number.isFinite(value) || value < floor) reasons.push(`${view} top coverage below ${floor}`);
  }
  return { pass: reasons.length === 0, reasons, measurements: candidate };
}

/** Adjacent visible pixels of the same guide, using the front triangle's UV2 dome normal. Unweighted diagnostic. */
export function domeSmoothness(hair: ReturnType<typeof prepareHair>, raster: Raster) {
  const { mesh } = hair.compiled;
  const normals = Array.from({ length: mesh.indices.length / 3 }, (_, i) => {
    const a = mesh.indices[i * 3] * 4;
    return decodeOctNormal(mesh.uv2[a], mesh.uv2[a + 1]);
  });
  let total = 0, count = 0;
  for (let y = 0; y < raster.height - 1; y++) for (let x = 0; x < raster.width - 1; x++) {
    const i = y * raster.width + x, id = raster.lockId[i], ti = raster.frontTriangle[i];
    if (id < 0 || ti < 0) continue;
    for (const j of [i + 1, i + raster.width]) {
      const tj = raster.frontTriangle[j];
      if (raster.lockId[j] !== id || tj < 0) continue;
      const a = normals[ti], b = normals[tj];
      total += Math.max(0, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z)); count++;
    }
  }
  return count ? total / count : null;
}
