/**
 * AetherStrand 2.0 — Analytical Head / Jaw / Neck / Ear SDF (AET-23)
 *
 * Fast analytical signed-distance field run over spline control points BEFORE meshing.
 * Eliminates manual lift/turn hacks to stop skull, steep-forehead (AET-22), jaw, and ear clipping.
 *
 * Default dimensions match AetherStrandHeadFit web bust landmarks:
 *   headCenter = (0, 0.425, -0.01), width ~0.5432, height ~0.742, depth ~0.6104.
 * Clean-room, deterministic, mirrors AetherStrandHeadSdf.cs within float32 tolerance.
 */

import { Vec3 } from "./meshSchema";

export interface EllipsoidPrimitive {
  center: Vec3;
  radii: Vec3;
}

export interface CapsulePrimitive {
  a: Vec3;
  b: Vec3;
  radius: number;
}

export interface HeadSdfConfig {
  cranium: EllipsoidPrimitive;
  jaw: EllipsoidPrimitive;
  neck: CapsulePrimitive;
  earLeft: CapsulePrimitive;
  earRight: CapsulePrimitive;
  /** Polynomial smooth-min blend radius (meters / web units) */
  smoothK: number;
}

export interface SdfSample {
  distance: number;
  gradient: Vec3;
}

export function defaultWebBustHeadSdf(): HeadSdfConfig {
  return {
    cranium: {
      center: { x: 0.0, y: 0.445, z: -0.015 },
      radii: { x: 0.265, y: 0.295, z: 0.300 },
    },
    jaw: {
      center: { x: 0.0, y: 0.205, z: 0.055 },
      radii: { x: 0.175, y: 0.205, z: 0.200 },
    },
    neck: {
      a: { x: 0.0, y: 0.240, z: -0.045 },
      b: { x: 0.0, y: -0.080, z: -0.065 },
      radius: 0.135,
    },
    earLeft: {
      a: { x: -0.265, y: 0.395, z: -0.025 },
      b: { x: -0.260, y: 0.305, z: -0.035 },
      radius: 0.042,
    },
    earRight: {
      a: { x: 0.265, y: 0.395, z: -0.025 },
      b: { x: 0.260, y: 0.305, z: -0.035 },
      radius: 0.042,
    },
    smoothK: 0.045,
  };
}

/**
 * Tight bound ellipsoid SDF approximation (Inigo Quilez formulation).
 */
export function sdfEllipsoid(p: Vec3, e: EllipsoidPrimitive): number {
  const px = p.x - e.center.x;
  const py = p.y - e.center.y;
  const pz = p.z - e.center.z;

  const rx = Math.max(e.radii.x, 1e-5);
  const ry = Math.max(e.radii.y, 1e-5);
  const rz = Math.max(e.radii.z, 1e-5);

  const k0 = Math.hypot(px / rx, py / ry, pz / rz);
  if (k0 < 1e-8) {
    return -Math.min(rx, ry, rz);
  }
  const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz));
  return (k0 * (k0 - 1.0)) / Math.max(k1, 1e-8);
}

/**
 * Exact line-segment capsule SDF.
 */
export function sdfCapsule(p: Vec3, c: CapsulePrimitive): number {
  const pax = p.x - c.a.x;
  const pay = p.y - c.a.y;
  const paz = p.z - c.a.z;
  const bax = c.b.x - c.a.x;
  const bay = c.b.y - c.a.y;
  const baz = c.b.z - c.a.z;

  const baDot = bax * bax + bay * bay + baz * baz;
  const h =
    baDot > 1e-10
      ? Math.max(0.0, Math.min(1.0, (pax * bax + pay * bay + paz * baz) / baDot))
      : 0.0;

  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - c.radius;
}

/**
 * Polynomial smooth-minimum (C1 continuous union).
 */
export function sminPoly(a: number, b: number, k: number): number {
  if (k <= 1e-6) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0.0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/**
 * Evaluates signed distance to the head/jaw/neck/ear union.
 * Negative = inside head, 0 = surface, Positive = outside.
 */
export function evalHeadSdfDistance(p: Vec3, cfg: HeadSdfConfig): number {
  const dCranium = sdfEllipsoid(p, cfg.cranium);
  const dJaw = sdfEllipsoid(p, cfg.jaw);
  const dNeck = sdfCapsule(p, cfg.neck);
  const dEarL = sdfCapsule(p, cfg.earLeft);
  const dEarR = sdfCapsule(p, cfg.earRight);

  let d = sminPoly(dCranium, dJaw, cfg.smoothK);
  d = sminPoly(d, dNeck, cfg.smoothK);
  d = sminPoly(d, dEarL, cfg.smoothK * 0.5);
  d = sminPoly(d, dEarR, cfg.smoothK * 0.5);
  return d;
}

/**
 * Evaluates distance + unit outward gradient via central differences.
 */
export function evalHeadSdf(p: Vec3, cfg: HeadSdfConfig, eps = 1e-4): SdfSample {
  const d = evalHeadSdfDistance(p, cfg);
  const gx =
    evalHeadSdfDistance({ x: p.x + eps, y: p.y, z: p.z }, cfg) -
    evalHeadSdfDistance({ x: p.x - eps, y: p.y, z: p.z }, cfg);
  const gy =
    evalHeadSdfDistance({ x: p.x, y: p.y + eps, z: p.z }, cfg) -
    evalHeadSdfDistance({ x: p.x, y: p.y - eps, z: p.z }, cfg);
  const gz =
    evalHeadSdfDistance({ x: p.x, y: p.y, z: p.z + eps }, cfg) -
    evalHeadSdfDistance({ x: p.x, y: p.y, z: p.z - eps }, cfg);

  const len = Math.hypot(gx, gy, gz);
  const gradient: Vec3 =
    len > 1e-8 ? { x: gx / len, y: gy / len, z: gz / len } : { x: 0, y: 1, z: 0 };

  return { distance: d, gradient };
}

/**
 * Pushes spline control points smoothly outside the Head SDF with target clearance margin,
 * optionally preserving segment rest lengths via a fast Follow-The-Leader pass.
 *
 * Returns a new array of control points (does not mutate input).
 */
export function pushSplineOutsideHeadSdf(
  points: readonly Vec3[],
  cfg: HeadSdfConfig,
  margin = 0.008,
  iterations = 3,
  preserveSegmentLengths = true,
  lockRoot = true
): Vec3[] {
  const n = points.length;
  if (n === 0) return [];

  const out: Vec3[] = points.map((p) => ({ x: p.x, y: p.y, z: p.z }));
  const restLengths = new Float32Array(Math.max(0, n - 1));
  for (let i = 0; i < n - 1; i++) {
    restLengths[i] = Math.hypot(
      out[i + 1].x - out[i].x,
      out[i + 1].y - out[i].y,
      out[i + 1].z - out[i].z
    );
  }

  const startIdx = lockRoot ? 1 : 0;

  for (let iter = 0; iter < iterations; iter++) {
    for (let i = startIdx; i < n; i++) {
      const sample = evalHeadSdf(out[i], cfg);
      if (sample.distance < margin) {
        const push = margin - sample.distance;
        out[i].x += sample.gradient.x * push;
        out[i].y += sample.gradient.y * push;
        out[i].z += sample.gradient.z * push;
      }
    }

    if (preserveSegmentLengths && n > 1) {
      for (let i = 0; i < n - 1; i++) {
        const dx = out[i + 1].x - out[i].x;
        const dy = out[i + 1].y - out[i].y;
        const dz = out[i + 1].z - out[i].z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 1e-8) {
          const scale = restLengths[i] / dist;
          out[i + 1].x = out[i].x + dx * scale;
          out[i + 1].y = out[i].y + dy * scale;
          out[i + 1].z = out[i].z + dz * scale;
        }
      }
    }
  }

  // Final safety push so length preservation never pulls a point back inside the skull
  for (let i = startIdx; i < n; i++) {
    const sample = evalHeadSdf(out[i], cfg);
    if (sample.distance < margin) {
      const push = margin - sample.distance;
      out[i].x += sample.gradient.x * push;
      out[i].y += sample.gradient.y * push;
      out[i].z += sample.gradient.z * push;
    }
  }

  return out;
}
