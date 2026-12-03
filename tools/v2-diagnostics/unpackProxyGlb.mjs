// Local, read-only asset intake for a single static Tripo mesh. No service/credit calls.
import fs from 'node:fs';
import path from 'node:path';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const [input,folder]=process.argv.slice(2);
if(!input||!folder)throw Error('Usage: unpackProxyGlb model.glb output-folder');
const bytes=fs.readFileSync(input);
if(bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)throw Error('Expected a complete glTF 2 GLB');
let json,bin;
for(let at=12;at<bytes.length;){
  const size=bytes.readUInt32LE(at),type=bytes.readUInt32LE(at+4),data=bytes.subarray(at+8,at+8+size);
  if(type===0x4e4f534a)json=JSON.parse(data.toString('utf8'));
  if(type===0x004e4942)bin=data;
  at+=8+size;
}
if(!json||!bin||json.meshes?.length!==1||json.meshes[0].primitives.length!==1||json.animations?.length||json.nodes?.some(n=>n.matrix||n.translation||n.rotation||n.scale||n.skin!==undefined))
  throw Error('This intake supports one static primitive without node transforms; export/flatten other scenes explicitly');
await MeshoptDecoder.ready;
const views=json.bufferViews.map(v=>{
  const m=v.extensions?.EXT_meshopt_compression;
  if(!m){if((v.buffer??0)!==0)throw Error('External buffer unsupported');return bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);}
  if(m.buffer!==0)throw Error('External compressed buffer unsupported');
  const decoded=new Uint8Array(m.count*m.byteStride);
  MeshoptDecoder.decodeGltfBuffer(decoded,m.count,m.byteStride,bin.subarray(m.byteOffset,m.byteOffset+m.byteLength),m.mode,m.filter);
  return decoded;
});
function accessor(index){
  const a=json.accessors[index],v=json.bufferViews[a.bufferView],data=views[a.bufferView];
  const components={SCALAR:1,VEC2:2,VEC3:3}[a.type],size={5123:2,5125:4,5126:4}[a.componentType];
  if(!components||!size||a.sparse||a.normalized)throw Error('Unsupported accessor for proxy positions/UV/indices');
  const read=new DataView(data.buffer,data.byteOffset,data.byteLength),stride=v.byteStride??components*size,start=a.byteOffset??0;
  const result=[];
  for(let i=0;i<a.count;i++)for(let k=0;k<components;k++){
    const at=start+i*stride+k*size;
    result.push(a.componentType===5126?read.getFloat32(at,true):a.componentType===5123?read.getUint16(at,true):read.getUint32(at,true));
  }
  if(!result.every(Number.isFinite))throw Error('Non-finite proxy geometry');return result;
}
const p=json.meshes[0].primitives[0];if(p.mode!==undefined&&p.mode!==4)throw Error('Triangle mesh required');
const positions=accessor(p.attributes.POSITION),uv=accessor(p.attributes.TEXCOORD_0),indices=accessor(p.indices),count=positions.length/3;
if(uv.length!==count*2||indices.length%3||indices.some(i=>i<0||i>=count))throw Error('Inconsistent mesh channels');
const baseTexture=json.materials[p.material].pbrMetallicRoughness?.baseColorTexture?.index;
const source=baseTexture===undefined?undefined:json.textures[baseTexture].source,image=source===undefined?undefined:json.images[source];
fs.mkdirSync(folder,{recursive:true});
const lines=['# Original GLB coordinates; align a hair-only region before using it as a headFrame proxy.'];
if(image)lines.push('mtllib proxy.mtl','usemtl proxy');
for(let i=0;i<count;i++)lines.push(`v ${positions[i*3]} ${positions[i*3+1]} ${positions[i*3+2]}`);
for(let i=0;i<count;i++)lines.push(`vt ${uv[i*2]} ${uv[i*2+1]}`);
for(let i=0;i<indices.length;i+=3)lines.push('f '+indices.slice(i,i+3).map(i=>`${i+1}/${i+1}`).join(' '));
fs.writeFileSync(path.join(folder,'proxy.obj'),lines.join('\n')+'\n');
if(image){
  const extension=image.mimeType==='image/jpeg'?'jpg':image.mimeType==='image/png'?'png':null;
  if(!extension||image.bufferView===undefined)throw Error('Embedded PNG/JPEG required');
  fs.writeFileSync(path.join(folder,`base-color.${extension}`),views[image.bufferView]);
  fs.writeFileSync(path.join(folder,'proxy.mtl'),`newmtl proxy\nKd 1 1 1\nmap_Kd base-color.${extension}\n`);
}
const bounds={min:[0,1,2].map(k=>Math.min(...Array.from({length:count},(_,i)=>positions[i*3+k]))),max:[0,1,2].map(k=>Math.max(...Array.from({length:count},(_,i)=>positions[i*3+k])))};
fs.writeFileSync(path.join(folder,'proxy-data.json'),JSON.stringify({input,positions,uv,indices,bounds})+'\n');
console.log(JSON.stringify({folder,vertices:count,triangles:indices.length/3,bounds,note:'Full source mesh retained; no hair segmentation, axis guess or generation was performed.'}));
