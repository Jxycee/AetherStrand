import type { Vec3 } from './meshSchema';
import {TriangleSurface, type Vec3 as Tuple3} from './triangleSurface';

export interface RealHeadSource {
  vertices:number[]; indices:number[]; scale:Vec3; offset:Vec3; winding:number;
  caps?:number[];
}
const sources=new WeakMap<RealHeadSource,TriangleSurface>();
const solids=new WeakMap<RealHeadSource,TriangleSurface>();
export function realHeadSourceDistance(p:Vec3,s:RealHeadSource,band=Infinity,solid=false) {
  const cache=solid?solids:sources;
  let surface=cache.get(s);
  if(!surface){
    const points:Tuple3[]=Array.from({length:s.vertices.length/3},(_,i)=>s.vertices.slice(i*3,i*3+3) as Tuple3);
    surface=new TriangleSurface(points,solid?s.indices.concat(s.caps??[]):s.indices,s.winding);cache.set(s,surface);
  }
  const maxScale=Math.max(s.scale.x,s.scale.y,s.scale.z),hp:Tuple3=[-p.x*s.scale.x+s.offset.x,p.y*s.scale.y+s.offset.y,p.z*s.scale.z+s.offset.z];
  // An open render mesh's feature-normal sign is undefined far below/away from the head.
  // Exact residual queries stay in the baked narrow band; far hair remains clear.
  if(!surface.isNear(hp,band*maxScale))return band;
  const hit=surface.closest(hp);
  if(!hit)throw Error('Invalid real-head exact surface');
  return hit.signedDistance/maxScale;
}

/** Sparse, quantized narrow-band SDF in canonical preset space, X-fastest. */
export interface RealHeadGrid {
  version: 1;
  origin: Vec3;
  width: number; height: number; depth: number;
  cell: number; quantum: number; band: number;
  runs: { start: number; values: number[] }[];
  inside: { start: number; count: number }[];
  /** Exact source residual for non-closed/nonmanifold inputs, in their original metric. */
  source?: RealHeadSource;
}
const cache = new WeakMap<RealHeadGrid, Float64Array>();
export function realHeadSamples(g: RealHeadGrid) {
  let a=cache.get(g);if(a)return a;
  const n=g.width*g.height*g.depth;
  if(g.version!==1 || ![g.width,g.height,g.depth].every(v=>Number.isSafeInteger(v)&&v>=2)
    || !Number.isSafeInteger(n) || n>0x7fffffff || !(g.cell>0&&g.quantum>0&&g.band>g.cell*2)
    || ![g.cell,g.quantum,g.band,g.origin.x,g.origin.y,g.origin.z].every(Number.isFinite)) throw Error('Invalid real-head grid');
  a=new Float64Array(n).fill(g.band);
  for(const r of g.inside){
    if(!Number.isInteger(r.start)||!Number.isInteger(r.count)||r.start<0||r.count<1||r.start+r.count>n)throw Error('Invalid real-head inside range');
    a.fill(-g.band,r.start,r.start+r.count);
  }
  let end=0;
  for(const r of g.runs){
    if(!Number.isInteger(r.start)||r.start<end||r.start+r.values.length>n||!r.values.length)throw Error('Invalid real-head sample run');
    for(let i=0;i<r.values.length;i++){
      const v=r.values[i];if(!Number.isSafeInteger(v)||Math.abs(v*g.quantum)>g.band+g.quantum)throw Error('Invalid real-head distance');
      a[r.start+i]=v*g.quantum;
    }end=r.start+r.values.length;
  }
  cache.set(g,a);return a;
}

/** Conservative trilinear distance: subtract the Lipschitz interpolation error and quantization error.
 * Half the cell diagonal bounds the weighted corner distance (Cauchy-Schwarz).
 * Outside the padded bake box, use the box distance; the real mesh lies wholly inside it.
 */
export function realHeadDistance(p:Vec3,g:RealHeadGrid):number {
  const a=realHeadSamples(g), q=[(p.x-g.origin.x)/g.cell,(p.y-g.origin.y)/g.cell,(p.z-g.origin.z)/g.cell], sizes=[g.width,g.height,g.depth];
  let outside2=0;
  for(let k=0;k<3;k++) outside2+=Math.max(0,-q[k],q[k]-sizes[k]+1)**2;
  if(outside2>0)return Math.sqrt(outside2)*g.cell+g.band-g.cell*Math.sqrt(3)/2-g.quantum/2;
  const ij=q.map((v,k)=>Math.min(sizes[k]-2,Math.floor(v))), t=q.map((v,k)=>v-ij[k]);
  let d=0,min=Infinity,max=-Infinity,minAbs=Infinity;
  for(let z=0;z<2;z++)for(let y=0;y<2;y++)for(let x=0;x<2;x++){
    const w=(x?t[0]:1-t[0])*(y?t[1]:1-t[1])*(z?t[2]:1-t[2]);
    const v=a[(ij[2]+z)*g.width*g.height+(ij[1]+y)*g.width+ij[0]+x];
    d+=w*v;min=Math.min(min,v);max=Math.max(max,v);minAbs=Math.min(minAbs,Math.abs(v));
  }
  const error=g.cell*Math.sqrt(3)/2+g.quantum/2, result=d-error;
  // Open meshes have sign discontinuities unrelated to geometric distance. Saturated/far
  // cells and sign jumps therefore need the exact source feature, not a larger field bias.
  // The grid is baked from a sealed collision volume. The original open render surface is
  // retained only for the final binding-compatible vertex check, never as a guide shaper.
  // Refine the collision band against the sealed mesh. The grid's worst-case interpolation
  // allowance is for broad-phase rejection, not an extra visible layer of clearance.
  if(g.source && d<g.band-error)return realHeadSourceDistance(p,g.source,Infinity,true);
  return result;
}

/** Nearest lattice endpoint that clears the complete collision union. Used only if a local
 * projection stalls in a saturated band or a concavity. No preset/style identities participate.
 */
export function realHeadClearEndpoint(p:Vec3,g:RealHeadGrid,margin:number,distance:(p:Vec3)=>number):Vec3 {
  const samples=realHeadSamples(g), threshold=margin+g.cell*Math.sqrt(3)/2+g.quantum/2;
  let best=Infinity, point:Vec3|undefined;
  const order=(n:number,o:number,v:number)=>Array.from({length:n},(_,i)=>({i,d:(o+i*g.cell-v)**2})).sort((a,b)=>a.d-b.d||a.i-b.i);
  const zs=order(g.depth,g.origin.z,p.z),ys=order(g.height,g.origin.y,p.y),xs=order(g.width,g.origin.x,p.x);
  for(const zz of zs){if(zz.d>best)break;for(const yy of ys){if(zz.d+yy.d>best)break;for(const xx of xs){
    const dd=xx.d+yy.d+zz.d;if(dd>=best)break;
    const x=xx.i,y=yy.i,z=zz.i;
    if(samples[(z*g.height+y)*g.width+x]<threshold)continue;
    const q={x:g.origin.x+x*g.cell,y:g.origin.y+y*g.cell,z:g.origin.z+z*g.cell};
    if(dd<best&&distance(q)>=margin){best=dd;point=q;}
  }}}
  if(!point)throw Error('Real-head bake contains no endpoint at the requested clearance; increase its band/padding');
  return point;
}
