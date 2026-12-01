/**
 * AetherStrand 2.0 — Clean-Room 1-Pass Dynamic Follow-The-Leader (DFTL) Guide Solver (AET-20)
 * 100% IP-free, deterministic, zero-stretch hair guide chain physics.
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface HeadSphereSdf {
  /** Center in head-local space */
  localCenter: Vec3;
  /** Collision radius (including hair thickness margin) */
  radius: number;
}

/**
 * Extra collider for the DFTL projection, run after the head sphere on every non-root node (mirrors IDftlCollider in
 * AetherStrandDftlSolver.cs): returns the pushed-out world position and outward normal, or null when the point is clear.
 */
export interface DftlCollider {
  resolve(worldPos: Vec3): { pos: Vec3; normal: Vec3 } | null;
}

export interface BodyCapsuleCollider {
  /** Capsule endpoint A in head-local or world space (world space supplied per frame) */
  a: Vec3;
  /** Capsule endpoint B */
  b: Vec3;
  /** Capsule radius */
  radius: number;
}

export interface DftlSolverConfig {
  /** DFTL follow-the-leader damping factor (~0.9) */
  dftlDamping: number;
  /** Velocity air drag per step (0..1, e.g. 0.96) */
  velocityDamping: number;
  /** World gravity vector (m/s^2) */
  gravity: Vec3;
  /** Rest-pose gravity cancellation weight (0..1; 1.0 = exact zero sag at rest pose) */
  restGravityCancel: number;
  /** Global shape pull stiffness toward world rest pose (0..1) */
  globalShapeStiffness: number;
  /** Local shape pull stiffness toward parent-relative rest offset (0..1) */
  localShapeStiffness: number;
  /** Root-to-tip fade exponent for shape stiffness */
  shapeFadePower: number;
  /** Share of the root shape stiffness kept at the tip (fade = floor + (1 - floor) * (1 - t)^power). Absent = 0. */
  shapeTipFloor?: number;
  /** Surface collision friction (0..1) */
  collisionFriction: number;
  /** Root shock propagation factor (0..1) */
  rootShockPropagation: number;
  /** Simulation LOD blend (0 = kinematic rest pose, 1 = full dynamic sim) */
  simLod: number;
  /** Deterministic wind direction (unit vector) */
  windDirection: Vec3;
  /** Base wind acceleration (m/s^2) */
  windStrength: number;
  /** Wind turbulence amplitude (m/s^2) */
  windTurbulence: number;
  /** Wind spatial/temporal frequency */
  windFrequency: number;
}

export interface GuideChainState {
  readonly nodeCount: number;
  readonly strandSeed: number;
  /** Rest positions in head-local space */
  readonly restLocalPositions: Vec3[];
  /** Rest local segment offsets (restLocal[i] - restLocal[i-1]) */
  readonly restLocalOffsets: Vec3[];
  /** Rest segment lengths L_i = |restLocal[i] - restLocal[i-1]| */
  readonly restSegLengths: number[];
  /** Cumulative geodesic arc length from root to node i (for LRA unilateral tether) */
  readonly restArcLengths: number[];
  /** Current simulated world-space positions */
  positions: Vec3[];
  /** Current simulated world-space velocities */
  velocities: Vec3[];
  /** Previous head root transform for shock propagation */
  prevHeadPos: Vec3;
  prevHeadRot: Quat;
  /** Rest head rotation for rest-pose gravity cancellation */
  restHeadRot: Quat;
  initialized: boolean;
}

// ---------------------------------------------------------------------------
// Deterministic Vector & Quaternion Math Helpers
// ---------------------------------------------------------------------------
export function v3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function lengthSq(a: Vec3): number {
  return dot(a, a);
}

export function length(a: Vec3): number {
  return Math.sqrt(lengthSq(a));
}

export function normalize(a: Vec3, fallback: Vec3 = { x: 0, y: -1, z: 0 }): Vec3 {
  const len = length(a);
  if (len <= 1e-8) return { ...fallback };
  const inv = 1.0 / len;
  return { x: a.x * inv, y: a.y * inv, z: a.z * inv };
}

export function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

export function quatIdentity(): Quat {
  return { x: 0, y: 0, z: 0, w: 1 };
}

export function quatConjugate(q: Quat): Quat {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}

export function quatMul(a: Quat, b: Quat): Quat {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

export function rotateVec3(q: Quat, v: Vec3): Vec3 {
  const tx = 2.0 * (q.y * v.z - q.z * v.y);
  const ty = 2.0 * (q.z * v.x - q.x * v.z);
  const tz = 2.0 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

export function localToWorld(headPos: Vec3, headRot: Quat, localP: Vec3): Vec3 {
  return add(headPos, rotateVec3(headRot, localP));
}

// ---------------------------------------------------------------------------
// Deterministic Wind Noise (Zero RNG, Reproducible)
// ---------------------------------------------------------------------------
export function evaluateDeterministicWind(
  time: number,
  nodeIndex: number,
  strandSeed: number,
  config: DftlSolverConfig
): Vec3 {
  if (config.windStrength === 0 && config.windTurbulence === 0) {
    return { x: 0, y: 0, z: 0 };
  }
  const dir = normalize(config.windDirection, { x: 1, y: 0, z: 0 });
  const phase = time * config.windFrequency + nodeIndex * 0.43 + strandSeed * 6.2831853;
  const gust = 0.65 * Math.sin(phase) + 0.35 * Math.cos(phase * 1.73 + strandSeed * 3.17);
  const lateral = Math.sin(phase * 0.87 + nodeIndex * 0.91) * config.windTurbulence * 0.35;

  // Orthonormal lateral vector
  const ref = Math.abs(dir.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const side = normalize({
    x: dir.y * ref.z - dir.z * ref.y,
    y: dir.z * ref.x - dir.x * ref.z,
    z: dir.x * ref.y - dir.y * ref.x,
  });

  const mag = config.windStrength + gust * config.windTurbulence;
  return add(scale(dir, mag), scale(side, lateral));
}

// ---------------------------------------------------------------------------
// Guide Chain Initialization
// ---------------------------------------------------------------------------
export function createGuideChain(
  restLocalPositions: Vec3[],
  strandSeed: number = 0.0,
  restHeadPos: Vec3 = { x: 0, y: 0, z: 0 },
  restHeadRot: Quat = quatIdentity()
): GuideChainState {
  const n = restLocalPositions.length;
  const restLocalOffsets: Vec3[] = new Array(n);
  const restSegLengths: number[] = new Array(n);
  const restArcLengths: number[] = new Array(n);
  const positions: Vec3[] = new Array(n);
  const velocities: Vec3[] = new Array(n);

  let cumulativeArc = 0.0;
  for (let i = 0; i < n; i++) {
    if (i === 0) {
      restLocalOffsets[0] = v3(0, 0, 0);
      restSegLengths[0] = 0.0;
      restArcLengths[0] = 0.0;
    } else {
      const off = sub(restLocalPositions[i], restLocalPositions[i - 1]);
      const segLen = length(off);
      cumulativeArc += segLen;
      restLocalOffsets[i] = off;
      restSegLengths[i] = segLen;
      restArcLengths[i] = cumulativeArc;
    }
    positions[i] = localToWorld(restHeadPos, restHeadRot, restLocalPositions[i]);
    velocities[i] = v3(0, 0, 0);
  }

  return {
    nodeCount: n,
    strandSeed,
    restLocalPositions: restLocalPositions.map((p) => ({ ...p })),
    restLocalOffsets,
    restSegLengths,
    restArcLengths,
    positions,
    velocities,
    prevHeadPos: { ...restHeadPos },
    prevHeadRot: { ...restHeadRot },
    restHeadRot: { ...restHeadRot },
    initialized: true,
  };
}

// ---------------------------------------------------------------------------
// Analytical Colliders (Head Sphere SDF + Body Capsule)
// ---------------------------------------------------------------------------
function resolveSphereSdf(
  p: Vec3,
  centerWS: Vec3,
  radius: number
): { pos: Vec3; collided: boolean; normal: Vec3 } {
  const delta = sub(p, centerWS);
  const dist = length(delta);
  if (dist < radius) {
    const n = normalize(delta, { x: 0, y: 1, z: 0 });
    return { pos: add(centerWS, scale(n, radius)), collided: true, normal: n };
  }
  return { pos: p, collided: false, normal: { x: 0, y: 0, z: 0 } };
}

function resolveCapsuleCollider(
  p: Vec3,
  cap: BodyCapsuleCollider
): { pos: Vec3; collided: boolean; normal: Vec3 } {
  const ab = sub(cap.b, cap.a);
  const abLenSq = lengthSq(ab);
  let t = 0.0;
  if (abLenSq > 1e-8) {
    t = Math.max(0.0, Math.min(1.0, dot(sub(p, cap.a), ab) / abLenSq));
  }
  const closest = add(cap.a, scale(ab, t));
  return resolveSphereSdf(p, closest, cap.radius);
}

/**
 * Exact geometric projection of a node onto the exterior of a sphere while
 * maintaining exact segment length L from parent (guarantees zero stretch AND zero penetration).
 */
function projectSegmentOutsideSphere(
  parent: Vec3,
  candidate: Vec3,
  segLen: number,
  sphereCenter: Vec3,
  sphereRadius: number
): { pos: Vec3; collided: boolean; normal: Vec3 } {
  // First enforce segment length from parent
  let dir = normalize(sub(candidate, parent), { x: 0, y: -1, z: 0 });
  let pos = add(parent, scale(dir, segLen));

  const toPos = sub(pos, sphereCenter);
  const dist = length(toPos);
  if (dist >= sphereRadius) {
    return { pos, collided: false, normal: { x: 0, y: 0, z: 0 } };
  }

  // Push out onto sphere surface, then solve circle-sphere intersection so |pos - parent| == segLen and |pos - center| == sphereRadius
  const cToP = sub(parent, sphereCenter);
  const d = length(cToP);
  const r = sphereRadius + 1e-6;

  if (d > 1e-6 && d + segLen > r && Math.abs(d - segLen) < r) {
    // Law of cosines for intersection circle of sphere(center, r) and sphere(parent, segLen)
    const uAxis = scale(cToP, 1.0 / d);
    const cosAlpha = Math.max(-1.0, Math.min(1.0, (d * d + r * r - segLen * segLen) / (2.0 * d * r)));
    const sinAlpha = Math.sqrt(Math.max(0.0, 1.0 - cosAlpha * cosAlpha));

    const radialCenter = add(sphereCenter, scale(uAxis, r * cosAlpha));
    // Project pushed candidate onto plane orthogonal to uAxis
    const pushedDir = normalize(toPos, { x: 0, y: 1, z: 0 });
    const projDot = dot(pushedDir, uAxis);
    let ortho = sub(pushedDir, scale(uAxis, projDot));
    if (lengthSq(ortho) <= 1e-10) {
      const ref = Math.abs(uAxis.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
      ortho = {
        x: uAxis.y * ref.z - uAxis.z * ref.y,
        y: uAxis.z * ref.x - uAxis.x * ref.z,
        z: uAxis.x * ref.y - uAxis.y * ref.x,
      };
    }
    ortho = normalize(ortho);
    pos = add(radialCenter, scale(ortho, r * sinAlpha));
    const n = normalize(sub(pos, sphereCenter), uAxis);
    return { pos, collided: true, normal: n };
  }

  // Fallback: direct surface push
  const n = normalize(toPos, { x: 0, y: 1, z: 0 });
  return { pos: add(sphereCenter, scale(n, r)), collided: true, normal: n };
}

// ---------------------------------------------------------------------------
// Main 1-Pass DFTL Simulation Step
// ---------------------------------------------------------------------------
export function stepDftlGuideChain(
  state: GuideChainState,
  dt: number,
  time: number,
  headPos: Vec3,
  headRot: Quat,
  headSdf: HeadSphereSdf,
  bodyCapsules: BodyCapsuleCollider[],
  config: DftlSolverConfig,
  teleportReset: boolean = false,
  collider: DftlCollider | null = null
): void {
  const n = state.nodeCount;
  if (n < 2 || dt <= 1e-7) return;

  // Compute current world-space rest positions
  const restWorld: Vec3[] = new Array(n);
  for (let i = 0; i < n; i++) {
    restWorld[i] = localToWorld(headPos, headRot, state.restLocalPositions[i]);
  }

  // Teleport reset or LOD == 0: snap cleanly to rest pose with zero velocity
  if (teleportReset || !state.initialized || config.simLod <= 1e-5) {
    for (let i = 0; i < n; i++) {
      state.positions[i] = { ...restWorld[i] };
      state.velocities[i] = v3(0, 0, 0);
    }
    state.prevHeadPos = { ...headPos };
    state.prevHeadRot = { ...headRot };
    state.initialized = true;
    return;
  }

  // Root shock propagation delta from previous frame's head transform
  const deltaRot = quatMul(headRot, quatConjugate(state.prevHeadRot));
  const deltaPos = sub(headPos, state.prevHeadPos);
  const shock = Math.max(0.0, Math.min(1.0, config.rootShockPropagation));

  // Rest-pose gravity cancellation:
  // In rest orientation, gravity + (-currentHeadRot * inv(restHeadRot) * gravity) == 0.
  const restLocalGravity = rotateVec3(quatConjugate(state.restHeadRot), config.gravity);
  const cancelAccel = scale(rotateVec3(headRot, restLocalGravity), -config.restGravityCancel);
  const effectiveGravity = add(config.gravity, cancelAccel);

  const headCenterWS = localToWorld(headPos, headRot, headSdf.localCenter);

  // Save previous positions and predict unconstrained positions
  const prevPos: Vec3[] = new Array(n);
  const predPos: Vec3[] = new Array(n);
  const preProjPos: Vec3[] = new Array(n);
  const collided: boolean[] = new Array(n).fill(false);
  const colNormals: Vec3[] = new Array(n);

  prevPos[0] = { ...state.positions[0] };
  predPos[0] = { ...restWorld[0] };
  preProjPos[0] = { ...restWorld[0] };
  colNormals[0] = v3(0, 0, 0);

  for (let i = 1; i < n; i++) {
    prevPos[i] = { ...state.positions[i] };
    colNormals[i] = v3(0, 0, 0);

    // Apply partial rigid head motion (root shock propagation)
    let x = state.positions[i];
    if (shock > 0.0) {
      const relPrev = sub(x, state.prevHeadPos);
      const rigidTarget = add(headPos, rotateVec3(deltaRot, relPrev));
      const rigidDelta = sub(rigidTarget, x);
      x = add(x, scale(rigidDelta, shock));
    }

    const t = i / (n - 1);
    const tipFloor = Math.max(0.0, Math.min(1.0, config.shapeTipFloor ?? 0.0));
    const fade = tipFloor + (1.0 - tipFloor) * Math.pow(Math.max(0.0, 1.0 - t), config.shapeFadePower);

    // Wind + effective gravity
    const windAccel = evaluateDeterministicWind(time, i, state.strandSeed, config);
    const accel = add(effectiveGravity, windAccel);

    // Symplectic prediction
    let v = add(scale(state.velocities[i], config.velocityDamping), scale(accel, dt));
    let p = add(x, scale(v, dt));

    // Global shape pull (with root-to-tip fade)
    const gStiff = Math.max(0.0, Math.min(1.0, config.globalShapeStiffness * fade));
    if (gStiff > 0.0) {
      p = lerpVec3(p, restWorld[i], gStiff);
    }

    // Local shape pull relative to parent (with root-to-tip fade)
    const lStiff = Math.max(0.0, Math.min(1.0, config.localShapeStiffness * fade));
    if (lStiff > 0.0) {
      const localTarget = add(predPos[i - 1], rotateVec3(headRot, state.restLocalOffsets[i]));
      p = lerpVec3(p, localTarget, lStiff);
    }

    predPos[i] = p;
    preProjPos[i] = { ...p };
  }

  // -------------------------------------------------------------------------
  // 1-Pass DFTL Root-to-Tip Projection + Unilateral LRA Tether + Colliders
  // -------------------------------------------------------------------------
  const rootPos = predPos[0];

  for (let i = 1; i < n; i++) {
    let p = predPos[i];

    // 1) Unilateral root tether (Long Range Attachment at rest geodesic arc length)
    const fromRoot = sub(p, rootPos);
    const rootDist = length(fromRoot);
    if (rootDist > state.restArcLengths[i] && rootDist > 1e-8) {
      p = add(rootPos, scale(fromRoot, state.restArcLengths[i] / rootDist));
    }

    // 2) Body capsule collisions (before exact segment + head SDF lock)
    for (let c = 0; c < bodyCapsules.length; c++) {
      const capRes = resolveCapsuleCollider(p, bodyCapsules[c]);
      if (capRes.collided) {
        p = capRes.pos;
        collided[i] = true;
        colNormals[i] = capRes.normal;
      }
    }

    // 3) Exact 1-pass DFTL segment length constraint + analytical Head SDF projection
    //    (solves exact circle-sphere intersection on contact -> zero stretch AND zero Head SDF penetration)
    const segRes = projectSegmentOutsideSphere(
      predPos[i - 1],
      p,
      state.restSegLengths[i],
      headCenterWS,
      headSdf.radius
    );
    p = segRes.pos;
    if (segRes.collided) {
      collided[i] = true;
      colNormals[i] = segRes.normal;
    }

    // 4) Extra collider: push out, then restore the exact segment length (twice, as in the C# solver).
    if (collider) {
      const parent = predPos[i - 1];
      for (let k = 0; k < 2; k++) {
        const res = collider.resolve(p);
        if (!res) break;
        collided[i] = true;
        colNormals[i] = res.normal;
        const seg = sub(res.pos, parent);
        const segLen = length(seg);
        p = segLen > 1e-8 ? add(parent, scale(seg, state.restSegLengths[i] / segLen)) : res.pos;
      }
    }

    predPos[i] = p;
  }

  // -------------------------------------------------------------------------
  // DFTL Velocity Update + Collision Friction + Sim LOD Blend
  // -------------------------------------------------------------------------
  const invDt = 1.0 / dt;
  const sDamp = config.dftlDamping;
  const friction = Math.max(0.0, Math.min(1.0, config.collisionFriction));
  const lod = Math.max(0.0, Math.min(1.0, config.simLod));

  state.positions[0] = { ...rootPos };
  state.velocities[0] = v3(0, 0, 0);

  for (let i = 1; i < n; i++) {
    let v = scale(sub(predPos[i], prevPos[i]), invDt);

    // Classic 1-pass DFTL velocity correction from child's projection delta
    if (i < n - 1) {
      const childCorr = sub(predPos[i + 1], preProjPos[i + 1]);
      v = sub(v, scale(childCorr, sDamp * invDt));
    }

    // Collision friction velocity correction
    if (collided[i]) {
      const nrm = colNormals[i];
      const vnMag = dot(v, nrm);
      const vn = vnMag < 0.0 ? v3(0, 0, 0) : scale(nrm, vnMag);
      const vt = sub(v, scale(nrm, vnMag));
      v = add(vn, scale(vt, 1.0 - friction));
    }

    // Blend with kinematic rest pose when simLod < 1.0
    const finalPos = lod < 0.9999 ? lerpVec3(restWorld[i], predPos[i], lod) : predPos[i];
    state.positions[i] = finalPos;
    state.velocities[i] = scale(v, lod);
  }

  state.prevHeadPos = { ...headPos };
  state.prevHeadRot = { ...headRot };
}
