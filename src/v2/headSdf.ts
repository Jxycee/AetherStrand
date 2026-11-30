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

import { add, dot, length, normalize, scale, sub, v3 } from "./dftlSolver";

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

// Fibonacci sphere directions are shared by every segment.
const pushDirections = Array.from({ length: 128 }, (_, j) => {
  const y = (2 * j + 1) / 128 - 1;
  const radius = Math.sqrt(1 - y * y);
  const angle = j * 2.39996323;
  return v3(radius * Math.cos(angle), y, radius * Math.sin(angle));
});

/**
 * Pushes spline control points outside the Head SDF with target clearance margin. With
 * preserveSegmentLengths, a root-to-tip sweep: each segment keeps its rest length and original
 * direction when feasible. Correct head clearance on the rest sphere, then steer toward the
 * optional shell in proportion to its clamp strength. Mirrors PushSplineOutside in AetherStrandHeadSdf.cs.
 *
 * Returns a new array of control points (does not mutate input).
 */
export function pushSplineOutsideHeadSdf(
  points: readonly Vec3[],
  cfg: HeadSdfConfig,
  margin = 0.008,
  iterations = 3,
  preserveSegmentLengths = true,
  lockRoot = true,
  shellExcess?: (p: Vec3) => number,
  shellStrength = 1
): Vec3[] {
  const n = points.length;
  if (n === 0) return [];

  const out: Vec3[] = points.map((p) => ({ x: p.x, y: p.y, z: p.z }));
  const startIdx = lockRoot ? 1 : 0;
  const pushOut = (p: Vec3, eps = 1e-4) => {
    const sample = evalHeadSdf(p, cfg, eps);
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
      for (let k = 0; k < steps && evalHeadSdfDistance(out[0], cfg) < margin; k++) pushOut(out[0], 0.0005);
    }
    let previous = v3(0, 0, 0);
    for (let i = 1; i < n; i++) {
      const delta = sub(points[i], points[i - 1]);
      const rest = length(delta);
      const pivot = out[i - 1];
      if (rest <= 1e-8) {
        out[i] = { ...pivot };
        continue;
      }
      const authored = scale(delta, 1 / rest);
      // Reflect a reversing tangent into the forward hemisphere before searching.
      const dir = sub(authored, scale(previous, 2 * Math.min(0, dot(authored, previous))));
      const end = (d: Vec3) => add(pivot, scale(d, rest));
      // Bisect only verified brackets. Measure convergence at the endpoint so
      // short segments do not pay for angular precision they cannot use.
      const refine = (bad: Vec3, good: Vec3, passes: (p: Vec3) => boolean) => {
        for (let k = 0; k < 32 && rest * length(sub(good, bad)) > 1e-8; k++) {
          const sum = add(bad, good);
          if (length(sum) < 1e-6) break;
          const mid = normalize(sum);
          if (passes(end(mid))) good = mid; else bad = mid;
        }
        return good;
      };
      const forward = (d: Vec3) => normalize(add(d, scale(previous, Math.max(0, 1e-4 - dot(d, previous)))));
      const clears = (p: Vec3) => evalHeadSdfDistance(p, cfg) >= margin;
      const clearHead = (preferred: Vec3) => {
        if (clears(end(preferred))) return preferred;
        const normal = forward(evalHeadSdf(end(preferred), cfg, 0.001).gradient);
        if (clears(end(normal)) && length(add(normal, preferred)) > 1e-6)
          return refine(preferred, normal, clears);

        // At a concavity (or a locked, embedded root), the normal may not
        // bracket a crossing. Compare actual boundary points on forward arcs.
        let best = normal;
        let bestTurn = Infinity;
        let distance = evalHeadSdfDistance(end(normal), cfg);
        for (const d of pushDirections) {
          if (dot(d, previous) < 0) continue;
          const sdf = evalHeadSdfDistance(end(d), cfg);
          if (sdf >= margin) {
            const edge = refine(preferred, d, clears);
            const turn = length(sub(edge, preferred));
            if (turn < bestTurn) { bestTurn = turn; best = edge; }
          } else if (bestTurn === Infinity && sdf > distance) {
            distance = sdf;
            best = d;
          }
        }
        return best;
      };
      let best = clearHead(dir);
      if (shellExcess && shellStrength > 0 && shellExcess(end(best)) > 1e-7) {
        const base = best;
        const band = 0.02 * rest; // clearance falloff in endpoint units
        const hasPrevious = dot(previous, previous) > 0;
        const inside = (p: Vec3) => shellExcess(p) <= 1e-7;
        for (let pass = 0; pass < 3; pass++) {
          const excess = shellExcess(end(best)) - 1e-7;
          if (excess <= 0) break;
          // Average inward bearings. Each sample loses influence smoothly at
          // the head, the forward equator, and the shell boundary.
          let sum = scale(best, 1e-6);
          for (const d of pushDirections) {
            const p = end(d);
            const remaining = Math.max(0, shellExcess(p) - 1e-7);
            const gain = excess - remaining;
            if (gain <= 0) continue;
            const room = Math.max(0, evalHeadSdfDistance(p, cfg) - margin);
            const front = !hasPrevious ? 1 : Math.max(0, dot(previous, d));
            const weight = gain / (gain + band) * room / (room + band) * front / (front + 0.1)
              * Math.exp(-6 * (1 - dot(best, d)) - remaining / band);
            sum = add(sum, scale(d, weight));
          }
          const magnitude = length(sum);
          if (magnitude < 1e-12) break;
          let goal = scale(sum, 1 / magnitude);
          if (inside(end(goal))) goal = refine(best, goal, inside);
          best = clearHead(goal);
        }
        if (shellStrength < 1) best = clearHead(normalize(add(base, scale(sub(best, base), shellStrength))));
      }
      out[i] = end(best);
      previous = best;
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
