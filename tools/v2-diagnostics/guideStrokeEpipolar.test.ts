import test from 'node:test';
import assert from 'node:assert/strict';
import {epipolarDistance} from './guideStrokeEpipolar';
test('orthographic front/side paired points must agree on image height',()=>{
  const a=[1,0,0,0,0,1,0,0,0,0,0,1],b=[0,0,1,0,0,1,0,0,0,0,0,1];
  assert.equal(epipolarDistance(a,[3,5],b,[7,8]).distancePx,3);
  assert.equal(epipolarDistance(a,[3,5],b,[7,5]).distancePx,0);
});
test('perspective stereo exposes a mismatched vertical observation',()=>{
  const a=[100,0,0,0,0,100,0,0,0,0,1,0],b=[100,0,0,-100,0,100,0,0,0,0,1,0];
  assert.ok(epipolarDistance(a,[15,10],b,[-35,10]).distancePx<1e-12);
  assert.ok(Math.abs(epipolarDistance(a,[15,10],b,[-35,20]).distancePx-10)<1e-12);
});
