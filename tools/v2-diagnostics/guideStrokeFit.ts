// Offline research core. This does not register drawings, infer roots or accept a hairstyle.
import {sampleLockGuide,type LockGuide} from '../../src/v2/lockGuides';
import type {Vec3} from '../../src/v2/meshSchema';

export type Pixel=[number,number];
export interface StrokeView {
  id:string;
  role:'fit'|'validation';
  /** Row-major 3x4: head-frame homogeneous point -> [pixelX*w,pixelY*w,w]. */
  camera:number[];
  /** Ordered rootward -> tipward, in the calibrated camera's pixel coordinates. */
  stroke:Pixel[];
  /** Explicit authoring assumption: visible interval of the sampled spline parameter. */
  interval:[number,number];
}
export interface StrokeFitOptions {
  samplesPerSpan:number;
  strokeSamples:number;
  maxIterations:number;
  finiteDifference:number;
  initialDamping:number;
  stepTolerance:number;
  rankTolerance:number;
  /** Pixel residual per unit of departure from the starting controls. No default style prior. */
  priorWeight:number;
}
export interface StrokeClearance {
  /** From the bound profile's existing guide/layer margin, in head-frame units. */
  minimum:number;
  distance:(point:Vec3)=>number;
}
const xyz=(p:Vec3)=>[p.x,p.y,p.z];
const distance=(a:Pixel,b:Pixel)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
const sumsq=(v:number[])=>v.reduce((s,x)=>s+x*x,0);

export function projectStrokePoint(point:Vec3,camera:number[]):Pixel {
  const p=[...xyz(point),1],h=[0,4,8].map(i=>p.reduce((s,x,k)=>s+x*camera[i+k],0));
  if(!h.every(Number.isFinite)||h[2]<=0)throw Error('Point is outside the positive camera half-space');
  return [h[0]/h[2],h[1]/h[2]];
}
function validateView(view:StrokeView){
  if(!view.id||view.camera.length!==12||!view.camera.every(Number.isFinite))throw Error('A named finite 3x4 calibrated camera is required');
  if(view.stroke.length<2||!view.stroke.every(p=>p.length===2&&p.every(Number.isFinite)))throw Error(`${view.id}: finite ordered stroke required`);
  if(view.stroke.some((p,i)=>i>0&&distance(p,view.stroke[i-1])===0))throw Error(`${view.id}: repeated stroke point`);
  if(view.interval.length!==2||!view.interval.every(Number.isFinite)||view.interval[0]<0||view.interval[1]>1||view.interval[0]>=view.interval[1])throw Error(`${view.id}: explicit visible spline interval required`);
}
function resample(stroke:Pixel[],count:number):Pixel[]{
  if(!Number.isSafeInteger(count)||count<2)throw Error('At least two stroke samples required');
  const arc=[0];for(let i=1;i<stroke.length;i++)arc.push(arc[i-1]+Math.sqrt(distance(stroke[i],stroke[i-1])));
  if(!Number.isFinite(arc.at(-1))||arc.at(-1)!<=0)throw Error('Projected curve has no finite image extent');
  let j=0;
  return Array.from({length:count},(_,i)=>{
    const t=arc.at(-1)!*i/(count-1);while(j<stroke.length-2&&(arc[j+1]<t||arc[j+1]===arc[j]))j++;
    if(arc[j+1]===arc[j])return [...stroke[j+1]];
    const u=(t-arc[j])/(arc[j+1]-arc[j]);
    return [stroke[j][0]*(1-u)+stroke[j+1][0]*u,stroke[j][1]*(1-u)+stroke[j+1][1]*u];
  });
}
/** Nondecreasing image-curve assignment. It never pairs points by equal image arc length. */
function orderedTargets(query:Pixel[],target:Pixel[]):Pixel[]{
  const n=query.length,m=target.length,back=Array.from({length:n},()=>new Int32Array(m));
  let previous=Array(m).fill(Infinity);previous[0]=distance(query[0],target[0]);
  for(let i=1;i<n;i++){
    const next=Array(m).fill(Infinity);let best=Infinity,index=0;
    for(let j=0;j<m;j++){
      if(previous[j]<best){best=previous[j];index=j;}
      next[j]=best+distance(query[i],target[j]);back[i][j]=index;
    }
    previous=next;
  }
  const chosen=Array(n);let j=m-1;
  for(let i=n-1;i>=0;i--){chosen[i]=target[j];j=back[i][j];}
  return chosen;
}
function rank(input:number[][],tolerance:number){
  const a=input.map(row=>[...row]),rows=a.length,cols=a[0]?.length??0;
  const cutoff=tolerance*Math.max(0,...a.flat().map(Math.abs));let r=0;
  for(let c=0;c<cols&&r<rows;c++){
    let pivot=r;for(let i=r+1;i<rows;i++)if(Math.abs(a[i][c])>Math.abs(a[pivot][c]))pivot=i;
    if(Math.abs(a[pivot][c])<=cutoff)continue;
    [a[r],a[pivot]]=[a[pivot],a[r]];
    const d=a[r][c];for(let k=c;k<cols;k++)a[r][k]/=d;
    for(let i=r+1;i<rows;i++){const f=a[i][c];for(let k=c;k<cols;k++)a[i][k]-=f*a[r][k];}
    r++;
  }
  return r;
}
function solve(a:number[][],b:number[]){
  const n=b.length,m=a.map((row,i)=>[...row,b[i]]);
  for(let k=0;k<n;k++){
    let p=k;for(let i=k+1;i<n;i++)if(Math.abs(m[i][k])>Math.abs(m[p][k]))p=i;
    if(!Number.isFinite(m[p][k])||Math.abs(m[p][k])<Number.EPSILON)throw Error('Singular fitting system');
    [m[k],m[p]]=[m[p],m[k]];
    const d=m[k][k];for(let j=k;j<=n;j++)m[k][j]/=d;
    for(let i=0;i<n;i++)if(i!==k){const f=m[i][k];for(let j=k;j<=n;j++)m[i][j]-=f*m[k][j];}
  }
  return m.map(row=>row[n]);
}
export {resample as resampleStroke};
export function orderedPixelResidual(points:Pixel[],target:Pixel[]){
  const match=orderedTargets(points,target),reverse=orderedTargets(target,resample(points,target.length));
  const weight=1/Math.sqrt(2*points.length),reverseWeight=1/Math.sqrt(2*target.length);
  return [...points.flatMap((q,i)=>[(q[0]-match[i][0])*weight,(q[1]-match[i][1])*weight]),
    ...target.flatMap((q,i)=>[(q[0]-reverse[i][0])*reverseWeight,(q[1]-reverse[i][1])*reverseWeight])];
}
/** Numerical engine shared by independently specified geometric models. It does
 * not establish camera observability or physical feasibility for its caller. */
export function minimizeStrokeResidual(start:number[],residual:(x:number[])=>number[],o:Pick<StrokeFitOptions,'finiteDifference'|'maxIterations'|'initialDamping'|'stepTolerance'>){
  if(!start.length||!start.every(Number.isFinite)||!Number.isSafeInteger(o.maxIterations)||o.maxIterations<1||
    ![o.finiteDifference,o.initialDamping,o.stepTolerance].every(v=>Number.isFinite(v)&&v>0))throw Error('Finite numerical model and explicit positive solve options required');
  let x=[...start],r=residual(x),cost=sumsq(r),damping=o.initialDamping,accepted=0,iterations=0;
  let termination='iteration-budget',oneSidedColumns=0;
  for(;iterations<o.maxIterations;iterations++){
    const columns=x.map((_,j)=>{
      const next=[...x];next[j]+=o.finiteDifference;
      try{const b=residual(next);return r.map((v,i)=>(b[i]-v)/o.finiteDifference);}
      catch{
        // Near a hard surface-image boundary, only the inward derivative may
        // exist. Keep the same numerical step and physical domain unchanged.
        next[j]=x[j]-o.finiteDifference;const b=residual(next);oneSidedColumns++;
        return r.map((v,i)=>(v-b[i])/o.finiteDifference);
      }
    });
    const normal=columns.map((a,i)=>columns.map((b,j)=>a.reduce((s,v,k)=>s+v*b[k],0)+(i===j?damping:0)));
    const rhs=columns.map(a=>-a.reduce((s,v,k)=>s+v*r[k],0)),step=solve(normal,rhs);
    if(Math.hypot(...step)<o.stepTolerance){termination='small-numerical-step';break;}
    const candidate=x.map((v,i)=>v+step[i]);let next:number[]|undefined;
    try{next=residual(candidate);}catch{/* A failed geometric trial is a rejected numerical step. */}
    const nextCost=next?sumsq(next):Infinity;
    if(nextCost<cost){x=candidate;r=next!;cost=nextCost;damping/=3;accepted++;}
    else damping*=10;
    if(!Number.isFinite(damping)){termination='damping-overflow';break;}
  }
  return {x,iterations,termination,acceptedSteps:accepted,objective:cost,oneSidedColumns};
}
function visiblePixels(guide:LockGuide,view:StrokeView,samplesPerSpan:number){
  const points=sampleLockGuide(guide,samplesPerSpan);
  const visible=points.filter((_,i)=>i/(points.length-1)>=view.interval[0]&&i/(points.length-1)<=view.interval[1]);
  if(visible.length<2)throw Error(`${view.id}: sampling does not resolve the visible interval`);
  return visible.map(p=>projectStrokePoint(p,view.camera));
}
export function evaluateGuideStroke(guide:LockGuide,view:StrokeView,options:Pick<StrokeFitOptions,'samplesPerSpan'|'strokeSamples'>){
  validateView(view);
  const points=visiblePixels(guide,view,options.samplesPerSpan),stroke=resample(view.stroke,options.strokeSamples);
  const targets=orderedTargets(points,stroke),reverse=orderedTargets(stroke,resample(points,options.strokeSamples));
  const forward=points.map((p,i)=>Math.sqrt(distance(p,targets[i]))),backward=stroke.map((p,i)=>Math.sqrt(distance(p,reverse[i])));
  return {view:view.id,role:view.role,samples:forward.length,strokeSamples:backward.length,
    rmsPx:Math.sqrt((sumsq(forward)/forward.length+sumsq(backward)/backward.length)/2),maxPx:Math.max(...forward,...backward)};
}

export function fitGuideStrokes(initial:LockGuide,views:StrokeView[],options:StrokeFitOptions,clearance?:StrokeClearance){
  const o=options;
  for(const key of ['samplesPerSpan','strokeSamples','maxIterations'] as const)
    if(!Number.isSafeInteger(o[key])||o[key]<(key==='strokeSamples'?2:1))throw Error(`${key}: positive integer required`);
  for(const key of ['finiteDifference','initialDamping','stepTolerance','rankTolerance'] as const)
    if(!Number.isFinite(o[key])||o[key]<=0)throw Error(`${key}: positive finite value required`);
  if(!Number.isFinite(o.priorWeight)||o.priorWeight<0)throw Error('priorWeight: nonnegative finite value required');
  if(clearance&&(!Number.isFinite(clearance.minimum)||clearance.minimum<0))throw Error('Nonnegative finite clearance required');
  if(views.length<2)throw Error('At least two fit views required to constrain depth');
  if(new Set(views.map(v=>v.id)).size!==views.length)throw Error('Duplicate view id');
  for(const v of views){validateView(v);if(v.role!=='fit')throw Error('Validation views must be evaluated after fitting, never optimized');}
  if(initial.points.length<2||initial.points.some(p=>!xyz(p).every(Number.isFinite)))throw Error('Finite initial guide required');
  // Camera observability is checked separately from priors and curve parameterization.
  // A prior or Catmull-Rom knot change must not manufacture depth evidence.
  const root=initial.points[0],eps=o.finiteDifference,axes=['x','y','z'] as const;
  const cameraRowsAt=(point:Vec3,visible:StrokeView[])=>visible.flatMap(v=>{
    const p=projectStrokePoint(point,v.camera),d=axes.map(k=>{
      const q=projectStrokePoint({...point,[k]:point[k]+eps},v.camera);return [(q[0]-p[0])/eps,(q[1]-p[1])/eps];
    });return [[d[0][0],d[1][0],d[2][0]],[d[0][1],d[1][1],d[2][1]]];
  });
  const cameraRank=rank(cameraRowsAt(root,views),o.rankTolerance);
  if(cameraRank<3)throw Error('Camera views do not independently constrain depth');
  for(let i=1;i<initial.points.length;i++){
    const t=i/(initial.points.length-1),visible=views.filter(v=>v.interval[0]<=t&&v.interval[1]>=t);
    if(rank(cameraRowsAt(initial.points[i],visible),o.rankTolerance)<3)throw Error(`Control ${i}: visible views do not independently constrain depth`);
  }
  const start=initial.points.slice(1).flatMap(xyz);
  // Convert physical violations to image units with the actual camera Jacobians;
  // there is no style-specific collision weight or changed physical clearance.
  const clearancePixelsPerUnit=Math.sqrt(sumsq(cameraRowsAt(root,views).flat())/(2*views.length));
  const make=(x:number[]):LockGuide=>({...structuredClone(initial),points:[{...root},...initial.points.slice(1).map((_,i)=>({x:x[3*i],y:x[3*i+1],z:x[3*i+2]}))]});
  const prepared=views.map(v=>({v,target:resample(v.stroke,o.strokeSamples)}));
  const residual=(x:number[],prior:boolean)=>{
    const g=make(x),out=prepared.flatMap(({v,target})=>{
      return orderedPixelResidual(visiblePixels(g,v,o.samplesPerSpan),target);
    });
    if(clearance){
      const samples=sampleLockGuide(g,o.samplesPerSpan),weight=clearancePixelsPerUnit/Math.sqrt(samples.length);
      out.push(...samples.map(p=>Math.max(0,clearance.minimum-clearance.distance(p))*weight));
    }
    if(prior)out.push(...x.map((v,i)=>(v-start[i])*o.priorWeight));
    if(!out.every(Number.isFinite))throw Error('Nonfinite fit residual');return out;
  };
  const optimized=minimizeStrokeResidual(start,x=>residual(x,true),o),guide=make(optimized.x);
  const distances=clearance?sampleLockGuide(guide,o.samplesPerSpan).map(clearance.distance):[];
  const {x:_x,...solveReport}=optimized;
  return {guide,report:{cameraRank,...solveReport,rootFixed:true,
    clearance:clearance?{minimum:clearance.minimum,pixelsPerUnit:clearancePixelsPerUnit,minDistance:Math.min(...distances),
      violatingSamples:distances.filter(d=>d<clearance.minimum).length,insideSamples:distances.filter(d=>d<0).length}:null,
    fit:views.map(v=>evaluateGuideStroke(guide,v,o)),
    scope:'Ordered 2D-curve fitting with explicit root/visibility/initial-path assumptions. Optional clearance is a soft penalty whose remaining violations are reported; no feasibility, width, calibration, card or visual acceptance is implied.'}};
}
