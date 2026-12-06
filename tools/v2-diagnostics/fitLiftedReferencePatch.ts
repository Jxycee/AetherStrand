// Fit the visible curve between lifted controls, with the same explicit depth prior.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {defaultWebBustHeadSdf,evalHeadSdfDistance} from '../../src/v2/headSdf';
import {fitSurfaceStroke} from './fitSurfaceStroke';
import {projectStrokePoint,type StrokeFitOptions} from './guideStrokeFit';
import {liftStrokeSurface} from './liftStrokeSurface';
import {stringifyAuthoringPreset} from './presetJson';

const [planFile,out]=process.argv.slice(2);
if(!planFile||!out)throw Error('Usage: fitLiftedReferencePatch <fixed-fit-plan.json> <new-output-dir>');
if(fs.existsSync(out))throw Error('Choose a fresh output folder');
const read=(f:string)=>JSON.parse(fs.readFileSync(f,'utf8')),hash=(f:string)=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const plan=read(planFile);for(const [f,d]of Object.entries(plan.inputs))assert.equal(hash(f),d,'Declared fit input changed: '+f);
const p=read(plan.preset),candidate=structuredClone(p),lift=read(plan.liftReport),sourcePlan=read(plan.liftPlan);
if(sourcePlan.primaryView==='34')throw Error('Reserved view cannot enter fitting');
const projection=read(sourcePlan.projectionReport).views.find((v:any)=>v.view===sourcePlan.primaryView),camera=projection.camera;
const observations=read(sourcePlan.strokesFile).views.find((v:any)=>v.view===sourcePlan.primaryView);
const head={...(p.useCustomHeadSdf!==false&&p.headSdf?p.headSdf:defaultWebBustHeadSdf()),realHead:p.realHead,solidRealHead:true};
if(!p.realHead?.source)throw Error('Known bound-head source required');
const sdf=(point:any)=>evalHeadSdfDistance(point,head),results=[];
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'plan.json'),JSON.stringify(plan,null,2)+'\n');
for(const r of lift.results){
  const guide=p.lockGuides.guides.find((g:any)=>g.id===r.guideId),entry=observations.suggestions.find((s:any)=>s.id===r.strokeId);
  const source=r.orientation?entry.alternatives.find((a:any)=>a.orientation===r.orientation):entry;
  const stroke=source.points.slice(0,r.closestTraceIndex+1).reverse();
  const heights=r.lifts.map((l:any)=>l.targetClearance),grid=p.realHead,pad=Math.max(...heights)+grid.cell;
  const bounds={min:[grid.origin.x-pad,grid.origin.y-pad,grid.origin.z-pad],
    max:[grid.origin.x+(grid.width-1)*grid.cell+pad,grid.origin.y+(grid.height-1)*grid.cell+pad,grid.origin.z+(grid.depth-1)*grid.cell+pad]};
  const base:StrokeFitOptions=plan.options,root=guide.points[0],a=projectStrokePoint(root,camera);
  const pixelsPerUnit=Math.sqrt(['x','y','z'].reduce((sum,k)=>{
    const b=projectStrokePoint({...root,[k]:root[k]+base.finiteDifference},camera);
    return sum+((b[0]-a[0])/base.finiteDifference)**2+((b[1]-a[1])/base.finiteDifference)**2;
  },0)/2);
  const options={...base,finiteDifference:base.finiteDifference*pixelsPerUnit,stepTolerance:base.stepTolerance*pixelsPerUnit,priorWeight:base.priorWeight/pixelsPerUnit};
  const fitted=fitSurfaceStroke(guide,{id:sourcePlan.primaryView,role:'fit',camera,stroke,interval:[1/(guide.points.length-1),1]},options,
    (pixel,control)=>liftStrokeSurface(camera,pixel,bounds,sdf,heights[control-1],grid.cell/2,1/1073741824)?.point,
    'Known bound-head surface at each declared lift clearance, held fixed during fit. Single-view prior; not triangulated depth.');
  candidate.lockGuides.guides.find((g:any)=>g.id===r.guideId).points=fitted.guide.points;
  results.push({guideId:r.guideId,pixelsPerUnit,options,clearances:heights,report:fitted.report});
  console.log(JSON.stringify(results.at(-1)));
}
const {lockGuides:a,...outerA}=p,{lockGuides:b,...outerB}=candidate;assert.deepEqual(outerA,outerB);
for(let i=0;i<a.guides.length;i++){
  const {points:ap,...am}=a.guides[i],{points:bp,...bm}=b.guides[i];assert.deepEqual(am,bm);assert.equal(ap.length,bp.length);
  if(!lift.results.some((r:any)=>r.guideId===am.id))assert.deepEqual(ap,bp,'Unselected path changed');
}
const filename=path.join(out,'candidate.json');fs.writeFileSync(filename,stringifyAuthoringPreset(candidate));
fs.writeFileSync(path.join(out,'fit-report.json'),JSON.stringify({candidateSha256:hash(filename),results,
  scope:'Fixed visible observation endpoints and depth priors; all movable controls, including visible endpoint controls, can move. Width/count/layer/root metadata and control count remain unchanged. Compiled dense audit and all frozen guards remain mandatory.'},null,2)+'\n');
