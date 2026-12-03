import fs from 'node:fs';
import {computeHeadFit,type Vec3} from '../scorer/head';
/** OBJ in neutral head-bone coordinates. Supports slash indices, negative indices and polygon faces. */
export function readHeadMesh(file:string){
  const vertices:Vec3[]=[],indices:number[]=[];
  for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
    const [kind,...values]=line.split('#',1)[0].trim().split(/\s+/);
    if(kind==='v')vertices.push(values.slice(0,3).map(v=>Math.fround(Number(v))) as Vec3);
    if(kind==='f'){
      const face=values.filter(v=>!v.startsWith('#')).map(v=>{const i=Number(v.split('/')[0]);return i<0?vertices.length+i:i-1;});
      if(face.length<3)throw Error('OBJ face has fewer than three corners');
      for(let i=1;i+1<face.length;i++)indices.push(face[0],face[i],face[i+1]);
    }
  }
  if(!vertices.length||!indices.length||vertices.some(p=>p.length!==3||!p.every(Number.isFinite))||indices.some(i=>!Number.isInteger(i)||i<0||i>=vertices.length))throw Error('Invalid head OBJ');
  return {vertices,indices};
}
export function unityCaptureFit(file:string){
  const bytes=fs.readFileSync(file);if(bytes.readUInt32LE(0)!==1)throw Error('Unsupported Unity head export');
  const count=bytes.readUInt32LE(72);if(bytes.length<76+count*12)throw Error('Truncated Unity fit samples');
  const points=Array.from({length:count},(_,i):Vec3=>[bytes.readFloatLE(76+i*12),bytes.readFloatLE(80+i*12),bytes.readFloatLE(84+i*12)]);
  return computeHeadFit(points);
}

/** Seal simple boundary loops for a solid collision volume. Render geometry is untouched.
 * Zero-area faces are omitted using the same area floor as the binding surface query.
 */
export function closeHeadMesh(mesh:ReturnType<typeof readHeadMesh>){
  const points:Vec3[]=[],first=new Map<string,number>();
  const weld=mesh.vertices.map(p=>{const k=p.join(',');if(!first.has(k)){first.set(k,points.length);points.push(p);}return first.get(k)!;});
  const indices:number[]=[],edges=new Map<string,{a:number;b:number;count:number}>();let degenerate=0;
  for(let i=0;i<mesh.indices.length;i+=3){
    const ids=mesh.indices.slice(i,i+3).map(j=>weld[j]),[a,b,c]=ids.map(j=>points[j]);
    const ab=b.map((v,k)=>v-a[k]),ac=c.map((v,k)=>v-a[k]),cross=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    if(cross.reduce((s,v)=>s+v*v,0)<=1e-20){degenerate++;continue;}
    indices.push(...ids);
    for(let k=0;k<3;k++){const a=ids[k],b=ids[(k+1)%3],key=a<b?`${a},${b}`:`${b},${a}`;const e=edges.get(key);if(e)e.count++;else edges.set(key,{a,b,count:1});}
  }
  const boundary=[...edges.values()].filter(e=>e.count===1),nonmanifold=[...edges.values()].filter(e=>e.count>2);
  if(nonmanifold.length)throw Error(`Head has ${nonmanifold.length} nonmanifold edges after removing zero-area faces; repair its topology before baking`);
  const next=new Map<number,number>();
  for(const e of boundary){if(next.has(e.a))throw Error('Head boundary branches; repair its topology before baking');next.set(e.a,e.b);}
  const loops:number[]=[];
  while(next.size){
    const start=next.keys().next().value!,loop=[start];let at=next.get(start)!;next.delete(start);
    while(at!==start){loop.push(at);const b=next.get(at);if(b===undefined)throw Error('Head boundary is not a closed oriented loop');next.delete(at);at=b;}
    // Project onto the dominant plane, then ear-clip. A fan can cross a concave eyelid/neck
    // boundary and create sign discontinuities of its own.
    const center:Vec3=[0,1,2].map(k=>loop.reduce((s,i)=>s+points[i][k],0)/loop.length) as Vec3;
    const crosses=loop.map((v,k)=>{
      const a=points[v].map((x,j)=>x-center[j]),b=points[loop[(k+1)%loop.length]].map((x,j)=>x-center[j]);
      return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    });
    const normal=[0,1,2].map(k=>crosses.reduce((s,v)=>s+v[k],0)),axis=normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
    const axes=[0,1,2].filter(k=>k!==axis),project=(i:number)=>[points[i][axes[0]],points[i][axes[1]]];
    const cross2=(a:number,b:number,c:number)=>{const p=project(a),q=project(b),r=project(c);return(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);};
    const area=loop.reduce((s,a,k)=>{const p=project(a),q=project(loop[(k+1)%loop.length]);return s+p[0]*q[1]-p[1]*q[0];},0);
    if(area===0)throw Error('Head boundary has zero projected area; provide an explicit collision cap');
    const sign=Math.sign(area),remaining=loop.slice(),eps=64*Number.EPSILON*Math.max(1,Math.abs(area));
    while(remaining.length>3){
      let clipped=false;
      for(let k=0;k<remaining.length;k++){
        const a=remaining[(k+remaining.length-1)%remaining.length],b=remaining[k],c=remaining[(k+1)%remaining.length];
        if(cross2(a,b,c)*sign<=eps)continue;
        const contains=remaining.some(i=>i!==a&&i!==b&&i!==c&&cross2(a,b,i)*sign>=-eps&&cross2(b,c,i)*sign>=-eps&&cross2(c,a,i)*sign>=-eps);
        if(contains)continue;
        indices.push(c,b,a);remaining.splice(k,1);clipped=true;break;
      }
      if(!clipped)throw Error('Head boundary cannot be triangulated without crossing edges; provide an explicit collision cap');
    }
    indices.push(remaining[2],remaining[1],remaining[0]);
    loops.push(loop.length);
  }
  return {vertices:points,indices,boundaryEdges:boundary.length,capLoops:loops,degenerateFaces:degenerate};
}
