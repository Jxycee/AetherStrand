// Local mask-assisted mesh separation for an owned textured asset. Inspect the result;
// this is not a semantic hair detector and never changes a shipped preset.
import fs from 'node:fs';
import path from 'node:path';
import {decodePng} from '../cards/png';
const [input,texturePath,folder,...args]=process.argv.slice(2);
if(!folder)throw Error('Usage: extractDarkProxyRegion proxy-data.json texture.png output-folder --min-y 0.07 --seed-y 0.30 --max-luma 0.25');
const option=(key:string,fallback:number)=>{const i=args.indexOf(key);return i<0?fallback:Number(args[i+1]);};
const minY=option('--min-y',.07),seedY=option('--seed-y',.30),maxLuma=option('--max-luma',.25);
if(![minY,seedY,maxLuma].every(Number.isFinite)||maxLuma<0||maxLuma>1)throw Error('Invalid explicit mask settings');
const source=JSON.parse(fs.readFileSync(input,'utf8')),image=decodePng(fs.readFileSync(texturePath)),count=source.positions.length/3;
const dark=Array.from({length:count},(_,i)=>{
  const u=Math.max(0,Math.min(image.w-1,Math.round(source.uv[i*2]*(image.w-1)))),v=Math.max(0,Math.min(image.h-1,Math.round(source.uv[i*2+1]*(image.h-1))));
  const at=(v*image.w+u)*3,luma=(.2126*image.rgb[at]+.7152*image.rgb[at+1]+.0722*image.rgb[at+2])/255;
  return source.positions[i*3+1]>=minY&&luma<=maxLuma;
});
const keys=new Map<string,number>(),weld=Array.from({length:count},(_,i)=>{
  const key=source.positions.slice(i*3,i*3+3).join(',');if(!keys.has(key))keys.set(key,keys.size);return keys.get(key)!;
});
const triangles:number[][]=[],incident=new Map<number,number[]>();
for(let i=0;i<source.indices.length;i+=3){
  const ids=source.indices.slice(i,i+3);if(!ids.every((id:number)=>dark[id]))continue;
  const ti=triangles.length;triangles.push(ids);
  for(const id of ids){const key=weld[id];if(!incident.has(key))incident.set(key,[]);incident.get(key)!.push(ti);}
}
const visited=new Set<number>(),selected:number[][]=[],components:any[]=[];
for(let start=0;start<triangles.length;start++){
  if(visited.has(start))continue;
  const queue=[start],faces:number[][]=[];visited.add(start);let highest=-Infinity;
  for(let at=0;at<queue.length;at++){
    const face=triangles[queue[at]];faces.push(face);
    for(const id of face){highest=Math.max(highest,source.positions[id*3+1]);for(const next of incident.get(weld[id])!){if(!visited.has(next)){visited.add(next);queue.push(next);}}}
  }
  const kept=highest>=seedY;components.push({triangles:faces.length,maxY:highest,kept});if(kept)selected.push(...faces);
}
if(!selected.length)throw Error('Mask selected no seeded component');
const used=[...new Set(selected.flat())].sort((a,b)=>a-b),mapping=new Map(used.map((id,i)=>[id,i]));
const positions=used.flatMap(id=>source.positions.slice(id*3,id*3+3)),uv=used.flatMap(id=>source.uv.slice(id*2,id*2+2)),indices=selected.flatMap(face=>face.map(id=>mapping.get(id)!));
const bounds={min:[0,1,2].map(k=>Math.min(...used.map(id=>source.positions[id*3+k]))),max:[0,1,2].map(k=>Math.max(...used.map(id=>source.positions[id*3+k])))};
const data={input,mask:{minY,seedY,maxLuma},positions,uv,indices,bounds,components};fs.mkdirSync(folder,{recursive:true});
fs.writeFileSync(path.join(folder,'proxy-data.json'),JSON.stringify(data)+'\n');
const obj=['# Locally separated proxy region; original source axes and units.'];
for(let i=0;i<used.length;i++)obj.push(`v ${positions[i*3]} ${positions[i*3+1]} ${positions[i*3+2]}`);
for(let i=0;i<used.length;i++)obj.push(`vt ${uv[i*2]} ${uv[i*2+1]}`);
for(let i=0;i<indices.length;i+=3)obj.push('f '+indices.slice(i,i+3).map(id=>`${id+1}/${id+1}`).join(' '));
fs.writeFileSync(path.join(folder,'proxy.obj'),obj.join('\n')+'\n');
console.log(JSON.stringify({folder,vertices:used.length,triangles:indices.length/3,bounds,components:components.length,kept:components.filter(c=>c.kept).length,note:'Mask separation needs visual review; no generation or automatic head alignment.'}));
