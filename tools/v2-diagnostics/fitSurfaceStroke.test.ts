import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleLockGuide,type LockGuide} from '../../src/v2/lockGuides';
import {fitSurfaceStroke} from './fitSurfaceStroke';
import type {StrokeView,StrokeFitOptions} from './guideStrokeFit';
import {minimizeStrokeResidual} from './guideStrokeFit';
const target:LockGuide={id:'plane-fixture',root:{u:.3,v:.7},layer:1,width:[.1,.1,0],thickness:.12,tip:{shape:'point'},strands:1,
  points:[{x:0,y:0,z:2},{x:10,y:5,z:2},{x:13,y:16,z:2},{x:25,y:20,z:2},{x:30,y:30,z:2}]};
const view:StrokeView={id:'front',role:'fit',camera:[1,0,0,0,0,1,0,0,0,0,0,1],interval:[.25,1],stroke:sampleLockGuide(target,30).slice(30).map(p=>[p.x,p.y])};
const options:StrokeFitOptions={samplesPerSpan:10,strokeSamples:128,maxIterations:55,finiteDifference:.01,initialDamping:1,stepTolerance:1e-5,rankTolerance:1e-7,priorWeight:0};
test('single-view fit preserves fixed root and explicit depth while correcting control placement',()=>{
  const input=structuredClone(target);input.points[2].x+=3;input.points[3].x-=3;
  const saved=JSON.stringify(input),result=fitSurfaceStroke(input,view,options,([x,y])=>({x,y,z:2}),'Synthetic plane z=2, supplied prior, not a second camera');
  assert.ok(result.report.before.rmsPx>.7);assert.ok(result.report.after.rmsPx<.3);
  assert.deepEqual(result.guide.points[0],input.points[0]);assert.ok(result.guide.points.every(p=>p.z===2));
  const {points:a,...left}=input,{points:b,...right}=result.guide;assert.deepEqual(left,right);assert.equal(a.length,b.length);assert.equal(JSON.stringify(input),saved);
});
test('surface fitting rejects validation leakage and unidentified depth',()=>{
  assert.throws(()=>fitSurfaceStroke(target,{...view,role:'validation'},options,()=>undefined,'plane'),/Validation/);
  assert.throws(()=>fitSurfaceStroke(target,view,options,()=>undefined,''),/provenance/);
});
test('a boundary derivative uses its feasible side without enlarging the domain',()=>{
  const result=minimizeStrokeResidual([1],x=>{
    if(x[0]>1)throw Error('outside');return [x[0]-.25];
  },options);
  assert.ok(result.oneSidedColumns>0);assert.ok(result.x[0]<=1);
  assert.ok(Math.abs(result.x[0]-.25)<1e-5);
});
