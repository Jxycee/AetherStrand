// Single, fixed authoring experiment. No parameter sweep or automatic promotion.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import {type LockGuide} from '../../src/v2/lockGuides';
import {defaultWebBustHeadSdf,evalHeadSdfDistance} from '../../src/v2/headSdf';
import {fitGuideStrokes,evaluateGuideStroke,type StrokeView,type StrokeFitOptions} from './guideStrokeFit';
import {stringifyAuthoringPreset} from './presetJson';

const [planFile,out]=process.argv.slice(2);
if(!planFile||!out)throw Error('Usage: runGuideStrokeStudy <fixed-plan.json> <fresh-output-dir>');
if(fs.existsSync(out))throw Error('Choose a fresh output folder');
const hash=(p:string)=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=(p:string)=>JSON.parse(fs.readFileSync(p,'utf8'));
const plan=read(planFile),preset=read(plan.preset),projection=read(plan.projectionReport);
if(hash(plan.preset)!==plan.presetSha256||hash(plan.projectionReport)!==plan.projectionSha256)throw Error('Pinned study inputs changed');
const options:StrokeFitOptions=plan.options,compiled=compileHairPresetV2(preset),candidate=structuredClone(preset);
const head={...(preset.useCustomHeadSdf!==false&&preset.headSdf?preset.headSdf:defaultWebBustHeadSdf()),
  realHead:preset.useCustomRealHead!==false?preset.realHead:undefined};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'plan.json'),JSON.stringify({...plan,planSha256:hash(planFile)},null,2)+'\n');
const results=[];
for(const input of plan.guides){
  if(input.status!=='provisional-artist-assignment')throw Error('Explicit artist hypothesis required');
  const original:LockGuide=preset.lockGuides.guides.find((g:LockGuide)=>g.id===input.id);
  const live=compiled.guides.find(g=>g.authoredGuide?.id===input.id);
  if(!original||!live)throw Error('Unknown guide '+input.id);
  const delta={x:live.points[0].x-original.points[0].x,y:live.points[0].y-original.points[0].y,z:live.points[0].z-original.points[0].z};
  const initial={...structuredClone(original),points:original.points.map(p=>({x:p.x+delta.x,y:p.y+delta.y,z:p.z+delta.z}))};
  const views:StrokeView[]=input.fit.map((v:any)=>{
    const camera=projection.views.find((p:any)=>p.view===v.view)?.camera;if(!camera)throw Error('Unknown camera '+v.view);
    return {id:v.view,role:'fit',camera,stroke:v.stroke,interval:v.interval};
  });
  const clearance=plan.includeProfileClearance?{minimum:preset.guideGeneration.sdfMargin+original.layer*preset.lockGuides.layerThickness,
    distance:(p:any)=>evalHeadSdfDistance(p,head)}:undefined;
  const fitted=fitGuideStrokes(initial,views,options,clearance);
  candidate.lockGuides.guides.find((g:LockGuide)=>g.id===input.id).points=fitted.guide.points;
  results.push({id:input.id,assumptions:input.assumptions,rootCorrection:delta,report:fitted.report});
}
// Write and hash the candidate before opening the reserved observations.
const output=path.join(out,'candidate.json');fs.writeFileSync(output,stringifyAuthoringPreset(candidate));
const candidateSha256=hash(output),after=compileHairPresetV2(candidate);
const validation=read(plan.validationFile);const reserved=[];
for(const result of results){
  const observations=validation.guides.find((g:any)=>g.id===result.id)?.perView?.['3q'];
  const live=after.guides.find(g=>g.authoredGuide?.id===result.id)!;
  if(!observations?.viewLocalCenterline){reserved.push({id:result.id,status:'not-evaluable',reason:'Reserved annotation has no supported visible curve',observation:observations});continue;}
  const camera=projection.views.find((p:any)=>p.view==='34').camera;
  const view:StrokeView={id:'34',role:'validation',camera,interval:plan.validationInterval,stroke:observations.viewLocalCenterline.xyCropPixels};
  // Evaluate compiled geometry as a dense linear control path, avoiding a second
  // spline interpolation of already sampled/projected production points.
  const pixels=live.points.map(p=>p);const authored={...live.authoredGuide!,points:pixels};
  reserved.push({id:result.id,status:'provisional-artist-interval',diagnostic:evaluateGuideStroke(authored,view,{...options,samplesPerSpan:1}),
    note:'Reserved view-local curve has no independently proven clump identity. Not a blind anatomical validation.'});
}
if(hash(output)!==candidateSha256)throw Error('Validation changed candidate bytes');
const changed=candidate.lockGuides.guides.filter((g:LockGuide,i:number)=>JSON.stringify(g)!==JSON.stringify(preset.lockGuides.guides[i])).map((g:LockGuide)=>g.id);
if(changed.some((id:string)=>!plan.guides.some((g:any)=>g.id===id)))throw Error('Out-of-patch guide changed');
const {lockGuides:a,...outerA}=preset,{lockGuides:b,...outerB}=candidate;
if(JSON.stringify(outerA)!==JSON.stringify(outerB))throw Error('Non-guide profile fields changed');
for(let i=0;i<a.guides.length;i++){const {points:p,...meta}=a.guides[i],{points:q,...next}=b.guides[i];if(JSON.stringify(meta)!==JSON.stringify(next))throw Error('Guide identity, root, width, layer or detail changed');}
fs.writeFileSync(path.join(out,'fit-report.json'),JSON.stringify({candidateSha256,changed,options,results,reserved,
  status:'Experimental input assignment only. No style acceptance, collision or card-footprint pass is inferred.'},null,2)+'\n');
console.log(JSON.stringify({candidateSha256,changed,fit:results.map(r=>({id:r.id,...r.report})),reserved}));
