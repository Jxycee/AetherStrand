import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleLockGuide,type LockGuide} from '../../src/v2/lockGuides';
import {fitGuideStrokes,evaluateGuideStroke,type StrokeView,type StrokeFitOptions} from './guideStrokeFit';

const target:LockGuide={id:'synthetic-curved-lock',root:{u:.3,v:.7},layer:2,width:[.08,.12,0],thickness:.15,tip:{shape:'point'},strands:1,
  points:[{x:0,y:0,z:0},{x:.07,y:.12,z:.035},{x:.16,y:.2,z:.1},{x:.25,y:.18,z:.18}]};
const options:StrokeFitOptions={samplesPerSpan:10,strokeSamples:128,maxIterations:55,finiteDifference:1e-5,
  initialDamping:1,stepTolerance:1e-7,rankTolerance:1e-7,priorWeight:.01};
// Independent fixture projection: front sees X/Y; side sees Z/Y. The withheld
// oblique view sees (X+Z)/sqrt(2), so a hidden-depth mistake remains measurable.
const front:StrokeView={id:'front',role:'fit',camera:[300,0,0,256,0,-300,0,256,0,0,0,1],interval:[0,1],
  stroke:sampleLockGuide(target,40).map(p=>[256+300*p.x,256-300*p.y])};
const side:StrokeView={id:'side',role:'fit',camera:[0,0,300,256,0,-300,0,256,0,0,0,1],interval:[0,1],
  stroke:sampleLockGuide(target,40).map(p=>[256+300*p.z,256-300*p.y])};
const oblique:StrokeView={id:'oblique',role:'validation',camera:[300/Math.sqrt(2),0,300/Math.sqrt(2),256,0,-300,0,256,0,0,0,1],interval:[0,1],
  stroke:sampleLockGuide(target,40).map(p=>[256+300*(p.x+p.z)/Math.sqrt(2),256-300*p.y])};

test('two ordered image curves recover a displaced 3D path and predict a withheld oblique view',()=>{
  const start=structuredClone(target);
  start.points=start.points.map((p,i)=>i?{x:p.x+.012,y:p.y-.009,z:p.z+.014}:{...p});
  const input=JSON.stringify(start),before=evaluateGuideStroke(start,oblique,options);
  const fitted=fitGuideStrokes(start,[front,side],options),after=evaluateGuideStroke(fitted.guide,oblique,options);
  assert.ok(before.rmsPx>2);
  assert.ok(after.rmsPx<.7,JSON.stringify({before,after,fit:fitted.report}));
  assert.ok(after.maxPx<1.5);
  assert.deepEqual(fitted.guide.points[0],target.points[0]);
  assert.equal(JSON.stringify(start),input);
  const {points:_,...meta}=fitted.guide,{points:__,...original}=start;assert.deepEqual(meta,original);
  assert.ok(fitted.report.acceptedSteps>0);
  assert.deepEqual(fitGuideStrokes(start,[front,side],options),fitted);
  console.log(JSON.stringify({synthetic:true,beforeRmsPx:before.rmsPx,validation:after,fit:fitted.report}));
});
test('a strong initial-path prior cannot manufacture depth evidence in duplicated cameras',()=>{
  assert.throws(()=>fitGuideStrokes(target,[front,{...front,id:'duplicate'}],{...options,priorWeight:1000}),/independently constrain depth/);
  assert.throws(()=>fitGuideStrokes(target,[front],options),/two fit views/);
});
test('validation observations cannot enter optimization',()=>{
  assert.throws(()=>fitGuideStrokes(target,[front,oblique],options),/Validation views/);
});
test('a second camera outside a control visibility interval supplies no depth evidence there',()=>{
  assert.throws(()=>fitGuideStrokes(target,[front,{...side,interval:[0,.4]}],options),/Control 2: visible views/);
});
test('reversed ordering and omitted bends remain visible to the diagnostic',()=>{
  const reversed={...front,stroke:[...front.stroke].reverse()};
  assert.ok(evaluateGuideStroke(target,reversed,options).rmsPx>20);
  const straight=structuredClone(target);straight.points=[target.points[0],target.points.at(-1)!];
  assert.ok(evaluateGuideStroke(straight,front,options).rmsPx>3);
});
test('invalid visibility and degenerate annotation are rejected',()=>{
  assert.throws(()=>fitGuideStrokes(target,[{...front,interval:[.9,.1]},side],options),/visible spline interval/);
  assert.throws(()=>fitGuideStrokes(target,[{...front,stroke:[[0,0],[0,0]]},side],options),/repeated stroke/);
});
test('infeasible image evidence retains explicit physical violations instead of claiming feasibility',()=>{
  const below=structuredClone(target);below.points=below.points.map(p=>({...p,y:-p.y}));
  const views:StrokeView[]=[{...front,stroke:sampleLockGuide(below,40).map(p=>[256+300*p.x,256-300*p.y])},
    {...side,stroke:sampleLockGuide(below,40).map(p=>[256+300*p.z,256-300*p.y])}];
  const result=fitGuideStrokes(target,views,options,{minimum:0,distance:p=>p.y});
  assert.ok(result.report.clearance!.insideSamples>0);
  assert.ok(result.report.clearance!.violatingSamples>0);
  assert.ok(result.report.fit.every(v=>v.rmsPx>0));
});
