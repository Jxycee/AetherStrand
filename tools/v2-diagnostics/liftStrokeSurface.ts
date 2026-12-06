import type {Vec3} from '../../src/v2/meshSchema';
import type {Pixel} from './guideStrokeFit';
import {strokeCameraRay} from './guideStrokeEpipolar';

/** First perspective-camera ray crossing of a bounded signed-distance offset.
 * Depth comes from the supplied surface prior, not from a second drawing. */
export function liftStrokeSurface(camera:number[],pixel:Pixel,bounds:{min:number[];max:number[]},
  distance:(p:Vec3)=>number,clearance:number,step:number,quantum:number){
  if(![clearance,step,quantum,...bounds.min,...bounds.max].every(Number.isFinite)||clearance<0||step<=0||quantum<=0)throw Error('Finite surface prior and numerical resolution required');
  const ray=strokeCameraRay(camera,pixel),wDirection=ray.direction.reduce((s,v,k)=>s+v*camera[8+k],0);
  if(Math.abs(wDirection)<1e-12)throw Error('Orthographic lifting needs an explicit depth orientation; this entry point supports perspective cameras');
  if(wDirection<0)ray.direction=ray.direction.map(v=>-v);
  let near=-Infinity,far=Infinity;
  for(let k=0;k<3;k++){
    const d=ray.direction[k],p=ray.point[k];
    if(Math.abs(d)<1e-12){if(p<bounds.min[k]||p>bounds.max[k])return null;continue;}
    const a=(bounds.min[k]-p)/d,b=(bounds.max[k]-p)/d;near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
  }
  if(near>=far)return null;
  const at=(t:number):Vec3=>({x:ray.point[0]+t*ray.direction[0],y:ray.point[1]+t*ray.direction[1],z:ray.point[2]+t*ray.direction[2]});
  const w=(p:Vec3)=>camera[8]*p.x+camera[9]*p.y+camera[10]*p.z+camera[11];
  if(w(at(near))<=0)throw Error('Surface prior crosses the camera plane');
  let previous=near,priorDistance=distance(at(near))-clearance;
  if(!(priorDistance>0))throw Error('Surface bounds do not start outside the requested offset');
  const count=Math.ceil((far-near)/step);
  for(let i=1;i<=count;i++){
    const t=Math.min(far,near+i*step),d=distance(at(t))-clearance;
    if(!Number.isFinite(d))throw Error('Nonfinite signed-distance prior');
    if(d<=0){
      let outside=previous,inside=t;
      while(inside-outside>quantum){const mid=(inside+outside)/2;if(distance(at(mid))>=clearance)outside=mid;else inside=mid;}
      return {point:at(outside),clearance:distance(at(outside)),bracketWidth:inside-outside};
    }
    previous=t;priorDistance=d;
  }
  return null;
}
