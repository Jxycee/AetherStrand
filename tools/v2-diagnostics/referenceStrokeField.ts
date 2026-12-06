// Authoring sensor only. Frozen scorer tensors and flow weights stay unchanged.
import {blur,type ImageFields} from '../scorer/terms';

/** Normalized masked convolution prevents background contrast from becoming an
 * apparent strand direction at the silhouette. Fade-excluded pixels never enter
 * this authoring tensor's support, including through its smoothing windows. */
export function referenceStrokeField(source:ImageFields):ImageFields {
  const {width:w,height:h,unit}=source,n=w*h;
  const active=Float32Array.from(source.mask,(v,i)=>v&&(!source.flowWeights||source.flowWeights[i]>0)?1:0);
  const lightSigma=Math.max(.5,unit*.008),tensorSigma=Math.max(1,unit*.04);
  const support=blur(active,w,h,lightSigma),numerator=blur(Float32Array.from(source.luminance,(v,i)=>v*active[i]),w,h,lightSigma);
  const light=Float32Array.from(numerator,(v,i)=>support[i]>0?v/support[i]:0);
  const xx=new Float32Array(n),xy=new Float32Array(n),yy=new Float32Array(n),valid=new Float32Array(n);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;if(!active[i]||!active[i-1]||!active[i+1]||!active[i-w]||!active[i+w])continue;
    const gx=(light[i+1]-light[i-1])/2,gy=(light[i+w]-light[i-w])/2;
    xx[i]=gx*gx;xy[i]=gx*gy;yy[i]=gy*gy;valid[i]=1;
  }
  const a=blur(xx,w,h,tensorSigma),b=blur(xy,w,h,tensorSigma),c=blur(yy,w,h,tensorSigma),weights=blur(valid,w,h,tensorSigma);
  const directionX=new Float32Array(n),directionY=new Float32Array(n),clarity=new Float32Array(n);
  for(let i=0;i<n;i++){
    if(!active[i]||weights[i]<=0)continue;
    const trace=(a[i]+c[i])/weights[i];if(trace<=1e-8)continue; // same intensity floor as the existing tensor sensor
    const theta=.5*Math.atan2(2*b[i],a[i]-c[i])+Math.PI/2;
    directionX[i]=Math.cos(theta);directionY[i]=Math.sin(theta);clarity[i]=Math.hypot(a[i]-c[i],2*b[i])/(a[i]+c[i]);
  }
  return {...source,directionX,directionY,clarity,flowWeights:clarity.slice()};
}
