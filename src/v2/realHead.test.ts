import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileHairPresetV2} from './universalCompiler';
import { realHeadDistance, realHeadSamples, type RealHeadGrid } from './realHead';
import { defaultWebBustHeadSdf, evalHeadSdfDistance, projectOutsideRealHead } from './headSdf';

function sphere():RealHeadGrid {
  const values=Array.from({length:729},(_,i)=>{
    const x=-2+(i%9)*.5,y=-2+(Math.floor(i/9)%9)*.5,z=-2+Math.floor(i/81)*.5;
    return Math.round((Math.hypot(x,y,z)-.7)/.00001);
  });
  return {version:1,origin:{x:-2,y:-2,z:-2},width:9,height:9,depth:9,cell:.5,quantum:.00001,band:4,runs:[{start:0,values}],inside:[]};
}
test('conservative distance bounds a closed surface between lattice samples',()=>{
  const g=sphere();
  for(let i=0;i<2048;i++){
    const p={x:2*Math.sin(i*1.31),y:2*Math.sin(i*2.17),z:2*Math.sin(i*3.19)};
    assert.ok(realHeadDistance(p,g)<=Math.hypot(p.x,p.y,p.z)-.7+1e-12);
  }
});
test('far-field continuation does not introduce a collider at the bake box',()=>{
  const g=sphere(),a=realHeadDistance({x:2,y:0,z:0},g),b=realHeadDistance({x:2+1e-8,y:0,z:0},g);
  assert.ok(a>.01&&b>.01);
});
test('saturated/concave fallback returns verified clearance',()=>{
  const cfg={...defaultWebBustHeadSdf(),realHead:sphere()};
  for(const p of [{x:0,y:0,z:0},{x:.3,y:.2,z:.1}]){
    const q=projectOutsideRealHead(p,cfg,.01);
    assert.ok(evalHeadSdfDistance(q,cfg)>=.01-1e-12);
  }
});
test('malformed sparse runs fail instead of silently changing the collision surface',()=>{
  const g=sphere();g.runs=[{start:728,values:[0,0]}];assert.throws(()=>realHeadSamples(g),/Invalid/);
});
test('disabled outer block and nested runtime state preserve legacy mesh bytes',()=>{
  const p=JSON.parse(fs.readFileSync('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/nobleHimeSimpleV2Preset.json','utf8'));
  const expected=compileHairPresetV2(p).mesh;
  const invalid:any={...p,useCustomRealHead:false,realHead:{version:0},headSdf:{...p.headSdf,realHead:{version:0},exactRealHead:true,solidRealHead:true}};
  const actual=compileHairPresetV2(invalid).mesh;
  for(const key of ['positions','normals','tangents','uv0','uv1','uv2','uv3','colors','indices'] as const)assert.deepEqual(actual[key],expected[key]);
});
