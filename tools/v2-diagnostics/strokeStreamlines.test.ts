import test from 'node:test';
import assert from 'node:assert/strict';
import {traceReferenceStroke,traceReferenceStrokeAlternatives} from './strokeStreamlines';
function image(){const n=20*12;return {width:20,height:12,mask:new Uint8Array(n).fill(1),directionX:Float32Array.from({length:n},(_,i)=>i%2?1:-1),directionY:new Float32Array(n),clarity:new Float32Array(n).fill(1),flowWeights:new Float32Array(n).fill(1)} as any;}
test('axial sign flips do not reverse a tip-to-interior trace',()=>{
  const q=traceReferenceStroke(image(),[18,6],[2,6],{stepPx:1,seedRadiusPx:0,maxSteps:400});
  assert.ok(q.points.length>15);for(let i=1;i<q.points.length;i++)assert.ok(q.points[i][0]<q.points[i-1][0]);
});
test('zero-weight fade cannot acquire a traced point',()=>{
  const m=image();for(let y=0;y<m.height;y++)for(let x=0;x<8;x++)m.flowWeights[y*m.width+x]=0;
  const q=traceReferenceStroke(m,[18,6],[2,6],{stepPx:1,seedRadiusPx:0,maxSteps:400});
  assert.equal(q.stop,'excluded-or-undefined-flow');assert.ok(q.points.length>1);
  for(const [x,y] of q.points)assert.ok(m.flowWeights[Math.round(y)*m.width+Math.round(x)]>0);
});
test('an unsupported tip remains missing instead of being bridged across an excluded band',()=>{
  const m=image();m.flowWeights.fill(0);
  assert.equal(traceReferenceStroke(m,[18,6],[2,6],{stepPx:1,seedRadiusPx:2,maxSteps:400}).stop,'no-weighted-seed');
});
test('an outward hint does not hide the opposite inward axial branch',()=>{
  const m=image();m.mask.fill(0);m.directionX.fill(0);m.directionY.fill(1);
  for(let y=2;y<=8;y++)for(let x=3;x<=7;x++)m.mask[y*m.width+x]=1;
  const a=traceReferenceStrokeAlternatives(m,[5,8],[5,11],{stepPx:1,seedRadiusPx:0,maxSteps:240});
  assert.equal(a[0].points.length,1);
  assert.equal(a[1].points.length,7);
  assert.deepEqual(a[1].points.at(-1),[5,2]);
  assert.deepEqual(a.map(q=>q.orientation),['toward-hint','opposite-hint']);
  for(const branch of a)for(const [x,y] of branch.points)assert.equal(m.mask[y*m.width+x],1);
});
test('both suggested branches are invariant to arbitrary signs of the axial field',()=>{
  const a=image(),b=image();b.directionX=Float32Array.from(a.directionX,(v:number)=>-v);
  const options={stepPx:1,seedRadiusPx:0,maxSteps:240};
  assert.deepEqual(traceReferenceStrokeAlternatives(a,[10,6],[2,6],options),traceReferenceStrokeAlternatives(b,[10,6],[2,6],options));
});
