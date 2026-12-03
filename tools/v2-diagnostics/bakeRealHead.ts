import fs from 'node:fs';
import path from 'node:path';
import { HeadSurface, computeHeadFit, type HeadFit, type Vec3 } from '../scorer/head';
import {readHeadMesh,unityCaptureFit,closeHeadMesh} from './headMesh';
import type {RealHeadGrid} from '../../src/v2/realHead';

const args=process.argv.slice(2), option=(name:string)=>{const i=args.indexOf(name);return i<0?undefined:args[i+1];};
const mesh=option('--mesh'), output=option('--preset');
if(!mesh||!output)throw Error('Usage: bakeRealHead --mesh head.obj --preset preset.json [--capture unity.bin | --fit fit.json] [--base unbaked.json | --replace] [--winding 1|-1] [--cell 0.012] [--band 0.06]');
// Mesh and fit samples must both be in neutral head-bone space. Capture stores Unity fit samples,
// which may differ from render surface vertices (weights, duplicated skin parts).
const source=readHeadMesh(mesh), capture=option('--capture');
if(capture&&option('--fit'))throw Error('Choose either capture fit samples or a fit JSON');
const fit:HeadFit=capture?unityCaptureFit(capture):option('--fit')?JSON.parse(fs.readFileSync(option('--fit')!,'utf8')):computeHeadFit(source.vertices);
if(fit.scale.length!==3||fit.offset.length!==3||!fit.scale.every(v=>Number.isFinite(v)&&v>0)||!fit.offset.every(Number.isFinite))throw Error('Fit requires three positive finite scales and three finite offsets');
const winding=capture?fs.readFileSync(capture).readFloatLE(4):Number(option('--winding')??1);
const vertices:Vec3[]=source.vertices.map(p=>[-(p[0]-fit.offset[0])/fit.scale[0],(p[1]-fit.offset[1])/fit.scale[1],(p[2]-fit.offset[2])/fit.scale[2]]);
// Reflection reverses triangle orientation. Distance is now in preset units, not head metres.
// Query in the original head metric. Rebuilding pseudonormals after a nonuniform inverse
// scale can change the closest feature/sign at open boundaries. Dividing by the largest
// fit scale makes outside distances conservative in canonical preset units.
const solid=closeHeadMesh(source);
const surface=new HeadSurface(solid.vertices,solid.indices,winding), maxScale=Math.max(...fit.scale);
const cell=Number(option('--cell')??.012),band=Number(option('--band')??.06),quantum=.00001;
if(!(cell>0&&band>cell*2))throw Error('Require positive cell and band > 2 cells');
const min=[0,1,2].map(k=>Math.min(...vertices.map(p=>p[k]))-band*2),max=[0,1,2].map(k=>Math.max(...vertices.map(p=>p[k]))+band*2);
const dims=max.map((v,k)=>Math.ceil((v-min[k])/cell)+1),[width,height,depth]=dims;
const grid:RealHeadGrid={version:1,origin:{x:min[0],y:min[1],z:min[2]},width,height,depth,cell,quantum,band,runs:[],inside:[]};
const welded=new Map<string,number>(),ids=source.vertices.map((p,i)=>{const k=p.join(',');if(!welded.has(k))welded.set(k,i);return welded.get(k)!;});
const edges=new Map<string,number>();
for(let i=0;i<source.indices.length;i+=3)for(let k=0;k<3;k++){
  const a=ids[source.indices[i+k]],b=ids[source.indices[i+(k+1)%3]],key=a<b?`${a},${b}`:`${b},${a}`;edges.set(key,(edges.get(key)??0)+1);
}
const boundaryEdges=[...edges.values()].filter(n=>n===1).length,nonmanifoldEdges=[...edges.values()].filter(n=>n>2).length;
const originalIndex=new Map<string,number>();source.vertices.forEach((p,i)=>{if(!originalIndex.has(p.join(',')))originalIndex.set(p.join(','),i);});
const caps=solid.indices.slice(source.indices.length-solid.degenerateFaces*3).map(i=>originalIndex.get(solid.vertices[i].join(','))!);
grid.source={vertices:source.vertices.flat(),indices:source.indices,caps,scale:{x:fit.scale[0],y:fit.scale[1],z:fit.scale[2]},offset:{x:fit.offset[0],y:fit.offset[1],z:fit.offset[2]},winding};
let run:{start:number;values:number[]}|undefined,inside:{start:number;count:number}|undefined;
for(let z=0;z<depth;z++){
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(z*height+y)*width+x,p:Vec3=[min[0]+cell*x,min[1]+cell*y,min[2]+cell*z];
    const fitted:Vec3=[-p[0]*fit.scale[0]+fit.offset[0],p[1]*fit.scale[1]+fit.offset[1],p[2]*fit.scale[2]+fit.offset[2]];
    const hit=surface.closest(fitted);if(!hit)throw Error('Head has no closest feature');
    const d=hit.signedDistance/maxScale;
    if(Math.abs(d)<band){
      if(!run){run={start:i,values:[]};grid.runs.push(run);}run.values.push(Math.round(d/quantum));
    }else run=undefined;
    if(d<=-band){if(!inside){inside={start:i,count:0};grid.inside.push(inside);}inside.count++;}else inside=undefined;
  }
  if(z%10===0)console.log(`bake ${z}/${depth}`);
}
// Keep existing authoring formatting and put each sparse run on a single diffable line.
let before=fs.readFileSync(option('--base')??output,'utf8').trimEnd();
const base=JSON.parse(before);
if('realHead' in base){
  if(!args.includes('--replace'))throw Error('Existing bake: use --replace to rebind, or --base with an unbaked style');
  const marker=before.lastIndexOf(',\n  "useCustomRealHead": true,\n  "realHead": ');
  if(marker>=0)before=before.slice(0,marker)+'\n}';
  else{delete base.realHead;delete base.useCustomRealHead;before=JSON.stringify(base,null,2);}
}else if('useCustomRealHead' in base){delete base.useCustomRealHead;before=JSON.stringify(base,null,2);}
const margin=JSON.parse(before).guideGeneration.sdfMargin;
if(!(margin>=0&&margin+1e-6<band-cell*Math.sqrt(3)/2-quantum/2))throw Error('Increase the bake band: it must cover sdfMargin plus the broad-phase interpolation bound');
const block=JSON.stringify(grid,null,2).replace(/\{\n\s+"start": (\d+),\n\s+"values": \[([^]*?)\n\s+\]\n\s+\}/g,(_,s,v)=>JSON.stringify({start:Number(s),values:JSON.parse('['+v+']')}))
  .replace(/\{\n\s+"start": (\d+),\n\s+"count": (\d+)\n\s+\}/g,(_,s,c)=>JSON.stringify({start:Number(s),count:Number(c)}))
  .replace(/"(vertices|indices)": \[([^]*?)\n\s+\]/g,(_,key,values)=>{
    const a=JSON.parse('['+values+']'),rows=[];for(let i=0;i<a.length;i+=12)rows.push(a.slice(i,i+12).join(', '));
    return `"${key}": [\n      ${rows.join(',\n      ')}\n    ]`;
  });
fs.writeFileSync(output,before.slice(0,-1).trimEnd()+',\n  "useCustomRealHead": true,\n  "realHead": '+block.replace(/\n/g,'\n  ')+'\n}\n');
fs.mkdirSync('work/guide-m1',{recursive:true});
const report={mesh,fit,winding,boundaryEdges,nonmanifoldEdges,capLoops:solid.capLoops,degenerateFaces:solid.degenerateFaces,dimensions:dims,cell,band,quantum,values:grid.runs.reduce((n,r)=>n+r.values.length,0),bytes:fs.statSync(output).size-Buffer.byteLength(before)};
fs.writeFileSync(`work/guide-m1/${path.basename(output)}.bake.json`,JSON.stringify(report,null,2)+'\n');console.log(report);
