// Guide authoring tool (AET-59/60): writes explicit M2 lock guides from a per-lock layout spec.
//
// Each lock is authored by hand: a scalp-UV root, an explicit head-frame heading, a length and a height
// profile above the REAL head (not the scalp ellipsoid, which sits 20-30 mm inside the forehead). The lock is
// marched along the head at that height, then optionally released into a flick (spiky tips): a constant-curvature
// arc to tipPitch, or an opt-in head-frame elevation profile (J-scoops, S-waves). There is
// no global sweep or flow field: every heading is written in the spec, so a style is a layout, not a tuned field.
// Rows only interpolate between two explicitly authored end locks.
//
// Usage: authorGuides <spec.json> [<out-preset.json>]   (out defaults to spec.out, relative to the spec)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {evalScalpSurface,worldToScalpUv,type ScalpSurfaceConfig} from '../../src/v2/scalpFields';
import {evalHeadSdfDistance,projectOutsideRealHead,pushSplineOutsideHeadSdf,type HeadSdfConfig} from '../../src/v2/headSdf';
import {realHeadDistance} from '../../src/v2/realHead';
import {sampleLockGuide,type LockGuide} from '../../src/v2/lockGuides';
import type {Vec3} from '../../src/v2/meshSchema';

type V3=[number,number,number];
export interface LockSpec{
  id:string;zone?:string;root:{u:number;v:number};
  /** Head-frame heading at the root (x right of the head's left, y up, z forward); laid into the tangent plane. */
  dir:V3;
  /** Arc length of the lock in preset units. */
  length:number;
  /** Height above the real head at t = 0, 0.5 and 1 of the head-riding part. */
  height:V3;
  /** Fraction of the length that rides the head; the rest flies straight. Default 1 (no flick). */
  release?:number;
  /** Flick pitch in degrees, up from the riding direction at release (negative = droop). */
  tipPitch?:number;
  /** Heading turn about the scalp normal over the riding part, degrees (positive = toward +u side). */
  turn?:number;
  /** Optional head-frame flick profile, replacing tipPitch: [s, elevDeg] knots, s = fraction of the free (post-release)
   *  arc in [0, 1], ascending. The free tangent stays in the vertical plane of the release heading's horizontal part
   *  and head up (0, 1, 0), at elevation elevDeg (90 = straight up, over 90 curls back), linear between knots and held
   *  past the last. If the first knot is at s > 0, s = 0 is anchored to the ride's exit elevation (no kink). */
  profile?:[number,number][];
  width?:V3;layer?:number;thickness?:number;tip?:'point'|'blunt';strands?:number;
  /** Optional lock taper start (see LockGuide.taperStart); omitted keeps the midpoint. */
  taperStart?:number;
}
type Lerp<T>=T|[T,T];
export interface RowSpec{
  idPrefix:string;zone?:string;count:number;
  root:[{u:number;v:number},{u:number;v:number}];dir:[V3,V3];
  length:Lerp<number>;height:[V3,V3]|V3;release?:Lerp<number>;tipPitch?:Lerp<number>;turn?:Lerp<number>;
  /** One flick profile (see LockSpec.profile) shared by every lock of the row. */
  profile?:[number,number][];
  width?:V3;layer?:number;thickness?:number;tip?:'point'|'blunt';strands?:number;
  /** Optional lock taper start (see LockGuide.taperStart); omitted keeps the midpoint. */
  taperStart?:number;
  /** Root-line stagger: odd locks of the row root this much further up in v (breaks a ruler-straight root edge). */
  stagger?:number;
  /** Opt-in per-lock length scale by row index (e.g. an uneven hem); missing entries are 1. Omitted = no scaling. */
  lengthScale?:number[];
}
/** A lock whose path is already known (e.g. traced from a hair mesh by tools/mesh-to-guides): its points are used as
 *  given, in head-frame preset units, root first, and only resampled to the layout's control count. Nothing is marched,
 *  so no heading, length or height is needed. The compiler still translates the path so points[0] meets the root. */
export interface TracedLockSpec{
  id:string;zone?:string;root:{u:number;v:number};points:V3[];
  width?:V3;layer?:number;thickness?:number;tip?:'point'|'blunt';strands?:number;taperStart?:number;
}
export interface LayoutSpec{
  basePreset:string;out:string;presetId:string;displayName:string;description?:string;
  defaults:{width:V3;layer:number;thickness:number;tip:'point'|'blunt';strands:number;controls?:number;steps?:number;
    /** Control placement: 0 or omitted = equal arc length (legacy). Above 0, controls are spaced evenly in
     *  integral(1 + curvatureWeight * kappa) ds, so bends keep more controls. Units: length per radian of turn. */
    curvatureWeight?:number;
    /** Opt-in ride on the real head: each step starts from the real-head surface point (so ride arc length is measured
     *  on the real head, not the ellipsoid inside it), and the flick's side axis uses the last ride point's normal.
     *  Heights stay along the ellipsoid normal. Omitted = legacy ellipsoid ride. */
    realHeadRide?:boolean};
  rows?:RowSpec[];locks?:LockSpec[];
  /** Opt-in locks with explicit paths, emitted after rows and locks. Omitted = none. */
  tracedLocks?:TracedLockSpec[];
  /** Lock-guide settings layered over the base preset's (never the guides themselves), e.g. hairlineTuck. */
  lockGuides?:Record<string,unknown>;
  /** Fields merged into the base preset's modifiers of the same type, e.g. {type:'clump',directionPower:1}. */
  modifierPatch?:({type:string}&Record<string,unknown>)[];
  /** Lock-stage settings layered over the base preset's, one level deep, e.g. {body:{core:0}} keeps the base's other
   *  body fields. Omitted leaves the base preset's lockStage as it is. */
  lockStage?:Record<string,unknown>;
  /** Opt-in scalp-field override (mq-18): replaces whole grids of the base preset's scalpFields, e.g. its own fade
   *  contour instead of the base's length and follicleMask. Every array must hold width x height values (the patched
   *  size, else the base's). Changing width or height requires all six grids, so no grid is left at the old size.
   *  Omitted leaves the base preset's scalpFields as they are. */
  scalpFieldsPatch?:Partial<Record<ScalpGridKey,number[]>>&{width?:number;height?:number};
  /** Opt-in appearance fields merged over the base preset's (e.g. scalpFadeStart, scalpEdgeBreakup). Omitted leaves the
   *  base preset's appearance as it is. */
  appearancePatch?:Record<string,unknown>;
  /** Opt-in head-collision parts merged over the base preset's headSdf, e.g. smaller ear capsules: the base presets add
   *  stand-in ears to the real head, which has its own, and push locks off them. Omitted leaves headSdf as it is. */
  headSdfPatch?:Record<string,Record<string,unknown>|number>;
  /** Opt-in guideGeneration fields merged over the base preset's (e.g. sdfMargin). Omitted leaves them as they are. */
  guideGenerationPatch?:Record<string,unknown>;
  /** Opt-in ribbonStyle fields merged over the base preset's (e.g. fadeCardKeepStart/Full, which thin its fade-cap
   *  cards where the scalp paint carries the fade). Omitted leaves them as they are. */
  ribbonStylePatch?:Record<string,unknown>;
  /** Opt-in: seat each traced lock's root point onto the compiler's exact root anchor (evalScalpSurface + rootOffset,
   *  projected outside realHead by sdfMargin + layer * layerThickness) and smoothly ease back onto the authored path
   *  over the root run-in, eliminating whole-lock shift in createLockGuides. Omitted or false leaves paths untouched. */
  seatTracedLocks?:boolean;
  /** Opt-in: ensure every resampled control point and Catmull-Rom sample clears the preset's exact headSdf+realHead
   *  union by sdfMargin before compile, preventing compile-time push-out kinks on nape/ear curves. Default false. */
  clearTracedLocks?:boolean;
}
/** Merge a patch over an object of the base preset, refusing fields the base does not have (a typo would do nothing). */
function patchKnown(name:string,base:any,patch:Record<string,any>):any{
  const out={...base};
  for(const [k,v] of Object.entries(patch)){
    if(!base||!(k in base))throw Error(`${name}: the base preset has no ${k}`);
    out[k]=v&&typeof v==='object'?patchKnown(`${name}.${k}`,base[k],v):v;
  }
  return out;
}
export const SCALP_GRID_KEYS=['flowX','flowY','length','lift','clumpDensity','follicleMask'] as const;
export type ScalpGridKey=typeof SCALP_GRID_KEYS[number];

const add=(a:Vec3,b:Vec3):Vec3=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const sub=(a:Vec3,b:Vec3):Vec3=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const mul=(a:Vec3,s:number):Vec3=>({x:a.x*s,y:a.y*s,z:a.z*s});
const dot=(a:Vec3,b:Vec3)=>a.x*b.x+a.y*b.y+a.z*b.z;
const cross=(a:Vec3,b:Vec3):Vec3=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const len=(a:Vec3)=>Math.hypot(a.x,a.y,a.z);
const norm=(a:Vec3)=>mul(a,1/Math.max(len(a),1e-12));
const v3=(a:V3):Vec3=>({x:a[0],y:a[1],z:a[2]});
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const pick=(x:Lerp<number>|undefined,t:number):number|undefined=>Array.isArray(x)?lerp(x[0],x[1],t):x;
const lerpV3=(a:V3,b:V3,t:number):V3=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];

/** Expand rows into explicit locks (interpolating between the two authored ends). */
export function expandLayout(spec:LayoutSpec):LockSpec[]{
  const out:LockSpec[]=[];
  for(const r of spec.rows??[]){
    for(let i=0;i<r.count;i++){
      const t=r.count===1?0.5:i/(r.count-1);
      const h=Array.isArray(r.height[0])?lerpV3((r.height as [V3,V3])[0],(r.height as [V3,V3])[1],t):r.height as V3;
      out.push({id:`${r.idPrefix}_${i}`,zone:r.zone,root:{u:lerp(r.root[0].u,r.root[1].u,t),v:lerp(r.root[0].v,r.root[1].v,t)+(i%2?r.stagger??0:0)},
        dir:lerpV3(r.dir[0],r.dir[1],t),length:pick(r.length,t)!*(r.lengthScale?r.lengthScale[i]??1:1),height:h,release:pick(r.release,t),
        tipPitch:pick(r.tipPitch,t),turn:pick(r.turn,t),...(r.profile?{profile:r.profile}:{}),width:r.width,layer:r.layer,thickness:r.thickness,tip:r.tip,strands:r.strands,
        ...(r.taperStart!==undefined?{taperStart:r.taperStart}:{})});
    }
  }
  return out.concat(spec.locks??[]);
}

/** Point at height h above the real head along the scalp-ellipsoid normal through (u, v).
 * The baked distance is band-limited (it saturates near grid.band), so solve for the head surface (d = 0),
 * where the distance is exact, then step h along the normal. */
function onHead(u:number,v:number,h:number,surface:ScalpSurfaceConfig,head:Parameters<typeof realHeadDistance>[1]){
  const sp=evalScalpSurface(u,v,surface);
  const d=(s:number)=>realHeadDistance(add(sp.position,mul(sp.normal,s)),head);
  // Bracket the surface crossing along the normal, then bisect.
  let lo=-0.15,hi=0.15;
  if(!(d(lo)<0&&d(hi)>0))throw Error(`No real-head crossing along the scalp normal at uv (${u.toFixed(3)}, ${v.toFixed(3)})`);
  for(let i=0;i<48;i++){const m=(lo+hi)/2;if(d(m)<0)lo=m;else hi=m;}
  return {p:add(sp.position,mul(sp.normal,(lo+hi)/2+h)),sp};
}

/** Elevation (degrees) of a flick profile at free-arc fraction s; knots before s = 0 are anchored by the caller. */
function profileElev(prof:[number,number][],s:number):number{
  if(s<=prof[0][0])return prof[0][1];
  for(let i=1;i<prof.length;i++)if(s<=prof[i][0]){
    const [s0,e0]=prof[i-1],[s1,e1]=prof[i];return s1>s0?lerp(e0,e1,(s-s0)/(s1-s0)):e1;
  }
  return prof[prof.length-1][1];
}

const smooth3=(h:V3,t:number)=>{
  // Quadratic through (0,h0), (0.5,h1), (1,h2).
  const [a,b,c]=h;return a*(1-t)*(1-2*t)+4*b*t*(1-t)+c*t*(2*t-1);
};

export function marchLock(l:LockSpec,surface:ScalpSurfaceConfig,head:Parameters<typeof realHeadDistance>[1],steps:number,
  opts:{realHeadRide?:boolean}={}):Vec3[]{
  const release=Math.max(0.05,Math.min(1,l.release??1));
  const rideLen=l.length*release,flyLen=l.length-rideLen;
  const rideSteps=Math.max(2,Math.round(steps*release)),ds=rideLen/rideSteps;
  let {u,v}=l.root;
  const turn=((l.turn??0)*Math.PI)/180;
  let heading=v3(l.dir);
  const pts:Vec3[]=[];
  let prev:Vec3|undefined,lastUp:Vec3|undefined;
  for(let s=0;s<=rideSteps;s++){
    const t=s/rideSteps;
    let p:Vec3,sp:ReturnType<typeof evalScalpSurface>,n:Vec3,from:Vec3;
    if(opts.realHeadRide){
      // Real-head ride: step from the real-head surface point, not the ellipsoid point 20-30 mm inside it, so ds is
      // arc length on the real head. Height and heading stay on the smooth ellipsoid normal: a gradient of the
      // faceted real-head distance zigzags the ride (measured: 32-48 deg kinks vs 9-10 deg).
      const o=onHead(u,v,smooth3(l.height,t),surface,head);p=o.p;sp=o.sp;n=sp.normal;
      from=sub(p,mul(n,smooth3(l.height,t)));
    }else{
      const o=onHead(u,v,smooth3(l.height,t),surface,head);p=o.p;sp=o.sp;n=sp.normal;from=sp.position;
    }
    pts.push(p);lastUp=n;
    // Heading laid into this tangent plane, turned about the normal by the authored turn so far.
    let d=sub(heading,mul(n,dot(heading,n)));
    if(len(d)<1e-9)d=sp.tangentV;
    d=norm(d);
    const a=turn/rideSteps;d=norm(add(mul(d,Math.cos(a)),mul(cross(n,d),Math.sin(a))));
    heading=d;
    const next=add(from,mul(d,ds));
    const uv=worldToScalpUv(next,surface);u=uv.x;v=uv.y;
    prev=p;
  }
  if(flyLen>1e-9&&pts.length>=2){
    const last=pts[pts.length-1];
    const dir=norm(sub(last,pts[pts.length-2]));
    // Legacy reads the normal at the uv already stepped past the last ride point; the real-head ride uses that point's.
    const up=opts.realHeadRide&&lastUp?lastUp:evalScalpSurface(u,v,surface).normal;
    const side=norm(cross(dir,up));
    const pitch=((l.tipPitch??0)*Math.PI)/180;
    // The flick bends as a circular arc: the direction turns up about the side axis evenly over the free part,
    // reaching tipPitch at the tip (no kink at release, so the card frames do not twist).
    const flySteps=Math.max(4,Math.round(steps*(1-release))*2);
    let p=last;
    if(l.profile?.length){
      // Head-frame profile: elevation over free-arc fraction in the vertical plane of the release heading.
      const prof=l.profile.map(k=>[k[0],k[1]] as [number,number]);
      for(let i=0;i<prof.length;i++){
        if(!(prof[i][0]>=0&&prof[i][0]<=1)||(i>0&&prof[i][0]<prof[i-1][0]))throw Error(`${l.id}: profile s must be ascending in [0, 1]`);
      }
      let hz={x:dir.x,y:0,z:dir.z};
      if(len(hz)<1e-6)hz={x:l.dir[0],y:0,z:l.dir[2]};
      if(len(hz)<1e-6)hz={x:0,y:0,z:1};
      hz=norm(hz);
      if(prof[0][0]>0)prof.unshift([0,(Math.asin(Math.max(-1,Math.min(1,dir.y)))*180)/Math.PI]);
      for(let s=1;s<=flySteps;s++){
        const e=(profileElev(prof,(s-0.5)/flySteps)*Math.PI)/180;
        p=add(p,mul(add(mul(hz,Math.cos(e)),{x:0,y:Math.sin(e),z:0}),flyLen/flySteps));pts.push(p);
      }
      void prev;
      return pts;
    }
    for(let s=1;s<=flySteps;s++){
      const a=pitch*(s-0.5)/flySteps;
      const d=norm(add(mul(dir,Math.cos(a)),mul(cross(side,dir),Math.sin(a))));
      p=add(p,mul(d,flyLen/flySteps));pts.push(p);
    }
  }
  void prev;
  return pts;
}

/** Resample a polyline to n controls at equal arc length, or with curvatureWeight > 0 evenly in
 * integral(1 + curvatureWeight * kappa) ds (each segment weighs its length plus curvatureWeight times half the turn
 * angle at each of its two vertices), so bends keep more controls. */
export function resample(pts:Vec3[],n:number,curvatureWeight=0):Vec3[]{
  if(curvatureWeight>0){
    const seg=pts.slice(1).map((p,i)=>sub(p,pts[i]));
    const theta=pts.map((_,i)=>{
      if(i===0||i===pts.length-1)return 0;
      const a=seg[i-1],b=seg[i];if(len(a)<1e-12||len(b)<1e-12)return 0;
      return Math.acos(Math.max(-1,Math.min(1,dot(a,b)/(len(a)*len(b)))));
    });
    const W=[0];for(let i=1;i<pts.length;i++)W.push(W[i-1]+len(seg[i-1])+curvatureWeight*0.5*(theta[i-1]+theta[i]));
    const total=W[W.length-1],out:Vec3[]=[];
    for(let k=0;k<n;k++){
      const target=total*k/(n-1);let i=1;while(i<W.length-1&&W[i]<target)i++;
      const t=(target-W[i-1])/Math.max(W[i]-W[i-1],1e-12);out.push(add(pts[i-1],mul(sub(pts[i],pts[i-1]),Math.max(0,Math.min(1,t)))));
    }
    return out;
  }
  const arc=[0];for(let i=1;i<pts.length;i++)arc.push(arc[i-1]+len(sub(pts[i],pts[i-1])));
  const total=arc[arc.length-1],out:Vec3[]=[];
  for(let k=0;k<n;k++){
    const target=total*k/(n-1);let i=1;while(i<arc.length-1&&arc[i]<target)i++;
    const t=(target-arc[i-1])/Math.max(arc[i]-arc[i-1],1e-12);out.push(add(pts[i-1],mul(sub(pts[i],pts[i-1]),Math.max(0,Math.min(1,t)))));
  }
  return out;
}

/** Seat a traced lock onto the compiler's exact root anchor and ease the offset smoothly back to the authored path
 *  over the root run-in, so createLockGuides applies zero whole-lock shift without floating the body or tip. */
function seatPathToAnchor(path:Vec3[],root:{u:number;v:number},layer:number,surface:ScalpSurfaceConfig,head:HeadSdfConfig,
  sdfMargin:number,rootOffset:number,layerThickness:number):Vec3[]{
  const sp=evalScalpSurface(root.u,root.v,surface);
  const margin=sdfMargin+layer*layerThickness;
  const anchor=projectOutsideRealHead(add(sp.position,mul(sp.normal,rootOffset)),head,margin);
  const shift=sub(anchor,path[0]),shiftLen=len(shift);
  if(shiftLen<1e-7)return path;
  const arc=[0];for(let i=1;i<path.length;i++)arc.push(arc[i-1]+len(sub(path[i],path[i-1])));
  const total=arc[arc.length-1];
  if(total<1e-7)return path;
  const blendLen=Math.min(0.45*total,Math.max(0.05,4*shiftLen));
  return path.map((p,i)=>{
    if(i===0)return anchor;
    const t=Math.min(1,arc[i]/blendLen);
    if(t>=1)return p;
    const w=1-t*t*(3-2*t);
    const q=add(p,mul(shift,w));
    return evalHeadSdfDistance(q,head)<sdfMargin?projectOutsideRealHead(q,head,sdfMargin):q;
  });
}

function hasReversal(pts:readonly Vec3[]):boolean{
  for(let i=2;i<pts.length;i++){
    const a=sub(pts[i-1],pts[i-2]),b=sub(pts[i],pts[i-1]);
    if(dot(a,b)<0)return true;
  }
  return false;
}

function clearGuideToHeadSdf(guide:LockGuide,head:HeadSdfConfig,sdfMargin:number,samplesPerSpan:number,curvatureWeight:number):LockGuide{
  const controls=guide.points.length;
  let pts=guide.points.map(p=>({...p}));
  for(let pass=0;pass<4;pass++){
    const sampled=sampleLockGuide({...guide,points:pts},samplesPerSpan);
    const clear=sampled.every((p,i)=>i===0||evalHeadSdfDistance(p,head)>=sdfMargin+0.0002);
    if(clear&&!hasReversal(sampled))break;
    const pushed=pushSplineOutsideHeadSdf(sampled,head,sdfMargin+0.001,3,true,true);
    pts=resample(pushed,controls,curvatureWeight);
  }
  const r=(x:number)=>Math.round(x*1e6)/1e6;
  return {...guide,points:pts.map(p=>({x:r(p.x),y:r(p.y),z:r(p.z)}))};
}

export function authorPreset(spec:LayoutSpec,base:any){
  const surface:ScalpSurfaceConfig=base.scalpSurface,head=base.realHead;
  if(!head)throw Error('Base preset has no realHead: heights are measured above the real head');
  const d=spec.defaults,steps=d.steps??24,controls=d.controls??6;
  const out=JSON.parse(JSON.stringify(base));
  out.presetId=spec.presetId;out.displayName=spec.displayName;
  if(spec.description)out.description=spec.description;
  out.useLockGuides=true;
  if(spec.scalpFieldsPatch)out.scalpFields=patchScalpFields(out.scalpFields,spec.scalpFieldsPatch);
  if(spec.appearancePatch)out.appearance={...out.appearance,...spec.appearancePatch};
  if(spec.headSdfPatch)out.headSdf=patchKnown('headSdfPatch',out.headSdf,spec.headSdfPatch);
  if(spec.guideGenerationPatch)out.guideGeneration=patchKnown('guideGenerationPatch',out.guideGeneration,spec.guideGenerationPatch);
  if(spec.ribbonStylePatch)out.ribbonStyle=patchKnown('ribbonStylePatch',out.ribbonStyle,spec.ribbonStylePatch);
  const lockGuidesMeta={...base.lockGuides,...spec.lockGuides};
  const anchorHead:HeadSdfConfig={...out.headSdf,realHead:out.realHead};
  const locks=expandLayout(spec);
  const ids=new Set<string>();
  const r=(x:number)=>Math.round(x*1e6)/1e6;
  const toGuide=(l:LockSpec|TracedLockSpec,path:Vec3[]):LockGuide=>{
    if(ids.has(l.id))throw Error(`Duplicate lock id ${l.id}`);ids.add(l.id);
    const pts=resample(path,controls,d.curvatureWeight??0);
    return {id:l.id,...(l.zone?{zone:l.zone}:{}),root:{u:r(((l.root.u%1)+1)%1),v:r(l.root.v)},
      points:pts.map(p=>({x:r(p.x),y:r(p.y),z:r(p.z)})),layer:l.layer??d.layer,
      width:l.width??d.width,...(l.taperStart!==undefined?{taperStart:l.taperStart}:{}),thickness:l.thickness??d.thickness,
      tip:{shape:l.tip??d.tip},strands:l.strands??d.strands};
  };
  const guides:LockGuide[]=locks.map(l=>toGuide(l,marchLock(l,surface,head,steps,{realHeadRide:d.realHeadRide===true})));
  for(const l of spec.tracedLocks??[]){
    if(!Array.isArray(l.points)||l.points.length<2||!l.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))
      throw Error(`${l.id}: a traced lock needs at least two finite [x, y, z] points`);
    let path=l.points.map(v3);
    if(spec.seatTracedLocks===true){
      const root={u:r(((l.root.u%1)+1)%1),v:r(l.root.v)};
      path=seatPathToAnchor(path,root,l.layer??d.layer,surface,anchorHead,
        out.guideGeneration.sdfMargin,out.guideGeneration.rootOffset,lockGuidesMeta.layerThickness);
    }
    let g=toGuide(l,path);
    if(spec.clearTracedLocks===true){
      g=clearGuideToHeadSdf(g,anchorHead,out.guideGeneration.sdfMargin,lockGuidesMeta.samplesPerSpan??4,d.curvatureWeight??0);
    }
    guides.push(g);
  }
  out.lockGuides={...lockGuidesMeta,guides};
  for(const patch of spec.modifierPatch??[]){
    const hits=(out.modifiers??[]).filter((m:any)=>m.type===patch.type);
    if(!hits.length)throw Error(`modifierPatch: base preset has no ${patch.type} modifier`);
    for(const m of hits)Object.assign(m,patch);
  }
  // AET-64: a clump modifier pairs strand and leader points by index unless it sets arcPairing, so mixed control
  // counts kink children. Allow them only when every enabled clump pairs by arc fraction.
  const counts=[...new Set(guides.map(g=>g.points.length))];
  const indexClump=(out.modifiers??[]).some((m:any)=>m.type==='clump'&&m.enabled!==false&&m.arcPairing!==true);
  if(counts.length>1&&indexClump)throw Error(`Mixed control counts (${counts.join(', ')}) across locks need arcPairing:true on every enabled clump modifier (AET-64); add it with modifierPatch`);
  for(const [k,v] of Object.entries(spec.lockStage??{})){
    out.lockStage??={};
    const cur=out.lockStage[k];
    out.lockStage[k]=v&&typeof v==='object'&&!Array.isArray(v)&&cur&&typeof cur==='object'?{...cur,...v}:v;
  }
  return out;
}

/** Apply a scalpFieldsPatch (see LayoutSpec): whole grids replaced, sizes checked; the base object is not mutated. */
export function patchScalpFields(base:any,patch:NonNullable<LayoutSpec['scalpFieldsPatch']>){
  const out={...base};
  const width=patch.width??base.width,height=patch.height??base.height;
  if(!(Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0))throw Error(`scalpFieldsPatch: bad grid size ${width} x ${height}`);
  const resized=width!==base.width||height!==base.height;
  for(const k of Object.keys(patch))if(k!=='width'&&k!=='height'&&!(SCALP_GRID_KEYS as readonly string[]).includes(k))throw Error(`scalpFieldsPatch: unknown field ${k}`);
  for(const k of SCALP_GRID_KEYS){
    const grid=patch[k];
    if(grid===undefined){if(resized)throw Error(`scalpFieldsPatch: resizing to ${width} x ${height} needs every grid; ${k} is missing`);continue;}
    if(!Array.isArray(grid)||grid.length!==width*height||!grid.every(Number.isFinite))throw Error(`scalpFieldsPatch: ${k} must be ${width * height} finite numbers`);
    out[k]=grid.slice();
  }
  out.width=width;out.height=height;
  return out;
}

if(process.argv[1]&&path.resolve(process.argv[1]).replace(/\.ts$/,'')===path.resolve(fileURLToPath(import.meta.url)).replace(/\.ts$/,'')){
  const [specFile,outArg]=process.argv.slice(2);
  if(!specFile)throw Error('Usage: authorGuides <spec.json> [<out-preset.json>]');
  const spec:LayoutSpec=JSON.parse(fs.readFileSync(specFile,'utf8'));
  const dir=path.dirname(specFile);
  const base=JSON.parse(fs.readFileSync(path.resolve(dir,spec.basePreset),'utf8'));
  const out=authorPreset(spec,base);
  const outFile=outArg??path.resolve(dir,spec.out);
  fs.writeFileSync(outFile,JSON.stringify(out,null,2)+'\n');
  console.log(`${out.lockGuides.guides.length} guides -> ${outFile}`);
}
