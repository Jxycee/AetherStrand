// Diagnostic only: use frozen registration as-is and report its drawing-landmark residuals.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createContext,prepareReferences} from '../scorer/evaluate';
import {compileHairPresetV2} from '../../src/v2/universalCompiler';
import {loadRefSheet} from '../preview/outline';
import {encodePng} from '../cards/png';
import {guideStrokeCamera} from './guideStrokeCamera';
import {projectStrokePoint} from './guideStrokeFit';

const [presetFile,sidecar,out]=process.argv.slice(2);
if(!presetFile||!sidecar||!out)throw Error('Usage: inspectGuideStrokes <preset.json> <reference-sidecar.json> <new-output-dir> [comma-separated-guide-ids]');
if(fs.existsSync(out))throw Error('Choose a fresh output folder');
const digest=(p:string)=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const context=createContext(),references=prepareReferences(context,sidecar),{sheet,img}=loadRefSheet(sidecar);
const preset=JSON.parse(fs.readFileSync(presetFile,'utf8')),compiled=compileHairPresetV2(preset);
const keys:Record<string,string>={front:'front','34':'3q',side:'left',back:'back'};
const selected=process.argv[5]?.split(',')??['back_3','back_4','crown_bridge_3'];
if(selected.some(id=>!compiled.guides.some(g=>g.authoredGuide?.id===id)))throw Error('Unknown requested guide id');
const colors=[[0,235,255],[255,189,55],[233,110,255],[150,255,100]];
fs.mkdirSync(out,{recursive:true});
const views=references.map(reference=>{
  const {view,fit}=reference,ref=sheet.views[keys[view.name]],[cx,cy,w,h]=ref.crop;
  const camera=guideStrokeCamera(context.head.fit,context.head.headToWorld,view,fit,ref.mirror?w:undefined);
  const rgba=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const source=((y+cy)*img.w+x+cx)*3;rgba.set([img.rgb[source],img.rgb[source+1],img.rgb[source+2],255],(y*w+x)*4);
  }
  const put=(x:number,y:number,color:number[])=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<w&&y<h)rgba.set([...color,255],(y*w+x)*4);};
  const line=(a:number[],b:number[],color:number[])=>{const steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1]));for(let i=0;i<=steps;i++){const t=steps?i/steps:0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)put(a[0]*(1-t)+b[0]*t+dx,a[1]*(1-t)+b[1]*t+dy,color);}};
  const guides=compiled.guides.filter(g=>g.authoredGuide&&selected.includes(g.authoredGuide.id)).map(g=>{
    const color=colors[selected.indexOf(g.authoredGuide!.id)%colors.length],pixels=g.points.map(p=>projectStrokePoint(p,camera));
    for(let i=1;i<pixels.length;i++)line(pixels[i-1],pixels[i],color);
    const p=pixels[0];line([p[0]-5,p[1]],[p[0]+5,p[1]],color);line([p[0],p[1]-5],[p[0],p[1]+5],color);
    return {id:g.authoredGuide!.id,color,rootUv:g.authoredGuide!.root,pixels,canonicalPoints:g.points};
  });
  const landmarks=Object.entries(ref.landmarks).map(([name,p])=>{
    let renderName=name;if(ref.mirror&&/[LR]$/.test(name))renderName=name.slice(0,-1)+(name.endsWith('L')?'R':'L');
    const measured:Record<string,{x:number;y:number}>=view.landmarks;
    const q=measured[renderName],x=ref.mirror?w-p[0]:p[0];
    if(!q)throw Error(`${view.name}: missing landmark ${renderName}`);
    const predicted=[(q.x-fit.tx)/fit.s,(q.y-fit.ty)/fit.s];if(ref.mirror)predicted[0]=w-predicted[0];
    line([p[0]-3,p[1]-3],[p[0]+3,p[1]+3],[100,255,100]);line([p[0]-3,p[1]+3],[p[0]+3,p[1]-3],[100,255,100]);
    line([p[0],p[1]],predicted,[255,70,70]);
    return {name,observedCrop:p,predictedCrop:predicted,errorCropPx:Math.hypot(q.x-fit.tx-fit.s*x,q.y-fit.ty-fit.s*p[1])/fit.s};
  });
  fs.writeFileSync(path.join(out,view.name+'-guides.png'),encodePng(rgba,w,h,3));
  return {view:view.name,crop:ref.crop,mirror:!!ref.mirror,registration:fit,camera,landmarks,
    landmarkRmsCropPx:Math.sqrt(landmarks.reduce((s,p)=>s+p.errorCropPx**2,0)/landmarks.length),guides};
});
const report={presetFile,presetSha256:digest(presetFile),referenceSidecar:sidecar,sidecarSha256:digest(sidecar),
  note:'Frozen scorer registration reused without hair alignment or camera edits. Landmark residuals are in-sample drawing-fit diagnostics, not independent anatomical validation or Check A. Colored paths are existing compiled guides, not accepted reference strokes.',views};
fs.writeFileSync(path.join(out,'cameras-and-guides.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(views.map(v=>({view:v.view,landmarkRmsCropPx:v.landmarkRmsCropPx,guides:v.guides.map(g=>g.id)}))));
