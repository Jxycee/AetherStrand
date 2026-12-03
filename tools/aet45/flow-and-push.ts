// Read-only diagnostics around the frozen evaluator; no reference weights, masks or scores are changed.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { compileHairPresetV2, type HairPresetV2, type CompiledGuideCurve } from '../../src/v2/universalCompiler';
import { evalScalpSurface } from '../../src/v2/scalpFields';
import { createContext, prepareReferences, nativeRaster } from '../scorer/evaluate';
import { prepareHair, rasterView } from '../scorer/raster';
import { fitMeshToHead, pushOutOfHead } from '../scorer/head';

const preset:HairPresetV2=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const output=process.argv[3];
if(!output)throw Error('Usage: flow-and-push preset.json output.json');
const context=createContext(),refs=prepareReferences(context,'tools/hair-blocks/refs/undercut-fade_tobin_views.json');
const zoneNames=['fringe','crown','sides','nape'] as const;
function rootZone(preset:HairPresetV2,g:CompiledGuideCurve){
  const n=evalScalpSurface(g.rootUv.x,g.rootUv.y,preset.scalpSurface!).normal;
  // Dominant canonical surface-normal axis: front = fringe, rear = nape, lateral = sides, up = crown.
  // Equal-axis boundaries are geometric (45 degrees), not fitted to Tobin or reference scores.
  if(Math.abs(n.x)>Math.max(Math.abs(n.z),Math.abs(n.y)))return 'sides';
  if(Math.abs(n.z)>Math.abs(n.y))return n.z>0?'fringe':'nape';
  return 'crown';
}
function pushAttribution(preset:HairPresetV2){
  const emitted:CompiledGuideCurve[]=[];
  const c=compileHairPresetV2(preset,g=>{if(g.points.length>=2)emitted.push(g);});
  fitMeshToHead(c.mesh,context.head.fit);
  const children=new Set(c.children),inner=new Set(c.innerMass);
  const vertexCards=new Int32Array(c.mesh.vertexCount).fill(-1);
  let last=-1,card=-1;
  for(let i=0;i<c.mesh.indices.length;i+=3){
    const tri=Array.from(c.mesh.indices.subarray(i,i+3));
    if(Math.min(...tri)>last)card++;
    last=Math.max(last,...tri);
    for(const v of tri)vertexCards[v]=card;
  }
  assert.equal(card+1,emitted.length);
  const byClass:Record<string,{vertices:number;pushed:number}>=Object.create(null);
  for(let v=0;v<c.mesh.vertexCount;v++){
    assert.ok(vertexCards[v]>=0);
    const g=emitted[vertexCards[v]],parent=c.guides[g.parentIndex];
    const name=inner.has(g)?'InnerMass':children.has(g)?parent?.isShortLock?'lock children':parent?.isHairlineRow?'hairline children':'other children':g.isShortLock?'main short locks':g.isHairlineRow?'hairline row':'other guides';
    const group=byClass[name]??={vertices:0,pushed:0};group.vertices++;
    const p:[number,number,number]=Array.from(c.mesh.positions.subarray(v*3,v*3+3)) as [number,number,number];
    if(!context.head.surface.isNear(p,0.003+0.02))continue;
    const hit=context.head.surface.closest(p);
    if(hit&&hit.signedDistance<0.003)group.pushed++;
  }
  const push=pushOutOfHead(context.head.surface,c.mesh.positions,0.003);
  const pushed=Object.values(byClass).reduce((sum,g)=>sum+g.pushed,0);
  assert.equal(pushed,push.distances.length,'attribution must equal the unchanged binding push count');
  return {vertices:c.mesh.vertexCount,pushed,pushShare:pushed/c.mesh.vertexCount,byClass};
}
const seeds=[0,1,2].map(offset=>{
  const p={...preset,seed:preset.seed+offset},hair=prepareHair(p,context.head);
  const rootZones=hair.compiled.guides.map(g=>rootZone(p,g));
  const views=refs.map(ref=>{
    const im=ref.features.image,r=nativeRaster(rasterView(context.head,hair,context.atlas,ref.view),ref);
    const zones=Object.fromEntries(zoneNames.map(z=>[z,{weight:0,pixels:0,agreement:0,referenceCos:0,referenceSin:0,candidateCos:0,candidateSin:0}]));
    const referenceZoneWeights=Object.fromEntries(['top','sides','back','fade','nape'].map(z=>[z,0]));
    let totalWeight=0,missingWeight=0;
    for(let i=0;i<im.mask.length;i++){
      if(!im.mask[i])continue;
      const w=im.flowWeights![i],refZone=['top','sides','back','fade','nape'][im.flowZones![i]];
      referenceZoneWeights[refZone]+=w;totalWeight+=w;
      if(w<=0)continue;
      const length=Math.hypot(r.directionX[i],r.directionY[i]),id=r.lockId[i]-1;
      if(!r.mask[i]||length<0.5||id<0){missingWeight+=w;continue;}
      const group=zones[rootZones[id]],a=Math.atan2(im.directionY[i],im.directionX[i]),b=Math.atan2(r.directionY[i],r.directionX[i]);
      group.weight+=w;group.pixels++;group.agreement+=w*Math.cos(2*(a-b));
      group.referenceCos+=w*Math.cos(2*a);group.referenceSin+=w*Math.sin(2*a);
      group.candidateCos+=w*Math.cos(2*b);group.candidateSin+=w*Math.sin(2*b);
    }
    return {view:ref.view.name,totalReferenceWeight:totalWeight,uncoveredReferenceWeight:missingWeight,referenceZoneWeights,
      candidateRootZones:Object.fromEntries(Object.entries(zones).map(([name,g])=>[name,{weight:g.weight,pixels:g.pixels,
        shareOfReferenceWeight:g.weight/totalWeight,axialAgreement:g.weight?g.agreement/g.weight:null,
        contributionToWholeView:g.agreement/totalWeight,
        referenceAngleDeg:g.weight?Math.atan2(g.referenceSin,g.referenceCos)*90/Math.PI:null,
        candidateAngleDeg:g.weight?Math.atan2(g.candidateSin,g.candidateCos)*90/Math.PI:null}]))};
  });
  return {seed:p.seed,push:pushAttribution(p),views};
});
const report={preset:process.argv[2],method:'Candidate-visible parent-guide root attribution by dominant canonical scalp-normal axis. Fixed reference coherence/exclusion unchanged. These are conditional diagnostics, not new scorer zones or acceptance rules; missing pixels are reported separately.',seeds};
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
