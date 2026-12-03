// Diagnostic orthographic point views, preserving the source axes for inspection.
import fs from 'node:fs';
import {decodePng,encodePng} from '../cards/png';
const [input,texturePath,output]=process.argv.slice(2);if(!output)throw Error('Usage: previewProxy proxy-data.json texture.png output.png');
const data=JSON.parse(fs.readFileSync(input,'utf8')),texture=decodePng(fs.readFileSync(texturePath)),size=512,width=size*3,height=size*2;
const rgba=new Uint8Array(width*height*4),depth=new Float64Array(width*height).fill(-Infinity);
for(let i=0;i<width*height;i++)rgba.set([32,34,39,255],i*4);
for(let flip=0;flip<2;flip++)for(const [panel,axes] of [[0,[0,1,2]],[1,[0,2,1]],[2,[1,2,0]]] as const){
  const [h,v,d]=axes,span=Math.max(data.bounds.max[h]-data.bounds.min[h],data.bounds.max[v]-data.bounds.min[v]),scale=(size-36)/span;
  const centerH=(data.bounds.min[h]+data.bounds.max[h])/2,centerV=(data.bounds.min[v]+data.bounds.max[v])/2;
  for(let i=0;i<data.positions.length/3;i++){
    const x=Math.round(size/2+(data.positions[i*3+h]-centerH)*scale)+panel*size;
    const y=Math.round(size/2-(data.positions[i*3+v]-centerV)*scale)+flip*size;
    const u=Math.max(0,Math.min(texture.w-1,Math.round(data.uv[i*2]*(texture.w-1))));
    const tv=flip?1-data.uv[i*2+1]:data.uv[i*2+1],vy=Math.max(0,Math.min(texture.h-1,Math.round(tv*(texture.h-1))));
    const rgb=texture.rgb.subarray((vy*texture.w+u)*3,(vy*texture.w+u)*3+3),z=data.positions[i*3+d];
    for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++){
      if(xx<panel*size||xx>=(panel+1)*size||yy<flip*size||yy>=(flip+1)*size)continue;
      const pixel=yy*width+xx;if(z>depth[pixel]){depth[pixel]=z;rgba.set([rgb[0],rgb[1],rgb[2],255],pixel*4);}
    }
  }
}
fs.writeFileSync(output,encodePng(rgba,width,height,4));
console.log('Columns: XY, XZ, YZ; top row UV v, bottom row 1-v. Point views only, not beauty renders.');
