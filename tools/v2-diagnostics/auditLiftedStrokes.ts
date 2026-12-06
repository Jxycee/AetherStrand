// Audit the actually compiled polyline, not just the ray-lifted controls.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import {sampleLockGuide} from '../../src/v2/lockGuides';
import {loadHead} from '../scorer/raster';
import {projectStrokePoint,type Pixel} from './guideStrokeFit';
import {auditProjectedStroke} from './projectedStrokeAudit';

const [presetFile,planFile,liftFile,out]=process.argv.slice(2);
if(!presetFile||!planFile||!liftFile||!out)throw Error('Usage: auditLiftedStrokes <preset> <original-lift-plan> <lift-report> <fresh-output-dir> [maximum-pixel-step]');
if(fs.existsSync(out))throw Error('Choose a fresh audit directory');
const maximumStepPx=Number(process.argv[6]??1);
const read=(f:string)=>JSON.parse(fs.readFileSync(f,'utf8')),hash=(f:string)=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const p=read(presetFile),plan=read(planFile),lift=read(liftFile);
for(const [f,d]of Object.entries(plan.inputs))assert.equal(hash(f),d,'Original declared lift input changed: '+f);
const report=read(plan.projectionReport).views.find((v:any)=>v.view===plan.primaryView),camera=report.camera;
const observations=read(plan.strokesFile).views.find((v:any)=>v.view===plan.primaryView);
const compiled=compileHairPresetV2(p),head=loadHead('tools/scorer/heads/tobin_rest.obj','tools/scorer/heads/tobin_render.bin');
// Existing head-fit contract supplies physical height; project its centre axis
// through the same frozen drawing registration. This is not a new face fit.
const a=projectStrokePoint({x:0,y:0,z:0},camera),b=projectStrokePoint({x:0,y:head.fit.height/head.fit.scale[1],z:0},camera);
const headHeightPx=Math.hypot(b[0]-a[0],b[1]-a[1]),maximumErrorPx=.015*headHeightPx;
const results=lift.results.map((r:any)=>{
  const g=p.lockGuides.guides.find((g:any)=>g.id===r.guideId),actual=compiled.guides.find(g=>g.authoredGuide?.id===r.guideId);
  if(!g||!actual)throw Error('Missing declared guide '+r.guideId);
  const entry=observations.suggestions.find((s:any)=>s.id===r.strokeId);
  const suggestion=r.orientation?entry.alternatives.find((a:any)=>a.orientation===r.orientation):entry;
  const observed:Pixel[]=suggestion.points.slice(0,r.closestTraceIndex+1).reverse();
  // The original lift assigns control 1 to the first visible source point.
  // Root->control 1 is explicitly unobserved; its measured gap is retained.
  const sampleCounts=[p.lockGuides.samplesPerSpan??4,16,64];
  const raw=sampleCounts.map(samplesPerSpan=>({samplesPerSpan,...auditProjectedStroke(
    sampleLockGuide(g,samplesPerSpan).slice(samplesPerSpan).map(point=>projectStrokePoint(point,camera)),observed,maximumStepPx)}));
  const samples=p.lockGuides.samplesPerSpan??4;
  assert.equal(actual.points.length,(g.points.length-1)*samples+1,'Compiled knot indices no longer match declared visibility');
  const final=auditProjectedStroke(actual.points.slice(samples).map(point=>projectStrokePoint(point,camera)),observed,maximumStepPx);
  return {guideId:r.guideId,view:plan.primaryView,strokeId:r.strokeId,rootwardGapPx:r.rootwardGapPx,
    visibleSplineParameter:[1/(g.points.length-1),1],visibilityProvenance:'Original single-view lift assumption, not independently observed occlusion or hidden root',
    raw,compiled:final,geometricCriterionPass:final.continuousMaxUpperBoundPx<=maximumErrorPx,
    initialLiftControlReprojectionMaximumPx:Math.max(...r.lifts.map((q:any)=>q.reprojectionPx)),
    currentControlDepartureFromInitialPx:Math.max(...g.points.slice(1).map((point:any,i:number)=>{
      const pixel=projectStrokePoint(point,camera);return Math.hypot(pixel[0]-r.lifts[i].pixel[0],pixel[1]-r.lifts[i].pixel[1]);
    }))};
});
fs.mkdirSync(out,{recursive:true});
const result={presetFile,presetSha256:hash(presetFile),planFile,liftFile,
  rule:'Original guide plan: maximum reprojection under 1.5% head height. Head-axis height is measured through the frozen registration; no camera/reference/threshold edited.',
  headHeightPx,maximumErrorPx,maximumStepPx,results,
  scope:'Primary-view geometric audit only. Paired-station, secondary-view, visibility, coverage, layer and style acceptance remain unproven.'};
fs.writeFileSync(path.join(out,'projection-audit.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
