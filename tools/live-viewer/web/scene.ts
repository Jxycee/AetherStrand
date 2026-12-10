// The viewer's three.js scene: Tobin + hair in Unity world space, a Unity camera (matrices from camera.ts, not three's),
// and the passes. The same module serves the page and (from M3) headless renders.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { decodeMessage, type TypedBlock } from '../server/meshCodec';
import type { RGB } from '../server/palette';
import { unityLookAt, type Mat4, type ShotParams } from './camera';
import { familyHairMaterial, familyHeadMaterial } from './passes/family';
import { ID_BACKGROUND, idHairMaterial, idHeadMaterial } from './passes/id';
import { layerHairMaterial, layerHeadMaterial } from './passes/layer';
import { lookHairMaterial, lookHeadMaterial, type Appearance, type Rig } from './passes/look';
import type { AtlasInfo } from './passes/shared';
import { silhouetteHairMaterial, silhouetteHeadMaterial } from './passes/silhouette';

export const PASSES = ['look', 'id', 'family', 'layer', 'silhouette'] as const;
export type PassName = (typeof PASSES)[number];

export interface MeshState {
  presetPath: string; stats: { vertexCount: number; triangleCount: number; validationErrors: string[] } & Record<string, unknown>;
  counts: { vertices: number; triangles: number; guides: number; children: number; innerMass: number; cards: number };
  appearance: Appearance; headToWorld: number[]; families: Record<string, RGB>;
  cards: { card: number; family: string; guideId: string; kind: string; layer: number }[];
  [k: string]: unknown;
}

const rowMajor = (m: Mat4) => new THREE.Matrix4().set(...(m as [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number]));

export class ViewerScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera();
  private composer: EffectComposer;
  private headMesh: THREE.Mesh | null = null;
  private hairMesh: THREE.Mesh | null = null;
  private hairMaterials = new Map<PassName, THREE.Material>();
  private headMaterials = new Map<PassName, THREE.Material>();
  private atlas: AtlasInfo | null = null;
  private state: MeshState | null = null;
  pass: PassName = 'look';
  showHead = true;
  lookBg = '#e8e2d8';

  constructor(readonly canvas: HTMLCanvasElement, private rig: Rig) {
    // No canvas MSAA: the flat passes must write exact colours. The look pass gets 4x MSAA through the composer target.
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new OutputPass());
    this.camera.matrixAutoUpdate = false;
    this.camera.matrixWorldAutoUpdate = false;
  }

  setSize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
  }

  async loadAtlas(url: string, layout: AtlasInfo['layout']) {
    const texture = await new THREE.TextureLoader().loadAsync(url);
    texture.colorSpace = THREE.NoColorSpace; // alpha data, not colour
    texture.flipY = true; // v = 0 at the image's bottom row, as Unity samples it
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = Math.min(9, this.renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    this.atlas?.texture.dispose();
    this.atlas = { texture, layout };
    this.rebuildHairMaterials();
  }

  setHead(buffer: ArrayBuffer) {
    const { blocks } = decodeMessage(buffer);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(blocks.positions as Float32Array, 3));
    g.setIndex(new THREE.BufferAttribute(blocks.indices as Uint32Array, 1));
    g.computeVertexNormals();
    if (this.headMesh) { this.scene.remove(this.headMesh); this.headMesh.geometry.dispose(); }
    for (const p of PASSES) this.headMaterials.get(p)?.dispose();
    this.headMaterials = new Map<PassName, THREE.Material>([
      ['look', lookHeadMaterial(this.rig)], ['id', idHeadMaterial()], ['family', familyHeadMaterial()],
      ['layer', layerHeadMaterial()], ['silhouette', silhouetteHeadMaterial()],
    ]);
    this.headMesh = new THREE.Mesh(g, this.headMaterials.get(this.pass));
    this.headMesh.frustumCulled = false;
    this.scene.add(this.headMesh);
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
      ['look', lookHairMaterial(this.atlas, this.rig, s.appearance, headRot)],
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

  /** Sets the camera from Unity matrices; three's own camera maths is bypassed. */
  setShot(p: ShotParams) {
    const { view, proj, position } = unityLookAt(p);
    const v = rowMajor(view);
    this.camera.matrixWorldInverse.copy(v);
    this.camera.matrixWorld.copy(v).invert();
    this.camera.matrix.copy(this.camera.matrixWorld);
    this.camera.position.set(...position);
    this.camera.projectionMatrix.copy(rowMajor(proj));
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
  }

  render() {
    if (this.pass === 'look') {
      // The look background must stay exactly lookBg, so it is not tone mapped: the canvas is transparent there and the
      // page (and capture) put lookBg behind it.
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
