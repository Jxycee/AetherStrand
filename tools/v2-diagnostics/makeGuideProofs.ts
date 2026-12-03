// Hand-authored path proofs. These are separate profiles, not accepted replacements.
import fs from 'node:fs';
import {evalScalpSurface} from '../../src/v2/scalpFields';
import type {LockGuide} from '../../src/v2/lockGuides';
import {audit} from './collisionAudit';
import {stringifyAuthoringPreset} from './presetJson';
const output=process.argv[2]??'work/guide-authoring/proofs';fs.mkdirSync(output,{recursive:true});
for(const style of ['undercutLocks','nobleHime']){
  const p=JSON.parse(fs.readFileSync(`unity-plugin/com.aetherstrand.sculptedhair/Presets/V2/${style}V2Preset.json`,'utf8'));
  const surface=p.scalpSurface;
  const at=(u:number,v:number,height:number)=>{const s=evalScalpSurface(u,v,surface);return {x:s.position.x+s.normal.x*height,y:s.position.y+s.normal.y*height,z:s.position.z+s.normal.z*height};};
  const make=(id:string,u:number,v:number,points:LockGuide['points'],width:LockGuide['width'],layer:number,zone:string):LockGuide=>({id,zone,root:{u,v},points,width,layer,thickness:p.ribbonStyle.archRatio,tip:{shape:'point'},strands:1});
  const guides:LockGuide[]=[];
  if(style==='undercutLocks'){
    for(const [i,u] of [.32,.41,.5,.59,.68].entries()){
      const v=.58+(i%2)*.025;
      guides.push(make(`front_${i}`,u,v,[at(u,v,0),at(u,v+.08,.045),at(u,v+.16,.065),at(u-.025,v+.24,.04),at(u-.04,v+.28+(i%2)*.025,.012)],[.115,.155,0],2,'fringe'));
    }
    for(const [i,u] of [.015,.13,.25,.75,.87].entries()){
      const v=.85-(i%2)*.035,end=.52+(i%3)*.045;
      guides.push(make(`crown_${i}`,u,v,[at(u,v,0),at(u,v-.08,.045),at(u+.025,v-.17,.04),at(u+.04,end+.07,.025),at(u+.05,end,.012)],[.13,.17,0],1,'crown'));
    }
  }else{
    for(const [i,u] of [.03,.16,.25,.34,.66,.75,.84,.97].entries()){
      const v=.84-(i%2)*.035,a=at(u,v,0),b=at(u,.6,.03),c=at(u,.32,.04),back=u<.25||u>.75;
      const side=Math.sign(c.x)||1,tipY=-.56+(i%3)*.018;
      const d={x:side*(back?.26:.29),y:-.12,z:back?-.52:.27};
      const e={x:d.x,y:tipY,z:back?-.55:.28};
      guides.push(make(`curtain_${i}`,u,v,[a,b,c,d,e],[.11,.14,0],i%2,'back'));
    }
    for(const [i,u] of [.45,.55].entries()){
      guides.push(make(`fringe_${i}`,u,.74,[at(u,.74,0),at(u,.66,.025),at(u,.55,.03),at(u,.47,.035),at(u,.43+i*.012,.04)],[.12,.14,0],2,'fringe'));
    }
  }
  p.useLockGuides=true;p.lockGuides={version:1,space:'headFrame',layerThickness:.004,samplesPerSpan:4,interpolationGuides:3,guides};
  p.presetId=`guide_proof_${style}`;
  p.displayName=`Guide path proof: ${style}`;
  p.description='Hand-authored ten-guide compiler proof. Separate experimental profile; not an accepted hairstyle replacement.';
  fs.writeFileSync(`${output}/${style}.json`,stringifyAuthoringPreset(p));
  const report=audit(p);fs.writeFileSync(`${output}/${style}-audit.json`,JSON.stringify(report,null,2)+'\n');
  console.log(style,{guides:guides.length,vertices:report.vertices,inside:report.inside,pushShare:report.pushedShare,bishop:report.stats.maxBishopNormalStepDeg});
}
