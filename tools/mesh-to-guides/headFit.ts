// Dumps Tobin in preset (headFrame) space for the Python importer: the same fit the scorer uses (head-bone metres ->
// web-bust units), so the importer never re-derives it. Read-only use of tools/scorer.
//
// Usage: node --import tsx tools/mesh-to-guides/headFit.ts <preset.json> <out.json>
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readHeadMesh,unityCaptureFit} from '../v2-diagnostics/headMesh';

const [presetFile,outFile]=process.argv.slice(2);
if(!presetFile||!outFile)throw Error('Usage: headFit <preset.json> <out.json>');
const heads=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../scorer/heads');
const {vertices,indices}=readHeadMesh(path.join(heads,'tobin_rest.obj'));
const fit=unityCaptureFit(path.join(heads,'tobin_render.bin'));
const [sx,sy,sz]=fit.scale,[ox,oy,oz]=fit.offset;
// headToWorld mirrors x (head metres are Unity's left-handed frame), so the inverse does too, and the winding flips.
const positions=vertices.map(([x,y,z])=>[-(x-ox)/sx,(y-oy)/sy,(z-oz)/sz]);
const triangles:number[][]=[];
for(let i=0;i<indices.length;i+=3)triangles.push([indices[i],indices[i+2],indices[i+1]]);
/** Lowest scalp v that grows hair (the compiler's own mask cut), per column of the preset's scalp grid. */
function hairline(p:any):number[]{
  const {width,height,follicleMask}=p.scalpFields,cut=p.guideGeneration.minFollicleMask??0.25;
  return Array.from({length:width},(_,x)=>{for(let y=0;y<height;y++)if(follicleMask[y*width+x]>cut)return y/(height-1);return 1;});
}
const preset=JSON.parse(fs.readFileSync(presetFile,'utf8'));
fs.writeFileSync(outFile,JSON.stringify({scale:fit.scale,offset:fit.offset,scalpSurface:preset.scalpSurface,hairlineV:hairline(preset),positions,triangles}));
console.log(`${positions.length} head vertices -> ${outFile}`);
