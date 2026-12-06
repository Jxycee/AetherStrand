import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceStrokeField} from './referenceStrokeField';
function fixture(){const w=40,h=40,n=w*h;return {width:w,height:h,unit:20,mask:Uint8Array.from({length:n},(_,i)=>Number(i%w>=6&&i%w<34&&Math.floor(i/w)>=6&&Math.floor(i/w)<34)),luminance:new Float32Array(n).fill(1),flowWeights:new Float32Array(n).fill(1),directionX:new Float32Array(n),directionY:new Float32Array(n),clarity:new Float32Array(n)} as any;}
test('constant hair against a bright background produces no fabricated boundary flow',()=>{
  const m=fixture();for(let i=0;i<m.mask.length;i++)if(m.mask[i])m.luminance[i]=.25;
  const field=referenceStrokeField(m);assert.ok(field.flowWeights!.every(v=>v===0));
  assert.ok(m.flowWeights.every(v=>v===1));
});
test('interior vertical texture is recovered while a zero-weight fade contributes no support',()=>{
  const m=fixture();for(let y=0;y<40;y++)for(let x=0;x<40;x++){const i=y*40+x;m.luminance[i]=.5+.2*Math.cos(x);if(y>=27)m.flowWeights[i]=0;}
  const f=referenceStrokeField(m),i=18*40+20;
  assert.ok(Math.abs(f.directionX[i])<1e-5);assert.ok(Math.abs(Math.abs(f.directionY[i])-1)<1e-5);
  for(let y=27;y<40;y++)for(let x=0;x<40;x++)assert.equal(f.flowWeights![y*40+x],0);
});
