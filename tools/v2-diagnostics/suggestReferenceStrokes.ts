import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createContext,prepareReferences} from '../scorer/evaluate';
import {loadRefSheet} from '../preview/outline';
import {encodePng} from '../cards/png';
import {traceReferenceStroke,traceReferenceStrokeAlternatives} from './strokeStreamlines';
import {referenceStrokeField} from './referenceStrokeField';
import {tipsOf} from '../scorer/terms';
import {readFlowRegions} from '../scorer/flow';

const [sidecar,out]=process.argv.slice(2);if(!sidecar||!out)throw Error('Usage: suggestReferenceStrokes <reference.json> <fresh-output-dir>');
if(fs.existsSync(out))throw Error('Choose a fresh output folder');
const both=process.argv.includes('--both-directions');
const context=createContext(),refs=prepareReferences(context,sidecar),{sheet,img}=loadRefSheet(sidecar),keys:Record<string,string>={front:'front',side:'left',back:'back'};
const regions=process.argv.includes('--boundary-seeds')?readFlowRegions(sidecar):undefined;
fs.mkdirSync(out,{recursive:true});const views=[];
for(const ref of refs){
  if(ref.view.name==='34')continue; // reserved view is not part of suggestion/fit intake
  const image=process.argv.includes('--masked-field')?referenceStrokeField(ref.features.image):ref.features.image;
  const crop=sheet.views[keys[ref.view.name]],rgba=new Uint8Array(image.width*image.height*4);
  for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
    const xx=crop.crop[0]+(crop.mirror?image.width-1-x:x),i=((crop.crop[1]+y)*img.w+xx)*3;
    rgba.set([img.rgb[i],img.rgb[i+1],img.rgb[i+2],255],(y*image.width+x)*4);
  }
  const put=(x:number,y:number,c:number[])=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<image.width&&y<image.height)rgba.set([...c,255],(y*image.width+x)*4);};
  const seedMask=process.argv.includes('--main-zone-tips')&&image.flowZones
    ?Uint8Array.from(image.mask,(v,i)=>Number(v&&image.flowZones![i]<3)):image.mask;
  const tips=process.argv.includes('--main-zone-tips')?tipsOf({...image,mask:seedMask}):ref.features.tips;
  const seeds=process.argv.includes('--boundary-seeds')
    ?(regions?.[keys[ref.view.name]]?.lockLowerBoundary??[]).map((p,i)=>({id:`${ref.view.name}_boundary_${i}`,position:[crop.mirror?image.width-p[0]:p[0],p[1]] as [number,number],seedRadiusPx:1,provenance:'existing manually traced main-lock/fade boundary vertex; not an extracted tip'}))
    :tips.map((tip,i)=>({id:`${ref.view.name}_tip_${i}`,position:[tip.x,tip.y] as [number,number],seedRadiusPx:tip.width*image.unit/2,provenance:'extracted contour tip',tip}));
  const suggestions=seeds.map(seed=>{
    // Half the measured lock width is the seed search radius; one native pixel is
    // integration resolution. Grid area bounds runtime without capping style length.
    const options={stepPx:1,seedRadiusPx:seed.seedRadiusPx,maxSteps:image.width*image.height};
    const trace=traceReferenceStroke(image,seed.position,[image.centerX,image.earY],options);
    const alternatives=both?traceReferenceStrokeAlternatives(image,seed.position,[image.centerX,image.earY],options):undefined;
    if(alternatives)for(const a of alternatives)for(const p of a.points)put(p[0],p[1],a.orientation==='toward-hint'?[40,235,235]:[233,110,255]);
    else for(const p of trace.points)put(p[0],p[1],[40,235,235]);
    for(let d=-3;d<=3;d++){put(seed.position[0]+d,seed.position[1],[255,160,50]);put(seed.position[0],seed.position[1]+d,[255,160,50]);}
    return {...seed,crossViewId:null,rootKnown:false,options,...trace,...(alternatives?{alternatives,selectedAlternative:null}:{}),
      note:'Unreviewed tip-to-interior axial-flow suggestion. No corresponding 3D control or hidden root is inferred.'};
  });
  const excludedWeightPixels=image.flowZones?image.flowZones.reduce((n,z,i)=>n+Number(z>=3&&(image.flowWeights??image.clarity)[i]>0),0):0;
  const tracedExcludedPoints=image.flowZones?suggestions.reduce((n,s)=>n+(s.alternatives??[s]).reduce((m,a)=>m+a.points.filter(([x,y])=>image.flowZones![Math.round(y)*image.width+Math.round(x)]>=3).length,0),0):0;
  views.push({view:ref.view.name,coordinates:crop.mirror?'mirrored crop pixels':'native crop pixels',unitPx:image.unit,detailSupported:ref.features.detail,excludedWeightPixels,tracedExcludedPoints,suggestions});
  fs.writeFileSync(path.join(out,ref.view.name+'-suggestions.png'),encodePng(rgba,image.width,image.height,3));
}
const result={source:sidecar,sourceSha256:crypto.createHash('sha256').update(fs.readFileSync(sidecar)).digest('hex'),reservedView:'34',
  axialSigns:both?'both transported signs, neither identified as an observed root; review selects any use':'historical anatomical hint only',
  field:process.argv.includes('--masked-field')?'separate normalized-mask authoring tensor':'unchanged frozen reference tensor',
  seedBoundary:process.argv.includes('--boundary-seeds')?'vertices of the existing manually traced main-lock/fade boundary; not extracted tips':process.argv.includes('--main-zone-tips')?'authoring main-zone mask derived from unchanged flow-zone labels; not the frozen Tips term':'unchanged full hair silhouette',
  status:'Unpaired unreviewed suggestions, not named 3D guides or style acceptance',views};
fs.writeFileSync(path.join(out,'stroke-suggestions.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(views.map(v=>({view:v.view,seeds:v.suggestions.length,supported:v.suggestions.filter(s=>s.points.length>1).length,excludedWeightPixels:v.excludedWeightPixels,tracedExcludedPoints:v.tracedExcludedPoints,stops:v.suggestions.map(s=>s.stop)}))));
