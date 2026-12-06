// One fixed single-view authoring patch with a known bound-head depth prior.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import {defaultWebBustHeadSdf,evalHeadSdfDistance} from '../../src/v2/headSdf';
import {stringifyAuthoringPreset} from './presetJson';
import {liftStrokeSurface} from './liftStrokeSurface';
import {projectStrokePoint} from './guideStrokeFit';
import type {Pixel} from './guideStrokeFit';

const [planFile,out]=process.argv.slice(2);if(!planFile||!out)throw Error('Usage: liftReferencePatch <fixed-plan.json> <fresh-output-dir>');
if(fs.existsSync(out))throw Error('Choose a fresh output folder');
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8')),hash=(p:string)=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const plan=read(planFile);
if(plan.heightPolicy!==undefined&&plan.heightPolicy!=='original-envelope-on-miss')throw Error('Unknown declared height policy');
for(const [file,digest] of Object.entries(plan.inputs) as [string,string][])if(hash(file)!==digest)throw Error('Study input changed: '+file);
const p=read(plan.preset),candidate=structuredClone(p),compiled=compileHairPresetV2(p),grid=p.realHead;
if(!grid?.source||p.useCustomRealHead===false)throw Error('A baked bound head with its exact source is required');
const head={...(p.useCustomHeadSdf!==false&&p.headSdf?p.headSdf:defaultWebBustHeadSdf()),realHead:grid,solidRealHead:true};
const sdf=(point:any)=>evalHeadSdfDistance(point,head);
const projection=read(plan.projectionReport).views.find((v:any)=>v.view===plan.primaryView);
const suggestions=read(plan.strokesFile).views.find((v:any)=>v.view===plan.primaryView).suggestions;
const camera=projection.camera,results=[],failures:any[]=[];
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'plan.json'),JSON.stringify(plan,null,2)+'\n');
for(const assignment of plan.assignments){
  const original=p.lockGuides.guides.find((g:any)=>g.id===assignment.guideId),actual=compiled.guides.find(g=>g.authoredGuide?.id===assignment.guideId),suggestion=suggestions.find((s:any)=>s.id===assignment.strokeId);
  if(suggestion?.alternatives&&!assignment.orientation)throw Error('Choose an axial alternative explicitly for '+assignment.guideId);
  const stroke=assignment.orientation?suggestion?.alternatives?.find((s:any)=>s.orientation===assignment.orientation):suggestion;
  if(!original||!actual||!stroke||stroke.points.length<2)throw Error('Unsupported guide/stroke assignment');
  const rootPixel=projectStrokePoint(actual.points[0],camera);
  const distances=stroke.points.map((q:Pixel)=>Math.hypot(q[0]-rootPixel[0],q[1]-rootPixel[1]));
  const nearestRootIndex=distances.indexOf(Math.min(...distances));
  const closest=assignment.visibleEndIndex??nearestRootIndex;
  if(!Number.isSafeInteger(closest)||closest<1||closest>=stroke.points.length)throw Error('Explicit visible extent must be a valid trace point after its seed');
  const pixels:Pixel[]=stroke.points.slice(0,closest+1).reverse(),arc=[0];
  for(let i=1;i<pixels.length;i++)arc.push(arc[i-1]+Math.hypot(pixels[i][0]-pixels[i-1][0],pixels[i][1]-pixels[i-1][1]));
  const n=original.points.length-1,controls:Pixel[]=Array.from({length:n},(_,i)=>{
    const t=arc.at(-1)!*i/(n-1);let j=0;while(j<pixels.length-2&&arc[j+1]<t)j++;
    const u=(t-arc[j])/(arc[j+1]-arc[j]);return [pixels[j][0]*(1-u)+pixels[j+1][0]*u,pixels[j][1]*(1-u)+pixels[j+1][1]*u];
  });
  const margin=p.guideGeneration.sdfMargin+original.layer*p.lockGuides.layerThickness;
  const heights=controls.map((_,i)=>Math.max(margin+1e-6,sdf(actual.points[(i+1)*(p.lockGuides.samplesPerSpan??4)])));
  const originalEnvelope=Math.max(...actual.points.map(sdf));
  const pad=Math.max(...heights,plan.heightPolicy?originalEnvelope:0)+grid.cell,bounds={min:[grid.origin.x-pad,grid.origin.y-pad,grid.origin.z-pad],
    max:[grid.origin.x+(grid.width-1)*grid.cell+pad,grid.origin.y+(grid.height-1)*grid.cell+pad,grid.origin.z+(grid.depth-1)*grid.cell+pad]};
  const lifts=controls.map((pixel,i)=>{
    let targetClearance=heights[i],prior='original control clearance';
    let hit=liftStrokeSurface(camera,pixel,bounds,sdf,targetClearance,grid.cell/2,1/1073741824);
    if(!hit&&plan.heightPolicy==='original-envelope-on-miss'){
      targetClearance=Math.max(targetClearance,originalEnvelope);prior='declared original sampled-guide maximum clearance';
      hit=liftStrokeSurface(camera,pixel,bounds,sdf,targetClearance,grid.cell/2,1/1073741824);
    }
    if(!hit){failures.push({guideId:assignment.guideId,control:i+1,pixel,targetClearance:heights[i],bounds});return null;}
    return {pixel,requestedClearance:heights[i],targetClearance,prior,originalEnvelope,...hit,reprojectionPx:Math.hypot(...projectStrokePoint(hit.point,camera).map((v,k)=>v-pixel[k]))};
  });
  if(lifts.some(l=>l===null)){results.push({...assignment,status:'surface-prior-miss',rootPixel,closestTraceIndex:closest,nearestRootIndex,rootwardGapPx:distances[closest],visibleLengthPx:arc.at(-1),lifts});continue;}
  candidate.lockGuides.guides.find((g:any)=>g.id===original.id).points=[actual.points[0],...lifts.map(l=>l!.point)];
  results.push({...assignment,rootPixel,closestTraceIndex:closest,nearestRootIndex,rootwardGapPx:distances[closest],visibleLengthPx:arc.at(-1),lifts});
}
if(failures.length){
  fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({status:'failed',reason:'Declared head-offset prior misses observed controls; no candidate published',failures,results},null,2)+'\n');
  throw Error(`${failures.length} observed controls miss the declared surface prior; see ${path.join(out,'failure.json')}`);
}
const changed=[];
for(let i=0;i<p.lockGuides.guides.length;i++){
  const {points:a,...before}=p.lockGuides.guides[i],{points:b,...after}=candidate.lockGuides.guides[i];
  if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Guide metadata changed');
  if(JSON.stringify(a)!==JSON.stringify(b))changed.push(before.id);
}
if(changed.length!==plan.assignments.length||changed.some(id=>!plan.assignments.some((a:any)=>a.guideId===id)))throw Error('Out-of-patch change');
const {lockGuides:a,...outerA}=p,{lockGuides:b,...outerB}=candidate;if(JSON.stringify(outerA)!==JSON.stringify(outerB))throw Error('Non-guide fields changed');
fs.writeFileSync(path.join(out,'candidate.json'),stringifyAuthoringPreset(candidate));
fs.writeFileSync(path.join(out,'lift-report.json'),JSON.stringify({changed,results,depthProvenance:'Known bound-head surface plus original per-control clearance, single-view artist assignment. Secondary views were not fitted. No claim of triangulated depth.',
  numericalResolution:{march:grid.cell/2,bracket:1/1073741824,clearanceCushion:1e-6},candidateSha256:hash(path.join(out,'candidate.json'))},null,2)+'\n');
console.log(JSON.stringify({changed,results:results.map(r=>({id:r.guideId,stroke:r.strokeId,rootwardGapPx:r.rootwardGapPx,visibleLengthPx:r.visibleLengthPx,maxReprojectionPx:Math.max(...r.lifts.map((l:{reprojectionPx:number})=>l.reprojectionPx))}))}));
