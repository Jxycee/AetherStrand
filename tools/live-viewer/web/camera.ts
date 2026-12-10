// Unity camera math (plan §7.2, §14 C5): pure functions, no three.js, so tests and the server can use them too.
// All matrices here are row-major 4x4 arrays (m[row * 4 + col]) in Unity world space, as tobin.json stores them.

export type V3 = [number, number, number];
export type Mat4 = number[];

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const DEG = Math.PI / 180;

export function mul(a: Mat4, b: Mat4): Mat4 {
  const o = new Array(16).fill(0);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) o[r * 4 + c] += a[r * 4 + k] * b[k * 4 + c];
  return o;
}
export const transpose = (m: Mat4): Mat4 => [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15].map(i => m[i]);

/** Quaternion.AngleAxis(yaw, up) * forward: yaw 0 = forward (+z, the face), positive yaw swings toward +x. */
export function yawDirection(forward: V3, yawDeg: number): V3 {
  const c = Math.cos(yawDeg * DEG), s = Math.sin(yawDeg * DEG);
  // Unity rotations about +y are clockwise seen from above in its left-handed frame: x' = x cos + z sin, z' = -x sin + z cos.
  return [forward[0] * c + forward[2] * s, forward[1], -forward[0] * s + forward[2] * c];
}

/** Unity Transform.LookAt(target, worldUp) then Camera.worldToCameraMatrix (camera looks down -z in view space). */
export function unityView(position: V3, target: V3, worldUp: V3 = [0, 1, 0]): Mat4 {
  const f = norm(sub(target, position));
  const x = norm(cross(worldUp, f)); // Quaternion.LookRotation: right = up x forward (left-handed)
  const y = cross(f, x);
  // Inverse of the camera's rigid transform, then z negated.
  return [
    x[0], x[1], x[2], -dot(x, position),
    y[0], y[1], y[2], -dot(y, position),
    -f[0], -f[1], -f[2], dot(f, position),
    0, 0, 0, 1,
  ];
}

/** Camera.projectionMatrix (OpenGL convention, Unity's GL.GetGPUProjectionMatrix not applied): fov is vertical, degrees. */
export function unityProjection(fovDeg: number, aspect: number, near: number, far: number): Mat4 {
  const t = 1 / Math.tan((fovDeg * DEG) / 2);
  return [
    t / aspect, 0, 0, 0,
    0, t, 0, 0,
    0, 0, -(far + near) / (far - near), (-2 * far * near) / (far - near),
    0, 0, -1, 0,
  ];
}

export interface ShotParams {
  target: V3; forward: V3; yawDeg: number; pitchDeg: number; radius: number;
  fovDeg?: number; aspect?: number; near?: number; far?: number;
}

/** Camera position of V2LookRender.Shot/Place: target + (dir cos(pitch) + worldUp sin(pitch)) radius. */
export function shotPosition(p: ShotParams): V3 {
  const dir = yawDirection(p.forward, p.yawDeg);
  const pitch = p.pitchDeg * DEG;
  return add(p.target, scale(add(scale(dir, Math.cos(pitch)), [0, Math.sin(pitch), 0]), p.radius));
}

/** worldToClip of a Unity look/outline shot (row-major): projection * view. */
export function unityLookAt(p: ShotParams): { view: Mat4; proj: Mat4; worldToClip: Mat4; position: V3 } {
  const position = shotPosition(p);
  const view = unityView(position, p.target);
  const proj = unityProjection(p.fovDeg ?? 33, p.aspect ?? 1, p.near ?? 0.02, p.far ?? 20);
  return { view, proj, worldToClip: mul(proj, view), position };
}

/** Head anchors from the head's world matrix: target = head + headUp * up (plan §14 C5a). */
export function headTarget(headPos: V3, headUp: V3, up: number): V3 {
  return add(headPos, scale(headUp, up));
}

export const SHEET = { radius: 0.68, up: 0.08, pitch: 8, fov: 33 } as const;
export const PROOF = { radius: 0.408, up: 0.06, pitch: 8, fov: 33 } as const;
export const NAMED_YAWS: Record<string, number> = { front: 0, '34': 35, side: 90, back: 180 };
/**
 * Plan §7.2: top = pitch +89.9 from the sheet target (crown whorl), under = pitch -89.9 with the target lowered toward
 * the jaw line (nape and undersides). Both at the sheet radius and fov; yaw 0 keeps the face toward the image bottom/top.
 * From straight below, Tobin's neck and jaw hide the hair, so review sheets draw under with Tobin hidden (cli/capture.ts).
 */
export const POLE_VIEWS: Record<string, { pitchDeg: number; up: number }> = { top: { pitchDeg: 89.9, up: SHEET.up }, under: { pitchDeg: -89.9, up: -0.04 } };

/** Unity's V2OutlineCapture.Frame: back off along the same line until the bounds' corners fit the viewport with a 5% margin. */
export function unityFrameRadius(p: ShotParams, bounds: { center: V3; size: V3 }): number {
  const margin = 0.05;
  const corners: V3[] = [];
  for (let k = 0; k < 8; k++) corners.push([0, 1, 2].map(i => bounds.center[i] + ((k >> i) & 1 ? 0.5 : -0.5) * bounds.size[i]) as V3);
  const extentAt = (radius: number) => {
    const m = unityLookAt({ ...p, radius }).worldToClip;
    let e = 0;
    for (const c of corners) {
      const w = m[12] * c[0] + m[13] * c[1] + m[14] * c[2] + m[15];
      if (w <= 0) return Infinity;
      const x = (m[0] * c[0] + m[1] * c[1] + m[2] * c[2] + m[3]) / w, y = (m[4] * c[0] + m[5] * c[1] + m[6] * c[2] + m[7]) / w;
      e = Math.max(e, Math.abs(x * 0.5), Math.abs(y * 0.5)); // viewport = ndc * 0.5 + 0.5
    }
    return e;
  };
  let radius = p.radius;
  if (extentAt(radius) <= 0.5 - margin) return radius;
  for (let pass = 0; pass < 8; pass++) {
    const e = extentAt(radius);
    if (e <= 0.5 - margin && e > 0.5 - 2 * margin) break;
    radius *= Number.isFinite(e) ? e / (0.5 - 1.5 * margin) : 2;
  }
  return radius;
}

/** Solve the radius of a known-aim shot from a row-major worldToClip (C5b): distance from target to the camera centre. */
export function cameraPositionFromWorldToClip(m: Mat4, fovDeg = 33, aspect = 1): V3 {
  // view = P^-1 * worldToClip; the camera position is -R^T t of the view's rigid part.
  const t = 1 / Math.tan((fovDeg * DEG) / 2);
  const row = (r: number) => m.slice(r * 4, r * 4 + 4);
  const r0 = row(0).map(v => v / (t / aspect)), r1 = row(1).map(v => v / t), r2 = row(3).map(v => -v); // view rows x, y, z
  const R = [r0, r1, r2];
  const tr: V3 = [r0[3], r1[3], r2[3]];
  return [0, 1, 2].map(i => -(R[0][i] * tr[0] + R[1][i] * tr[1] + R[2][i] * tr[2])) as V3;
}

export type ViewSpec =
  | { kind: 'look' | 'proof'; name: string; yawDeg: number; pitchDeg?: number; up?: number }
  | { kind: 'orbit'; yawDeg: number; pitchDeg: number; radius: number };

/** Parses view names: look:front|34|side|back, top, under (also look:top, look:under), proof:front|34, orbit:yaw=..:pitch=..:dist=.. */
export function parseView(s: string): ViewSpec {
  const pole = POLE_VIEWS[s] ?? (s.startsWith('look:') ? POLE_VIEWS[s.slice(5)] : undefined);
  if (pole) return { kind: 'look', name: s.replace(/^look:/, ''), yawDeg: 0, pitchDeg: pole.pitchDeg, up: pole.up };
  const [kind, rest = 'front'] = s.split(':', 2) as [string, string];
  if (kind === 'look' || kind === 'proof') {
    if (!(rest in NAMED_YAWS)) throw new Error(`Unknown view ${s}`);
    return { kind, name: rest, yawDeg: NAMED_YAWS[rest] };
  }
  if (kind === 'orbit') {
    const kv = Object.fromEntries(s.slice(6).split(':').map(t => t.split('=') as [string, string]));
    return { kind, yawDeg: Number(kv.yaw ?? 0), pitchDeg: Number(kv.pitch ?? 8), radius: Number(kv.dist ?? SHEET.radius) };
  }
  throw new Error(`Unknown view ${s}`);
}

/** Shot parameters for a view, given the head anchors (from /api/rig) and the avatar forward. */
export function shotFor(view: ViewSpec, headPos: V3, headUp: V3, forward: V3 = [0, 0, 1]): ShotParams {
  if (view.kind === 'orbit') return { target: headTarget(headPos, headUp, SHEET.up), forward, yawDeg: view.yawDeg, pitchDeg: view.pitchDeg, radius: view.radius };
  const c = view.kind === 'look' ? SHEET : PROOF;
  return { target: headTarget(headPos, headUp, view.up ?? c.up), forward, yawDeg: view.yawDeg, pitchDeg: view.pitchDeg ?? c.pitch, radius: c.radius, fovDeg: c.fov };
}
