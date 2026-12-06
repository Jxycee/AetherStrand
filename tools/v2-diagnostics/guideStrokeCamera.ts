import type {HeadFit} from '../scorer/head';
import type {CaptureView} from '../scorer/raster';

/** Compose the existing head binding, Unity camera, viewport and inverse reference
 * registration. The returned row-major 3x4 maps canonical headFrame to crop pixels. */
export function guideStrokeCamera(fit:HeadFit,headToWorld:number[],view:CaptureView,
  registration:{s:number;tx:number;ty:number},mirrorWidth?:number):number[]{
  if(headToWorld.length!==16||view.worldToClip.length!==16||!headToWorld.every(Number.isFinite)||!view.worldToClip.every(Number.isFinite))throw Error('Finite 4x4 head and camera transforms required');
  if(!Number.isFinite(registration.s)||registration.s<=0||![registration.tx,registration.ty,...fit.scale,...fit.offset].every(Number.isFinite))throw Error('Finite positive reference registration required');
  if(mirrorWidth!==undefined&&(!Number.isFinite(mirrorWidth)||mirrorWidth<=0))throw Error('Positive crop mirror width required');
  const multiply=(a:number[],b:number[])=>Array.from({length:16},(_,i)=>{
    const row=Math.floor(i/4),col=i%4;let s=0;for(let k=0;k<4;k++)s+=a[4*row+k]*b[4*k+col];return s;
  });
  const bind=[-fit.scale[0],0,0,fit.offset[0],0,fit.scale[1],0,fit.offset[1],0,0,fit.scale[2],fit.offset[2],0,0,0,1];
  const clip=multiply(view.worldToClip,multiply(headToWorld,bind));
  const denominator=clip.slice(12,16),{s,tx,ty}=registration;
  const x=denominator.map((w,k)=>(view.width/2*(clip[k]+w)-tx*w)/s);
  const y=denominator.map((w,k)=>(view.height/2*(w-clip[4+k])-ty*w)/s);
  return [...(mirrorWidth===undefined?x:x.map((v,k)=>mirrorWidth*denominator[k]-v)),...y,...denominator];
}
