import type {Vec3} from '../../src/v2/triangleSurface';
const sub=(a:Vec3,b:Vec3):Vec3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vec3,b:Vec3):Vec3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
/** A normal ray through the whole mesh selects its outer envelope, even when the
 * initial stroke is inside a thick clump and nearest-point projection finds its underside. */
export function outerProxyHit(mesh:{vertices:Vec3[];indices:number[]},point:Vec3,normal:Vec3,winding=1){
  const length=Math.hypot(...normal);if(length<1e-12)throw Error('Proxy projection needs an outward direction');
  const direction=normal.map(v=>v/length) as Vec3;
  const min=[0,1,2].map(k=>Math.min(...mesh.vertices.map(p=>p[k]))),max=[0,1,2].map(k=>Math.max(...mesh.vertices.map(p=>p[k])));
  const diagonal=Math.hypot(...max.map((v,k)=>v-min[k])),minProjection=Math.min(...mesh.vertices.map(p=>dot(p,direction)));
  const back=Math.max(0,dot(point,direction)-minProjection)+Math.max(diagonal,1e-6),origin=point.map((v,k)=>v-direction[k]*back) as Vec3;
  let best=-Infinity,result:{triangle:number;point:Vec3;normal:Vec3}|undefined;
  for(let i=0;i<mesh.indices.length;i+=3){
    const [a,b,c]=mesh.indices.slice(i,i+3).map(j=>mesh.vertices[j]),e1=sub(b,a),e2=sub(c,a),p=cross(direction,e2),det=dot(e1,p);
    if(Math.abs(det)<1e-12)continue;
    const t=sub(origin,a),u=dot(t,p)/det;if(u<0||u>1)continue;
    const q=cross(t,e1),v=dot(direction,q)/det;if(v<0||u+v>1)continue;
    const distance=dot(e2,q)/det;if(distance<0||distance<=best)continue;
    const n=cross(e1,e2),nl=Math.hypot(...n);if(nl<1e-12)continue;
    best=distance;result={triangle:i/3,point:origin.map((v,k)=>v+direction[k]*distance) as Vec3,normal:n.map(v=>v/nl*winding) as Vec3};
  }
  return result;
}
