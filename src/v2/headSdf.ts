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
 * Pushes spline control points outside the Head SDF with target clearance margin. With
 * preserveSegmentLengths, a root-to-tip sweep: each segment keeps its rest length and original
 * direction from the already-corrected previous point, and a segment whose end would come within the
 * margin is turned toward the outward gradient by the smallest angle that clears it (bisection,
 * max(8, 2 x iterations) steps). Mirrors PushSplineOutside in AetherStrandHeadSdf.cs. (Pushing points
 * one by one and restoring lengths afterwards folded short strands that hug the head.)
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
  const startIdx = lockRoot ? 1 : 0;
  const pushOut = (p: Vec3) => {
    const sample = evalHeadSdf(p, cfg);
    if (sample.distance < margin) {
      const push = margin - sample.distance;
      p.x += sample.gradient.x * push;
      p.y += sample.gradient.y * push;
      p.z += sample.gradient.z * push;
    }
  };

  if (preserveSegmentLengths && n > 1) {
    const steps = Math.max(8, iterations * 2);
    // The root is pushed until it clears the margin: one linear step can stop short where the SDF is
    // not a true distance (smooth unions, ellipsoids), and a root left inside leaves its first segment
    // no direction that clears the margin, so the final push squashed it (0.5 mm, a 70 deg kink).
    if (!lockRoot) {
      for (let k = 0; k < steps && evalHeadSdfDistance(out[0], cfg) < margin; k++) pushOut(out[0]);
    }
    for (let i = 1; i < n; i++) {
      let dx = points[i].x - points[i - 1].x;
      let dy = points[i].y - points[i - 1].y;
      let dz = points[i].z - points[i - 1].z;
      const rest = Math.hypot(dx, dy, dz);
      if (rest <= 1e-8) {
        out[i] = { ...out[i - 1] };
        continue;
      }
      dx /= rest; dy /= rest; dz /= rest;
      const prevPt = out[i - 1];
      const cand: Vec3 = { x: prevPt.x + dx * rest, y: prevPt.y + dy * rest, z: prevPt.z + dz * rest };
      const s = evalHeadSdf(cand, cfg);
      if (s.distance >= margin) {
        out[i] = cand;
        continue;
      }
      // Rotation plane: the outward gradient and the part of the segment direction across it (for a
      // segment aimed straight in, the way the strand already runs on the surface).
      const g = s.gradient;
      const dg = dx * g.x + dy * g.y + dz * g.z;
      let ax = dx - g.x * dg, ay = dy - g.y * dg, az = dz - g.z * dg;
      if (Math.hypot(ax, ay, az) < 1e-4 && i >= 2) {
        const px = out[i - 1].x - out[i - 2].x, py = out[i - 1].y - out[i - 2].y, pz = out[i - 1].z - out[i - 2].z;
        const pg = px * g.x + py * g.y + pz * g.z;
        ax = px - g.x * pg; ay = py - g.y * pg; az = pz - g.z * pg;
      }
      if (Math.hypot(ax, ay, az) < 1e-4) {
        if (Math.abs(g.y) < 0.9) { ax = -g.z; ay = 0; az = g.x; } else { ax = 0; ay = g.z; az = -g.y; }
      }
      const al = Math.hypot(ax, ay, az);
      ax /= al; ay /= al; az /= al;
      let lo = Math.atan2(dx * ax + dy * ay + dz * az, dg); // inside the margin
      let hi = 0; // straight out along the gradient
      const at = (phi: number): Vec3 => {
        const c = Math.cos(phi), sn = Math.sin(phi);
        return {
          x: prevPt.x + (g.x * c + ax * sn) * rest,
          y: prevPt.y + (g.y * c + ay * sn) * rest,
          z: prevPt.z + (g.z * c + az * sn) * rest,
        };
      };
      for (let k = 0; k < steps; k++) {
        const mid = 0.5 * (lo + hi);
        if (evalHeadSdfDistance(at(mid), cfg) >= margin) hi = mid; else lo = mid;
      }
      out[i] = at(hi);
    }
  } else {
    for (let iter = 0; iter < iterations; iter++) {
      for (let i = startIdx; i < n; i++) pushOut(out[i]);
    }
  }

  // Final safety push for any residual (a few iterations of the sweep can stop just short)
  for (let i = startIdx; i < n; i++) pushOut(out[i]);
  return out;
}
