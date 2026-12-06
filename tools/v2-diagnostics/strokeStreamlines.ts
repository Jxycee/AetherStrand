import type {ImageFields} from '../scorer/terms';
import type {Pixel} from './guideStrokeFit';
export interface TraceOptions {stepPx:number;seedRadiusPx:number;maxSteps:number}

/** Tip-to-interior suggestion only. Axial sign is transported along the trace;
 * the first sign uses the supplied interior hint, never a claimed hidden root. */
export function traceReferenceStroke(image:ImageFields,tip:Pixel,interiorHint:Pixel,options:TraceOptions){
  const {width:w,height:h,mask,directionX,directionY}=image,weights=image.flowWeights??image.clarity;
  if(!Number.isFinite(options.stepPx)||options.stepPx<=0||!Number.isFinite(options.seedRadiusPx)||options.seedRadiusPx<0||!Number.isSafeInteger(options.maxSteps)||options.maxSteps<1)throw Error('Finite integration settings required');
  if(![...tip,...interiorHint].every(Number.isFinite))throw Error('Finite tip and interior hint required');
  const index=(p:Pixel)=>{const x=Math.round(p[0]),y=Math.round(p[1]);return x>=0&&y>=0&&x<w&&y<h?y*w+x:-1;};
  const valid=(i:number)=>i>=0&&!!mask[i]&&Number.isFinite(weights[i])&&weights[i]>0&&Number.isFinite(directionX[i])&&Number.isFinite(directionY[i])&&Math.hypot(directionX[i],directionY[i])>0;
  let seed:Pixel|undefined,best=Infinity;
  const radius=Math.ceil(options.seedRadiusPx);
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
    const p:Pixel=[Math.round(tip[0])+dx,Math.round(tip[1])+dy],d=(p[0]-tip[0])**2+(p[1]-tip[1])**2;
    if(d>options.seedRadiusPx**2||d>=best||!valid(index(p)))continue;seed=p;best=d;
  }
  if(!seed)return {points:[] as Pixel[],stop:'no-weighted-seed',seed:null,meanWeight:0};
  const points:Pixel[]=[seed],visited=new Set([index(seed)]);let previous:Pixel=[interiorHint[0]-seed[0],interiorHint[1]-seed[1]],last=index(seed),totalWeight=weights[last],stop='step-budget';
  const direction=(p:Pixel,orientation:Pixel):Pixel|undefined=>{
    const i=index(p);if(!valid(i))return;
    let dx=directionX[i],dy=directionY[i];const n=Math.hypot(dx,dy);dx/=n;dy/=n;
    if(dx*orientation[0]+dy*orientation[1]<0){dx=-dx;dy=-dy;}return [dx,dy];
  };
  for(let step=0;step<options.maxSteps;step++){
    const p=points.at(-1)!,a=direction(p,previous);if(!a){stop='excluded-or-undefined-flow';break;}
    const half:Pixel=[p[0]+a[0]*options.stepPx/2,p[1]+a[1]*options.stepPx/2];
    const b=direction(half,a);if(!b){stop='excluded-or-undefined-flow';break;}
    const next:Pixel=[p[0]+b[0]*options.stepPx,p[1]+b[1]*options.stepPx],i=index(next);
    if(!valid(i)){stop='excluded-or-undefined-flow';break;}
    if(i!==last&&visited.has(i)){stop='revisited-pixel';break;}
    points.push(next);visited.add(i);last=i;previous=b;totalWeight+=weights[i];
  }
  return {points,stop,seed,meanWeight:totalWeight/points.length};
}

/** The tensor is axial. Expose both signs instead of treating an anatomical hint
 * as a measured root direction; a hint below the hair can immediately exit. */
export function traceReferenceStrokeAlternatives(image:ImageFields,tip:Pixel,hint:Pixel,options:TraceOptions){
  const toward=traceReferenceStroke(image,tip,hint,options);
  const seed=toward.seed??tip;
  const opposite=traceReferenceStroke(image,tip,[2*seed[0]-hint[0],2*seed[1]-hint[1]],options);
  return [{orientation:'toward-hint' as const,...toward},{orientation:'opposite-hint' as const,...opposite}];
}
