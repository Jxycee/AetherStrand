// Dumps Tobin's full render occluder geometry (head, eyeballs, neck, body) in Unity world space plus headToWorld/fit
// for tools/mesh-to-guides/silhouette_iou.py. Read-only use of tools/scorer.
//
// Usage: node --import tsx tools/mesh-to-guides/headWorld.ts work/mesh-to-guides/head_world.json
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadHead} from '../scorer/raster';

const [outFile]=process.argv.slice(2);
if(!outFile)throw Error('Usage: headWorld <out.json>');
const heads=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../scorer/heads');
const h=loadHead(path.join(heads,'tobin_rest.obj'),path.join(heads,'tobin_render.bin'));

const positions:number[]=[],triangles:number[][]=[];
let base=0;
for(const draw of h.draws){
  for(let i=0;i<draw.positions.length;i++)positions.push(draw.positions[i]);
  for(const g of draw.groups){
    for(let i=0;i<g.indices.length;i+=3)triangles.push([base+g.indices[i],base+g.indices[i+1],base+g.indices[i+2]]);
  }
  base+=draw.positions.length/3;
}
fs.mkdirSync(path.dirname(outFile),{recursive:true});
fs.writeFileSync(outFile,JSON.stringify({headToWorld:h.headToWorld,fit:h.fit,positions,triangles}));
console.log(`${base} world vertices, ${triangles.length} triangles -> ${outFile}`);
