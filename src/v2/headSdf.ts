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
  /**
   * Optional body capsules (shoulders, back, chest) in the same space, joined to the neck with smoothK, so long hair
   * rests on the shoulders and falls down the back instead of through them. Absent or empty = head and neck only.
   */
  body?: CapsulePrimitive[];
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
  if (cfg.body) for (const c of cfg.body) d = sminPoly(d, sdfCapsule(p, c), cfg.smoothK);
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
  shellStrength = 1,
  bodySpreadTaper = 0
): Vec3[] {
  const n = points.length;
  if (n === 0) return [];
  // Body spread taper: where a body capsule, not the head, is what a segment hits, the push normal's sideways (x)
  // part is scaled by 1 - taper, so the strand turns over the front or back of the shoulder rather than out along it.
  const taper = cfg.body && cfg.body.length > 0 ? Math.max(0, Math.min(1, bodySpreadTaper)) : 0;
  const headOnly: HeadSdfConfig | undefined = taper > 0 ? { ...cfg, body: undefined } : undefined;
  const bodyHit = (p: Vec3) => headOnly !== undefined
    && Math.min(...(cfg.body as CapsulePrimitive[]).map((c) => sdfCapsule(p, c))) < evalHeadSdfDistance(p, headOnly);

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
      const hasPrevious = dot(previous, previous) > 0;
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
      let sampledDistances: number[] | undefined;
      const sampleDistance = (index: number, endpoint: Vec3) =>
        (sampledDistances ??= [])[index] ??= evalHeadSdfDistance(endpoint, cfg);
      const clearHead = (preferred: Vec3) => {
        if (clears(end(preferred))) return preferred;
        const normal = forward(evalHeadSdf(end(preferred), cfg, 0.001).gradient);
        if (taper > 0 && bodyHit(end(preferred))) {
          const tapered = forward(normalize({ x: normal.x * (1 - taper), y: normal.y, z: normal.z }));
          if (clears(end(tapered)) && length(add(tapered, preferred)) > 1e-6) return refine(preferred, tapered, clears);
        }
        if (clears(end(normal)) && length(add(normal, preferred)) > 1e-6)
          return refine(preferred, normal, clears);

        // At a concavity (or a locked, embedded root), the normal may not
        // bracket a crossing. Compare actual boundary points on forward arcs.
        let best = normal;
        let bestTurn = Infinity;
        let distance = evalHeadSdfDistance(end(normal), cfg);
        for (const [index, d] of pushDirections.entries()) {
          if (dot(d, previous) < 0) continue;
          const sdf = sampleDistance(index, end(d));
          if (sdf >= margin) {
            const edge = refine(preferred, d, clears);
            const turn = length(sub(edge, preferred));
            if (turn < bestTurn) { bestTurn = turn; best = edge; }
          } else if (bestTurn === Infinity && sdf > distance) {
            distance = sdf;
            best = d;
          }
        }
        if (bestTurn === Infinity && lockRoot && !hasPrevious && !clears(pivot)) {
          // A narrow cap can lie between all of the sampled directions.
          const pivotNormal = forward(evalHeadSdf(pivot, cfg, 0.001).gradient);
          const pivotDistance = evalHeadSdfDistance(end(pivotNormal), cfg);
          if (pivotDistance >= margin) return refine(preferred, pivotNormal, clears);
          if (pivotDistance > distance) best = pivotNormal;
        }
        return best;
      };
      let best = clearHead(dir);
      const shellTolerance = 1e-7;
      const baseExcess = shellExcess && shellStrength > 0 ? shellExcess(end(best)) : 0;
      if (shellExcess && baseExcess > shellTolerance) {
        const base = best;
        const band = 0.02 * rest; // clearance falloff in endpoint units
        const fallbackBand = band / 20;
        const samples: { direction: Vec3; excess: number; clearanceWeight: number }[] = [];
        // The pivot and rest radius are fixed across passes. As excess decreases, a sample
        // that could not improve the starting endpoint will never contribute.
        for (const [index, direction] of pushDirections.entries()) {
          const front = hasPrevious ? dot(previous, direction) : 1;
          if (front < 0) continue;
          const endpoint = end(direction);
          const excess = shellExcess(endpoint);
          if (excess >= baseExcess) continue;
          const room = sampleDistance(index, endpoint) - margin;
          if (room < 0) continue;
          samples.push({ direction, excess, clearanceWeight: room / (room + band) * front / (front + 0.1) });
        }
        let currentExcess = baseExcess;
        for (let pass = 0; pass < 3 && currentExcess > shellTolerance; pass++) {
          // Average inward bearings. Each sample loses influence smoothly at
          // the head, the forward equator, and the shell boundary.
          let sum = scale(best, 1e-6);
          let contributed = false;
          let fallback: Vec3 | undefined;
          let fallbackExcess = Infinity;
          let fallbackScore = -Infinity;
          for (const { direction, excess, clearanceWeight } of samples) {
            const remaining = Math.max(0, excess - shellTolerance);
            const gain = currentExcess - Math.max(shellTolerance, excess);
            if (gain <= 0) continue;
            const weight = gain / (gain + band) * clearanceWeight
              * Math.exp(-6 * (1 - dot(best, direction)) - remaining / band);
            // Prefer near-shell bearings for the fallback, with a smooth falloff
            // even when the sample sits just outside the shell tolerance.
            if (weight > fallbackScore) {
              const score = weight * Math.exp(-remaining / fallbackBand);
              if (score > fallbackScore) {
                fallback = direction;
                fallbackExcess = excess;
                fallbackScore = score;
              }
            }
            if (weight === 0) continue;
            contributed = true;
            sum = add(sum, scale(direction, weight));
          }
          if (!contributed && !fallback) break;
          const magnitude = length(sum);
          let candidate = contributed && magnitude >= 1e-12 ? clearHead(scale(sum, 1 / magnitude)) : best;
          const endpoint = end(candidate);
          let candidateClears = clears(endpoint);
          let candidateExcess = shellExcess(endpoint);
          let refineCandidate = candidateClears && candidateExcess <= shellTolerance;
          if (fallback && (!candidateClears || candidateExcess > Math.max(shellTolerance, fallbackExcess))) {
            // A sample that barely improves the current endpoint can only steer it locally.
            const amount = Math.min(1, (currentExcess - Math.max(shellTolerance, fallbackExcess)) / band);
            let step = fallback;
            let stepExcess = fallbackExcess;
            let stepClears = true; // The full sample was already verified.
            if (amount < 1) {
              step = normalize(add(best, scale(sub(fallback, best), amount)), best);
              const stepEndpoint = end(step);
              stepClears = clears(stepEndpoint);
              stepExcess = shellExcess(stepEndpoint);
            }
            if (stepClears && stepExcess < currentExcess && (!candidateClears || stepExcess < candidateExcess)) {
              candidate = step;
              candidateExcess = stepExcess;
              candidateClears = true;
              refineCandidate = true;
            }
          }
          if (!candidateClears || candidateExcess >= currentExcess) break;
          if (refineCandidate) {
            // Keep the same bracket when its sample crosses the shell tolerance.
            const target = Math.max(shellTolerance, candidateExcess);
            const start = (target - shellTolerance) / fallbackBand;
            // As the residual grows, shrink the arc searched toward the verified endpoint.
            if (start < 1) {
              const passes = (p: Vec3) => clears(p) && shellExcess(p) <= target;
              const nearer = start === 0 ? best : normalize(add(best, scale(sub(candidate, best), start)), best);
              candidate = start > 0 && passes(end(nearer)) ? nearer : refine(nearer, candidate, passes);
              candidateExcess = shellExcess(end(candidate));
            }
          }
          best = candidate;
          currentExcess = candidateExcess;
        }
        if (shellStrength < 1 && currentExcess < baseExcess) {
          const blended = clearHead(normalize(add(base, scale(sub(best, base), shellStrength))));
          const endpoint = end(blended);
          best = clears(endpoint) && shellExcess(endpoint) < baseExcess ? blended : base;
        }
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
