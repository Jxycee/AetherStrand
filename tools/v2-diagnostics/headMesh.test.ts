import test from 'node:test';
import assert from 'node:assert/strict';
import {closeHeadMesh,readHeadMesh,unityCaptureFit} from './headMesh';
import {loadHead} from '../scorer/raster';
test('OBJ supports convex polygons, negative/slash indices and inline comments',()=>{
  const m=readHeadMesh('tools/v2-diagnostics/fixtures/quad.obj');assert.equal(m.vertices.length,4);assert.deepEqual(m.indices,[0,1,2,0,2,3]);
});

test('non-convex boundary is triangulated without a crossing fan',()=>{
  const vertices:[number,number,number][]=[[0,0,0],[2,0,0],[2,0,1],[1,0,1],[1,0,2],[0,0,2],[.7,1,.7]];
  const indices:number[]=[];for(let i=0;i<6;i++)indices.push(i,(i+1)%6,6);
  const solid=closeHeadMesh({vertices,indices});
  assert.deepEqual(solid.capLoops,[6]);assert.equal(solid.indices.length,30);
  const edges=new Map<string,number>();
  for(let i=0;i<solid.indices.length;i+=3)for(let k=0;k<3;k++){
    const a=solid.indices[i+k],b=solid.indices[i+(k+1)%3],key=a<b?`${a},${b}`:`${b},${a}`;edges.set(key,(edges.get(key)??0)+1);
  }assert.ok([...edges.values()].every(n=>n===2));
});
test('capture fit uses the exact exported Unity sample set',()=>{
  assert.deepEqual(unityCaptureFit('tools/scorer/heads/tobin_render.bin'),loadHead('tools/scorer/heads/tobin_rest.obj','tools/scorer/heads/tobin_render.bin').fit);
});
test('Tobin head export seals three loops after omitting two zero-area faces',()=>{
  const solid=closeHeadMesh(readHeadMesh('tools/scorer/heads/tobin_rest.obj'));
  assert.deepEqual(solid.capLoops,[64,36,36]);assert.equal(solid.degenerateFaces,2);
});
