/**
 * AetherStrand 2.0 — Smooth-Dome Dual Normal Transfer (AET-26)
 *
 * Keeps real geometric card normals (in `mesh.normals`) for specular/transmission and
 * root-to-tip tangents (in `mesh.tangents`) for Kajiya-Kay/Marschner, while transferring
 * a smooth outer-dome shading normal (60%–85% dome blend, default 75%) into UV2.xy via
 * uncompressed octahedral encoding, plus front-orthographic Angel-Ring UVs into UV2.zw.
 *
 * Eliminates dark leaf/crescent overlap wedges (AET-21) and shell-to-card lighting seams.
 * Clean-room, deterministic, mirrors AetherStrandDomeNormals.cs within float32 tolerance.
 */

import { CompiledHairMesh, encodeOctNormal, Vec3 } from "./meshSchema";

export interface DomeNormalConfig {
  /** Center of the smooth hair dome / head bounding ellipsoid */
  domeCenter: Vec3;
  /** Ellipsoid radii (controls directional falloff of the dome normal) */
  domeRadii: Vec3;
  /** Blend factor: 0 = 100% card geometric normal, 1 = 100% smooth dome normal (recommended 0.60–0.85) */
  domeBlend: number;
  /** Optional upward bias (0..0.25) to soften harsh dark undersides at nape/back locks (AET-21) */
  upwardLift?: number;
}

export function defaultDomeNormalConfig(): DomeNormalConfig {
  return {
    domeCenter: { x: 0.0, y: 0.445, z: -0.015 },
    domeRadii: { x: 0.30, y: 0.34, z: 0.34 },
    domeBlend: 0.75,
    upwardLift: 0.08,
  };
}

/**
 * Evaluates the outward normal of a smooth ellipsoid dome at world/local position p.
 */
export function sampleDomeNormal(p: Vec3, cfg: DomeNormalConfig): Vec3 {
  const rx = Math.max(cfg.domeRadii.x, 1e-5);
  const ry = Math.max(cfg.domeRadii.y, 1e-5);
  const rz = Math.max(cfg.domeRadii.z, 1e-5);

  const gx = (p.x - cfg.domeCenter.x) / (rx * rx);
  const gy = (p.y - cfg.domeCenter.y) / (ry * ry) + (cfg.upwardLift ?? 0.0) / ry;
  const gz = (p.z - cfg.domeCenter.z) / (rz * rz);

  const len = Math.hypot(gx, gy, gz);
  if (len < 1e-8) return { x: 0, y: 1, z: 0 };
  return { x: gx / len, y: gy / len, z: gz / len };
}

/**
 * Populates UV2 on a CompiledHairMesh in-place:
 * - UV2.xy = oct-encoded blended smoothed shading normal
 * - UV2.zw = front-orthographic angel-ring / highlight UV normalized to [0, 1]^2
 */
export function applySmoothDomeDualNormals(
  mesh: CompiledHairMesh,
  cfg: DomeNormalConfig
): void {
  const blend = Math.max(0.0, Math.min(1.0, cfg.domeBlend));
  const invBlend = 1.0 - blend;
  const vc = mesh.vertexCount;

  const invW = 1.0 / Math.max(cfg.domeRadii.x * 2.0, 1e-5);
  const invH = 1.0 / Math.max(cfg.domeRadii.y * 2.0, 1e-5);

  for (let i = 0; i < vc; i++) {
    const v3 = i * 3;
    const v4 = i * 4;

    const pos: Vec3 = {
      x: mesh.positions[v3],
      y: mesh.positions[v3 + 1],
      z: mesh.positions[v3 + 2],
    };

    const dn = sampleDomeNormal(pos, cfg);
    let gnX = mesh.normals[v3];
    let gnY = mesh.normals[v3 + 1];
    let gnZ = mesh.normals[v3 + 2];
    let b = blend, ib = invBlend;
    // Lock shading: a rounded per-lock source normal and its own dome blend, where the mesh carries them.
    const src = mesh.shadeSource;
    if (src && (src[v3] !== 0 || src[v3 + 1] !== 0 || src[v3 + 2] !== 0)) {
      gnX = src[v3]; gnY = src[v3 + 1]; gnZ = src[v3 + 2];
      const own = mesh.shadeBlend ? mesh.shadeBlend[i] : -1;
      if (own > 0) { b = Math.min(1, own); ib = 1 - b; }
    }

    const sx = gnX * ib + dn.x * b;
    const sy = gnY * ib + dn.y * b;
    const sz = gnZ * ib + dn.z * b;

    const oct = encodeOctNormal(sx, sy, sz);

    // Front-orthographic angel-ring UV mapped cleanly to [0, 1]
    const ringU = Math.max(0.0, Math.min(1.0, (pos.x - cfg.domeCenter.x) * invW + 0.5));
    const ringV = Math.max(0.0, Math.min(1.0, (pos.y - cfg.domeCenter.y) * invH + 0.5));

    mesh.uv2[v4] = oct.x;
    mesh.uv2[v4 + 1] = oct.y;
    mesh.uv2[v4 + 2] = ringU;
    mesh.uv2[v4 + 3] = ringV;
  }
}
