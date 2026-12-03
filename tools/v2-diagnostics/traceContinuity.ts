// Geometry evidence for the frame guard. No guard changes or smoothing to hide a bad path.
import fs from 'node:fs';
import path from 'node:path';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
const input=process.argv[2], output=process.argv[3];
if(!input||!output)throw Error('Usage: traceContinuity preset.json report.json');
const preset=JSON.parse(fs.readFileSync(input,'utf8'));
const offset=Number(process.argv[4]??0);if(!Number.isSafeInteger(offset))throw Error('Seed offset must be an integer');
preset.seed+=offset;
const angle=(a:{x:number,y:number,z:number},b:typeof a)=>Math.acos(Math.max(-1,Math.min(1,(a.x*b.x+a.y*b.y+a.z*b.z)/Math.hypot(a.x,a.y,a.z)/Math.hypot(b.x,b.y,b.z))))*180/Math.PI;
const sub=(a:{x:number,y:number,z:number},b:typeof a)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
let worst:any=null, count=0;
const c=compileHairPresetV2(preset,(g,f)=>{
  for(let i=1;i<f.length;i++){
    const degrees=angle(f[i-1].normal,f[i].normal);
    if(!worst||degrees>worst.degrees){
      worst={degrees,normalTurn:degrees,tangentTurn:angle(f[i-1].tangent,f[i].tangent),card:count,root:g.rootUv,parent:g.parentIndex,shortLock:g.isShortLock??false,point:i,
        neighborhood:g.points.slice(Math.max(0,i-3),i+4),frames:f.slice(Math.max(0,i-3),i+4),
        segmentTurns:g.points.slice(1,-1).map((p,j)=>angle(sub(p,g.points[j]),sub(g.points[j+2],p)))};
    }
  }count++;
});
const report={input,seed:preset.seed,stats:c.stats,worst};
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({input,degrees:worst.degrees,tangentTurn:worst.tangentTurn,maxPolylineTurn:Math.max(...worst.segmentTurns),point:worst.point,root:worst.root}));
