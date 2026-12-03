/**
 * AetherStrand 2.0 — Parallel Transport (Bishop) Ribbon Framing & Cross-Sections (AET-25)
 *
 * Propagates orthonormal (tangent, normal, binormal) frames incrementally root-to-tip
 * with minimal rotation—eliminating 180° flips/twists on vertical quiffs—plus a gentle
 * scalp-normal alignment bias so cards lay flat against the skull on the sides.
 *
 * Supports Flat2 (2-vert), VShape3 (3-vert), Curved4 (4-vert arch), and TaperedPrism3
 * (3-sided tapered prism for chunky silhouette clumps), populating the canonical AET-24 schema.
 *
 * Clean-room, deterministic, mirrors AetherStrandRibbonGeometry.cs within float32 tolerance.
 */

import {
  allocateCompiledHairMesh,
  CardLayerId,
  CompiledHairMesh,
  CrossSectionType,
  Vec2,
  Vec3,
} from "./meshSchema";

export interface RibbonFrame {
  /** Unit flow vector (root -> tip) */
  tangent: Vec3;
  /** Unit outward ribbon surface normal */
  normal: Vec3;
  /** Unit ribbon width axis (cross(tangent, normal)) */
  binormal: Vec3;
}

export interface RibbonCardInput {
  /** Spline control points (root -> tip, length >= 2) */
  points: readonly Vec3[];
  /** Unit outward scalp normal at the root (used for initial frame + alignment bias) */
  rootScalpNormal: Vec3;
  /** Optional per-point outward scalp/dome normal for alignment bias */
  pointScalpNormals?: readonly Vec3[];
  /** Base ribbon width at root (meters / web units) */
  width: number;
  /** Cross-section depth/arch height relative to width (e.g., 0.25 for V/Curved, 0.45 for Prism) */
  archRatio: number;
  /** Width multiplier at root (default 0.85) */
  rootTaper?: number;
  /** Width multiplier at tip (default 0.05 for pointed, 0.55 for blunt) */
  tipTaper?: number;
  /**
   * Shape of the narrowing from full width (15 % of the length) to the tip: width follows
   * 1 + (tipTaper - 1) * x^tipTaperPower. Above 1 the card stays wide and pinches late (a leaf or
   * teardrop); 1 is a straight taper; below 1 narrows early to a long point (strand-shaped). Default 1.35.
   */
  tipTaperPower?: number;
  /** Blunt-end cap mode (addresses AET-12) */
  bluntTip?: boolean;
  /** 0..1 gentle pull toward scalp normal along the ribbon (default 0.18) */
  scalpAlignBias?: number;
  /** Cross-section profile */
  crossSection: CrossSectionType;
  /** Card layer ID stored in UV3.w */
  layerId: CardLayerId;
  /** Optional per-point cap on the full ribbon width (after taper). Absent = no cap. */
  pointMaxWidth?: readonly number[];
  /** Optional authored width profile, multiplying base width (including LOD compensation). */
  pointWidthScale?: readonly number[];
  /** Optional Bishop frames for the same points and alignment inputs. */
  frames?: readonly RibbonFrame[];
  /** Canonical scalp RootUV stored in UV1.xy */
  rootUv: Vec2;
  /** Deterministic per-strand seed [0, 1] stored in UV1.w */
  seed: number;
  /** Atlas tile U range [uMin, uMax] in UV0.x (default [0, 1]) */
  atlasU?: [number, number];
  /**
   * Lock shading (lockStage.shade): the smooth shading normal turns across the card's width, from shadeRoundDeg
   * toward one edge to shadeRoundDeg toward the other about the frame normal (written to mesh.shadeSource for the
   * dome transfer). Absent or 0 = the real card normal, as before.
   */
  shadeRoundDeg?: number;
  /** Dome blend for this card's smooth normal (mesh.shadeBlend); absent or <= 0 = the dome config's. */
  shadeDomeBlend?: number;
  /** Lock highlight weight 0..1 in UV0.w: the shader's highlights follow the card across its width. Absent = 0. */
  lockHighlight?: number;
  /** Solid lock core width, fraction of the card width (0..0.95, quantised to 0.05) for the shader. Absent = none. */
  lockCore?: number;
}

/**
 * UV0.w lock style: 2 * K + h, where K = round(core * 20) is the solid core width in steps of 0.05 (0 = no core) and
 * h is the lock highlight weight 0..1. The hair shader decodes K = floor(w / 2), h = w - 2K. Cards without either = 0.
 */
export function encodeLockStyle(core: number, highlight: number): number {
  const k = Math.max(0, Math.min(19, Math.round(Math.max(0, core) * 20)));
  return 2 * k + Math.max(0, Math.min(1, highlight));
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return { x: 0, y: 1, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

/**
 * Rotates vector v around unit axis k by angle theta (Rodrigues' formula).
 */
function rotateAroundAxis(v: Vec3, k: Vec3, cosT: number, sinT: number): Vec3 {
  const kCrossV = cross3(k, v);
  const kDotV = dot3(k, v);
  const oneMinusC = 1.0 - cosT;
  return {
    x: v.x * cosT + kCrossV.x * sinT + k.x * kDotV * oneMinusC,
    y: v.y * cosT + kCrossV.y * sinT + k.y * kDotV * oneMinusC,
    z: v.z * cosT + kCrossV.z * sinT + k.z * kDotV * oneMinusC,
  };
}

/**
 * Computes flip-free Parallel Transport (Bishop) frames along a 3D spline.
 */
export function computeBishopFrames(
  points: readonly Vec3[],
  rootScalpNormal: Vec3,
  scalpAlignBias = 0.18,
  pointScalpNormals?: readonly Vec3[]
): RibbonFrame[] {
  const n = points.length;
  if (n < 2) return [];

  // 1. Compute smoothed unit tangents along the polyline
  const tangents: Vec3[] = new Array(n);
  for (let i = 0; i < n; i++) {
    if (i === 0) {
      tangents[i] = normalize3(sub3(points[1], points[0]));
    } else if (i === n - 1) {
      tangents[i] = normalize3(sub3(points[n - 1], points[n - 2]));
    } else {
      tangents[i] = normalize3(sub3(points[i + 1], points[i - 1]));
    }
  }

  // 2. Initialize root normal by projecting rootScalpNormal perpendicular to T[0]
  const t0 = tangents[0];
  let refN = normalize3(rootScalpNormal);
  let proj = dot3(refN, t0);
  let n0: Vec3 = {
    x: refN.x - t0.x * proj,
    y: refN.y - t0.y * proj,
    z: refN.z - t0.z * proj,
  };

  if (Math.hypot(n0.x, n0.y, n0.z) < 1e-4) {
    // Fallback axis least parallel to t0
    const fallback: Vec3 =
      Math.abs(t0.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    n0 = normalize3(cross3(fallback, t0));
  } else {
    n0 = normalize3(n0);
  }
  const b0 = normalize3(cross3(t0, n0));

  const frames: RibbonFrame[] = new Array(n);
  frames[0] = { tangent: t0, normal: n0, binormal: b0 };

  // 3. Parallel transport step from i-1 to i
  for (let i = 1; i < n; i++) {
    const prevT = frames[i - 1].tangent;
    const currT = tangents[i];
    let currN = frames[i - 1].normal;

    const axisRaw = cross3(prevT, currT);
    const sinT = Math.hypot(axisRaw.x, axisRaw.y, axisRaw.z);
    const cosT = Math.max(-1.0, Math.min(1.0, dot3(prevT, currT)));

    if (sinT > 1e-6) {
      const axis = {
        x: axisRaw.x / sinT,
        y: axisRaw.y / sinT,
        z: axisRaw.z / sinT,
      };
      currN = rotateAroundAxis(currN, axis, cosT, sinT);
    }

    // Gentle scalp-normal alignment bias so side cards lay flush against skull
    if (scalpAlignBias > 0) {
      const targetScalp =
        pointScalpNormals && pointScalpNormals[i]
          ? pointScalpNormals[i]
          : rootScalpNormal;
      const sDot = dot3(targetScalp, currT);
      const perpScalp: Vec3 = {
        x: targetScalp.x - currT.x * sDot,
        y: targetScalp.y - currT.y * sDot,
        z: targetScalp.z - currT.z * sDot,
      };
      const perpLen = Math.hypot(perpScalp.x, perpScalp.y, perpScalp.z);
      if (perpLen > 1e-4) {
        const sn = {
          x: perpScalp.x / perpLen,
          y: perpScalp.y / perpLen,
          z: perpScalp.z / perpLen,
        };
        // Only bias toward same hemisphere to prevent sudden flips
        if (dot3(currN, sn) > 0.0) {
          currN = normalize3({
            x: currN.x * (1.0 - scalpAlignBias) + sn.x * scalpAlignBias,
            y: currN.y * (1.0 - scalpAlignBias) + sn.y * scalpAlignBias,
            z: currN.z * (1.0 - scalpAlignBias) + sn.z * scalpAlignBias,
          });
        }
      }
    }

    // Re-orthonormalize
    const reProj = dot3(currN, currT);
    currN = normalize3({
      x: currN.x - currT.x * reProj,
      y: currN.y - currT.y * reProj,
      z: currN.z - currT.z * reProj,
    });
    const currB = normalize3(cross3(currT, currN));

    frames[i] = { tangent: currT, normal: currN, binormal: currB };
  }

  return frames;
}

interface ProfileSample {
  /** Lateral offset in [-0.5, +0.5] along binormal */
  bx: number;
  /** Arch offset along normal */
  ny: number;
  /** Local normal tilt along binormal */
  nbx: number;
  /** Local normal weight along frame normal */
  nny: number;
  /** Normalized U across card [0, 1] */
  u: number;
}

function getCrossSectionProfile(type: CrossSectionType, archRatio: number): ProfileSample[] {
  const a = archRatio;
  switch (type) {
    case CrossSectionType.Flat2:
      return [
        { bx: -0.5, ny: 0, nbx: 0, nny: 1, u: 0.0 },
        { bx: 0.5, ny: 0, nbx: 0, nny: 1, u: 1.0 },
      ];
    case CrossSectionType.VShape3:
      return [
        { bx: -0.5, ny: -a * 0.5, nbx: -0.45, nny: 0.89, u: 0.0 },
        { bx: 0.0, ny: a * 0.5, nbx: 0.0, nny: 1.0, u: 0.5 },
        { bx: 0.5, ny: -a * 0.5, nbx: 0.45, nny: 0.89, u: 1.0 },
      ];
    case CrossSectionType.Curved4:
      return [
        { bx: -0.5, ny: -a * 0.5, nbx: -0.60, nny: 0.80, u: 0.0 },
        { bx: -0.17, ny: a * 0.45, nbx: -0.20, nny: 0.98, u: 0.3333 },
        { bx: 0.17, ny: a * 0.45, nbx: 0.20, nny: 0.98, u: 0.6667 },
        { bx: 0.5, ny: -a * 0.5, nbx: 0.60, nny: 0.80, u: 1.0 },
      ];
    case CrossSectionType.TaperedPrism3:
      // Closed 3-sided prism (4 verts with UV seam duplicated at wrap)
      return [
        { bx: -0.5, ny: -a * 0.35, nbx: -0.866, nny: -0.5, u: 0.0 },
        { bx: 0.0, ny: a * 0.65, nbx: 0.0, nny: 1.0, u: 0.3333 },
        { bx: 0.5, ny: -a * 0.35, nbx: 0.866, nny: -0.5, u: 0.6667 },
        { bx: -0.5, ny: -a * 0.35, nbx: -0.866, nny: -0.5, u: 1.0 },
      ];
  }
}

/**
 * Compiles an array of RibbonCardInputs into a single canonical CompiledHairMesh.
 */
export function buildRibbonMesh(cards: readonly RibbonCardInput[]): CompiledHairMesh {
  let totalVerts = 0;
  let totalIndices = 0;

  for (const card of cards) {
    const n = card.points.length;
    if (n < 2) continue;
    const cols = getCrossSectionProfile(card.crossSection, card.archRatio).length;
    totalVerts += n * cols;
    totalIndices += (n - 1) * (cols - 1) * 6;
  }

  const mesh = allocateCompiledHairMesh(totalVerts, totalIndices);
  // Lock shading inputs for the dome transfer, only when a card asks for them (meshes without it are unchanged).
  if (cards.some((c) => (c.shadeRoundDeg ?? 0) > 0)) {
    mesh.shadeSource = new Float32Array(totalVerts * 3);
    mesh.shadeBlend = new Float32Array(totalVerts).fill(-1);
  }
  let vCursor = 0;
  let iCursor = 0;

  for (const card of cards) {
    const n = card.points.length;
    if (n < 2) continue;

    const profile = getCrossSectionProfile(card.crossSection, card.archRatio);
    const cols = profile.length;
    const frames = card.frames ?? computeBishopFrames(
      card.points,
      card.rootScalpNormal,
      card.scalpAlignBias ?? 0.18,
      card.pointScalpNormals
    );

    const rootTaper = card.rootTaper ?? 0.85;
    const tipTaper = card.bluntTip ? (card.tipTaper ?? 0.55) : (card.tipTaper ?? 0.05);
    const tipTaperPower = card.tipTaperPower ?? 1.35;
    const uMin = card.atlasU ? card.atlasU[0] : 0.0;
    const uMax = card.atlasU ? card.atlasU[1] : 1.0;
    const roundRad = mesh.shadeSource && (card.shadeRoundDeg ?? 0) > 0 ? ((card.shadeRoundDeg as number) * Math.PI) / 180 : 0;
    const lockStyle = encodeLockStyle(card.lockCore ?? 0, card.lockHighlight ?? 0);

    // Precompute normalized arc-length coordU [0..1]
    const arc = new Float32Array(n);
    let totalArc = 0;
    for (let r = 1; r < n; r++) {
      totalArc += Math.hypot(
        card.points[r].x - card.points[r - 1].x,
        card.points[r].y - card.points[r - 1].y,
        card.points[r].z - card.points[r - 1].z
      );
      arc[r] = totalArc;
    }
    const invArc = totalArc > 1e-8 ? 1.0 / totalArc : 1.0;

    const baseVertex = vCursor;

    for (let r = 0; r < n; r++) {
      const coordU = arc[r] * invArc;
      // Smooth root swell then taper to tip
      const widthScale =
        coordU < 0.15
          ? rootTaper + (1.0 - rootTaper) * (coordU / 0.15)
          : 1.0 + (tipTaper - 1.0) * Math.pow((coordU - 0.15) / 0.85, tipTaperPower);
      const authoredWidth=card.width*widthScale*(card.pointWidthScale?.[r]??1);
      const w = card.pointMaxWidth ? Math.min(authoredWidth, card.pointMaxWidth[r]) : authoredWidth;

      const p = card.points[r];
      const f = frames[r];
      // Default root-to-tip AO gradient (darker at root, brighter toward tip)
      const bakedAo = 0.35 + 0.65 * Math.sqrt(coordU);

      for (let c = 0; c < cols; c++) {
        const s = profile[c];
        const px = p.x + f.binormal.x * (s.bx * w) + f.normal.x * (s.ny * w);
        const py = p.y + f.binormal.y * (s.bx * w) + f.normal.y * (s.ny * w);
        const pz = p.z + f.binormal.z * (s.bx * w) + f.normal.z * (s.ny * w);

        const geoN = normalize3({
          x: f.binormal.x * s.nbx + f.normal.x * s.nny,
          y: f.binormal.y * s.nbx + f.normal.y * s.nny,
          z: f.binormal.z * s.nbx + f.normal.z * s.nny,
        });

        const v3 = vCursor * 3;
        const v4 = vCursor * 4;

        mesh.positions[v3] = px;
        mesh.positions[v3 + 1] = py;
        mesh.positions[v3 + 2] = pz;

        mesh.normals[v3] = geoN.x;
        mesh.normals[v3 + 1] = geoN.y;
        mesh.normals[v3 + 2] = geoN.z;

        // Tangent = root-to-tip flow vector, handedness +1
        mesh.tangents[v4] = f.tangent.x;
        mesh.tangents[v4 + 1] = f.tangent.y;
        mesh.tangents[v4 + 2] = f.tangent.z;
        mesh.tangents[v4 + 3] = 1.0;

        // UV0: cardU, coordU, bakedAO (heuristic root darkening, ambient light only), lock style (encodeLockStyle)
        mesh.uv0[v4] = uMin + (uMax - uMin) * s.u;
        mesh.uv0[v4 + 1] = coordU;
        mesh.uv0[v4 + 2] = bakedAo;
        mesh.uv0[v4 + 3] = lockStyle;

        if (roundRad > 0 && mesh.shadeSource && mesh.shadeBlend) {
          // Rounded lock: the shading normal turns with the position across the card (u 0 .. 1 = -round .. +round).
          const a = (2 * s.u - 1) * roundRad, ca = Math.cos(a), sa = Math.sin(a);
          mesh.shadeSource[v3] = f.normal.x * ca + f.binormal.x * sa;
          mesh.shadeSource[v3 + 1] = f.normal.y * ca + f.binormal.y * sa;
          mesh.shadeSource[v3 + 2] = f.normal.z * ca + f.binormal.z * sa;
          mesh.shadeBlend[vCursor] = (card.shadeDomeBlend ?? 0) > 0 ? (card.shadeDomeBlend as number) : -1;
        }

        // UV1: rootU, rootV, shL0, seed
        mesh.uv1[v4] = card.rootUv.x;
        mesh.uv1[v4 + 1] = card.rootUv.y;
        mesh.uv1[v4 + 2] = 1.0; // shL0: fully visible until the L1 SH baker runs
        mesh.uv1[v4 + 3] = card.seed;

        // UV2 initialized to 0; populated by domeNormalTransfer.ts (AET-26)
        // UV3: shL1 xyz = 1 (neutral visibility until offline L1 SH bake), w = layerId
        // shL1 = 0 until baked (red-team fix 2b: the old 1,1,1 brightened every light direction)
        mesh.uv3[v4] = 0.0;
        mesh.uv3[v4 + 1] = 0.0;
        mesh.uv3[v4 + 2] = 0.0;
        mesh.uv3[v4 + 3] = card.layerId;

        // Vertex Color: default neutral wind (0.5, 0.5, 0.5), root-to-tip sim weight in A
        mesh.colors[v4] = 0.5;
        mesh.colors[v4 + 1] = 0.5;
        mesh.colors[v4 + 2] = 0.5;
        mesh.colors[v4 + 3] = coordU;

        vCursor++;
      }
    }

    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const i00 = baseVertex + r * cols + c;
        const i01 = i00 + 1;
        const i10 = baseVertex + (r + 1) * cols + c;
        const i11 = i10 + 1;

        writeFacingTriangle(mesh, iCursor, i00, i01, i10);
        writeFacingTriangle(mesh, iCursor + 3, i01, i11, i10);
        iCursor += 6;
      }
    }
  }

  return mesh;
}

/** Reapply the mesher's existing facing invariant after a collision deformation. */
export function orientMeshTriangles(mesh:CompiledHairMesh):void {
  for(let i=0;i<mesh.indices.length;i+=3)writeFacingTriangle(mesh,i,mesh.indices[i],mesh.indices[i+1],mesh.indices[i+2]);
}

function writeFacingTriangle(mesh: CompiledHairMesh, offset: number, a: number, b: number, c: number): void {
  const p = mesh.positions, n = mesh.normals;
  const i = a * 3, j = b * 3, k = c * 3;
  const ux = p[j] - p[i], uy = p[j + 1] - p[i + 1], uz = p[j + 2] - p[i + 2];
  const vx = p[k] - p[i], vy = p[k + 1] - p[i + 1], vz = p[k + 2] - p[i + 2];
  // Columns follow B, so B × T faces N. Tight bends can fold an individual triangle.
  const facing = (uy * vz - uz * vy) * (n[i] + n[j] + n[k])
    + (uz * vx - ux * vz) * (n[i + 1] + n[j + 1] + n[k + 1])
    + (ux * vy - uy * vx) * (n[i + 2] + n[j + 2] + n[k + 2]);
  mesh.indices[offset] = a;
  mesh.indices[offset + 1] = facing < 0 ? c : b;
  mesh.indices[offset + 2] = facing < 0 ? b : c;
}
