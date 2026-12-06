// Convert explicitly selected lift observations into reviewable root-to-tip sidecars.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const [planFile,out]=process.argv.slice(2);
if(!planFile||!out)throw Error('Usage: exportGuideObservations <export-plan.json> <fresh-guides2d.json>');
if(fs.existsSync(out))throw Error('Choose a fresh sidecar');
const read=(f:string)=>JSON.parse(fs.readFileSync(f,'utf8'));
const digest=(f:string)=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const plan=read(planFile),preset=read(plan.preset),reference=read(plan.reference),observations:any[]=[],inputs:Record<string,string>={};
if(!preset.realHead?.source)throw Error('Bound-head source required for declared surface priors');
const headSourceHash=crypto.createHash('sha256').update(JSON.stringify(preset.realHead.source)).digest('hex');
const record=(file:string)=>{const hash=digest(file);if(inputs[file])assert.equal(inputs[file],hash);inputs[file]=hash;};
for(const [file,hash]of Object.entries(plan.inputs))assert.equal(digest(file),hash,'Export input changed: '+file);
record(planFile);record(plan.preset);record(plan.reference);
const referenceImage=path.join(path.dirname(plan.reference),reference.image).replaceAll('\\','/');record(referenceImage);
for(const source of plan.sources){
  record(source.liftPlan);record(source.liftReport);
  const liftPlan=read(source.liftPlan),lift=read(source.liftReport),view=liftPlan.primaryView;
  if(view==='34')throw Error('Reserved view cannot be exported as a fit observation');
  for(const [file,hash]of Object.entries(liftPlan.inputs))assert.equal(digest(file),hash,'Lift input changed: '+file);
  record(liftPlan.strokesFile);record(liftPlan.projectionReport);
  const suggestions=read(liftPlan.strokesFile),projection=read(liftPlan.projectionReport);
  assert.equal(path.resolve(projection.referenceSidecar),path.resolve(plan.reference));
  const camera=projection.views.find((v:any)=>v.view===view);
  if(!camera)throw Error('Missing calibrated view');
  for(const r of lift.results){
    const guide=preset.lockGuides.guides.find((g:any)=>g.id===r.guideId);
    if(!guide)throw Error('Unknown guide '+r.guideId);
    if(observations.some(o=>o.guideId===r.guideId&&o.view===view))throw Error('Duplicate guide/view observation');
    const entry=suggestions.views.find((v:any)=>v.view===view)?.suggestions.find((s:any)=>s.id===r.strokeId);
    if(!entry)throw Error('Missing stroke '+r.strokeId);
    if(entry.alternatives&&!r.orientation)throw Error('Explicit axial alternative required');
    const trace=r.orientation?entry.alternatives?.find((a:any)=>a.orientation===r.orientation):entry;
    if(!trace||!Number.isInteger(r.closestTraceIndex)||r.closestTraceIndex<1||r.closestTraceIndex>=trace.points.length)throw Error('Invalid selected extent');
    const stroke=trace.points.slice(0,r.closestTraceIndex+1).reverse();
    if(stroke.some((p:any)=>p.length!==2||!p.every(Number.isFinite)))throw Error('Finite 2D stroke required');
    observations.push({guideId:r.guideId,zone:guide.zone,view,role:'fit',stroke,
      coordinates:camera.mirror?'mirrored crop pixels':'native crop pixels',crop:camera.crop,
      camera:camera.camera,registration:camera.registration,interval:[1/(guide.points.length-1),1],
      direction:'rootward-to-tipward',sourceStrokeId:r.strokeId,sourceOrientation:r.orientation??'single historical trace',
      sourceExtent:[0,r.closestTraceIndex],rootwardGapPx:r.rootwardGapPx,
      rootObservation:'Unknown; the UV root is a fixed preset prior, not observed by this stroke',
      visibility:'Selected interval is an artist assumption; independent occlusion/station correspondence unverified',
      identity:'Assigned to this guide for this view only; no inferred cross-view identity',
      widthObservation:null,layerObservation:null,review:'Codex selected WIP, awaiting independent style review',
      depthPrior:{kind:'known bound-head offset surface',sourceReference:{preset:plan.preset,field:'realHead.source',sha256:headSourceHash},
        clearances:r.lifts.map((l:any)=>l.targetClearance),details:r.lifts.map((l:any)=>({prior:l.prior,requestedClearance:l.requestedClearance,targetClearance:l.targetClearance}))},
      provenance:{liftPlan:source.liftPlan,liftReport:source.liftReport,strokesFile:liftPlan.strokesFile}});
  }
}
const observed=new Set(observations.map(o=>o.guideId));
const result={version:1,status:'Partial WIP observations, not full M3/style acceptance',style:plan.style,
  reference:plan.reference,referenceImage:referenceImage,preset:plan.preset,reservedViews:['34'],
  scope:'Strokes are explicitly selected observations. Compiled projections are not exported as reference observations. No hidden root, paired stations, independent widths/layers or complete multiview set is invented.',
  inputs,observations,unobservedGuides:preset.lockGuides.guides.filter((g:any)=>!observed.has(g.id)).map((g:any)=>g.id)};
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({sidecar:out,observations:observations.length,guides:observed.size,unobservedGuides:result.unobservedGuides,views:[...new Set(observations.map(o=>o.view))]}));
