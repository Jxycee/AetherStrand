import type {Vec3} from './meshSchema';
import type {CompiledGuideCurve, HairPresetV2} from './universalCompiler';
import {evalScalpSurface,type ScalpSurfaceConfig} from './scalpFields';
import {projectOutsideRealHead,type HeadSdfConfig} from './headSdf';

export interface LockGuide {
  id:string;
  /** Reporting/authoring label only; never selects compiler behavior. */
  zone?:string;
  root:{u:number;v:number};
  /** Canonical head-frame control points. The first point is anchored to root UV on bind. */
  points:Vec3[];
  layer:number;
  /** Full widths at root, taperStart and tip, in preset units. */
  width:[number,number,number];
  /** Optional: where along the guide (0..1, exclusive) the second width knot sits, so a lock can hold its width
   * longer and taper later toward the tip. Omitted = 0.5 (the midpoint), the original behaviour, bit for bit. */
  taperStart?:number;
  /** Cross-section arch / width. */
  thickness:number;
  tip:{shape:'point'|'blunt'};
  /** Child density multiplier. Zero is an intentional guide-only authoring choice. */
  strands:number;
}
export interface LockGuidesConfig {
  version:1;
  space:'headFrame';
  layerThickness:number;
  /** Default four samples per spline span; increase for tighter curves. No style-dependent cap. */
  samplesPerSpan?:number;
  /** Default three nearby roots; one preserves the parent path exactly. */
  interpolationGuides?:number;
  /** Retain fine hairline roots/widths, but interpolate their paths from the explicit guides. */
  interpolateHairline?:boolean;
  /** Opt-in: shorten each interpolated hairline row so its tip ends this far (preset units) past the point where
   * its path passes closest to its guide's root, i.e. tucked under that lock. Absent or 0 keeps the row's own length. */
  hairlineTuck?:number;
  /** Opt-in: drop hairline rows whose root lies within this scalp distance (preset units) of an authored guide root:
   * that lock covers them. Rows farther out (e.g. temples) stay. Absent or 0 keeps every row. */
  hairlineCoverRadius?:number;
  /** Opt-in: a lock child blends only the guides on its parent's layer (the parent is always one of them), so a
   * fringe child is not lifted toward a nearby base lock. Hairline rows still blend every guide. Absent or false
   * blends all guides, as before. */
  blendSameLayer?:boolean;
  guides:LockGuide[];
}
const add=(a:Vec3,b:Vec3):Vec3=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const sub=(a:Vec3,b:Vec3):Vec3=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const mul=(p:Vec3,s:number):Vec3=>({x:p.x*s,y:p.y*s,z:p.z*s});
const distance=(a:Vec3,b:Vec3)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const mix=(a:Vec3,b:Vec3,t:number)=>add(mul(a,1-t),mul(b,t));
const finite=(p:Vec3)=>p&&[p.x,p.y,p.z].every(Number.isFinite);

export function validateLockGuides(config:LockGuidesConfig):string[]{
  const errors:string[]=[];
  if(config?.version!==1||config.space!=='headFrame')return ['Unsupported lock-guide version or space'];
  if(!Number.isFinite(config.layerThickness)||config.layerThickness<0)errors.push('layerThickness must be finite and nonnegative');
  for(const key of ['samplesPerSpan','interpolationGuides'] as const)
    if(config[key]!==undefined&&(!Number.isSafeInteger(config[key])||config[key]!<1))errors.push(`${key} must be a positive integer`);
  if(config.hairlineCoverRadius!==undefined&&(!Number.isFinite(config.hairlineCoverRadius)||config.hairlineCoverRadius<0))errors.push('hairlineCoverRadius must be finite and nonnegative');
  if(config.hairlineTuck!==undefined&&(!Number.isFinite(config.hairlineTuck)||config.hairlineTuck<0))errors.push('hairlineTuck must be finite and nonnegative');
  if(!Array.isArray(config.guides)||!config.guides.length)return errors.concat('At least one explicit guide is required');
  const ids=new Set<string>();
  for(const g of config.guides){
    const prefix=g?.id||'<unnamed>';
    if(!g||typeof g.id!=='string'||!g.id.length||ids.has(g.id)){errors.push(`${prefix}: unique nonempty id required`);continue;}
    ids.add(g.id);
    if(!g.root||![g.root.u,g.root.v].every(v=>Number.isFinite(v)&&v>=0&&v<=1))errors.push(`${prefix}: root UV must be in [0,1]`);
    if(!Number.isSafeInteger(g.layer)||g.layer<0)errors.push(`${prefix}: layer must be a nonnegative integer`);
    if(!Array.isArray(g.points)||g.points.length<2||!g.points.every(finite))errors.push(`${prefix}: at least two finite control points required`);
    else if(g.points.some((p,i)=>i>0&&distance(p,g.points[i-1])<1e-8))errors.push(`${prefix}: consecutive coincident points have no tangent`);
    if(!Array.isArray(g.width)||g.width.length!==3||!g.width.every(v=>Number.isFinite(v)&&v>=0)||!(Math.max(...g.width)>0))errors.push(`${prefix}: three nonnegative widths required`);
    if(g.taperStart!==undefined&&!(Number.isFinite(g.taperStart)&&g.taperStart>0&&g.taperStart<1))errors.push(`${prefix}: taperStart must lie strictly between 0 and 1`);
    if(!Number.isFinite(g.thickness)||g.thickness<0||!Number.isFinite(g.strands)||g.strands<0)errors.push(`${prefix}: thickness and strands must be nonnegative`);
    if(!g.tip||!['point','blunt'].includes(g.tip.shape))errors.push(`${prefix}: supported tips are point and blunt; split tips require separate editable branch guides`);
    else if(g.tip.shape==='point'&&g.width?.[2]!==0)errors.push(`${prefix}: a point tip must end at zero width`);
  }
  return errors;
}

/** Centripetal Catmull–Rom. Reflected endpoint handles avoid repeated endpoint knots. */
export function sampleLockGuide(g:LockGuide,samplesPerSpan=4):Vec3[]{
  const controls=g.points,out:Vec3[]=[];
  for(let span=0;span<controls.length-1;span++){
    const b=controls[span],c=controls[span+1];
    const a=span?controls[span-1]:sub(mul(b,2),c);
    const d=span+2<controls.length?controls[span+2]:sub(mul(c,2),b);
    const t0=0,t1=Math.sqrt(distance(a,b)),t2=t1+Math.sqrt(distance(b,c)),t3=t2+Math.sqrt(distance(c,d));
    for(let j=0;j<samplesPerSpan;j++){
      const t=t1+(t2-t1)*j/samplesPerSpan;
      const a1=mix(a,b,(t-t0)/(t1-t0)),a2=mix(b,c,(t-t1)/(t2-t1)),a3=mix(c,d,(t-t2)/(t3-t2));
      const b1=mix(a1,a2,(t-t0)/(t2-t0)),b2=mix(a2,a3,(t-t1)/(t3-t1));
      out.push(mix(b1,b2,(t-t1)/(t2-t1)));
    }
  }
  out.push({...controls.at(-1)!});return out;
}

export function guideWidth(g:LockGuide,t:number):number{
  const c=Math.max(0,Math.min(1,t));
  if(g.taperStart===undefined){
    // Original midpoint knot: kept as written so presets without taperStart compile bit for bit as before.
    const x=c*2,i=x<1?0:1,f=x-i,s=f*f*(3-2*f);
    return g.width[i]*(1-s)+g.width[i+1]*s;
  }
  const k=g.taperStart,i=c<k?0:1,f=i===0?c/k:(c-k)/(1-k),s=f*f*(3-2*f);
  return g.width[i]*(1-s)+g.width[i+1]*s;
}
export function guideArc(points:readonly Vec3[]):number[]{
  const arc=[0];for(let i=1;i<points.length;i++)arc.push(arc[i-1]+distance(points[i-1],points[i]));
  return arc;
}
export function pointOnGuide(points:readonly Vec3[],t:number):Vec3{
  const arc=guideArc(points),target=Math.max(0,Math.min(1,t))*arc.at(-1)!;
  let i=0;while(i<points.length-2&&arc[i+1]<target)i++;
  return mix(points[i],points[i+1],(target-arc[i])/Math.max(arc[i+1]-arc[i],1e-12));
}
export function createLockGuides(preset:HairPresetV2,config:LockGuidesConfig,surface:ScalpSurfaceConfig,head:HeadSdfConfig):CompiledGuideCurve[]{
  const errors=validateLockGuides(config);if(errors.length)throw Error(errors.join('\n'));
  return config.guides.map(g=>{
    const sp=evalScalpSurface(g.root.u,g.root.v,surface),margin=preset.guideGeneration.sdfMargin+g.layer*config.layerThickness;
    const anchor=projectOutsideRealHead(add(sp.position,mul(sp.normal,preset.guideGeneration.rootOffset)),head,margin);
    const delta=sub(anchor,g.points[0]),points=sampleLockGuide(g,config.samplesPerSpan??4).map(p=>add(p,delta));
    let hash=preset.seed>>>0;for(let i=0;i<g.id.length;i++)hash=Math.imul(hash^g.id.charCodeAt(i),16777619)>>>0;
    return {rootUv:{x:g.root.u,y:g.root.v},rootScalpNormal:sp.normal,seed:hash/4294967296,
      targetLength:Math.max(guideArc(points).at(-1)!,preset.ribbonStyle.lengthLayerThreshold),clumpDensity:1,
      rootRadius:g.width[0]/2,parentIndex:-1,points,authoredGuide:g};
  });
}

/** Blend root-relative paths of nearby, length-compatible guides. Squared root distance plus
 * squared arc-length difference uses the same physical units and prevents a long curtain
 * inheriting a short fringe merely because their roots touch. No style/group names participate. */
export function interpolateGuideChildren(children:CompiledGuideCurve[],guides:readonly CompiledGuideCurve[],config:LockGuidesConfig,tipClump:number){
  const authored=guides.filter(g=>g.authoredGuide);
  for(const child of children){
    const parent=guides[child.parentIndex];if(!parent?.authoredGuide)continue;
    const root=child.points[0],arc=guideArc(child.points),total=arc.at(-1)!,parentLength=guideArc(parent.points).at(-1)!;
    const candidates=config.blendSameLayer===true&&!child.isHairlineRow?authored.filter(g=>g.authoredGuide!.layer===parent.authoredGuide!.layer):authored;
    const nearest=candidates.map((g,i)=>({g,i,d:distance(root,g.points[0])**2+(guideArc(g.points).at(-1)!-parentLength)**2})).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,config.interpolationGuides??3);
    const sum=nearest.reduce((s,n)=>s+1/Math.max(n.d,1e-12),0);
    const original=child.points;
    const blended=original.map((_,i)=>{
      const t=arc[i]/Math.max(total,1e-12),fraction=t*Math.min(1,total/Math.max(parentLength,1e-12));
      let p={...root};for(const n of nearest)p=add(p,mul(sub(pointOnGuide(n.g.points,fraction),n.g.points[0]),1/Math.max(n.d,1e-12)/sum));
      const clump=Math.max(0,Math.min(1,tipClump))*t*t*(3-2*t);
      return mix(p,pointOnGuide(parent.points,fraction),clump);
    });
    // Blend directions, not physical lengths. A short neighbouring guide must not
    // shrink a long child's (or fine hairline row's) authored segment budget.
    const points:Vec3[]=[{...root}];
    for(let i=1;i<blended.length;i++){
      let direction=sub(blended[i],blended[i-1]),length=Math.hypot(direction.x,direction.y,direction.z);
      if(length<1e-12){
        direction=sub(parent.points.at(-1)!,parent.points.at(-2)!);length=Math.hypot(direction.x,direction.y,direction.z);
      }
      const rest=distance(original[i],original[i-1]);
      if(length<1e-12){direction=sub(original[i],original[i-1]);length=rest;}
      points.push(add(points[i-1],mul(direction,rest/Math.max(length,1e-12))));
    }
    child.points=points;
    child.authoredGuide=parent.authoredGuide;
  }
}

/** Fine hairline rows keep their own roots, lengths and widths. Only their path changes;
 * the legacy arc-sink shaper is bypassed and their tips are not merged into a parent. */
export function interpolateHairlineRows(guides:CompiledGuideCurve[],config:LockGuidesConfig,surface?:ScalpSurfaceConfig){
  if(!config.interpolateHairline)return;
  dropCoveredHairlineRows(guides,config,surface);
  const authored=guides.map((g,i)=>({g,i})).filter(n=>n.g.authoredGuide);
  for(const row of guides.filter(g=>g.isHairlineRow)){
    const root=row.points[0],length=guideArc(row.points).at(-1)!;
    const nearest=authored.map(n=>({...n,d:distance(root,n.g.points[0])**2+(guideArc(n.g.points).at(-1)!-length)**2})).sort((a,b)=>a.d-b.d||a.i-b.i)[0];
    const parent=row.parentIndex;row.parentIndex=nearest.i;
    interpolateGuideChildren([row],guides,config,0);
    // Tuck: the guide is chosen with the row's own length above, then the row is cut where its path passes
    // under the guide's root (plus the overlap), keeping its point count and taper. targetLength is unchanged,
    // so layer, width and child counts do not move with it.
    if((config.hairlineTuck??0)>0)row.points=tuckRow(row.points,nearest.g.points[0],config.hairlineTuck!);
    row.parentIndex=parent;row.authoredGuide=undefined;row.usesGuidePath=true;
  }
}

/** Resample a row to end at the arc where it passes closest to `anchor`, plus `overlap` (never longer than it is). */
export function tuckRow(points:Vec3[],anchor:Vec3,overlap:number):Vec3[]{
  const arc=guideArc(points),total=arc.at(-1)!;
  // Closest approach over the segments (not just the controls), as an arc position.
  let bestD=Infinity,bestArc=0;
  for(let i=1;i<points.length;i++){
    const ab=sub(points[i],points[i-1]),l2=ab.x*ab.x+ab.y*ab.y+ab.z*ab.z,ap=sub(anchor,points[i-1]);
    const t=l2>1e-24?Math.max(0,Math.min(1,(ap.x*ab.x+ap.y*ab.y+ap.z*ab.z)/l2)):0;
    const d=distance(add(points[i-1],mul(ab,t)),anchor);
    if(d<bestD){bestD=d;bestArc=arc[i-1]+t*(arc[i]-arc[i-1]);}
  }
  const length=Math.min(total,bestArc+overlap);
  if(length>=total-1e-12)return points;
  return points.map((_,k)=>pointOnGuide(points,length*k/(points.length-1)/Math.max(total,1e-12)));
}

/** Remove (in place) hairline rows rooted within hairlineCoverRadius of an authored guide root, measured on the scalp. */
export function dropCoveredHairlineRows(guides:CompiledGuideCurve[],config:LockGuidesConfig,surface?:ScalpSurfaceConfig){
  const radius=config.hairlineCoverRadius??0;
  if(!(radius>0))return;
  if(!surface)throw Error('hairlineCoverRadius needs the scalp surface');
  const roots=guides.filter(g=>g.authoredGuide).map(g=>evalScalpSurface(g.authoredGuide!.root.u,g.authoredGuide!.root.v,surface).position);
  for(let i=guides.length-1;i>=0;i--){
    const g=guides[i];if(!g.isHairlineRow)continue;
    const p=evalScalpSurface(g.rootUv.x,g.rootUv.y,surface).position;
    if(roots.some(r=>distance(r,p)<radius))guides.splice(i,1);
  }
}
