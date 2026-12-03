// Orthographic geometry diagnostic, not a Unity beauty render. The source front/up axes
// here are +X/+Y, established by previewProxy's axis inspection for this owned asset.
import fs from 'node:fs';
import {encodePng} from '../cards/png';
const [input,output]=process.argv.slice(2);if(!output)throw Error('Usage: renderProxyViews proxy-data.json output.png');
const data=JSON.parse(fs.readFileSync(input,'utf8')),size=512,width=size*4,height=size;
const rgba=new Uint8Array(width*height*4),zbuffer=new Float64Array(width*height).fill(-Infinity),count=data.positions.length/3;
for(let i=0;i<width*height;i++)rgba.set([32,34,39,255],i*4);
const normals=new Float64Array(count*3),p=data.positions;
for(let i=0;i<data.indices.length;i+=3){
  const [a,b,c]=data.indices.slice(i,i+3),ux=p[b*3]-p[a*3],uy=p[b*3+1]-p[a*3+1],uz=p[b*3+2]-p[a*3+2],vx=p[c*3]-p[a*3],vy=p[c*3+1]-p[a*3+1],vz=p[c*3+2]-p[a*3+2];
  const normal=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
  for(const id of [a,b,c])for(let k=0;k<3;k++)normals[id*3+k]+=normal[k];
}
for(let i=0;i<count;i++){const n=Math.hypot(normals[i*3],normals[i*3+1],normals[i*3+2]);if(n)for(let k=0;k<3;k++)normals[i*3+k]/=n;}
const edge=(a:number[],b:number[],x:number,y:number)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
const views=[{h:2,hs:-1,v:1,vs:1,d:0,ds:1},{h:0,hs:1,v:1,vs:1,d:2,ds:1},{h:2,hs:1,v:1,vs:1,d:0,ds:-1},{h:2,hs:-1,v:0,vs:-1,d:1,ds:1}];
for(const [column,view] of views.entries()){
  const {h,hs,v,vs,d,ds}=view,span=Math.max(data.bounds.max[h]-data.bounds.min[h],data.bounds.max[v]-data.bounds.min[v]),scale=(size-36)/span;
  const ch=(data.bounds.min[h]+data.bounds.max[h])/2,cv=(data.bounds.min[v]+data.bounds.max[v])/2;
  const projected=Array.from({length:count},(_,i)=>[column*size+size/2+(p[i*3+h]-ch)*hs*scale,size/2-(p[i*3+v]-cv)*vs*scale,p[i*3+d]*ds]);
  for(let i=0;i<data.indices.length;i+=3){
    const ids=data.indices.slice(i,i+3),[a,b,c]=ids.map((id:number)=>projected[id]),area=edge(a,b,c[0],c[1]);if(Math.abs(area)<1e-10)continue;
    const minX=Math.max(column*size,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min((column+1)*size-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(size-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const wa=edge(b,c,x+.5,y+.5)/area,wb=edge(c,a,x+.5,y+.5)/area,wc=1-wa-wb;if(wa<0||wb<0||wc<0)continue;
      const z=wa*a[2]+wb*b[2]+wc*c[2],pixel=y*width+x;if(z<=zbuffer[pixel])continue;
      const n=[0,1,2].map(k=>wa*normals[ids[0]*3+k]+wb*normals[ids[1]*3+k]+wc*normals[ids[2]*3+k]),length=Math.hypot(...n);
      const light=Math.max(0,(n[h]*hs*.25+n[v]*vs*.55+n[d]*ds*.80)/Math.max(length,1e-12)/Math.hypot(.25,.55,.80));
      const value=Math.round(80+150*light);rgba.set([value,value,Math.min(255,value+8),255],pixel*4);zbuffer[pixel]=z;
    }
  }
}
fs.writeFileSync(output,encodePng(rgba,width,height));console.log('Geometry diagnostic, source front +X/up +Y: front / side / back / top. No hair/card quality claim.');
