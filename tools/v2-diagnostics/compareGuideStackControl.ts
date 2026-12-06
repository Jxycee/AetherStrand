import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import type {CompiledGuideCurve} from '../../src/v2/universalCompiler';
import {CardLayerId} from '../../src/v2/meshSchema';

const [beforeFile,afterFile,output]=process.argv.slice(2);
if(!beforeFile||!afterFile||!output)throw Error('Usage: compareGuideStackControl <before.json> <after.json> <new-report.json>');
if(fs.existsSync(output))throw Error('Choose a fresh comparison report');
const read=(f:string)=>JSON.parse(fs.readFileSync(f,'utf8'));
const before=read(beforeFile),after=read(afterFile),restored=structuredClone(after);
restored.guideGeneration.layerStack=before.guideGeneration.layerStack;
assert.deepEqual(restored,before,'Only the legacy stack setting may differ');
assert.equal(after.guideGeneration.layerStack,undefined,'Control must disable the legacy block by absence');
const cases=[];
for(const offset of [0,1,2]){
  const a=structuredClone(before),b=structuredClone(after);a.seed+=offset;b.seed+=offset;
  const left:CompiledGuideCurve[]=[],right:CompiledGuideCurve[]=[];
  const ca=compileHairPresetV2(a,g=>left.push(g)),cb=compileHairPresetV2(b,g=>right.push(g));
  const counts=(c:typeof ca)=>({guides:c.guides.length,children:c.children.length,innerMass:c.innerMass.length,vertices:c.mesh.vertexCount,triangles:c.mesh.indices.length/3,emitted:left.length});
  assert.deepEqual(counts(ca),{...counts(cb),emitted:right.length},'Card/mesh counts changed');
  assert.equal(left.length,right.length);
  const curves={authored:0,authoredChanged:0,retained:0,retainedChanged:0};
  for(let i=0;i<left.length;i++){
    const l=left[i],r=right[i];
    const {points:lp,...lm}=l,{points:rp,...rm}=r;
    assert.deepEqual(lm,rm,'Curve identity, root UV, seed or other non-path field changed');
    const changed=JSON.stringify(lp)!==JSON.stringify(rp);
    if(l.authoredGuide){curves.authored++;if(changed)curves.authoredChanged++;assert.deepEqual(lp,rp,'An authored path moved');}
    else {curves.retained++;if(changed)curves.retainedChanged++;}
  }
  const layers:Record<string,{vertices:number;moved:number;maxMove:number;attributesChanged:number}>={};
  for(let i=0;i<ca.mesh.vertexCount;i++){
    const layer=ca.mesh.uv3[i*4+3];assert.equal(layer,cb.mesh.uv3[i*4+3]);
    const item=layers[CardLayerId[layer]]??={vertices:0,moved:0,maxMove:0,attributesChanged:0};item.vertices++;
    const move=Math.hypot(...[0,1,2].map(k=>ca.mesh.positions[3*i+k]-cb.mesh.positions[3*i+k]));
    if(move>0)item.moved++;item.maxMove=Math.max(item.maxMove,move);
    const changed=(['normals','tangents','uv0','uv1','uv2','uv3','colors'] as const).some(key=>{
      const stride=key==='normals'?3:4;return Array.from({length:stride},(_,k)=>ca.mesh[key][stride*i+k]!==cb.mesh[key][stride*i+k]).some(Boolean);
    });if(changed)item.attributesChanged++;
  }
  cases.push({seed:a.seed,counts:counts(ca),curves,layers,bishopBefore:ca.stats.maxBishopNormalStepDeg,bishopAfter:cb.stats.maxBishopNormalStepDeg});
}
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify({beforeFile,afterFile,cases,note:'Exact data/count/authored-path conservation; retained procedural geometry may change. No card layer removed and no new acceptance threshold.'},null,2)+'\n');
console.log(JSON.stringify(cases));
