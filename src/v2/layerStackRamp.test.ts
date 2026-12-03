import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';
import { applyLayerStack, compileHairPresetV2, type HairPresetV2 } from './universalCompiler';

const read = (name: string): HairPresetV2 => JSON.parse(fs.readFileSync(new URL(`../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/${name}V2Preset.json`, import.meta.url), 'utf8'));
const channels = ['positions','normals','tangents','uv0','uv1','uv2','uv3','colors','indices'] as const;
// Measured at fa0da74 before this fix. These are legacy-input regression fixtures, not scorer anchors.
const legacyHashes = {
  undercutFade:'b01cccca757ad7af586c5311197794a34ecb7364ae87d17f853c34fa9a72639a',
  undercutLocks:'7f0bfb4e4448466faf3728687dcd772cd9dc4fd431410e6b99429df157e71b5e',
  nobleHime:'a250cc6b9a09fd99e213ee6d07c7ea9585995a6ef06c6858dc5bb583479c613d',
  nobleHimeSimple:'1b1e6a0434e96465e29be2776df29f83489b19bb0f0aa81439af9994591fd9f9',
};
test('absent rampArc preserves the four original shipped mesh hashes exactly', () => {
  for (const [name, expected] of Object.entries(legacyHashes)) {
    const preset = read(name);
    if (preset.guideGeneration.layerStack) delete preset.guideGeneration.layerStack.rampArc;
    // The locks preset intentionally opts into inherited whorl rotation separately. Restore its
    // original explicit sweep override to replay exactly the original shipped input, not a new input.
    if (name === 'undercutLocks') preset.shortLocks!.sweep = {
      u:preset.guideGeneration.crownWhorl!.u, v:preset.guideGeneration.crownWhorl!.v, turnDeg:0,
    };
    const mesh = compileHairPresetV2(preset).mesh, hash = crypto.createHash('sha256');
    for (const key of channels) hash.update(Buffer.from(mesh[key].buffer,mesh[key].byteOffset,mesh[key].byteLength));
    assert.equal(hash.digest('hex'),expected,name);
  }
});
test('arc ramp fixes the root, eases the first point into the stack and returns to zero sink', () => {
  const preset=read('undercutLocks');
  preset.scalpFields.follicleMask.fill(1);preset.scalpFields.length.fill(1);
  const surface=preset.scalpSurface!, sdf=preset.headSdf!;
  const config={perArc:0.4,max:0.05,rampArc:0.05/0.4};preset.guideGeneration.layerStack=config;
  const points=Array.from({length:21},(_,i)=>({x:i*0.01,y:surface.center.y+surface.radii.y+0.04,z:surface.center.z}));
  const result=applyLayerStack(preset,surface,sdf,points);
  assert.deepEqual(result[0],points[0]);assert.deepEqual(result.at(-1),points.at(-1));
  const sink=result.map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y,p.z-points[i].z));
  assert.ok(sink[1]>0 && sink[2]>sink[1]);
  // For rampArc=max/perArc, d(sink)/d(arc)=perArc*(6t-15t²+8t³); positive maximum is 11/16 at t=1/4.
  for(let i=1;i<sink.length;i++)assert.ok((sink[i]-sink[i-1])/0.01 <= config.perArc*11/16+1e-12);
  delete preset.guideGeneration.layerStack.rampArc;
  const legacy=applyLayerStack(preset,surface,sdf,points);
  assert.deepEqual(legacy[1],points[1]);assert.notDeepEqual(legacy[2],points[2]);
});
