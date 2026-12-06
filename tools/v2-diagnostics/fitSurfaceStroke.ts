import {sampleLockGuide,type LockGuide} from '../../src/v2/lockGuides';
import type {Vec3} from '../../src/v2/meshSchema';
import {projectStrokePoint,resampleStroke,orderedPixelResidual,minimizeStrokeResidual,evaluateGuideStroke,
  type Pixel,type StrokeView,type StrokeFitOptions} from './guideStrokeFit';

/** Single-view image-control fitting with an explicitly supplied depth surface.
 * This is a prior-constrained authoring model, never multi-view triangulation. */
export function fitSurfaceStroke(initial:LockGuide,view:StrokeView,options:StrokeFitOptions,
  pointAt:(pixel:Pixel,control:number)=>Vec3|undefined,depthProvenance:string){
  if(view.role!=='fit')throw Error('Validation observations cannot enter surface fitting');
  if(!depthProvenance.trim())throw Error('Explicit depth-prior provenance required');
  if(!Number.isFinite(options.priorWeight)||options.priorWeight<0||!Number.isSafeInteger(options.samplesPerSpan)||options.samplesPerSpan<1)throw Error('Finite nonnegative prior and positive spline resolution required');
  const before=evaluateGuideStroke(initial,view,options),target=resampleStroke(view.stroke,options.strokeSamples);
  const start=initial.points.slice(1).flatMap(p=>projectStrokePoint(p,view.camera));
  const make=(x:number[]):LockGuide=>({...structuredClone(initial),points:[{...initial.points[0]},...initial.points.slice(1).map((_,i)=>{
    const p=pointAt([x[2*i],x[2*i+1]],i+1);
    if(!p||![p.x,p.y,p.z].every(Number.isFinite))throw Error('Trial leaves the declared depth surface');
    return p;
  })]});
  const residual=(x:number[])=>{
    const g=make(x),points=sampleLockGuide(g,options.samplesPerSpan);
    const pixels=points.filter((_,i)=>i/(points.length-1)>=view.interval[0]&&i/(points.length-1)<=view.interval[1]).map(p=>projectStrokePoint(p,view.camera));
    const r=orderedPixelResidual(pixels,target);
    if(options.priorWeight)r.push(...x.map((v,i)=>(v-start[i])*options.priorWeight));
    if(!r.every(Number.isFinite))throw Error('Nonfinite surface fit residual');return r;
  };
  const optimized=minimizeStrokeResidual(start,residual,options),guide=make(optimized.x),{x:_x,...solve}=optimized;
  return {guide,report:{...solve,before,after:evaluateGuideStroke(guide,view,options),depthProvenance,
    rootFixed:true,controlCount:guide.points.length,scope:'Single fit view with prior-supplied depth; no independent 3D correspondence, compiled clearance, dense error, coverage or style acceptance.'}};
}
