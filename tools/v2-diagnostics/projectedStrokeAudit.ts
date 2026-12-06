import type {Pixel} from './guideStrokeFit';

const length=(a:Pixel,b:Pixel)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function clean(points:readonly Pixel[]):Pixel[]{
  if(points.length<2||points.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error('A finite image polyline is required');
  const out=points.filter((p,i)=>i===0||length(p,points[i-1])>0).map(p=>[...p] as Pixel);
  if(out.length<2)throw Error('Image polyline has no length');return out;
}
function sample(points:Pixel[],step:number){
  const arc=[0];for(let i=1;i<points.length;i++)arc.push(arc[i-1]+length(points[i-1],points[i]));
  const total=arc.at(-1)!,segments=Math.ceil(total/step),spacing=total/segments;
  let j=0;
  const pixels=Array.from({length:segments+1},(_,i):Pixel=>{
    const t=i*spacing;while(j<points.length-2&&arc[j+1]<t)j++;
    const u=(t-arc[j])/(arc[j+1]-arc[j]);return [points[j][0]+(points[j+1][0]-points[j][0])*u,points[j][1]+(points[j+1][1]-points[j][1])*u];
  });return {pixels,spacing,arcLength:total};
}
function nearest(point:Pixel,curve:Pixel[]){
  let best=Infinity;
  for(let j=1;j<curve.length;j++){
    const a=curve[j-1],b=curve[j],dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(dx*dx+dy*dy)));
    best=Math.min(best,Math.hypot(point[0]-a[0]-t*dx,point[1]-a[1]-t*dy));
  }return best;
}
/** Geometry-only audit against continuous target segments. Spacing is numerical
 * image resolution, not an acceptance threshold. Endpoint direction is separate:
 * two identical but reversed polylines have zero geometric error. */
export function auditProjectedStroke(curveInput:readonly Pixel[],observedInput:readonly Pixel[],maximumStepPx:number){
  if(!Number.isFinite(maximumStepPx)||maximumStepPx<=0)throw Error('Positive finite pixel sampling resolution required');
  const curve=clean(curveInput),observed=clean(observedInput),a=sample(curve,maximumStepPx),b=sample(observed,maximumStepPx);
  const directed=(source:ReturnType<typeof sample>,target:Pixel[])=>{
    const errors=source.pixels.map(p=>nearest(p,target));
    // Uniform arc-length trapezoidal quadrature. Distance to a fixed curve is
    // 1-Lipschitz; every point is within spacing/2 of a sampled source point.
    const sum=errors.reduce((s,e,i)=>s+e*e*((i===0||i===errors.length-1)?0.5:1),0);
    const max=Math.max(...errors);
    return {samples:errors.length,spacingPx:source.spacing,arcLengthPx:source.arcLength,
      rmsPx:Math.sqrt(sum/(errors.length-1)),sampledMaxPx:max,continuousMaxUpperBoundPx:max+source.spacing/2};
  };
  const forward=directed(a,observed),reverse=directed(b,curve);
  return {maximumStepPx,curveToObservation:forward,observationToCurve:reverse,
    symmetricRmsPx:Math.hypot(forward.rmsPx,reverse.rmsPx)/Math.sqrt(2),
    sampledMaxPx:Math.max(forward.sampledMaxPx,reverse.sampledMaxPx),
    continuousMaxUpperBoundPx:Math.max(forward.continuousMaxUpperBoundPx,reverse.continuousMaxUpperBoundPx),
    rootwardEndpointPx:length(curve[0],observed[0]),tipwardEndpointPx:length(curve.at(-1)!,observed.at(-1)!),
    scope:'Continuous segment proximity with bounded source sampling, not station correspondence, visibility, layer order, width or style acceptance.'};
}
