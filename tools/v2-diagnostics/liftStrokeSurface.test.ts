import test from 'node:test';
import assert from 'node:assert/strict';
import {liftStrokeSurface} from './liftStrokeSurface';
import {projectStrokePoint} from './guideStrokeFit';
const camera=[100,0,0,0,0,100,0,0,0,0,1,0],bounds={min:[-1.5,-1.5,1],max:[1.5,1.5,5]};
const sphere=(p:any)=>Math.hypot(p.x,p.y,p.z-3)-1;
test('offset-surface lift supplies explicit prior depth and preserves the observed ray',()=>{
  const hit=liftStrokeSurface(camera,[0,0],bounds,sphere,.2,.05,1e-8)!;
  assert.ok(Math.abs(hit.point.z-1.8)<1e-7);assert.ok(hit.clearance>=.2);
  assert.deepEqual(projectStrokePoint(hit.point,camera),[0,0]);
});
test('a ray outside the bounded surface remains missing',()=>{
  assert.equal(liftStrokeSurface(camera,[500,0],bounds,sphere,.2,.05,1e-8),null);
});
