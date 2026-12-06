import test from 'node:test';
import assert from 'node:assert/strict';
import {auditProjectedStroke} from './projectedStrokeAudit';

test('interior errors remain visible when both endpoint controls match',()=>{
  const r=auditProjectedStroke([[0,0],[5,0],[10,0]],[[0,0],[5,5],[10,0]],.25);
  assert.equal(r.rootwardEndpointPx,0);assert.equal(r.tipwardEndpointPx,0);
  assert.ok(r.sampledMaxPx>4.9);assert.ok(r.symmetricRmsPx>2);
  assert.ok(r.continuousMaxUpperBoundPx>=5);
});
test('straight offset has its analytic error and pixel-resolution bound',()=>{
  const r=auditProjectedStroke([[0,3],[10,3]],[[0,0],[10,0]],.7);
  assert.ok(Math.abs(r.symmetricRmsPx-3)<1e-12);assert.equal(r.sampledMaxPx,3);
  assert.ok(r.continuousMaxUpperBoundPx>=3&&r.continuousMaxUpperBoundPx<=3.35);
});
test('reversed order cannot be mistaken for endpoint correspondence',()=>{
  const r=auditProjectedStroke([[0,0],[10,0]],[[10,0],[0,0]],1);
  assert.ok(r.sampledMaxPx<1e-12);assert.equal(r.rootwardEndpointPx,10);assert.equal(r.tipwardEndpointPx,10);
  assert.throws(()=>auditProjectedStroke([[0,0],[0,0]],[[0,0],[1,0]],1),/no length/);
});
