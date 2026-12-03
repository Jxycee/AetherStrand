import fs from 'node:fs';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import {sampleLockGuide,validateLockGuides} from '../../src/v2/lockGuides';
import {audit} from './collisionAudit';
import {guideFootprint} from './guideFootprint';
const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('Usage: validateLockGuides preset.json report.json');
const p=JSON.parse(fs.readFileSync(input,'utf8')),errors=validateLockGuides(p.lockGuides),guides:any[]=[],emitted:any[]=[];
if(p.useLockGuides===false||!p.lockGuides)throw Error('Enable lock guides for this validation report');
if(errors.length)throw Error(errors.join('\n'));
const compiled=compileHairPresetV2(p,(g,f)=>{
  emitted.push(g);
  if(!g.authoredGuide||g.parentIndex>=0)return;
  const source=sampleLockGuide(g.authoredGuide,p.lockGuides.samplesPerSpan??4),delta={x:g.points[0].x-source[0].x,y:g.points[0].y-source[0].y,z:g.points[0].z-source[0].z};
  let maxDisplacement=0,maxFrameTurn=0,maxPathTurn=0;
  const angle=(a:any,b:any)=>Math.acos(Math.max(-1,Math.min(1,(a.x*b.x+a.y*b.y+a.z*b.z)/Math.hypot(a.x,a.y,a.z)/Math.hypot(b.x,b.y,b.z))))*180/Math.PI;
  for(let i=0;i<g.points.length;i++){
    const q=g.points[i],s=source[i];maxDisplacement=Math.max(maxDisplacement,Math.hypot(q.x-s.x-delta.x,q.y-s.y-delta.y,q.z-s.z-delta.z));
    if(i)maxFrameTurn=Math.max(maxFrameTurn,angle(f[i-1].normal,f[i].normal));
    if(i>0&&i<g.points.length-1){const a=g.points[i-1],b=g.points[i+1];maxPathTurn=Math.max(maxPathTurn,angle({x:q.x-a.x,y:q.y-a.y,z:q.z-a.z},{x:b.x-q.x,y:b.y-q.y,z:b.z-q.z}));}
  }
  guides.push({id:g.authoredGuide.id,layer:g.authoredGuide.layer,root:g.rootUv,width:g.authoredGuide.width,tip:g.authoredGuide.tip,maxDisplacement,maxFrameTurn,maxPathTurn});
});
const collision=audit(p),footprint=guideFootprint(p,compiled.mesh,emitted),report={input,errors,guides,footprint,collision};fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({input,guides:guides.length,maxGuidePathTurn:Math.max(...guides.map(g=>g.maxPathTurn)),maxGuideFrameTurn:Math.max(...guides.map(g=>g.maxFrameTurn)),maxGuideDisplacement:Math.max(...guides.map(g=>g.maxDisplacement)),rawInside:collision.inside,pushShare:collision.pushedShare,footprint:{samples:footprint.samples,covered:footprint.covered,uncovered:footprint.uncovered,unknown:footprint.unknown}}));
