// Read-only instrumentation of the production compiler and frozen scorer geometry.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { compileHairPresetV2, type HairPresetV2, type CompiledGuideCurve } from '../../src/v2/universalCompiler';
import { defaultWebBustHeadSdf, evalHeadSdfDistance } from '../../src/v2/headSdf';
import { fitMeshToHead, pushOutOfHead, webToHead, type Vec3 } from '../scorer/head';
import { loadHead } from '../scorer/raster';

export const presetDir = 'unity-plugin/com.aetherstrand.sculptedhair/Presets/V2';
export const styles = [...JSON.parse(fs.readFileSync('tools/scorer/styles.json','utf8')).styles,
  {name:'undercutLocks', preset:`${presetDir}/undercutLocksV2Preset.json`, reference:'tools/hair-blocks/refs/undercut-fade_tobin_views.json'}];
export const loadAuditHead = () => loadHead('tools/scorer/heads/tobin_rest.obj','tools/scorer/heads/tobin_render.bin');
export const quantile = (values:number[], q:number) => {
  if (!values.length) return null;
  const s = values.slice().sort((a,b)=>a-b), x=(s.length-1)*q, i=Math.floor(x);
  return s[i]+(s[Math.min(i+1,s.length-1)]-s[i])*(x-i);
};
type Group = {count:number; within3mm:number; inside:number; compilerClear:number; pushedCompilerClear:number; depths:number[]};
const group = ():Group => ({count:0,within3mm:0,inside:0,compilerClear:0,pushedCompilerClear:0,depths:[]});

// Mutually exclusive anatomical reporting bands, normalized by measured head landmarks.
// These labels never enter compilation, scoring, or baking.
function region(p:Vec3, head:ReturnType<typeof loadAuditHead>) {
  const {fit,landmarks:lm}=head, y=(p[1]-fit.chinY)/fit.height;
  const z=(p[2]-fit.offset[2])/fit.depth, x=Math.abs(p[0]-fit.offset[0])/fit.width;
  const earBottom=Math.min(lm.lobeA[1],lm.lobeB[1]), earTop=Math.max(lm.topA[1],lm.topB[1]);
  if(p[1]>=earBottom && p[1]<=earTop && x>0.42 && Math.abs(z)<0.31) return 'ears';
  if(y<0.22) return 'neck';
  if(y<0.55 && z<0) return 'nape';
  if(y<0.68 && z>=0) return 'face';
  return 'cranium';
}
export function audit(preset:HairPresetV2, head=loadAuditHead()) {
  const emitted:CompiledGuideCurve[]=[];
  const frameRuns:any[]=[];
  const c=compileHairPresetV2(preset,(g,frames)=>{if(g.points.length>=2){emitted.push(g);frameRuns.push(frames);}});
  const original=c.mesh.positions.slice();
  const children=new Set(c.children), inner=new Set(c.innerMass);
  const kindOf=(g:CompiledGuideCurve)=>inner.has(g)?'inner mass':children.has(g)?'child':g.isShortLock?'lock':g.targetLength<preset.ribbonStyle.lengthLayerThreshold?'fade':'main guide';
  let worstBishop:any=null;
  for(let ci=0;ci<emitted.length;ci++)for(let i=1;i<frameRuns[ci].length;i++){
    const a=frameRuns[ci][i-1].normal,b=frameRuns[ci][i].normal,angle=Math.acos(Math.max(-1,Math.min(1,a.x*b.x+a.y*b.y+a.z*b.z)))*180/Math.PI;
    if(!worstBishop||angle>worstBishop.degrees){const g=emitted[ci],p=g.points[i];worstBishop={degrees:angle,card:ci,kind:kindOf(g),point:i,rootUv:g.rootUv,region:region(head.surface.closest(webToHead(head.fit,[p.x,p.y,p.z]))!.point,head),points:[g.points[i-1],p],normals:[a,b]};}
  }
  const vertexCards=new Int32Array(c.mesh.vertexCount).fill(-1);
  let last=-1, card=-1;
  for(let i=0;i<c.mesh.indices.length;i+=3){
    const tri=Array.from(c.mesh.indices.subarray(i,i+3));
    if(Math.min(...tri)>last)card++;
    last=Math.max(last,...tri); for(const v of tri)vertexCards[v]=card;
  }
  assert.equal(card+1,emitted.length);
  fitMeshToHead(c.mesh,head.fit);
  const cfg = preset.useCustomHeadSdf===false?defaultWebBustHeadSdf():preset.headSdf??defaultWebBustHeadSdf();
  const resolved = {...cfg, ...(preset.useCustomRealHead!==false && preset.realHead ? {realHead:preset.realHead} : {})};
  const groups:Record<string,Group>={'all':group()};
  for(const k of ['main guide','fade','lock','child','inner mass']){
    groups[`kind:${k}`]=group();for(const r of ['cranium','ears','nape','neck','face'])groups[`${k}/${r}`]=group();
  }
  for(const r of ['cranium','ears','nape','neck','face'])groups[`region:${r}`]=group();
  const examples:any[]=[];
  for(let v=0;v<c.mesh.vertexCount;v++){
    assert.ok(vertexCards[v]>=0);
    const g=emitted[vertexCards[v]], parent=c.guides[g.parentIndex];
    const kind=kindOf(g);
    const detail=children.has(g)&&parent?.isShortLock?'lock child':kind;
    const p=Array.from(c.mesh.positions.subarray(v*3,v*3+3)) as Vec3;
    const hit=head.surface.closest(p); assert.ok(hit);
    const d=hit.signedDistance, bounded=head.surface.isNear(p,0.02), near=head.surface.isNear(p,0.023)&&d<0.003;
    const clear=evalHeadSdfDistance({x:original[v*3],y:original[v*3+1],z:original[v*3+2]},resolved)>=preset.guideGeneration.sdfMargin;
    const r=region(hit.point,head);
    if(bounded&&d<0&&examples.length<5)examples.push({vertex:v,kind,region:r,p,headDistance:d,presetPoint:Array.from(original.subarray(v*3,v*3+3)),compilerDistance:evalHeadSdfDistance({x:original[v*3],y:original[v*3+1],z:original[v*3+2]},resolved)});
    for(const key of new Set(['all',`kind:${kind}`,`region:${r}`,`${kind}/${r}`,`detail:${detail}`])){
      const t=groups[key]??=group();t.count++;t.within3mm+=+near;t.inside+=+(bounded&&d<0);t.compilerClear+=+clear;t.pushedCompilerClear+=+(near&&clear);
      if(bounded&&d<0)t.depths.push(d*1000);
    }
  }
  const push=pushOutOfHead(head.surface,c.mesh.positions,0.003);
  assert.equal(push.distances.length,groups.all.within3mm);
  return {seed:preset.seed,vertices:c.mesh.vertexCount,inside:groups.all.inside,pushedShare:push.distances.length/c.mesh.vertexCount,pushP95mm:(quantile(push.distances,.95)??0)*1000,
    stats:c.stats,worstBishop,examples,groups:Object.fromEntries(Object.entries(groups).map(([key,{depths,...g}])=>[key,{...g,depthMm:{min:quantile(depths,0),p05:quantile(depths,.05),p50:quantile(depths,.5),p95:quantile(depths,.95)}}]))};
}
export function auditMarkdown(report:any) {
  const lines=['| Preset | Seed | Group | Vertices | <3 mm (push) | Inside | Compiler clear | Pushed + compiler clear | Inside min / p05 / p50 / p95 mm |','|---|---:|---|---:|---:|---:|---:|---:|---|'];
  for(const [name,seeds] of Object.entries(report.cases) as any) for(const s of seeds) for(const [key,g] of Object.entries(s.groups) as any) {
    lines.push(`| ${name} | ${s.seed} | ${key} | ${g.count} | ${g.within3mm} | ${g.inside} | ${g.compilerClear} | ${g.pushedCompilerClear} | ${Object.values(g.depthMm).map((v:any)=>v===null?'—':v.toFixed(3)).join(' / ')} |`);
  }return lines.join('\n');
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const out=process.argv[2]??'work/guide-m1/audit-before.json', head=loadAuditHead();
  const cases=Object.fromEntries(styles.map(style=>{
    const baseline=process.argv.includes('--before');
    const preset=JSON.parse(fs.readFileSync(baseline?`work/guide-m1/compatibility/${path.basename(style.preset)}`:style.preset,'utf8'));
    const seeds=[0,1,2].map(offset=>{const result=audit({...preset,seed:preset.seed+offset},head);console.log(style.name,result.seed,result.vertices,result.inside,result.pushedShare);return result;});
    return [style.name,seeds];
  }));
  fs.mkdirSync(path.dirname(out),{recursive:true});const report={fit:head.fit,method:'Before scorer push; signed closest-feature distance. Anatomical bands are reporting only. Compiler clear means >= sdfMargin.',cases};
  fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');fs.writeFileSync(out.replace(/\.json$/,'.md'),auditMarkdown(report)+'\n');
}
