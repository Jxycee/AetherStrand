import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CardLayerId} from '../../src/v2/meshSchema';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import {sampleLockGuide,validateLockGuides} from '../../src/v2/lockGuides';
import {audit} from './collisionAudit';
import {guideFootprint} from './guideFootprint';
const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('Usage: validateLockGuides preset.json report.json');
const p=JSON.parse(fs.readFileSync(input,'utf8')),errors=validateLockGuides(p.lockGuides),guides:any[]=[],emitted:any[]=[];
if(p.useLockGuides===false||!p.lockGuides)throw Error('Enable lock guides for this validation report');
if(errors.length)throw Error(errors.join('\n'));
const scale=p.realHead?.scale??{x:0.34,y:0.34,z:0.34};
const toMm=(dx:number,dy:number,dz:number)=>Math.hypot(dx*scale.x,dy*scale.y,dz*scale.z)*1000;
const compiled=compileHairPresetV2(p,(g,f)=>{
  emitted.push(g);
  if(!g.authoredGuide||g.parentIndex>=0)return;
  const source=sampleLockGuide(g.authoredGuide,p.lockGuides.samplesPerSpan??4),delta={x:g.points[0].x-source[0].x,y:g.points[0].y-source[0].y,z:g.points[0].z-source[0].z};
  const rootDisplacement=Math.hypot(delta.x,delta.y,delta.z);
  const rootDisplacementMm=toMm(delta.x,delta.y,delta.z);
  let maxDisplacement=0,maxPathDisplacement=0,maxFrameTurn=0,maxPathTurn=0;
  const angle=(a:any,b:any)=>Math.acos(Math.max(-1,Math.min(1,(a.x*b.x+a.y*b.y+a.z*b.z)/Math.hypot(a.x,a.y,a.z)/Math.hypot(b.x,b.y,b.z))))*180/Math.PI;
  for(let i=0;i<g.points.length;i++){
    const q=g.points[i],s=source[i];
    maxDisplacement=Math.max(maxDisplacement,Math.hypot(q.x-s.x-delta.x,q.y-s.y-delta.y,q.z-s.z-delta.z));
    maxPathDisplacement=Math.max(maxPathDisplacement,Math.hypot(q.x-s.x,q.y-s.y,q.z-s.z));
    if(i)maxFrameTurn=Math.max(maxFrameTurn,angle(f[i-1].normal,f[i].normal));
    if(i>0&&i<g.points.length-1){const a=g.points[i-1],b=g.points[i+1];maxPathTurn=Math.max(maxPathTurn,angle({x:q.x-a.x,y:q.y-a.y,z:q.z-a.z},{x:b.x-q.x,y:b.y-q.y,z:b.z-q.z}));}
  }
  const qTip=g.points[g.points.length-1],sTip=source[source.length-1];
  const tipDisplacement=Math.hypot(qTip.x-sTip.x,qTip.y-sTip.y,qTip.z-sTip.z);
  const tipDisplacementMm=toMm(qTip.x-sTip.x,qTip.y-sTip.y,qTip.z-sTip.z);
  guides.push({id:g.authoredGuide.id,layer:g.authoredGuide.layer,root:g.rootUv,width:g.authoredGuide.width,tip:g.authoredGuide.tip,
    rootDisplacement,rootDisplacementMm,maxDisplacement,maxPathDisplacement,tipDisplacement,tipDisplacementMm,maxFrameTurn,maxPathTurn});
});
const triangleCount=compiled.mesh.indices.length/3;
assert.equal(triangleCount,compiled.stats.triangleCount,'compiled triangleCount mismatch');
const vertexCount=compiled.mesh.vertexCount;
assert.equal(vertexCount,compiled.stats.vertexCount,'compiled vertexCount mismatch');
const cardCount=emitted.length;
const layerNames:Record<number,string>={[CardLayerId.InnerMass]:'InnerMass',[CardLayerId.MainLocks]:'MainLocks',[CardLayerId.EdgeCards]:'EdgeCards',[CardLayerId.StrandCards]:'StrandCards',[CardLayerId.FadeCaps]:'FadeCaps'};
const layerCounts:Record<string,{cards:number;triangles:number}>={
  InnerMass:{cards:0,triangles:0},MainLocks:{cards:0,triangles:0},EdgeCards:{cards:0,triangles:0},StrandCards:{cards:0,triangles:0},FadeCaps:{cards:0,triangles:0}
};
let lastVertex=-1;
for(let i=0;i<compiled.mesh.indices.length;i+=3){
  const i0=compiled.mesh.indices[i],i1=compiled.mesh.indices[i+1],i2=compiled.mesh.indices[i+2];
  const lid=Math.round(compiled.mesh.uv3[i0*4+3]);
  const lname=layerNames[lid]??`Layer${lid}`;
  if(!layerCounts[lname])layerCounts[lname]={cards:0,triangles:0};
  layerCounts[lname].triangles++;
  if(Math.min(i0,i1,i2)>lastVertex)layerCounts[lname].cards++;
  lastVertex=Math.max(lastVertex,i0,i1,i2);
}
const compiledStats={triangleCount,vertexCount,cardCount,layerCounts};
const collision=audit(p),footprint=guideFootprint(p,compiled.mesh,emitted),report={input,errors,compiled:compiledStats,guides,footprint,collision};
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({
  input,
  guides:guides.length,
  triangleCount,
  vertexCount,
  cardCount,
  layerCounts,
  maxGuidePathTurn:Math.max(...guides.map(g=>g.maxPathTurn)),
  maxGuideFrameTurn:Math.max(...guides.map(g=>g.maxFrameTurn)),
  maxGuideDisplacement:Math.max(...guides.map(g=>g.maxDisplacement)),
  maxRootDisplacement:Math.max(...guides.map(g=>g.rootDisplacement)),
  maxRootDisplacementMm:Math.max(...guides.map(g=>g.rootDisplacementMm)),
  maxPathDisplacement:Math.max(...guides.map(g=>g.maxPathDisplacement)),
  maxTipDisplacement:Math.max(...guides.map(g=>g.tipDisplacement)),
  maxTipDisplacementMm:Math.max(...guides.map(g=>g.tipDisplacementMm)),
  rawInside:collision.inside,
  pushShare:collision.pushedShare,
  footprint:{samples:footprint.samples,covered:footprint.covered,uncovered:footprint.uncovered,unknown:footprint.unknown},
}));
