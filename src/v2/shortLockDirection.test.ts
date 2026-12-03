import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { compileHairPresetV2, generateShortLocks, type HairPresetV2, type CompiledGuideCurve } from './universalCompiler';
import { evalScalpSurface, defaultWebBustScalpSurface } from './scalpFields';

const read = (name: string): HairPresetV2 => JSON.parse(fs.readFileSync(new URL(`../../unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/${name}V2Preset.json`, import.meta.url), 'utf8'));
const channels = ['positions','normals','tangents','uv0','uv1','uv2','uv3','colors','indices'] as const;
test('disabled comb axis preserves all four shipped meshes exactly', () => {
  for (const name of ['undercutFade','undercutLocks','nobleHime','nobleHimeSimple']) {
    const preset = read(name), original = compileHairPresetV2(preset).mesh;
    const disabled = structuredClone(preset);
    if (disabled.shortLocks) disabled.shortLocks.sweep = { ...disabled.shortLocks.sweep,
      direction: { x: -0.6, y: 0.7, z: -1 }, directionBlend: { fringe: 0, crown: 0, nape: 0 } };
    const result = compileHairPresetV2(disabled).mesh;
    for (const channel of channels) assert.deepEqual(result[channel], original[channel], `${name}/${channel}`);
  }
});

function fixture(axis: { x: number; y: number; z: number }) {
  const preset = read('undercutLocks'), surface = defaultWebBustScalpSurface();
  preset.shortLocks = { ...preset.shortLocks!, lockCount: 2, lengthScale: 1, jitterDeg: 0,
    lift: { fringe: 0, crown: 0, nape: 0, bend: 0 }, height: { fringe: 0, crown: 0, nape: 0 },
    // This synthetic axis fixture asserts an unrotated projected axis, independent of the artist preset's whorl.
    sweep: { ...preset.shortLocks!.sweep, turnDeg: 0, direction: axis, directionBlend: { fringe: 1, crown: 1, nape: 1 } } };
  delete preset.shortLocks.ledge;
  const guides: CompiledGuideCurve[] = [0.35,0.65].map((u,i) => {
    const sp = evalScalpSurface(u,0.65,surface);
    return { rootUv: { x:u,y:0.65 }, rootScalpNormal:sp.normal, seed:i/4,
      targetLength:1,clumpDensity:1,rootRadius:0.02,parentIndex:-1,
      points:[sp.position,{x:sp.position.x+0.1*sp.tangentV.x,y:sp.position.y+0.1*sp.tangentV.y,z:sp.position.z+0.1*sp.tangentV.z}] };
  });
  return { preset,surface,guides };
}
test('the authored axis produces finite tangent steps while retaining roots and guide identities', () => {
  const {preset,surface,guides}=fixture({x:1,y:0.5,z:-1});
  const result=generateShortLocks(preset,surface,guides);
  assert.equal(result.length,guides.length);
  for(let i=0;i<result.length;i++) {
    assert.deepEqual(result[i].rootUv,guides[i].rootUv);
    assert.deepEqual(result[i].points[0],guides[i].points[0]);
    for(let j=1;j<result[i].points.length;j++) {
      const a=result[i].points[j-1],b=result[i].points[j];
      const d={x:b.x-a.x,y:b.y-a.y,z:b.z-a.z};
      const n=evalScalpSurface(result[i].rootUv.x,result[i].rootUv.y,surface).normal;
      assert.ok([b.x,b.y,b.z].every(Number.isFinite));
      assert.ok(Math.hypot(d.x,d.y,d.z)>1e-6);
      if(j===1) {
        assert.ok(Math.abs(d.x*n.x+d.y*n.y+d.z*n.z)<1e-10);
        const axis=preset.shortLocks!.sweep.direction!;
        const dot=axis.x*n.x+axis.y*n.y+axis.z*n.z;
        const expected={x:axis.x-dot*n.x,y:axis.y-dot*n.y,z:axis.z-dot*n.z};
        const agreement=(d.x*expected.x+d.y*expected.y+d.z*expected.z)
          /(Math.hypot(d.x,d.y,d.z)*Math.hypot(expected.x,expected.y,expected.z));
        assert.ok(agreement>1-1e-10, 'the first step must follow the projected authored axis');
      }
    }
  }
});
test('a normal-parallel comb axis keeps nonzero steps instead of collapsing a root', () => {
  const setup=fixture({x:0,y:0,z:0});
  setup.preset.shortLocks!.sweep.direction={...setup.guides[0].rootScalpNormal};
  const result=generateShortLocks(setup.preset,setup.surface,setup.guides);
  for(const g of result) for(let i=1;i<g.points.length;i++) {
    const a=g.points[i-1],b=g.points[i];
    assert.ok([b.x,b.y,b.z].every(Number.isFinite));
    assert.ok(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)>1e-6);
  }
});
