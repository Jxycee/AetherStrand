// The viewer's three.js scene: Tobin + hair in Unity world space, a Unity camera (matrices from camera.ts, not three's),
// and the passes. The same module serves the page and (from M3) headless renders.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { decodeMessage, type TypedBlock } from '../server/meshCodec';
import type { RGB } from '../server/palette';
import { unityLookAt, type Mat4, type ShotParams } from './camera';
import { familyHairMaterial, familyHeadMaterial } from './passes/family';
import { ID_BACKGROUND, idHairMaterial, idHeadMaterial } from './passes/id';
import { layerHairMaterial, layerHeadMaterial } from './passes/layer';
import { lookHairMaterial, lookHeadMaterial, usesSrgbColorAtlas, type Appearance, type CardShading, type Rig } from './passes/look';
import type { AtlasInfo } from './passes/shared';
import { fadePackUniforms, fitScalpVPerMetre, loadFadePack, setFadeMode, setScalpFade, type ScalpFadeInfo } from './passes/scalp';
import type { FadeMode } from '../server/fadePack';
import { silhouetteHairMaterial, silhouetteHeadMaterial, silhouettePaintedMaterial } from './passes/silhouette';

export const PASSES = ['look', 'id', 'family', 'layer', 'silhouette'] as const;
export type PassName = (typeof PASSES)[number];

export interface MeshState {
  presetPath: string; stats: { vertexCount: number; triangleCount: number; validationErrors: string[] } & Record<string, unknown>;
  counts: { vertices: number; triangles: number; guides: number; children: number; innerMass: number; cards: number };
  appearance: Appearance; headToWorld: number[]; families: Record<string, RGB>;
  cards: { card: number; family: string; guideId: string; kind: string; layer: number }[];
  compileMs: number;
  live?: { version: number; currentVersion: number; mode: 'full' | 'draft'; error: unknown; progressive: 'auto' | 'always' | 'off' };
  [k: string]: unknown;
}

/**
 * Smooth vertex normals averaged over every vertex at the same position (Unity's draws duplicate vertices at the scalp
 * UV wrap and between submeshes; per-vertex normals would show a seam there), turned outward as a whole: one sign for
 * the mesh, from the centroid, never per triangle. The look shader picks the side per pixel from the screen.
 */
function weldedNormals(pos: Float32Array, idx: Uint32Array): Float32Array {
  const n = pos.length / 3;
  const key = new Map<string, number>();
  const group = new Int32Array(n);
  const q = (v: number) => Math.round(v * 1e5);
  for (let i = 0; i < n; i++) {
    const k = `${q(pos[i * 3])},${q(pos[i * 3 + 1])},${q(pos[i * 3 + 2])}`;
    let gi = key.get(k);
    if (gi === undefined) key.set(k, (gi = key.size));
    group[i] = gi;
  }
  const acc = new Float64Array(key.size * 3);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; // area-weighted
    for (const v of [idx[t], idx[t + 1], idx[t + 2]]) { const g = group[v] * 3; acc[g] += nx; acc[g + 1] += ny; acc[g + 2] += nz; }
  }
  let cx = 0, cy = 0, cz = 0;
  for (let i = 0; i < n; i++) { cx += pos[i * 3]; cy += pos[i * 3 + 1]; cz += pos[i * 3 + 2]; }
  cx /= n; cy /= n; cz /= n;
  const out = new Float32Array(n * 3);
  let outward = 0;
  for (let i = 0; i < n; i++) {
    const g = group[i] * 3;
    const l = Math.hypot(acc[g], acc[g + 1], acc[g + 2]) || 1;
    out[i * 3] = acc[g] / l; out[i * 3 + 1] = acc[g + 1] / l; out[i * 3 + 2] = acc[g + 2] / l;
    outward += out[i * 3] * (pos[i * 3] - cx) + out[i * 3 + 1] * (pos[i * 3 + 1] - cy) + out[i * 3 + 2] * (pos[i * 3 + 2] - cz);
  }
  if (outward < 0) for (let i = 0; i < out.length; i++) out[i] = -out[i];
  return out;
}

/**
 * The look pass's final step (instead of OutputPass): the MSAA-resolved colour is premultiplied by coverage, so it is
 * divided by alpha, tone mapped (ACES, exposure), and only then mixed over lookBg in display-linear space. lookBg stays
 * byte-exact, and partly covered edge pixels no longer turn white when the page composited a transparent canvas.
 */
function lookOutputPass(exposure: number) {
  const pass = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, bg: { value: new THREE.Color('#e8e2d8') }, toneMappingExposure: { value: exposure } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      #include <tonemapping_pars_fragment>
      uniform sampler2D tDiffuse; uniform vec3 bg; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tDiffuse, vUv);
        vec3 hair = c.a > 1e-4 ? ACESFilmicToneMapping(c.rgb / c.a) : vec3(0.0);
        gl_FragColor = vec4(sRGBTransferOETF(vec4(mix(bg, hair, clamp(c.a, 0.0, 1.0)), 1.0)).rgb, 1.0);
      }`,
  });
  (pass.material as THREE.ShaderMaterial).toneMapped = false;
  return pass;
}

const rowMajor = (m: Mat4) => new THREE.Matrix4().set(...(m as [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number]));

export class ViewerScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera();
  private composer: EffectComposer;
  private output: ShaderPass;
  private headMesh: THREE.Mesh | null = null;
  private hairMesh: THREE.Mesh | null = null;
  private hairMaterials = new Map<PassName, THREE.Material>();
  /** Per pass: [unpainted submeshes, painted (ScalpFade) submeshes]. */
  private headMaterials = new Map<PassName, [THREE.Material, THREE.Material]>();
  private atlas: AtlasInfo | null = null;
  private state: MeshState | null = null;
  pass: PassName = 'look';
  showHead = true;
  /** ScalpFade on Tobin's scalp (look and silhouette passes; the id pass keeps a black occluder). */
  scalpFade = true;
  lookBg = '#e8e2d8';
  /** ScalpFade source in the look pass: procedural (fieldPaint) or the optional PBR Fade Pack. Silhouette and id never change. */
  fadeMode: FadeMode = 'procedural';
  fadeTilingU = 2.5;
  fadePackAvailable = false;

  constructor(readonly canvas: HTMLCanvasElement, private rig: Rig) {
    // No canvas MSAA: the flat passes must write exact colours. The look pass gets 4x MSAA through the composer target.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.output = lookOutputPass(this.renderer.toneMappingExposure);
    this.composer.addPass(this.output);
    this.camera.matrixAutoUpdate = false;
    this.camera.matrixWorldAutoUpdate = false;
  }

  setSize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
  }

  /** Card shading in the look pass: m3 (default) or v3 / v3-srgb / v3-packed (requires an atlas3 atlas). */
  cardShading: CardShading = 'm3';
  /** Texture anisotropy cap for atlas3 maps (default 9, matching existing viewer behavior; settable for 4x vs 9x trials). */
  atlasAnisotropy = 9;

  private configureAtlasTex(t: THREE.Texture, colorSpace: THREE.ColorSpace) {
    t.colorSpace = colorSpace;
    t.flipY = true; // v = 0 at the image's bottom row, as Unity samples it
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = Math.min(this.atlasAnisotropy, this.renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    return t;
  }

  /** Loads the card atlas; with atlas3 maps (Track 1a), url is the colour map (coverage in A) plus normal and data. */
  async loadAtlas(url: string, layout: AtlasInfo['layout'], atlas3?: { normal: string; data: string; packed?: boolean }) {
    const load = async (u: string, colorSpace: THREE.ColorSpace) => {
      const t = await new THREE.TextureLoader().loadAsync(u);
      return this.configureAtlasTex(t, colorSpace);
    };
    const colorCs = atlas3 && usesSrgbColorAtlas(this.cardShading) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    const [texture, normal, data] = await Promise.all([
      load(url, colorCs),
      ...(atlas3 ? [load(atlas3.normal, THREE.NoColorSpace), load(atlas3.data, THREE.NoColorSpace)] : []),
    ]);
    this.atlas?.texture.dispose(); this.atlas?.atlas3?.normal.dispose(); this.atlas?.atlas3?.data.dispose();
    this.atlas = { texture, layout, ...(normal && data ? { atlas3: { normal, data, packed: !!atlas3?.packed } } : {}) };
    this.rebuildHairMaterials();
  }

  setCardShading(s: CardShading) {
    this.cardShading = s;
    if (this.atlas?.atlas3) {
      const wantCs = usesSrgbColorAtlas(s) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      if (this.atlas.texture.colorSpace !== wantCs) {
        // Reallocate texture storage cleanly so WebGL2 switches RGBA8 <-> SRGB8_ALPHA8 and rebuilds mips.
        const old = this.atlas.texture;
        const fresh = this.configureAtlasTex(new THREE.Texture(old.image), wantCs);
        this.atlas.texture = fresh;
        old.dispose();
      }
    }
    this.rebuildHairMaterials();
  }

  setHead(buffer: ArrayBuffer) {
    const { header, blocks } = decodeMessage<{ paintedIndexStart: number }>(buffer);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(blocks.positions as Float32Array, 3));
    g.setAttribute('scalp', new THREE.BufferAttribute(blocks.scalp as Float32Array, 3));
    this.headScalp = { positions: blocks.positions as Float32Array, scalp: blocks.scalp as Float32Array };
    this.fitPackV();
    const indices = blocks.indices as Uint32Array;
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    g.setAttribute('normal', new THREE.BufferAttribute(weldedNormals(blocks.positions as Float32Array, indices), 3));
    // Unpainted submeshes use material 0; the painted (ScalpFade) submeshes, stored last, use material 1.
    g.addGroup(0, header.paintedIndexStart, 0);
    g.addGroup(header.paintedIndexStart, indices.length - header.paintedIndexStart, 1);
    if (this.headMesh) { this.scene.remove(this.headMesh); this.headMesh.geometry.dispose(); }
    for (const pair of this.headMaterials.values()) pair.forEach(m => m.dispose());
    const same = (m: THREE.Material): [THREE.Material, THREE.Material] => [m, m];
    this.headMaterials = new Map<PassName, [THREE.Material, THREE.Material]>([
      ['look', [lookHeadMaterial(this.rig), lookHeadMaterial(this.rig, true)]],
      ['id', same(idHeadMaterial())],
      ['family', same(familyHeadMaterial())],
      ['layer', same(layerHeadMaterial())],
      ['silhouette', [silhouetteHeadMaterial(), silhouettePaintedMaterial()]],
    ]);
    this.headMesh = new THREE.Mesh(g, this.headMaterials.get(this.pass));
    this.headMesh.frustumCulled = false;
    this.scene.add(this.headMesh);
    this.setScalpFadeOn(this.scalpFade);
  }

  setScalpFadeOn(on: boolean) {
    this.scalpFade = on;
    for (const [, painted] of this.headMaterials.values()) {
      const u = (painted as THREE.ShaderMaterial).uniforms;
      if (u?.fadeOn) u.fadeOn.value = on ? 1 : 0;
    }
  }

  /** Loads the PBR Fade Pack maps once; false when the pack isn't on disk (the toggle stays disabled). */
  async loadFadePack() {
    this.fadePackAvailable = await loadFadePack();
    this.setFadeMode(this.fadeMode, this.fadeTilingU);
    return this.fadePackAvailable;
  }

  setFadeMode(mode: FadeMode, tilingU: number) {
    this.fadeMode = mode === 'pbr' && this.fadePackAvailable ? 'pbr' : 'procedural';
    this.fadeTilingU = tilingU;
    setFadeMode(this.fadeMode, tilingU);
  }

  setHeadUp(up: [number, number, number]) { fadePackUniforms.headUp.value.set(...up).normalize(); this.fitPackV(); }
  private headScalp: { positions: Float32Array; scalp: Float32Array } | null = null;
  /** Refits the PBR pack's V-per-metre slope whenever the head or its up axis changes. */
  private fitPackV() {
    if (!this.headScalp) return;
    const u = fadePackUniforms.headUp.value;
    fadePackUniforms.packVPerM.value = fitScalpVPerMetre(this.headScalp.positions, this.headScalp.scalp, [u.x, u.y, u.z]);
  }

  /** Builds the hair geometry from an AESV mesh message; returns the decoded header. */
  setHair(buffer: ArrayBuffer, state: MeshState) {
    const { header, blocks } = decodeMessage<Record<string, unknown>>(buffer);
    const n = (blocks.positions as Float32Array).length / 3;
    const g = new THREE.BufferGeometry();
    const attr = (name: string, block: TypedBlock, size: number) => g.setAttribute(name, new THREE.BufferAttribute(block, size));
    attr('position', blocks.positions, 3);
    attr('normal', blocks.normals, 3);
    attr('tangentv', blocks.tangents, 4);
    for (const k of ['uv0', 'uv1', 'uv2', 'uv3']) attr(k + 'v', blocks[k], 4);
    g.setIndex(new THREE.BufferAttribute(blocks.indices as Uint32Array, 1));
    // Per-vertex card index and atlas tile, expanded from the per-card blocks (cards own contiguous vertex ranges).
    const starts = blocks.cardVertexStart as Uint32Array, tiles = blocks.cardTile as Uint16Array;
    const cardIndex = new Float32Array(n), cardTile = new Float32Array(n);
    for (let k = 0; k < starts.length; k++) {
      const end = k + 1 < starts.length ? starts[k + 1] : n;
      cardIndex.fill(k, starts[k], end);
      cardTile.fill(tiles[k], starts[k], end);
    }
    attr('cardIndex', cardIndex, 1);
    attr('cardTileV', cardTile, 1);
    const fade = (header as { scalpFade?: ScalpFadeInfo }).scalpFade;
    if (fade && blocks.scalpMask) setScalpFade(fade, blocks.scalpMask as Float32Array, blocks.scalpLength as Float32Array);
    if (this.hairMesh) { this.scene.remove(this.hairMesh); this.hairMesh.geometry.dispose(); }
    this.state = state;
    this.hairMesh = new THREE.Mesh(g);
    this.hairMesh.frustumCulled = false;
    this.scene.add(this.hairMesh);
    this.rebuildHairMaterials();
    return header;
  }

  private rebuildHairMaterials() {
    if (!this.atlas || !this.state || !this.hairMesh) return;
    for (const m of this.hairMaterials.values()) m.dispose();
    const s = this.state;
    const m = s.headToWorld;
    const headRot = new THREE.Matrix3().set(m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]);
    const cardFamily = s.cards.map(c => s.families[c.family] ?? [255, 0, 255] as RGB);
    this.hairMaterials = new Map<PassName, THREE.Material>([
      ['look', lookHairMaterial(this.atlas, this.rig, s.appearance, headRot, this.cardShading)],
      ['id', idHairMaterial(this.atlas)],
      ['family', familyHairMaterial(this.atlas, cardFamily)],
      ['layer', layerHairMaterial(this.atlas)],
      ['silhouette', silhouetteHairMaterial(this.atlas)],
    ]);
    this.applyPass();
  }

  setPass(p: PassName) { this.pass = p; this.applyPass(); }

  private applyPass() {
    if (this.hairMesh) this.hairMesh.material = this.hairMaterials.get(this.pass) ?? this.hairMesh.material;
    if (this.headMesh) { this.headMesh.material = this.headMaterials.get(this.pass)!; this.headMesh.visible = this.showHead; }
    this.scene.background = new THREE.Color(this.pass === 'id' ? ID_BACKGROUND : this.lookBg);
  }

  setShowHead(v: boolean) { this.showHead = v; this.applyPass(); }

  /**
   * Every card's tip projected for a camera, as V2LookRender's id legend writes it: tip = centre of the card's vertices
   * with the largest uv0.y; [x, y, z] with x, y in png pixels (y down: size - 1 - screen y) and z the distance in front
   * of the camera (Unity's WorldToScreenPoint).
   */
  cardTips(p: ShotParams, size: number): [number, number, number][] {
    if (!this.hairMesh) return [];
    const g = this.hairMesh.geometry;
    const pos = g.getAttribute('position').array as Float32Array, uv0 = g.getAttribute('uv0v').array as Float32Array;
    const card = g.getAttribute('cardIndex').array as Float32Array;
    const n = pos.length / 3;
    const { view, worldToClip: m } = unityLookAt(p);
    const tips: [number, number, number][] = [];
    for (let start = 0; start < n;) {
      let end = start + 1;
      while (end < n && card[end] === card[start]) end++;
      let vmax = -Infinity;
      for (let v = start; v < end; v++) vmax = Math.max(vmax, uv0[v * 4 + 1]);
      let x = 0, y = 0, z = 0, k = 0;
      for (let v = start; v < end; v++) if (uv0[v * 4 + 1] >= vmax - 1e-4) { x += pos[v * 3]; y += pos[v * 3 + 1]; z += pos[v * 3 + 2]; k++; }
      x /= k; y /= k; z /= k;
      const w = m[12] * x + m[13] * y + m[14] * z + m[15];
      const sx = ((m[0] * x + m[1] * y + m[2] * z + m[3]) / w * 0.5 + 0.5) * size;
      const sy = ((m[4] * x + m[5] * y + m[6] * z + m[7]) / w * 0.5 + 0.5) * size;
      const depth = -(view[8] * x + view[9] * y + view[10] * z + view[11]); // Unity view space looks down -z
      tips.push([+sx.toFixed(3), +(size - 1 - sy).toFixed(3), +depth.toFixed(3)]);
      start = end;
    }
    return tips;
  }

  /** Sets the camera from Unity matrices; three's own camera maths is bypassed. Optional subpixel offset in screen px. */
  setShot(p: ShotParams, subpixel?: [number, number], width = 1, height = 1) {
    const { view, proj, position } = unityLookAt(p);
    const v = rowMajor(view);
    this.camera.matrixWorldInverse.copy(v);
    this.camera.matrixWorld.copy(v).invert();
    this.camera.matrix.copy(this.camera.matrixWorld);
    this.camera.position.set(...position);
    this.camera.projectionMatrix.copy(rowMajor(proj));
    if (subpixel && (subpixel[0] !== 0 || subpixel[1] !== 0)) {
      this.camera.projectionMatrix.elements[8] += (2 * subpixel[0]) / Math.max(1, width);
      this.camera.projectionMatrix.elements[9] -= (2 * subpixel[1]) / Math.max(1, height);
    }
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }

  render() {
    if (this.pass === 'look') {
      // Rendered over a transparent clear, then lookOutputPass composites over the exact lookBg (not tone mapped).
      (this.output.uniforms.bg.value as THREE.Color).set(this.lookBg);
      const bg = this.scene.background;
      this.scene.background = null;
      this.renderer.setClearColor(0x000000, 0);
      this.composer.render();
      this.scene.background = bg;
    } else {
      const tm = this.renderer.toneMapping;
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene, this.camera);
      this.renderer.toneMapping = tm;
    }
  }
}
