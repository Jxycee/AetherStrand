import type {Pixel} from './guideStrokeFit';

export function strokeCameraRay(sourceCamera:number[],source:Pixel){
  if(sourceCamera.length!==12||![...sourceCamera,...source].every(Number.isFinite))throw Error('Finite camera and pixel required');
  const [a,b]=[0,1].map(axis=>[0,1,2,3].map(k=>sourceCamera[4*axis+k]-source[axis]*sourceCamera[8+k]));
  const aa=a.slice(0,3).reduce((s,v)=>s+v*v,0),bb=b.slice(0,3).reduce((s,v)=>s+v*v,0),ab=a.slice(0,3).reduce((s,v,k)=>s+v*b[k],0);
  const det=aa*bb-ab*ab;if(!(det>0))throw Error('Degenerate source camera ray');
  const lambda=(-a[3]*bb+b[3]*ab)/det,mu=(-b[3]*aa+a[3]*ab)/det;
  const point=a.slice(0,3).map((v,k)=>lambda*v+mu*b[k]);
  const direction=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=Math.hypot(...direction);
  return {point,direction:direction.map(v=>v/length)};
}

/** Exact point-to-epipolar-line distance in target pixels, holding the source
 * observation fixed. This diagnoses assigned point pairs, not whole-curve identity. */
export function epipolarDistance(sourceCamera:number[],source:Pixel,targetCamera:number[],target:Pixel){
  if(sourceCamera.length!==12||targetCamera.length!==12||![...sourceCamera,...targetCamera,...source,...target].every(Number.isFinite))throw Error('Finite cameras and pixels required');
  const {point:p,direction}=strokeCameraRay(sourceCamera,source);
  const project=(point:number[],w:number)=>[0,4,8].map(i=>point.reduce((s,v,k)=>s+v*targetCamera[i+k],w*targetCamera[i+3]));
  const q=project(p,1),r=project(direction,0);
  const line=[q[1]*r[2]-q[2]*r[1],q[2]*r[0]-q[0]*r[2],q[0]*r[1]-q[1]*r[0]],norm=Math.hypot(line[0],line[1]);
  if(!(norm>0)||!Number.isFinite(norm))throw Error('Coincident camera rays give no epipolar line');
  const normalized=line.map(v=>v/norm);
  return {line:normalized,distancePx:Math.abs(normalized[0]*target[0]+normalized[1]*target[1]+normalized[2])};
}
