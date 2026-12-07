// Guide authoring tool (AET-59/60): writes explicit M2 lock guides from a per-lock layout spec.
//
// Each lock is authored by hand: a scalp-UV root, an explicit head-frame heading, a length and a height
// profile above the REAL head (not the scalp ellipsoid, which sits 20-30 mm inside the forehead). The lock is
// marched along the head at that height, then optionally released into a straight flick (spiky tips). There is
// no global sweep or flow field: every heading is written in the spec, so a style is a layout, not a tuned field.
// Rows only interpolate between two explicitly authored end locks.
//
// Usage: authorGuides <spec.json> [<out-preset.json>]   (out defaults to spec.out, relative to the spec)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {evalScalpSurface,worldToScalpUv,type ScalpSurfaceConfig} from '../../src/v2/scalpFields';
import {realHeadDistance} from '../../src/v2/realHead';
import type {LockGuide} from '../../src/v2/lockGuides';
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
  width?:V3;layer?:number;thickness?:number;tip?:'point'|'blunt';strands?:number;
  /** Optional lock taper start (see LockGuide.taperStart); omitted keeps the midpoint. */
  taperStart?:number;
}
type Lerp<T>=T|[T,T];
export interface RowSpec{
  idPrefix:string;zone?:string;count:number;
  root:[{u:number;v:number},{u:number;v:number}];dir:[V3,V3];
  length:Lerp<number>;height:[V3,V3]|V3;release?:Lerp<number>;tipPitch?:Lerp<number>;turn?:Lerp<number>;
  width?:V3;layer?:number;thickness?:number;tip?:'point'|'blunt';strands?:number;
  /** Optional lock taper start (see LockGuide.taperStart); omitted keeps the midpoint. */
  taperStart?:number;
  /** Root-line stagger: odd locks of the row root this much further up in v (breaks a ruler-straight root edge). */
  stagger?:number;
}
export interface LayoutSpec{
  basePreset:string;out:string;presetId:string;displayName:string;description?:string;
  defaults:{width:V3;layer:number;thickness:number;tip:'point'|'blunt';strands:number;controls?:number;steps?:number};
  rows?:RowSpec[];locks?:LockSpec[];
  /** Lock-guide settings layered over the base preset's (never the guides themselves), e.g. hairlineTuck. */
  lockGuides?:Record<string,unknown>;
  /** Fields merged into the base preset's modifiers of the same type, e.g. {type:'clump',directionPower:1}. */
  modifierPatch?:({type:string}&Record<string,unknown>)[];
  /** Lock-stage settings layered over the base preset's, one level deep, e.g. {body:{core:0}} keeps the base's other
   *  body fields. Omitted leaves the base preset's lockStage as it is. */
  lockStage?:Record<string,unknown>;
}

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
        dir:lerpV3(r.dir[0],r.dir[1],t),length:pick(r.length,t)!,height:h,release:pick(r.release,t),
        tipPitch:pick(r.tipPitch,t),turn:pick(r.turn,t),width:r.width,layer:r.layer,thickness:r.thickness,tip:r.tip,strands:r.strands,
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

const smooth3=(h:V3,t:number)=>{
  // Quadratic through (0,h0), (0.5,h1), (1,h2).
  const [a,b,c]=h;return a*(1-t)*(1-2*t)+4*b*t*(1-t)+c*t*(2*t-1);
};

export function marchLock(l:LockSpec,surface:ScalpSurfaceConfig,head:Parameters<typeof realHeadDistance>[1],steps:number):Vec3[]{
  const release=Math.max(0.05,Math.min(1,l.release??1));
  const rideLen=l.length*release,flyLen=l.length-rideLen;
  const rideSteps=Math.max(2,Math.round(steps*release)),ds=rideLen/rideSteps;
  let {u,v}=l.root;
  const turn=((l.turn??0)*Math.PI)/180;
  let heading=v3(l.dir);
  const pts:Vec3[]=[];
  let prev:Vec3|undefined;
  for(let s=0;s<=rideSteps;s++){
    const t=s/rideSteps;
    const {p,sp}=onHead(u,v,smooth3(l.height,t),surface,head);
    pts.push(p);
    // Heading laid into this tangent plane, turned about the normal by the authored turn so far.
    let d=sub(heading,mul(sp.normal,dot(heading,sp.normal)));
    if(len(d)<1e-9)d=sp.tangentV;
    d=norm(d);
    const a=turn/rideSteps;d=norm(add(mul(d,Math.cos(a)),mul(cross(sp.normal,d),Math.sin(a))));
    heading=d;
    const next=add(sp.position,mul(d,ds));
    const uv=worldToScalpUv(next,surface);u=uv.x;v=uv.y;
    prev=p;
  }
  if(flyLen>1e-9&&pts.length>=2){
    const last=pts[pts.length-1];
    const dir=norm(sub(last,pts[pts.length-2]));
    const up=evalScalpSurface(u,v,surface).normal;
    const side=norm(cross(dir,up));
    const pitch=((l.tipPitch??0)*Math.PI)/180;
    // The flick bends as a circular arc: the direction turns up about the side axis evenly over the free part,
    // reaching tipPitch at the tip (no kink at release, so the card frames do not twist).
    const flySteps=Math.max(4,Math.round(steps*(1-release))*2);
    let p=last;
    for(let s=1;s<=flySteps;s++){
      const a=pitch*(s-0.5)/flySteps;
      const d=norm(add(mul(dir,Math.cos(a)),mul(cross(side,dir),Math.sin(a))));
      p=add(p,mul(d,flyLen/flySteps));pts.push(p);
    }
  }
  void prev;
  return pts;
}

/** Resample a polyline to n controls at equal arc length. */
export function resample(pts:Vec3[],n:number):Vec3[]{
  const arc=[0];for(let i=1;i<pts.length;i++)arc.push(arc[i-1]+len(sub(pts[i],pts[i-1])));
  const total=arc[arc.length-1],out:Vec3[]=[];
  for(let k=0;k<n;k++){
    const target=total*k/(n-1);let i=1;while(i<arc.length-1&&arc[i]<target)i++;
    const t=(target-arc[i-1])/Math.max(arc[i]-arc[i-1],1e-12);out.push(add(pts[i-1],mul(sub(pts[i],pts[i-1]),Math.max(0,Math.min(1,t)))));
  }
  return out;
}

export function authorPreset(spec:LayoutSpec,base:any){
  const surface:ScalpSurfaceConfig=base.scalpSurface,head=base.realHead;
  if(!head)throw Error('Base preset has no realHead: heights are measured above the real head');
  const d=spec.defaults,steps=d.steps??24,controls=d.controls??6;
  const locks=expandLayout(spec);
  const ids=new Set<string>();
  const guides:LockGuide[]=locks.map(l=>{
    if(ids.has(l.id))throw Error(`Duplicate lock id ${l.id}`);ids.add(l.id);
    const pts=resample(marchLock(l,surface,head,steps),controls);
    const r=(x:number)=>Math.round(x*1e6)/1e6;
    return {id:l.id,...(l.zone?{zone:l.zone}:{}),root:{u:r(((l.root.u%1)+1)%1),v:r(l.root.v)},
      points:pts.map(p=>({x:r(p.x),y:r(p.y),z:r(p.z)})),layer:l.layer??d.layer,
      width:l.width??d.width,...(l.taperStart!==undefined?{taperStart:l.taperStart}:{}),thickness:l.thickness??d.thickness,
      tip:{shape:l.tip??d.tip},strands:l.strands??d.strands};
  });
  const out=JSON.parse(JSON.stringify(base));
  out.presetId=spec.presetId;out.displayName=spec.displayName;
  if(spec.description)out.description=spec.description;
  out.useLockGuides=true;
  out.lockGuides={...base.lockGuides,...spec.lockGuides,guides};
  for(const patch of spec.modifierPatch??[]){
    const hits=(out.modifiers??[]).filter((m:any)=>m.type===patch.type);
    if(!hits.length)throw Error(`modifierPatch: base preset has no ${patch.type} modifier`);
    for(const m of hits)Object.assign(m,patch);
  }
  for(const [k,v] of Object.entries(spec.lockStage??{})){
    out.lockStage??={};
    const cur=out.lockStage[k];
    out.lockStage[k]=v&&typeof v==='object'&&!Array.isArray(v)&&cur&&typeof cur==='object'?{...cur,...v}:v;
  }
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
