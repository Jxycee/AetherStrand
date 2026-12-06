import fs from 'node:fs';
import assert from 'node:assert/strict';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
const read=(f:string)=>JSON.parse(fs.readFileSync(f,'utf8'));
const before=read('unity-plugin/com.aetherstrand.sculptedhair/Presets/V2GuideStudies/UndercutRearFittedWip.json');
const after=read('work/guide-fit/center-clump-fit-01/candidate.json');
const records=[];
for(let seed=0;seed<3;seed++){
 const ea:any[]=[],eb:any[]=[];
 const a=compileHairPresetV2({...before,seed:before.seed+seed},g=>ea.push(g));
 const b=compileHairPresetV2({...after,seed:after.seed+seed},g=>eb.push(g));
 const counts=(c:any,e:any[])=>({guides:c.guides.length,children:c.children.length,innerMass:c.innerMass.length,emitted:e.length,vertices:c.mesh.vertexCount,triangles:c.mesh.indices.length/3});
 assert.deepEqual(counts(a,ea),counts(b,eb));
 for(let i=0;i<a.guides.length;i++){const g=a.guides[i];if(g.authoredGuide&&g.authoredGuide.id!=='crown_bridge_0')assert.deepEqual(g.points,b.guides[i].points,'Unselected authored compiled path changed');}
 const roots=a.guides.map((g,i)=>({id:g.authoredGuide?.id??i,error:Math.hypot(g.points[0].x-b.guides[i].points[0].x,g.points[0].y-b.guides[i].points[0].y,g.points[0].z-b.guides[i].points[0].z)}));
 assert.ok(roots.every(r=>r.error===0),'Compiled guide roots must remain exactly equal');
 records.push({seed:before.seed+seed,counts:counts(a,ea),maximumCompiledRootDeparture:Math.max(...roots.map(r=>r.error)),rawRootRepresentation:{before:before.lockGuides.guides.find((g:any)=>g.id==='crown_bridge_0').points[0],after:after.lockGuides.guides.find((g:any)=>g.id==='crown_bridge_0').points[0]}});
}
fs.writeFileSync('work/guide-fit/center-clump-fit-01/conservation.json',JSON.stringify({scope:'Counts and actual compiled guide roots exact across all three seeds. Selected raw first control is rebased to its binding anchor by the existing surface-lift writer; UV root unchanged. No raw-p0 conservation claim.',records},null,2)+'\n');
console.log(JSON.stringify(records));
